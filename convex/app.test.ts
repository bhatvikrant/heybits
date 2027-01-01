/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";
import { applyPatch, type AnyDoc, type Op } from "../shared/model";

const modules = import.meta.glob("./**/*.ts");
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date("2027-01-05T10:00:00Z")); });
afterEach(() => { vi.useRealTimers(); });

function setup() {
  const t = convexTest({ schema, modules });
  const user = async (email: string) => {
    const id = await t.run((ctx) => ctx.db.insert("users", { email }));
    return { id, as: t.withIdentity({ subject: `${id}|session` }) };
  };
  return { t, user };
}
let n = 0;
const op = (table: Op["table"], key: string, patch: Record<string, unknown>, at = Date.now()): Op => ({ id: `op${++n}`, table, key, patch, at });
const habit = { name: "Read", icon: "book", order: 0, schedules: [{ from: "2027-01-01", days: [0, 1, 2, 3, 4, 5, 6] }] };
const PIC = new Blob([new Uint8Array([1, 2, 3])], { type: "image/webp" });
const send = (key: string, body: Blob = PIC, type = body.type) => [`/photo?key=${key}`, { method: "POST", body, headers: { "Content-Type": type } }] as const;

test("signed out, nothing answers", async () => {
  const { t } = setup();
  expect(await t.query(api.sync.me, {})).toBeNull();
  expect(await t.query(api.sync.changes, { since: 0 })).toBeNull();
  await expect(t.mutation(api.sync.apply, { ops: [op("days", "2027-01-05", { mood: "good" })] })).rejects.toThrow(/signed in/);
  await expect(t.mutation(api.account.remove, { confirm: "DELETE" })).rejects.toThrow(/signed in/);
  expect((await t.fetch("/photo?key=a")).status).toBe(401);
  expect((await t.fetch(...send("a"))).status).toBe(401);
});

test("one account never sees or changes another's days", async () => {
  const { user } = setup();
  const [a, b] = [await user("a@x.test"), await user("b@x.test")];
  await a.as.mutation(api.sync.apply, { ops: [op("days", "2027-01-05", { note: "private" }), op("habits", "h", habit)] });
  expect((await b.as.query(api.sync.changes, { since: 0 }))!.docs).toEqual([]);
  // the same key in another account is a different document
  await b.as.mutation(api.sync.apply, { ops: [op("days", "2027-01-05", { mood: "low" })] });
  const mine = (await a.as.query(api.sync.changes, { since: 0 }))!.docs.find((d) => d.table === "days")!.doc;
  expect(mine).toMatchObject({ note: "private" });
  expect(mine).not.toHaveProperty("mood");
  expect(mine).not.toHaveProperty("userId");
});

test("a device gets only what changed since it looked, and a resend changes nothing", async () => {
  const { user } = setup();
  const { as } = await user("a@x.test");
  const first = [op("habits", "h", habit), op("ticks", "h:2027-01-05", { habit: "h", date: "2027-01-05", state: "done" })];
  expect(await as.mutation(api.sync.apply, { ops: first })).toEqual(first.map((o) => ({ id: o.id, error: null })));
  const one = (await as.query(api.sync.changes, { since: 0 }))!;
  expect(one).toMatchObject({ rev: 1, more: false, reset: false });
  expect(one.docs).toHaveLength(2);
  await as.mutation(api.sync.apply, { ops: [op("days", "2027-01-05", { rating: 8 })] });
  const two = (await as.query(api.sync.changes, { since: 1 }))!;
  expect(two.docs.map((d) => d.table)).toEqual(["days"]);
  // an old change resent after a newer one does not win
  await as.mutation(api.sync.apply, { ops: [op("ticks", "h:2027-01-05", { state: "none" }, Date.now() + 5)] });
  await as.mutation(api.sync.apply, { ops: [{ ...first[1], at: first[1].at - 1 }] });
  const tick = (await as.query(api.sync.changes, { since: 0 }))!.docs.find((d) => d.table === "ticks")!.doc;
  expect(tick).toMatchObject({ state: "none" });
  expect((await as.query(api.sync.changes, { since: 99 }))!.reset).toBe(true);
});

test("a bad change is reported and the rest are made; a clock set ahead cannot lock a field", async () => {
  const { user } = setup();
  const { as } = await user("a@x.test");
  const out = await as.mutation(api.sync.apply, { ops: [op("days", "2027-01-05", { rating: 50 }), op("days", "2027-01-05", { mood: "bad" }, Date.now() + 9e9)] });
  expect(out.map((o) => !!o.error)).toEqual([true, false]);
  vi.advanceTimersByTime(1000);
  await as.mutation(api.sync.apply, { ops: [op("days", "2027-01-05", { mood: "great" })] });
  expect((await as.query(api.sync.changes, { since: 0 }))!.docs[0].doc).toMatchObject({ mood: "great" });
});

test("a change to something the app no longer has is refused, and the rest are made", async () => {
  const { t, user } = setup();
  const { as } = await user("a@x.test");
  const old = [
    { ...op("days", "i", { title: "Email landlord", order: 0 }), table: "inbox" as const },
    { ...op("days", "f", { date: "2027-01-05", meal: "lunch", name: "Dal", kcal: 500, order: 0 }), table: "foods" as const },
  ];
  const out = await as.mutation(api.sync.apply, { ops: [...old, op("habits", "h", habit)] });
  expect(out.map((o) => !!o.error)).toEqual([true, true, false]);
  expect(await t.run(async (ctx) => [...(await ctx.db.query("inbox").take(1)), ...(await ctx.db.query("foods").take(1))])).toEqual([]);
});

test("a long history arrives in pages with nothing missed", async () => {
  const { user } = setup();
  const { as } = await user("a@x.test");
  for (let b = 0; b < 21; b++) await as.mutation(api.sync.apply, { ops: Array.from({ length: 50 }, (_, i) => op("tasks", `t${b}-${i}`, { title: "x", date: "2027-01-05", order: i, done: false })) });
  const keys = new Set<string>();
  let since = 0;
  for (let guard = 0; guard < 5; guard++) {
    const r = (await as.query(api.sync.changes, { since }))!;
    for (const d of r.docs) keys.add(d.doc.key);
    since = r.rev;
    if (!r.more) break;
  }
  expect(keys.size).toBe(1050);
});

test("server and device agree on the same changes", async () => {
  const { user } = setup();
  const { as } = await user("a@x.test");
  const ops = [op("days", "2027-01-05", { mood: "good", note: "hi" }), op("days", "2027-01-05", { note: null, learnings: [{ text: "x", star: true }] })];
  await as.mutation(api.sync.apply, { ops });
  const local = ops.reduce<AnyDoc | undefined>((d, o) => applyPatch(d, o), undefined);
  expect((await as.query(api.sync.changes, { since: 0 }))!.docs[0].doc).toEqual({ ...local, rev: 1 });
});

test("a photo opens only for the account that added it, and unsuitable files are refused", async () => {
  const { user } = setup();
  const [a, b] = [await user("a@x.test"), await user("b@x.test")];
  expect((await a.as.fetch(...send("p1"))).status).toBe(200);
  const mine = await a.as.fetch("/photo?key=p1");
  expect(mine.status).toBe(200);
  expect(mine.headers.get("Cache-Control")).toContain("no-store");
  expect((await b.as.fetch("/photo?key=p1")).status).toBe(404);
  expect((await a.as.fetch(...send("p2", new Blob(["<svg/>"], { type: "image/svg+xml" })))).status).toBe(415);
  expect((await a.as.fetch(...send("p2", new Blob([new Uint8Array(1_500_001)], { type: "image/webp" })))).status).toBe(413);
  expect((await a.as.fetch(...send("../x"))).status).toBe(400);
});

test("a replaced photo is deleted, one put back with Undo is kept", async () => {
  const { t, user } = setup();
  const { as } = await user("a@x.test");
  await as.fetch(...send("p1"));
  await as.fetch(...send("p2"));
  await as.mutation(api.sync.apply, { ops: [op("days", "2027-01-05", { photo: "p1" })] });
  vi.advanceTimersByTime(1000);
  await as.mutation(api.sync.apply, { ops: [op("days", "2027-01-05", { photo: null })] });
  vi.advanceTimersByTime(1000);
  await as.mutation(api.sync.apply, { ops: [op("days", "2027-01-05", { photo: "p1" })] });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect((await as.fetch("/photo?key=p1")).status).toBe(200);
  await as.mutation(api.sync.apply, { ops: [op("days", "2027-01-05", { photo: "p2" })] });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect((await as.fetch("/photo?key=p1")).status).toBe(404);
  expect((await as.fetch("/photo?key=p2")).status).toBe(200);
});

test("deleting an account leaves nothing of it, and nothing of anyone else's is touched", async () => {
  const { t, user } = setup();
  const [a, b] = [await user("a@x.test"), await user("b@x.test")];
  for (const u of [a, b]) {
    await u.as.fetch(...send("p1"));
    await u.as.mutation(api.sync.apply, { ops: [op("habits", "h", habit), op("days", "2027-01-05", { mood: "good", photo: "p1" }), op("settings", "settings", { dayStart: 4 })] });
  }
  // what the old inbox and food log still hold goes too
  await t.run(async (ctx) => { for (const u of [a, b]) await ctx.db.insert("foods", { userId: u.id, key: "f", stamps: {}, rev: 1, date: "2027-01-05", meal: "lunch", name: "Dal", kcal: 500, order: 0 }); });
  await t.run(async (ctx) => { for (const u of [a, b]) await ctx.db.insert("inbox", { userId: u.id, key: "i", stamps: {}, rev: 1, title: "Email landlord", order: 0 }); });
  await a.as.mutation(api.account.remove, { confirm: "DELETE" });
  await expect(a.as.mutation(api.sync.apply, { ops: [] })).rejects.toThrow(/signed in/);
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  const left = await t.run(async (ctx) => {
    const all = [];
    for (const table of ["habits", "days", "settings", "inbox", "foods", "photos", "syncState"] as const) all.push(...(await ctx.db.query(table).take(50)));
    return { owners: [...new Set(all.map((d) => d.userId))], files: (await ctx.db.system.query("_storage").take(50)).length };
  });
  expect(left).toEqual({ owners: [b.id], files: 1 });
  expect(await t.query(internal.photos.find, { userId: a.id, key: "p1" })).toBeNull();
});

test("a to-do has no day, keeps its edits, and goes with the account", async () => {
  const { t, user } = setup();
  const { as } = await user("a@x.test");
  const made = op("todos", "t1", { title: "Fix the gate", order: 0, done: false });
  const out = await as.mutation(api.sync.apply, { ops: [made, op("todos", "t2", { title: "No", order: 1, done: false, date: "2027-01-05" }), op("todos", "t3", { title: " ", order: 1, done: false })] });
  expect(out.map((o) => !!o.error)).toEqual([false, true, true]);
  vi.advanceTimersByTime(400 * 24 * 3600_000);
  await as.mutation(api.sync.apply, { ops: [op("todos", "t1", { title: "Fix the garden gate" }), op("todos", "t1", { done: true })] });
  expect((await as.query(api.sync.changes, { since: 0 }))!.docs.map((d) => d.doc)).toMatchObject([{ key: "t1", title: "Fix the garden gate", done: true }]);
  await as.mutation(api.account.remove, { confirm: "DELETE" });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(await t.run((ctx) => ctx.db.query("todos").take(5))).toEqual([]);
});
