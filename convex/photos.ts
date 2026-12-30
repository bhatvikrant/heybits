/**
 * Photos. Every one goes in and out through here with the owner's token (convex/http.ts), so there is
 * no link to a photo that works for anyone else. The device shrinks each photo before sending it
 * (src/lib/image.ts); anything larger, or not an image, is refused before it is stored.
 */
import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { httpAction, internalMutation, internalQuery } from "./_generated/server";
import { isDate } from "../shared/dates";
import { isKey } from "../shared/model";
import { PHOTO_MAX_BYTES, PHOTO_TYPES } from "../shared/photo";

/** More new photos than this in a day is not a diary. */
export const PHOTOS_PER_DAY = 60;

// The token is what guards a photo, and it is never sent by the browser on its own, so any page may ask.
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Max-Age": "86400" };
const say = (status: number, text: string) => new Response(text, { status, headers: cors });
export const preflight = httpAction(async () => new Response(null, { status: 204, headers: cors }));

export const upload = httpAction(async (ctx, req) => {
  const userId = await getAuthUserId(ctx);
  if (!userId) return say(401, "You need to be signed in");
  const key = new URL(req.url).searchParams.get("key");
  if (!isKey(key)) return say(400, "Which photo?");
  const type = req.headers.get("Content-Type") ?? "";
  if (!PHOTO_TYPES.includes(type)) return say(415, "Not a photo");
  if (Number(req.headers.get("Content-Length") ?? 0) > PHOTO_MAX_BYTES) return say(413, "That photo is too large");
  const bytes = await req.arrayBuffer();
  if (!bytes.byteLength || bytes.byteLength > PHOTO_MAX_BYTES) return say(413, "That photo is too large");
  const storageId = await ctx.storage.store(new Blob([bytes], { type }));
  const saved: "ok" | "gone" | "many" = await ctx.runMutation(internal.photos.record, { userId, key: key!, storageId, size: bytes.byteLength });
  return saved === "ok" ? say(200, "ok") : saved === "many" ? say(429, "Too many photos today") : say(401, "You need to be signed in");
});

export const download = httpAction(async (ctx, req) => {
  const userId = await getAuthUserId(ctx);
  if (!userId) return say(401, "You need to be signed in");
  const key = new URL(req.url).searchParams.get("key");
  if (!isKey(key)) return say(400, "Which photo?");
  const storageId: Id<"_storage"> | null = await ctx.runQuery(internal.photos.find, { userId, key: key! });
  const blob = storageId && (await ctx.storage.get(storageId));
  if (!blob) return say(404, "No such photo");
  return new Response(blob, { headers: { ...cors, "Content-Type": blob.type, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" } });
});

export const find = internalQuery({
  args: { userId: v.id("users"), key: v.string() },
  handler: async (ctx, { userId, key }): Promise<Id<"_storage"> | null> => {
    if (!(await ctx.db.get("users", userId))) return null;
    return (await ctx.db.query("photos").withIndex("by_user_key", (q) => q.eq("userId", userId).eq("key", key)).unique())?.storageId ?? null;
  },
});

/** Notes whose file it is. The same photo sent twice (the first answer was lost) keeps the first. */
export const record = internalMutation({
  args: { userId: v.id("users"), key: v.string(), storageId: v.id("_storage"), size: v.number() },
  handler: async (ctx, { userId, key, storageId, size }): Promise<"ok" | "gone" | "many"> => {
    const refuse = async <T,>(why: T) => { await ctx.storage.delete(storageId); return why; };
    if (!(await ctx.db.get("users", userId))) return refuse("gone" as const);
    if (await ctx.db.query("photos").withIndex("by_user_key", (q) => q.eq("userId", userId).eq("key", key)).unique()) return refuse("ok" as const);
    const since = Date.now() - 24 * 3600_000;
    const recent = await ctx.db.query("photos").withIndex("by_user", (q) => q.eq("userId", userId).gt("_creationTime", since)).take(PHOTOS_PER_DAY);
    if (recent.length >= PHOTOS_PER_DAY) return refuse("many" as const);
    await ctx.db.insert("photos", { userId, key, storageId, size });
    return "ok";
  },
});

/** Deletes a photo its day no longer shows. */
export const dropUnused = internalMutation({
  args: { userId: v.id("users"), key: v.string(), date: v.string() },
  handler: async (ctx, { userId, key, date }) => {
    if (!isDate(date)) return null;
    const day = await ctx.db.query("days").withIndex("by_user_key", (q) => q.eq("userId", userId).eq("key", date)).unique();
    if (day?.photo === key) return null;
    const photo = await ctx.db.query("photos").withIndex("by_user_key", (q) => q.eq("userId", userId).eq("key", key)).unique();
    if (!photo) return null;
    await ctx.storage.delete(photo.storageId);
    await ctx.db.delete("photos", photo._id);
    return null;
  },
});
