import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * On every synced document: whose it is, the key the device gave it, when each field was last set
 * (shared/model.ts, applyPatch) and the change number it was written with (convex/sync.ts).
 */
const synced = { userId: v.id("users"), key: v.string(), stamps: v.record(v.string(), v.number()), rev: v.number() };

const area = v.optional(v.union(v.literal("health"), v.literal("career"), v.literal("learning"), v.literal("relationships"), v.literal("personal"), v.literal("money"), v.literal("freedom"), v.literal("time")));
const ritual = v.optional(v.union(v.literal("morning"), v.literal("skin"), v.literal("hair"), v.literal("body"), v.literal("food"), v.literal("evening")));

export default defineSchema({
  ...authTables,

  /** Anything that repeats. `schedules` is the history of which days it is due (0 is Monday); an empty list of days is a stopped habit, and `times` is a number of days a week, whichever they are. */
  habits: defineTable({
    ...synced,
    name: v.string(), icon: v.string(), order: v.number(),
    schedules: v.array(v.object({ from: v.string(), days: v.array(v.number()), times: v.optional(v.number()) })),
    cue: v.optional(v.string()), time: v.optional(v.string()), area, mins: v.optional(v.number()), goal: v.optional(v.string()), ritual,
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
    title: v.string(), date: v.string(), order: v.number(), done: v.boolean(), time: v.optional(v.string()), mins: v.optional(v.number()), goal: v.optional(v.string()),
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
    energy: v.optional(v.union(v.literal("low"), v.literal("ok"), v.literal("great"))), light: v.optional(v.boolean()),
  }).index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),

  /** One document per account. */
  settings: defineTable({
    ...synced,
    dayStart: v.optional(v.number()),
    theme: v.optional(v.union(v.literal("system"), v.literal("light"), v.literal("dark"))),
    accent: v.optional(v.string()), tint: v.optional(v.string()), pattern: v.optional(v.string()), corners: v.optional(v.string()), trueBlack: v.optional(v.boolean()),
    onboarded: v.optional(v.boolean()),
    quoteKinds: v.optional(v.array(v.string())), quoteOwn: v.optional(v.string()),
    yearSeen: v.optional(v.number()),
    /** Targets of the food log, which is gone; kept so that settings saved with them stay valid. */
    kcal: v.optional(v.number()), protein: v.optional(v.number()), carbs: v.optional(v.number()), fat: v.optional(v.number()),
    // from the living room, which is gone: accounts that used it still have these, and the schema must allow what is stored
    pet: v.optional(v.string()), room: v.optional(v.array(v.string())), roomOff: v.optional(v.array(v.string())),
  }).index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),

  /** Looking back on a week (the key is "w:" and its Monday) or a month ("m:2027-01"). */
  reflections: defineTable({
    ...synced, best: v.optional(v.string()), drained: v.optional(v.string()), next: v.optional(v.string()),
    well: v.optional(v.string()), change: v.optional(v.string()), rating: v.optional(v.number()),
  })
    .index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),

  /** Something to reach, in steps. `done` is the day a step was ticked. */
  goals: defineTable({
    ...synced, name: v.string(), order: v.number(), area, month: v.optional(v.string()), deleted: v.optional(v.boolean()),
    why: v.optional(v.string()), unit: v.optional(v.string()), target: v.optional(v.number()), current: v.optional(v.number()), begun: v.optional(v.string()),
    milestones: v.array(v.object({ id: v.string(), text: v.string(), done: v.optional(v.string()) })),
  }).index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),

  /** No longer used (shared/model.ts, RETIRED): what accounts had in the food log, kept until the account is deleted. */
  foods: defineTable({
    ...synced, date: v.string(), meal: v.union(v.literal("breakfast"), v.literal("lunch"), v.literal("snack"), v.literal("dinner")), name: v.string(), order: v.number(),
    kcal: v.number(), protein: v.optional(v.number()), carbs: v.optional(v.number()), fat: v.optional(v.number()), deleted: v.optional(v.boolean()),
  }).index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),
  /** No longer used (shared/model.ts, RETIRED): what accounts had in it, kept until the account is deleted. */
  inbox: defineTable({ ...synced, title: v.string(), order: v.number(), mins: v.optional(v.number()), deleted: v.optional(v.boolean()) })
    .index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),
  /** The to-do list, which belongs to no day. */
  todos: defineTable({ ...synced, title: v.string(), order: v.number(), done: v.boolean(), missed: v.optional(v.boolean()), deleted: v.optional(v.boolean()) })
    .index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),
  /** Hours taken every week: work, classes, sleep. */
  commitments: defineTable({
    ...synced, title: v.string(), days: v.array(v.number()), start: v.string(), end: v.string(),
    kind: v.union(v.literal("work"), v.literal("study"), v.literal("sleep"), v.literal("other")), deleted: v.optional(v.boolean()),
  }).index("by_user_key", ["userId", "key"]).index("by_user_rev", ["userId", "rev"]),
  /** Finished focus sessions. */
  focus: defineTable({ ...synced, date: v.string(), mins: v.number(), what: v.optional(v.string()) })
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

  /** The evening reminder, one per account (convex/reminder.ts). `job` is the next time it is due. */
  reminders: defineTable({ userId: v.id("users"), on: v.boolean(), time: v.string(), zone: v.string(), job: v.optional(v.id("_scheduled_functions")) })
    .index("by_user", ["userId"]),
  /** The browsers it is sent to, at the address each one's maker gave it. */
  pushDevices: defineTable({ userId: v.id("users"), endpoint: v.string(), p256dh: v.string(), auth: v.string() })
    .index("by_user", ["userId"]).index("by_endpoint", ["endpoint"]),

  /** Photo files. Only ever served to their owner, by convex/photos.ts. */
  photos: defineTable({ userId: v.id("users"), key: v.string(), storageId: v.id("_storage"), size: v.number() })
    .index("by_user_key", ["userId", "key"]).index("by_user", ["userId"]),

  /** The account's change number: one more for every batch of changes. */
  syncState: defineTable({ userId: v.id("users"), rev: v.number() }).index("by_user", ["userId"]),
});
