/**
 * Keeping devices in step. A device holds a copy of the account's documents and a queue of its own
 * changes. It sends the queue with `apply`, and follows `changes` from the change number it has seen,
 * which is also how a new device loads everything (from 0).
 */
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { currentUser, requireUserId } from "./lib/access";
import { RETIRED, TABLES, applyPatch, problem, type AnyDoc, type Op, type Table } from "../shared/model";

/** Who is signed in, or null. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await currentUser(ctx);
    return user ? { userId: user._id, name: user.name ?? null, email: user.email ?? null, image: user.image ?? null } : null;
  },
});

const stateOf = (ctx: QueryCtx | MutationCtx, userId: Id<"users">) => ctx.db.query("syncState").withIndex("by_user", (q) => q.eq("userId", userId)).unique();

/** Documents per table in one answer. More than one batch may write (MAX_OPS), so a cut never leaves a device stuck on one number. */
const PAGE = 1000;
export const MAX_OPS = 100;

export type Changed = { table: Table; doc: AnyDoc };

/**
 * The account's documents written after change number `since`, and the number that brings the device
 * to. `more`: there is more after that number; ask again from it. `reset`: the device is ahead of the
 * server (the data was replaced), so its copy means nothing.
 */
export const changes = query({
  args: { since: v.number() },
  handler: async (ctx, { since }): Promise<{ rev: number; docs: Changed[]; more: boolean; reset: boolean } | null> => {
    const user = await currentUser(ctx);
    if (!user) return null;
    const head = (await stateOf(ctx, user._id))?.rev ?? 0;
    if (since > head) return { rev: 0, docs: [], more: true, reset: true };
    let upTo = head;
    const found: { table: Table; rows: Doc<Table>[] }[] = [];
    if (since < head) {
      for (const table of TABLES) {
        const rows = await ctx.db.query(table).withIndex("by_user_rev", (q) => q.eq("userId", user._id).gt("rev", since)).take(PAGE);
        // the last number on a full page may be cut in half: stop before it
        if (rows.length === PAGE) upTo = Math.min(upTo, rows[rows.length - 1].rev - 1);
        found.push({ table, rows });
      }
    }
    const docs = found.flatMap(({ table, rows }) => rows.filter((r) => r.rev <= upTo).map((r) => ({ table, doc: strip(r) })));
    return { rev: upTo, docs, more: upTo < head, reset: false };
  },
});

function strip(row: Doc<Table>): AnyDoc {
  const { _id, _creationTime, userId, ...doc } = row;
  return doc as AnyDoc;
}

const isCurrent = <O extends { table: string }>(op: O): op is O & { table: Table } => (TABLES as readonly string[]).includes(op.table);

export type Outcome = { id: string; error: string | null };

/**
 * Make a batch of changes. Each is a patch with the time it was made, and the later time wins, so a
 * device that never heard the answer can simply send the batch again. One that cannot be made is
 * reported and does not hold up the rest.
 */
export const apply = mutation({
  args: { ops: v.array(v.object({ id: v.string(), table: v.union(...[...TABLES, ...RETIRED].map((t) => v.literal(t))), key: v.string(), patch: v.any(), at: v.number() })) },
  handler: async (ctx, { ops }): Promise<Outcome[]> => {
    const userId = await requireUserId(ctx);
    if (ops.length > MAX_OPS) throw new ConvexError("Too many changes at once");
    if (!ops.length) return [];
    const state = await stateOf(ctx, userId);
    const rev = (state?.rev ?? 0) + 1;
    const now = Date.now();
    const out: Outcome[] = [];
    let wrote = false;
    for (const op of ops) {
      if (!isCurrent(op)) { out.push({ id: op.id, error: "HeyBits no longer has that" }); continue; }
      const result = await applyOne(ctx, userId, rev, { ...op, at: Math.min(op.at, now) });
      if (result === "changed") wrote = true;
      out.push({ id: op.id, error: result === "changed" || result === "same" ? null : result.error });
    }
    if (wrote) {
      if (state) await ctx.db.patch("syncState", state._id, { rev });
      else await ctx.db.insert("syncState", { userId, rev });
    }
    return out;
  },
});

/** Changes the server makes itself, for the account's devices to follow like any other. */
export async function write(ctx: MutationCtx, userId: Id<"users">, changes: Pick<Op, "table" | "key" | "patch">[]): Promise<void> {
  if (!changes.length) return;
  const state = await stateOf(ctx, userId);
  const rev = (state?.rev ?? 0) + 1;
  for (const c of changes) {
    const row = await ctx.db.query(c.table).withIndex("by_user_key", (q) => q.eq("userId", userId).eq("key", c.key)).unique();
    const value = { ...applyPatch(row ? strip(row) : undefined, { ...c, at: Date.now() }), userId, rev };
    if (row) await ctx.db.replace(c.table, row._id, value as never);
    else await ctx.db.insert(c.table, value as never);
  }
  if (state) await ctx.db.patch("syncState", state._id, { rev });
  else await ctx.db.insert("syncState", { userId, rev });
}

async function applyOne(ctx: MutationCtx, userId: Id<"users">, rev: number, op: Op): Promise<"changed" | "same" | { error: string }> {
  const row = await ctx.db.query(op.table).withIndex("by_user_key", (q) => q.eq("userId", userId).eq("key", op.key)).unique();
  const before = row ? strip(row) : undefined;
  const error = problem(op, before);
  if (error) return { error };
  const after = applyPatch(before, op);
  if (after === before) return "same";
  const value = { ...after, userId, rev };
  if (row) await ctx.db.replace(op.table, row._id, value as never);
  else await ctx.db.insert(op.table, value as never);
  // a photo taken off its day is deleted a little later, so Undo still finds it
  const old = op.table === "days" ? (before as { photo?: string } | undefined)?.photo : undefined;
  if (old && (after as { photo?: string }).photo !== old) {
    await ctx.scheduler.runAfter(10 * 60 * 1000, internal.photos.dropUnused, { userId, key: old, date: op.key });
  }
  return "changed";
}
