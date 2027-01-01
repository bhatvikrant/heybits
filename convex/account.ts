/**
 * Delete my account: every document, photo and sign-in record of the user, removed in scheduled
 * batches so a long diary stays within Convex's per-function limits. (UnMoney's scheme.)
 */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalMutation, mutation, type MutationCtx } from "./_generated/server";
import { requireUserId } from "./lib/access";
import { TABLES } from "../shared/model";

const BATCH = 200;
type Row = { _id: string; storageId?: Id<"_storage"> };

/** Each step: up to BATCH of the user's documents, and what else to remove with each. */
const STEPS: { take: (ctx: MutationCtx, userId: Id<"users">) => Promise<Row[]>; also?: (ctx: MutationCtx, doc: Row) => Promise<void> }[] = [
  ...TABLES.map((t) => ({ take: (ctx: MutationCtx, u: Id<"users">): Promise<Row[]> => ctx.db.query(t).withIndex("by_user_key", (q) => q.eq("userId", u)).take(BATCH) })),
  { take: (ctx, u) => ctx.db.query("photos").withIndex("by_user_key", (q) => q.eq("userId", u)).take(BATCH),
    also: async (ctx, d) => { if (d.storageId && (await ctx.db.system.get("_storage", d.storageId))) await ctx.storage.delete(d.storageId); } },
  // entries from the food log, which is gone
  { take: (ctx, u) => ctx.db.query("foods").withIndex("by_user_key", (q) => q.eq("userId", u)).take(BATCH) },
  { take: (ctx, u) => ctx.db.query("quoteState").withIndex("by_user", (q) => q.eq("userId", u)).take(BATCH) },
  { take: (ctx, u) => ctx.db.query("reminders").withIndex("by_user", (q) => q.eq("userId", u)).take(BATCH) },
  { take: (ctx, u) => ctx.db.query("pushDevices").withIndex("by_user", (q) => q.eq("userId", u)).take(BATCH) },
  { take: (ctx, u) => ctx.db.query("syncState").withIndex("by_user", (q) => q.eq("userId", u)).take(BATCH) },
  { take: (ctx, u) => ctx.db.query("authAccounts").withIndex("userIdAndProvider", (q) => q.eq("userId", u)).take(BATCH),
    also: async (ctx, d) => {
      for (const c of await ctx.db.query("authVerificationCodes").withIndex("accountId", (q) => q.eq("accountId", d._id as Id<"authAccounts">)).take(BATCH)) await ctx.db.delete("authVerificationCodes", c._id);
    } },
  { take: (ctx, u) => ctx.db.query("authSessions").withIndex("userId", (q) => q.eq("userId", u)).take(BATCH),
    also: async (ctx, d) => {
      for (const t of await ctx.db.query("authRefreshTokens").withIndex("sessionId", (q) => q.eq("sessionId", d._id as Id<"authSessions">)).take(BATCH)) await ctx.db.delete("authRefreshTokens", t._id);
    } },
];

export const remove = mutation({
  args: { confirm: v.literal("DELETE") },
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    // gone at once: from now every call with this user's token is refused (lib/access)
    await ctx.db.delete("users", userId);
    await ctx.scheduler.runAfter(0, internal.account.purge, { userId, step: 0 });
    return null;
  },
});

export const purge = internalMutation({
  args: { userId: v.id("users"), step: v.number() },
  handler: async (ctx, { userId, step }) => {
    if (step >= STEPS.length) return null;
    const { take, also } = STEPS[step];
    const docs = await take(ctx, userId);
    for (const d of docs) {
      if (also) await also(ctx, d);
      await ctx.db.delete(d._id as Id<"days">);
    }
    await ctx.scheduler.runAfter(0, internal.account.purge, { userId, step: docs.length === BATCH ? step : step + 1 });
    return null;
  },
});
