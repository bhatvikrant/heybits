/**
 * The daily quote (shared/quoteAi.ts). A device asks when it has none for today or tomorrow; both are
 * written as ordinary synced documents, so tomorrow's is already on the phone when the day starts.
 *
 * Claude is asked for a dozen at a time and the rest are kept, so most days cost nothing. When it cannot
 * be asked (no key, an error, the day's calls used up) the quote comes from the checked list instead.
 */
import Anthropic from "@anthropic-ai/sdk";
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { action, env, internalMutation, type MutationCtx } from "./_generated/server";
import { write } from "./sync";
import { addDays, daysBetween, isDate } from "../shared/dates";
import { QUOTE_KINDS, type QuoteKind } from "../shared/model";
import { pickChecked } from "../shared/quotes";
import { CALLS_PER_DAY, RECENT_KEPT, REFRESHES, cleanOwn, prefsKey, quoteRequest, readAnswer, readPrefs, type Line } from "../shared/quoteAi";

const TIMEOUT_MS = 25_000;
/** A call that never reported back stops holding things up after this. */
const BUSY_MS = 60_000;
/** After a failure, the checked list serves for this long before Claude is asked again. */
const REST_MS = 60 * 60 * 1000;

const line = v.object({ text: v.string(), by: v.optional(v.string()) });
const ask = { userId: v.id("users"), date: v.string(), prefs: v.string(), refresh: v.boolean() };
type Ask = { userId: Id<"users">; date: string; prefs: string; refresh: boolean };
type State = Omit<Doc<"quoteState">, "_id" | "_creationTime">;

const utcDay = () => new Date().toISOString().slice(0, 10);
async function stateOf(ctx: MutationCtx, a: Ask): Promise<{ id: Id<"quoteState"> | null; state: State }> {
  const row = await ctx.db.query("quoteState").withIndex("by_user", (q) => q.eq("userId", a.userId)).unique();
  const base: State = row ? (({ _id, _creationTime, ...s }) => s)(row) : { userId: a.userId, prefs: a.prefs, stock: [], recent: [], calls: 0, callDay: utcDay(), busyUntil: 0, retryAt: 0 };
  // what was put by for other tastes is no use now
  if (base.prefs !== a.prefs) { base.prefs = a.prefs; base.stock = []; }
  if (base.callDay !== utcDay()) { base.callDay = utcDay(); base.calls = 0; }
  return { id: row?._id ?? null, state: base };
}
async function save(ctx: MutationCtx, id: Id<"quoteState"> | null, state: State) {
  if (id) await ctx.db.replace("quoteState", id, state);
  else await ctx.db.insert("quoteState", state);
}

/** The days that need a quote now, and how many new ones today has had. */
async function wanted(ctx: MutationCtx, a: Ask): Promise<{ dates: string[]; used: number }> {
  const on = (date: string) => ctx.db.query("quotes").withIndex("by_user_key", (q) => q.eq("userId", a.userId).eq("key", date)).unique();
  const [today, next] = [await on(a.date), await on(addDays(a.date, 1))];
  const dates: string[] = [];
  if (!today || a.refresh) dates.push(a.date);
  if (!next || next.prefs !== a.prefs) dates.push(addDays(a.date, 1));
  return { dates, used: today?.used ?? 0 };
}

/** Gives each day its quote: from what is put by, then from the checked list. */
async function serve(ctx: MutationCtx, a: Ask, state: State, { dates, used }: { dates: string[]; used: number }) {
  const changes = dates.map((date) => {
    const q: Line = state.stock.shift() ?? pickChecked(readPrefs(a.prefs).kinds, `${date}:${used}`, state.recent);
    state.recent = [...state.recent, q.text].slice(-RECENT_KEPT);
    return { table: "quotes" as const, key: date, patch: { text: q.text, by: q.by ?? null, prefs: a.prefs, used: date === a.date && a.refresh ? used + 1 : date === a.date ? used : 0 } };
  });
  await write(ctx, a.userId, changes);
}

/** Answers from what is there, or says what to ask Claude and holds the place while that happens. */
export const begin = internalMutation({
  args: { ...ask, canAsk: v.boolean() },
  handler: async (ctx, { canAsk, ...a }): Promise<{ ask: false } | { ask: true; recent: string[] }> => {
    if (!(await ctx.db.get("users", a.userId))) throw new ConvexError("You need to be signed in");
    const want = await wanted(ctx, a);
    if (!want.dates.length) return { ask: false };
    if (a.refresh && want.used >= REFRESHES) throw new ConvexError("That was the last new one for today");
    const { id, state } = await stateOf(ctx, a);
    const now = Date.now();
    if (state.stock.length < want.dates.length) {
      if (state.busyUntil > now) {
        if (a.refresh) throw new ConvexError("Still finding one. Try again in a moment");
        return { ask: false }; // another device has asked; its answer comes to this one too
      }
      if (canAsk && state.calls < CALLS_PER_DAY && state.retryAt <= now) {
        state.calls++;
        state.busyUntil = now + BUSY_MS;
        await save(ctx, id, state);
        return { ask: true, recent: [...state.recent, ...state.stock.map((q) => q.text)] };
      }
    }
    await serve(ctx, a, state, want);
    await save(ctx, id, state);
    return { ask: false };
  },
});

export const finish = internalMutation({
  args: { ...ask, lines: v.array(line) },
  handler: async (ctx, { lines, ...a }): Promise<null> => {
    if (!(await ctx.db.get("users", a.userId))) return null; // deleted while Claude was thinking
    const { id, state } = await stateOf(ctx, a);
    state.stock.push(...lines);
    state.busyUntil = 0;
    state.retryAt = lines.length ? 0 : Date.now() + REST_MS;
    const want = await wanted(ctx, a);
    if (a.refresh && want.used >= REFRESHES) want.dates = want.dates.filter((d) => d !== a.date);
    await serve(ctx, a, state, want);
    await save(ctx, id, state);
    return null;
  },
});

/** Makes sure there is a quote for `date` and the day after, or with `refresh` a new one for `date`. */
export const next = action({
  args: { date: v.string(), kinds: v.array(v.union(...QUOTE_KINDS.map((k) => v.literal(k)))), own: v.string(), refresh: v.boolean() },
  handler: async (ctx, { date, kinds, own, refresh }): Promise<null> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("You need to be signed in");
    // somewhere it is already tomorrow, and a day can run on until morning
    if (!isDate(date) || Math.abs(daysBetween(utcDay(), date)) > 2) throw new ConvexError("That day has no quote");
    const prefs = prefsKey(kinds as QuoteKind[], cleanOwn(own));
    const apiKey = env.ANTHROPIC_API_KEY;
    const a: Ask = { userId, date, prefs, refresh };
    const start: { ask: false } | { ask: true; recent: string[] } = await ctx.runMutation(internal.quotes.begin, { ...a, canAsk: !!apiKey });
    if (!start.ask) return null;
    let lines: Line[] = [];
    try {
      const client = new Anthropic({ apiKey, timeout: TIMEOUT_MS, maxRetries: 0 });
      const res = await client.messages.create(quoteRequest(prefs, start.recent));
      console.log("quotes", { stop: res.stop_reason, input: res.usage.input_tokens, output: res.usage.output_tokens });
      const text = res.stop_reason === "end_turn" ? res.content.find((b) => b.type === "text") : undefined;
      lines = text?.type === "text" ? readAnswer(text.text, start.recent) : [];
    } catch (e) {
      console.error("quotes failed", e instanceof Anthropic.APIError ? `${e.status} ${e.name}` : e instanceof Error ? e.name : "unknown");
    }
    await ctx.runMutation(internal.quotes.finish, { ...a, lines });
    return null;
  },
});
