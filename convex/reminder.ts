/**
 * The evening reminder: one notification a day at the time the person chose, not sent if the day is
 * already rated. Each account has at most one run waiting (`job`), and every run books the next.
 */
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { env, internalMutation, internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { currentUser, requireUserId } from "./lib/access";
import { isTime } from "../shared/dates";
import { SETTINGS_KEY } from "../shared/model";
import { dayIn, isPushAddress, isZone, nextTime } from "../shared/remind";

/** A person's phones and computers; the one added longest ago makes way. */
export const MAX_DEVICES = 10;

const reminderOf = (ctx: QueryCtx | MutationCtx, userId: Id<"users">) => ctx.db.query("reminders").withIndex("by_user", (q) => q.eq("userId", userId)).unique();
const devicesOf = (ctx: QueryCtx | MutationCtx, userId: Id<"users">) => ctx.db.query("pushDevices").withIndex("by_user", (q) => q.eq("userId", userId)).take(MAX_DEVICES + 1);

/** The reminder, the devices it goes to, and the key a browser needs to agree to it. `key` is null where notifications are not set up. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await currentUser(ctx);
    if (!user) return null;
    const r = await reminderOf(ctx, user._id);
    const key = env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY ? env.VAPID_PUBLIC_KEY : null;
    return { key, on: r?.on ?? false, time: r?.time ?? null, zone: r?.zone ?? null, devices: (await devicesOf(ctx, user._id)).map((d) => d.endpoint) };
  },
});

async function book(ctx: MutationCtx, r: Pick<Doc<"reminders">, "_id" | "userId" | "on" | "time" | "zone">) {
  const job = r.on ? await ctx.scheduler.runAt(nextTime(Date.now(), r.time, r.zone), internal.reminder.due, { userId: r.userId }) : undefined;
  await ctx.db.patch("reminders", r._id, { job });
}

export const set = mutation({
  args: { on: v.boolean(), time: v.string(), zone: v.string() },
  handler: async (ctx, { on, time, zone }) => {
    const userId = await requireUserId(ctx);
    if (!isTime(time) || !isZone(zone)) throw new ConvexError("That time cannot be used");
    const before = await reminderOf(ctx, userId);
    if (before && before.on === on && before.time === time && before.zone === zone) return null;
    if (before?.job) await ctx.scheduler.cancel(before.job);
    const _id = before?._id ?? (await ctx.db.insert("reminders", { userId, on, time, zone }));
    if (before) await ctx.db.patch("reminders", _id, { on, time, zone });
    await book(ctx, { _id, userId, on, time, zone });
    return null;
  },
});

export const addDevice = mutation({
  args: { endpoint: v.string(), p256dh: v.string(), auth: v.string() },
  handler: async (ctx, d) => {
    const userId = await requireUserId(ctx);
    if (!isPushAddress(d.endpoint) || !/^[\w-]{80,100}=*$/.test(d.p256dh) || !/^[\w-]{20,30}=*$/.test(d.auth)) throw new ConvexError("This browser’s notifications cannot be used");
    // one browser, one account: whoever signed in last
    const had = await ctx.db.query("pushDevices").withIndex("by_endpoint", (q) => q.eq("endpoint", d.endpoint)).unique();
    if (had) { await ctx.db.replace("pushDevices", had._id, { ...d, userId }); return null; }
    await ctx.db.insert("pushDevices", { ...d, userId });
    const all = await devicesOf(ctx, userId);
    if (all.length > MAX_DEVICES) await ctx.db.delete("pushDevices", all[0]._id);
    return null;
  },
});

export const removeDevice = mutation({
  args: { endpoint: v.string() },
  handler: async (ctx, { endpoint }) => {
    const userId = await requireUserId(ctx);
    const d = await ctx.db.query("pushDevices").withIndex("by_endpoint", (q) => q.eq("endpoint", endpoint)).unique();
    if (d?.userId === userId) await ctx.db.delete("pushDevices", d._id);
    return null;
  },
});

/** It is time: send it unless the day is rated, and book tomorrow's. */
export const due = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const r = await reminderOf(ctx, userId);
    if (!r?.on || !(await ctx.db.get("users", userId))) return null;
    await book(ctx, r);
    const settings = await ctx.db.query("settings").withIndex("by_user_key", (q) => q.eq("userId", userId).eq("key", SETTINGS_KEY)).unique();
    const today = dayIn(r.zone, Date.now(), settings?.dayStart);
    const day = await ctx.db.query("days").withIndex("by_user_key", (q) => q.eq("userId", userId).eq("key", today)).unique();
    if (day?.rating) return null;
    const devices = await devicesOf(ctx, userId);
    if (devices.length) await ctx.scheduler.runAfter(0, internal.push.send, { devices: devices.map((d) => d._id), attempt: 0 });
    return null;
  },
});

export const addresses = internalQuery({
  args: { devices: v.array(v.id("pushDevices")) },
  handler: async (ctx, { devices }) => (await Promise.all(devices.map((id) => ctx.db.get("pushDevices", id)))).filter((d) => d !== null),
});

/** The browser took its permission back, or is gone. */
export const drop = internalMutation({
  args: { devices: v.array(v.id("pushDevices")) },
  handler: async (ctx, { devices }) => {
    for (const id of devices) if (await ctx.db.get("pushDevices", id)) await ctx.db.delete("pushDevices", id);
    return null;
  },
});
