import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * On every synced document: whose it is, the key the device gave it, when each field was last set
 * (shared/model.ts, applyPatch) and the change number it was written with (convex/sync.ts).
 */
const synced = { userId: v.id("users"), key: v.string(), stamps: v.record(v.string(), v.number()), rev: v.number() };

export default defineSchema({
  ...authTables,

  /** Anything that repeats. `schedules` is the history of which days it is due (0 is Monday); an empty list of days is a stopped habit. */
  habits: defineTable({
    ...synced,
    name: v.string(), icon: v.string(), order: v.number(),
    schedules: v.array(v.object({ from: v.string(), days: v.array(v.number()) })),
    cue: v.optional(v.string()), time: v.optional(v.string()),
  }).index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),

  /** One habit on one day. */
  ticks: defineTable({
    ...synced,
    habit: v.string(), date: v.string(),
    state: v.union(v.literal("done"), v.literal("skipped"), v.literal("none")),
  }).index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),

  /** A one-off for a day. */
  tasks: defineTable({
    ...synced,
    title: v.string(), date: v.string(), order: v.number(), done: v.boolean(), time: v.optional(v.string()),
    movedTo: v.optional(v.string()), dismissed: v.optional(v.boolean()), deleted: v.optional(v.boolean()),
  }).index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),

  /** What was written about a day; the key is its date. */
  days: defineTable({
    ...synced,
    mood: v.optional(v.union(v.literal("great"), v.literal("good"), v.literal("okay"), v.literal("low"), v.literal("bad"))),
    rating: v.optional(v.number()),
    learnings: v.optional(v.array(v.object({ text: v.string(), star: v.optional(v.boolean()) }))),
    note: v.optional(v.string()), noteStar: v.optional(v.boolean()),
    photo: v.optional(v.string()), photoStar: v.optional(v.boolean()),
  }).index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),

  /** One document per account. */
  settings: defineTable({
    ...synced,
    dayStart: v.optional(v.number()),
    theme: v.optional(v.union(v.literal("system"), v.literal("light"), v.literal("dark"))),
    onboarded: v.optional(v.boolean()),
    quoteKinds: v.optional(v.array(v.string())), quoteOwn: v.optional(v.string()),
  }).index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),

  /** Looking back on a week; the key is "w:" and its Monday. */
  reflections: defineTable({ ...synced, best: v.optional(v.string()), drained: v.optional(v.string()), next: v.optional(v.string()) })
    .index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),

  /** The quote for a day; the key is its date. Written only by convex/quotes.ts. */
  quotes: defineTable({ ...synced, text: v.string(), by: v.optional(v.string()), prefs: v.string(), used: v.number() })
    .index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),

  /** Behind the daily quote, one per account and never sent to a device: quotes waiting to be shown, the ones shown lately, and what has been asked of Claude. */
  quoteState: defineTable({
    userId: v.id("users"), prefs: v.string(),
    stock: v.array(v.object({ text: v.string(), by: v.optional(v.string()) })), recent: v.array(v.string()),
    /** Calls to Claude on `callDay` (UTC). */
    calls: v.number(), callDay: v.string(),
    busyUntil: v.number(), retryAt: v.number(),
  }).index("by_user", ["userId"]),

  /** Photo files. Only ever served to their owner, by convex/photos.ts. */
  photos: defineTable({ userId: v.id("users"), key: v.string(), storageId: v.id("_storage"), size: v.number() })
    .index("by_user_key", ["userId", "key"]).index("by_user", ["userId"]),

  /** The account's change number: one more for every batch of changes. */
  syncState: defineTable({ userId: v.id("users"), rev: v.number() }).index("by_user", ["userId"]),
});
