/**
 * What HeyBits stores, and the one way anything changes: a patch to a document. The same code runs on
 * the device (the moment you tap) and on the server (when the change arrives), so both always agree.
 *
 * Every document has a key the device makes itself, so nothing waits for the server to hand out an id.
 * Each field remembers when it was last set (`stamps`), and the later one wins: a phone that was
 * offline all day cannot undo something changed on the laptop since.
 */
import { isDate, isTime, weekday } from "./dates.ts";

export const TABLES = ["habits", "ticks", "tasks", "days", "settings", "reflections", "quotes", "goals", "foods", "inbox", "commitments", "focus", "todos"] as const;
export type Table = (typeof TABLES)[number];

export const MOODS = ["great", "good", "okay", "low", "bad"] as const;
export type Mood = (typeof MOODS)[number];
export const MAX_LEARNINGS = 3;

export const AREAS = ["health", "career", "learning", "relationships", "personal"] as const;
/** Which part of life something is for. Never needed. */
export type Area = (typeof AREAS)[number];

export const QUOTE_KINDS = ["motivating", "calm", "funny", "stoic", "discipline", "gratitude", "creativity"] as const;
export type QuoteKind = (typeof QUOTE_KINDS)[number];
export const MAX_QUOTE_OWN = 80;

/** What the Style page offers; the first of each is the usual look (src/lib/theme.ts). */
export const ACCENTS = ["ink", "coral", "amber", "mint", "sky", "iris"] as const;
export const TINTS = ["cream", "butter", "plain", "sage", "mist", "rose"] as const;
export const PATTERNS = ["none", "dots", "grid", "ruled", "hatch", "hatchrev", "grain", "waves", "plus", "glow"] as const;
export const CORNERS = ["soft", "sharp", "round"] as const;
export const ENERGIES = ["low", "ok", "great"] as const;
export type Energy = (typeof ENERGIES)[number];
export const MEALS = ["breakfast", "lunch", "snack", "dinner"] as const;
export type Meal = (typeof MEALS)[number];
/** What a fixed commitment is; it decides where its hours go in the week's balance. */
export const KINDS = ["work", "study", "sleep", "other"] as const;
export type Kind = (typeof KINDS)[number];
export type Accent = (typeof ACCENTS)[number];
export type Tint = (typeof TINTS)[number];
export type Pattern = (typeof PATTERNS)[number];
export type Corner = (typeof CORNERS)[number];

type Base = { key: string; stamps: Record<string, number>; rev?: number };
/**
 * Which weekdays a habit is due, from a day on. An empty list means stopped. With `times` it is instead a number
 * of days a week, whichever they are; `days` then has all seven, which a version from before `times` reads as every day.
 */
export type Schedule = { from: string; days: number[]; times?: number };
/** Seven times a week is every day. */
export const MAX_TIMES = 6;
export type Habit = Base & {
  name: string; icon: string; schedules: Schedule[]; order: number;
  /** What it follows, in the person's words: "After dinner". Doing it at the same moment each time is what makes it a habit. */
  cue?: string;
  /** "19:30", on the days it is due. */
  time?: string;
  /** Covers its past days too. */
  area?: Area;
  /** How long it takes. */
  mins?: number;
  /** The goal it is for. */
  goal?: string;
};
export const MAX_CUE = 80;
export type Tick = Base & { habit: string; date: string; state: "done" | "skipped" | "none" };
export type Task = Base & {
  title: string; date: string; order: number; done: boolean;
  /** "19:30"; none means any time that day. */
  time?: string;
  mins?: number;
  goal?: string;
  /** The day it was moved to; a copy is due there. It stays here as not done. */
  movedTo?: string;
  /** "Leave it" was chosen: not offered again. */
  dismissed?: boolean;
  deleted?: boolean;
};
export type Learning = { text: string; star?: boolean };
export type Day = Base & {
  mood?: Mood; rating?: number; learnings?: Learning[]; note?: string; noteStar?: boolean;
  /** The photo's own key (convex/photos.ts). */
  photo?: string; photoStar?: boolean;
  energy?: Energy;
  /** A lighter day was chosen: habits are shown at their short length. */
  light?: boolean;
};
export type Settings = Base & { dayStart?: number; theme?: "system" | "light" | "dark"; onboarded?: boolean;
  accent?: Accent; tint?: Tint; pattern?: Pattern; corners?: Corner; trueBlack?: boolean;
  /** What the daily quote should be like: any of the kinds, and the person's own words. */
  quoteKinds?: QuoteKind[]; quoteOwn?: string;
  /** The last finished year in review that was opened, so Today stops offering it. */
  yearSeen?: number;
  /** What to eat in a day, for the food log. */
  kcal?: number; protein?: number; carbs?: number; fat?: number;
  /** The companion's name, what its room has, and which of that is put away. */
  pet?: string; room?: string[]; roomOff?: string[];
};
/** Something eaten, or planned for a day to come. Grams are optional. */
export type Food = Base & { date: string; meal: Meal; name: string; kcal: number; protein?: number; carbs?: number; fat?: number; order: number; deleted?: boolean };
/** Written down to be planned later. */
export type InboxItem = Base & { title: string; order: number; mins?: number; deleted?: boolean };
/** On the to-do list, which belongs to no day: it stays until it is ticked off or deleted. */
export type Todo = Base & { title: string; order: number; done: boolean; deleted?: boolean };
/** Hours that are taken every week. One that ends before it starts runs past midnight. */
export type Commitment = Base & { title: string; days: number[]; start: string; end: string; kind: Kind; deleted?: boolean };
/** A finished focus session. */
export type Focus = Base & { date: string; mins: number; what?: string };
/** Looking back; every answer is optional. A week (weekKey) has the first three, a month (monthKey) the rest. */
export type Reflection = Base & { best?: string; drained?: string; next?: string; well?: string; change?: string; rating?: number };
/** `done` is the day it was ticked. */
export type Milestone = { id: string; text: string; done?: string };
export const MAX_MILESTONES = 20;
/** `month` is when it is meant to be finished, "2027-06". */
export type Goal = Base & { name: string; milestones: Milestone[]; order: number; area?: Area; month?: string; deleted?: boolean;
  /** In the person's words. */
  why?: string;
  /** Progress as a number, "4.1 of 10 km"; without a target it is the steps that count. */
  unit?: string; target?: number; current?: number;
  begun?: string };
/** The quote for a day; the key is its date. Written only by the server (convex/quotes.ts). `by` is there only on one from the checked list. */
export type Quote = Base & { text: string; by?: string; /** What it was chosen for (prefsKey). */ prefs: string; /** New ones asked for that day. */ used: number };

export type DocOf = { habits: Habit; ticks: Tick; tasks: Task; days: Day; settings: Settings; reflections: Reflection; quotes: Quote; goals: Goal; foods: Food; inbox: InboxItem; commitments: Commitment; focus: Focus; todos: Todo };
export type AnyDoc = DocOf[Table];
/** Fields to set; null takes a field away. */
export type Patch<T extends Table = Table> = { [K in Exclude<keyof DocOf[T], keyof Base>]?: DocOf[T][K] | null };
export type Op = { id: string; table: Table; key: string; patch: Record<string, unknown>; at: number };
export const op = <T extends Table>(table: T, key: string, patch: Patch<T>): Pick<Op, "table" | "key" | "patch"> => ({ table, key, patch: patch as Record<string, unknown> });

export const tickKey = (habit: string, date: string) => `${habit}:${date}`;
export const SETTINGS_KEY = "settings";
/** `monday` is the day the week starts on. */
export const weekKey = (monday: string) => `w:${monday}`;
const isWeekKey = (k: string) => k.startsWith("w:") && isDate(k.slice(2)) && weekday(k.slice(2)) === 0;

/** `month` is "2027-01". */
export const monthKey = (month: string) => `m:${month}`;
const isMonth = (v: unknown): v is string => typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
const isMonthKey = (k: string) => k.startsWith("m:") && isMonth(k.slice(2));

/* ---- what each field may hold ---- */
type Check = (v: unknown) => boolean;
const text = (max: number, min = 1): Check => (v) => typeof v === "string" && v.length <= max && v.trim().length >= min;
const bool: Check = (v) => typeof v === "boolean";
const int = (min: number, max: number): Check => (v) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const num: Check = (v) => typeof v === "number" && Number.isFinite(v);
const oneOf = (...xs: string[]): Check => (v) => typeof v === "string" && xs.includes(v);
const onlyKeys = (o: object, keys: string[]) => Object.keys(o).every((k) => keys.includes(k));
export const isKey: Check = (v) => typeof v === "string" && /^[\w:~-]{1,80}$/.test(v);
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const schedules: Check = (v) =>
  Array.isArray(v) && v.length >= 1 && v.length <= 500 &&
  v.every((s, i) => isObject(s) && onlyKeys(s, ["from", "days", "times"]) && isDate(s.from) && Array.isArray(s.days) && s.days.length <= 7 &&
    s.days.every(int(0, 6)) && new Set(s.days).size === s.days.length && (s.times === undefined || (int(1, MAX_TIMES)(s.times) && s.days.length === 7)) && (i === 0 || (v[i - 1] as Schedule).from < (s.from as string)));
const learnings: Check = (v) =>
  Array.isArray(v) && v.length <= MAX_LEARNINGS && v.every((l) => isObject(l) && onlyKeys(l, ["text", "star"]) && text(500)(l.text) && (l.star === undefined || bool(l.star)));

const kinds: Check = (v) => Array.isArray(v) && v.length <= QUOTE_KINDS.length && v.every(oneOf(...QUOTE_KINDS)) && new Set(v).size === v.length;

const milestones: Check = (v) =>
  Array.isArray(v) && v.length <= MAX_MILESTONES && v.every((m) => isObject(m) && onlyKeys(m, ["id", "text", "done"]) && isKey(m.id) && text(120)(m.text) && (m.done === undefined || isDate(m.done))) &&
  new Set(v.map((m) => m.id)).size === v.length;

const amount: Check = (v) => num(v) && (v as number) >= 0 && (v as number) <= 1_000_000;
const opt0 = (check: Check) => ({ check });
const mins = opt0(int(5, 600));
const weekdays: Check = (v) => Array.isArray(v) && v.length >= 1 && v.length <= 7 && v.every(int(0, 6)) && new Set(v).size === v.length;
const names: Check = (v) => Array.isArray(v) && v.length <= 60 && v.every(isKey) && new Set(v).size === v.length;
const grams = opt0(int(0, 2000));

type Fields = Record<string, { check: Check; required?: boolean }>;
const req = (check: Check) => ({ check, required: true });
const opt = (check: Check) => ({ check });
const FIELDS: Record<Table, Fields> = {
  habits: { name: req(text(80)), icon: req(text(30)), schedules: req(schedules), order: req(num), cue: opt(text(MAX_CUE)), time: opt(isTime), area: opt(oneOf(...AREAS)), mins, goal: opt(isKey) },
  ticks: { habit: req(isKey), date: req(isDate), state: req(oneOf("done", "skipped", "none")) },
  tasks: { title: req(text(200)), date: req(isDate), order: req(num), done: req(bool), time: opt(isTime), mins, goal: opt(isKey), movedTo: opt(isDate), dismissed: opt(bool), deleted: opt(bool) },
  days: { mood: opt(oneOf(...MOODS)), rating: opt(int(1, 10)), learnings: opt(learnings), note: opt(text(10_000)), noteStar: opt(bool), photo: opt(isKey), photoStar: opt(bool), energy: opt(oneOf(...ENERGIES)), light: opt(bool) },
  settings: { dayStart: opt(int(0, 6)), theme: opt(oneOf("system", "light", "dark")), accent: opt(oneOf(...ACCENTS)), tint: opt(oneOf(...TINTS)), pattern: opt(oneOf(...PATTERNS)), corners: opt(oneOf(...CORNERS)), trueBlack: opt(bool), onboarded: opt(bool), quoteKinds: opt(kinds), quoteOwn: opt(text(MAX_QUOTE_OWN)), yearSeen: opt(int(2000, 9999)),
    kcal: opt(int(500, 10_000)), protein: grams, carbs: grams, fat: grams, pet: opt(text(20)), room: opt(names), roomOff: opt(names) },
  reflections: { best: opt(text(2000)), drained: opt(text(2000)), next: opt(text(500)), well: opt(text(2000)), change: opt(text(2000)), rating: opt(int(1, 10)) },
  quotes: {},
  goals: { name: req(text(80)), milestones: req(milestones), order: req(num), area: opt(oneOf(...AREAS)), month: opt(isMonth), deleted: opt(bool), why: opt(text(200)), unit: opt(text(20)), target: opt((v) => amount(v) && (v as number) > 0), current: opt(amount), begun: opt(isDate) },
  foods: { date: req(isDate), meal: req(oneOf(...MEALS)), name: req(text(80)), kcal: req(int(0, 10_000)), protein: grams, carbs: grams, fat: grams, order: req(num), deleted: opt(bool) },
  inbox: { title: req(text(200)), order: req(num), mins, deleted: opt(bool) },
  commitments: { title: req(text(60)), days: req(weekdays), start: req(isTime), end: req(isTime), kind: req(oneOf(...KINDS)), deleted: opt(bool) },
  focus: { date: req(isDate), mins: req(int(1, 600)), what: opt(text(200)) },
  todos: { title: req(text(200)), order: req(num), done: req(bool), deleted: opt(bool) },
};

/** Why a change cannot be made, or null. */
export function problem(o: Pick<Op, "table" | "key" | "patch">, existing: AnyDoc | undefined): string | null {
  const fields = Object.hasOwn(FIELDS, o.table) ? FIELDS[o.table] : undefined;
  // a quote comes from the server; nobody can write their own under someone's name
  if (!fields || o.table === "quotes") return "Unknown kind of change";
  if (!isKey(o.key) || (o.table === "days" && !isDate(o.key)) || (o.table === "settings" && o.key !== SETTINGS_KEY) || (o.table === "reflections" && !isWeekKey(o.key) && !isMonthKey(o.key))) return "Unknown item";
  if (!isObject(o.patch)) return "Nothing to change";
  for (const [k, v] of Object.entries(o.patch)) {
    const f = Object.hasOwn(fields, k) ? fields[k] : undefined;
    if (!f) return `Unknown field ${k}`;
    if (v === null ? f.required : !f.check(v)) return `That ${k} cannot be saved`;
  }
  if (!existing && Object.entries(fields).some(([k, f]) => f.required && o.patch[k] === undefined)) return "That item no longer exists";
  if (o.table === "ticks") {
    const t = { ...existing, ...o.patch } as Tick;
    if (o.key !== tickKey(t.habit, t.date)) return "Unknown item";
  }
  return null;
}

/** The document after a change. Returns the same object when every field in it was set later than this. */
export function applyPatch(existing: AnyDoc | undefined, o: Pick<Op, "key" | "patch" | "at">): AnyDoc {
  const next: Record<string, unknown> = { ...existing, key: o.key };
  const stamps = { ...existing?.stamps };
  let changed = !existing;
  for (const [k, v] of Object.entries(o.patch)) {
    if ((stamps[k] ?? 0) > o.at) continue;
    stamps[k] = o.at;
    if (v === null) delete next[k];
    else next[k] = v;
    changed = true;
  }
  if (!changed) return existing!;
  next.stamps = stamps;
  return next as AnyDoc;
}
