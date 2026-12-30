/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const sent = vi.hoisted(() => ({ to: [] as { endpoint: string; body: string }[], fail: {} as Record<string, number> }));
vi.mock("web-push", () => ({
  sendNotification: async (d: { endpoint: string }, body: string) => {
    if (sent.fail[d.endpoint]) throw Object.assign(new Error("no"), { statusCode: sent.fail[d.endpoint] });
    sent.to.push({ endpoint: d.endpoint, body });
  },
}));

const modules = import.meta.glob("./**/*.ts");
beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(new Date("2027-01-05T10:00:00Z")); // 15:30 in India
  vi.stubEnv("VAPID_PUBLIC_KEY", "public"); vi.stubEnv("VAPID_PRIVATE_KEY", "private");
  sent.to = []; sent.fail = {};
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

const ZONE = "Asia/Kolkata";
const device = (n: number) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${n}`, p256dh: "p".repeat(87), auth: "a".repeat(22) });
function setup() {
  const t = convexTest({ schema, modules });
  const user = async (email: string) => {
    const id = await t.run((ctx) => ctx.db.insert("users", { email }));
    return { id, as: t.withIdentity({ subject: `${id}|session` }) };
  };
  /** Lets the clock run to a moment, with everything due on the way. */
  const until = async (iso: string) => {
    for (let left = Date.parse(iso) - Date.now(); left > 0; left -= 60_000) { vi.advanceTimersByTime(Math.min(left, 60_000)); await t.finishInProgressScheduledFunctions(); }
  };
  return { t, user, until };
}

test("sent once a day at the chosen time, and not when the day is rated", async () => {
  const { user, until } = setup();
  const a = await user("a@x");
  await a.as.mutation(api.reminder.addDevice, device(1));
  await a.as.mutation(api.reminder.set, { on: true, time: "21:00", zone: ZONE });
  await until("2027-01-05T15:29:00Z");
  expect(sent.to).toHaveLength(0);
  await until("2027-01-05T15:32:00Z");
  expect(sent.to).toHaveLength(1);
  expect(JSON.parse(sent.to[0].body).url).toBe("/");
  // the next day is rated before the time comes
  await a.as.mutation(api.sync.apply, { ops: [{ id: "1", table: "days", key: "2027-01-06", patch: { rating: 7 }, at: Date.now() }] });
  await until("2027-01-06T15:40:00Z");
  expect(sent.to).toHaveLength(1);
  await until("2027-01-07T15:40:00Z");
  expect(sent.to).toHaveLength(2);
}, 30_000);

test("changing the time leaves one run waiting, and turning it off leaves none", async () => {
  const { t, user, until } = setup();
  const a = await user("a@x");
  await a.as.mutation(api.reminder.addDevice, device(1));
  await a.as.mutation(api.reminder.set, { on: true, time: "21:00", zone: ZONE });
  await a.as.mutation(api.reminder.set, { on: true, time: "20:00", zone: ZONE });
  await a.as.mutation(api.reminder.set, { on: true, time: "20:30", zone: ZONE });
  const waiting = () => t.run(async (ctx) => (await ctx.db.system.query("_scheduled_functions").collect()).filter((j) => j.state.kind === "pending").length);
  expect(await waiting()).toBe(1);
  await until("2027-01-05T16:00:00Z");
  expect(sent.to).toHaveLength(1);
  await a.as.mutation(api.reminder.set, { on: false, time: "20:30", zone: ZONE });
  expect(await waiting()).toBe(0);
}, 30_000);

test("a browser that is gone is forgotten; one that failed is tried again, up to twice", async () => {
  const { user, until } = setup();
  const a = await user("a@x");
  for (const n of [1, 2, 3]) await a.as.mutation(api.reminder.addDevice, device(n));
  sent.fail = { [device(1).endpoint]: 410, [device(2).endpoint]: 503 };
  await a.as.mutation(api.reminder.set, { on: true, time: "21:00", zone: ZONE });
  await until("2027-01-05T15:31:00Z");
  expect(sent.to.map((s) => s.endpoint)).toEqual([device(3).endpoint]);
  expect((await a.as.query(api.reminder.mine, {}))!.devices).toEqual([device(2).endpoint, device(3).endpoint]);
  sent.fail = {};
  await until("2027-01-05T15:40:00Z");
  expect(sent.to.map((s) => s.endpoint)).toEqual([device(3).endpoint, device(2).endpoint]);
}, 30_000);

test("a device belongs to who signed in on it last; nobody can touch another's; odd addresses are refused", async () => {
  const { t, user } = setup();
  const [a, b] = [await user("a@x"), await user("b@x")];
  await a.as.mutation(api.reminder.addDevice, device(1));
  await b.as.mutation(api.reminder.removeDevice, { endpoint: device(1).endpoint });
  expect((await a.as.query(api.reminder.mine, {}))!.devices).toHaveLength(1);
  await b.as.mutation(api.reminder.addDevice, device(1));
  expect((await a.as.query(api.reminder.mine, {}))!.devices).toHaveLength(0);
  for (const endpoint of ["http://fcm.googleapis.com/x", "https://example.com/x", "https://127.0.0.1/x", "https://fcm.googleapis.com.evil.test/x", "https://fcm.googleapis.com:8443/x", "nonsense"])
    await expect(a.as.mutation(api.reminder.addDevice, { ...device(1), endpoint })).rejects.toThrow(/cannot be used/);
  await expect(a.as.mutation(api.reminder.set, { on: true, time: "25:00", zone: ZONE })).rejects.toThrow();
  await expect(a.as.mutation(api.reminder.set, { on: true, time: "21:00", zone: "Mars/Base" })).rejects.toThrow();
  await expect(t.mutation(api.reminder.addDevice, device(2))).rejects.toThrow(/signed in/);
  expect(await t.query(api.reminder.mine, {})).toBeNull();
  for (let n = 10; n < 25; n++) await a.as.mutation(api.reminder.addDevice, device(n));
  expect((await a.as.query(api.reminder.mine, {}))!.devices).toHaveLength(10);
});

test("deleting the account ends the reminder", async () => {
  const { t, user, until } = setup();
  const a = await user("a@x");
  await a.as.mutation(api.reminder.addDevice, device(1));
  await a.as.mutation(api.reminder.set, { on: true, time: "21:00", zone: ZONE });
  await a.as.mutation(api.account.remove, { confirm: "DELETE" });
  await until("2027-01-05T15:40:00Z");
  expect(sent.to).toHaveLength(0);
  expect(await t.run(async (ctx) => [(await ctx.db.query("reminders").collect()).length, (await ctx.db.query("pushDevices").collect()).length])).toEqual([0, 0]);
  await t.mutation(internal.reminder.due, { userId: a.id });
}, 30_000);
