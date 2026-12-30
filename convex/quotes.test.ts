/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import type { Quote } from "../shared/model";
import { checkedLike } from "../shared/quotes";
import { CALLS_PER_DAY, REFRESHES } from "../shared/quoteAi";

const claude = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("@anthropic-ai/sdk", () => {
  class APIError extends Error { status = 500; }
  return { default: Object.assign(class { messages = claude; }, { APIError }) };
});
const modules = import.meta.glob("./**/*.ts");
let made = 0;
const says = (n = 12) => ({ stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: "thinking", thinking: "" }, { type: "text", text: JSON.stringify({ quotes: Array.from({ length: n }, () => ({ from: "own", value: `Line number ${++made} is plain.` })) }) }] });

const DAY = "2027-01-05";
beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(new Date(`${DAY}T10:00:00Z`));
  vi.spyOn(console, "log").mockImplementation(() => {}); vi.spyOn(console, "error").mockImplementation(() => {});
  process.env.ANTHROPIC_API_KEY = "test"; made = 0;
  claude.create.mockReset().mockImplementation(async () => says());
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); delete process.env.ANTHROPIC_API_KEY; });

async function setup() {
  const t = convexTest({ schema, modules });
  const id = await t.run((ctx) => ctx.db.insert("users", { email: "a@x.test" }));
  const as = t.withIdentity({ subject: `${id}|session` });
  const next = (o: Partial<{ date: string; kinds: "calm"[] | "funny"[]; own: string; refresh: boolean }> = {}) => as.action(api.quotes.next, { date: DAY, kinds: [], own: "", refresh: false, ...o });
  const quotes = async () => new Map((await as.query(api.sync.changes, { since: 0 }))!.docs.filter((d) => d.table === "quotes").map((d) => [d.doc.key, d.doc as Quote]));
  return { t, as, next, quotes };
}

test("the first ask fills today and tomorrow, and the days after come from what is left", async () => {
  const { next, quotes } = await setup();
  await next();
  let q = await quotes();
  expect([...q.keys()].sort()).toEqual([DAY, "2027-01-06"]);
  expect(q.get(DAY)).toMatchObject({ text: "Line number 1 is plain.", used: 0 });
  expect(q.get(DAY)).not.toHaveProperty("by");
  await next(); // nothing to do
  vi.setSystemTime(new Date("2027-01-06T10:00:00Z"));
  await next({ date: "2027-01-06" });
  q = await quotes();
  expect(q.get("2027-01-06")!.text).toBe("Line number 2 is plain.");
  expect(q.get("2027-01-07")!.text).toBe("Line number 3 is plain.");
  expect(claude.create).toHaveBeenCalledTimes(1);
});

test("five new ones a day, then no more until tomorrow", async () => {
  const { next, quotes } = await setup();
  await next();
  const seen = new Set([(await quotes()).get(DAY)!.text]);
  for (let i = 1; i <= REFRESHES; i++) {
    await next({ refresh: true });
    const q = (await quotes()).get(DAY)!;
    expect(q.used).toBe(i);
    seen.add(q.text);
  }
  expect(seen.size).toBe(REFRESHES + 1);
  await expect(next({ refresh: true })).rejects.toThrow(/last new one/);
  expect(claude.create).toHaveBeenCalledTimes(1);
});

test("a change of kinds keeps today's and replaces tomorrow's; changing over and over runs out of calls, not of quotes", async () => {
  const { next, quotes } = await setup();
  await next();
  const today = (await quotes()).get(DAY)!.text;
  for (let i = 0; i < 6; i++) await next({ own: `theme ${i}` });
  const q = await quotes();
  expect(q.get(DAY)!.text).toBe(today);
  expect(q.get("2027-01-06")!.prefs).toBe("|theme 5");
  expect(checkedLike(q.get("2027-01-06")!.text)).toBeDefined();
  expect(claude.create).toHaveBeenCalledTimes(CALLS_PER_DAY);
});

test("with no key, or when Claude fails, the checked list serves and Claude is left alone for an hour", async () => {
  delete process.env.ANTHROPIC_API_KEY;
  const { next, quotes } = await setup();
  await next({ kinds: ["funny"] });
  const first = (await quotes()).get(DAY)!;
  expect(checkedLike(first.text)).toMatchObject({ kind: "funny", by: first.by });
  expect(claude.create).not.toHaveBeenCalled();

  process.env.ANTHROPIC_API_KEY = "test";
  claude.create.mockRejectedValueOnce(new Error("down"));
  await next({ kinds: ["funny"], refresh: true });
  const second = (await quotes()).get(DAY)!;
  expect(second.text).not.toBe(first.text);
  expect(checkedLike(second.text)?.kind).toBe("funny");
  await next({ kinds: ["funny"], refresh: true });
  expect(claude.create).toHaveBeenCalledTimes(1);
  vi.setSystemTime(new Date(`${DAY}T11:01:00Z`));
  await next({ kinds: ["funny"], refresh: true });
  expect((await quotes()).get(DAY)).not.toHaveProperty("by");
});

test("a refused or cut-off answer is not used", async () => {
  claude.create.mockResolvedValue({ ...says(), stop_reason: "max_tokens" });
  const { next, quotes } = await setup();
  await next();
  expect(checkedLike((await quotes()).get(DAY)!.text)).toBeDefined();
});

test("two devices at once make one call, and both get the quote", async () => {
  let answer = (_: unknown) => {};
  claude.create.mockImplementationOnce(() => new Promise((r) => { answer = r; }));
  const { next, quotes } = await setup();
  const one = next();
  await vi.waitFor(() => expect(claude.create).toHaveBeenCalled());
  await next();
  expect((await quotes()).size).toBe(0);
  answer(says());
  await one;
  expect((await quotes()).size).toBe(2);
  expect(claude.create).toHaveBeenCalledTimes(1);
});

test("only for the signed in, only for about today, and nobody can write one", async () => {
  const { t, as, next } = await setup();
  await expect(t.action(api.quotes.next, { date: DAY, kinds: [], own: "", refresh: false })).rejects.toThrow(/signed in/);
  await expect(next({ date: "2027-02-05" })).rejects.toThrow(/no quote/);
  const [out] = await as.mutation(api.sync.apply, { ops: [{ id: "1", table: "quotes", key: DAY, patch: { text: "Mine", by: "Seneca" }, at: Date.now() }] });
  expect(out.error).toBe("Unknown kind of change");
});

test("reflections sync, and deleting the account takes quotes and reflections with it", async () => {
  const { t, as, next } = await setup();
  await next();
  await as.mutation(api.sync.apply, { ops: [{ id: "1", table: "reflections", key: "w:2026-12-28", patch: { next: "Sleep by eleven" }, at: Date.now() }] });
  expect((await as.query(api.sync.changes, { since: 0 }))!.docs.find((d) => d.table === "reflections")!.doc).toMatchObject({ next: "Sleep by eleven" });
  await as.mutation(api.account.remove, { confirm: "DELETE" });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(await t.run(async (ctx) => [await ctx.db.query("quotes").collect(), await ctx.db.query("reflections").collect(), await ctx.db.query("quoteState").collect()])).toEqual([[], [], []]);
});
