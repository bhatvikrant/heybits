/** How a day is counted. Nothing here is stored: it is all worked out from what was entered. */
import { DAY_START, addDays, daysBetween, timeOrder, weekday } from "./dates.ts";
import { tickKey, type Day, type Habit, type Patch, type Schedule, type Task, type Tick } from "./model.ts";

export type Ticks = ReadonlyMap<string, Tick>;

/** The schedule in force on a day; none before the habit began. */
export function scheduleOn(h: Pick<Habit, "schedules">, date: string): Schedule | undefined {
  let hit: Schedule | undefined;
  for (const s of h.schedules) if (s.from <= date) hit = s;
  return hit;
}
export const startOf = (h: Pick<Habit, "schedules">): string => h.schedules[0].from;
export const isScheduled = (h: Pick<Habit, "schedules">, date: string): boolean => scheduleOn(h, date)?.days.includes(weekday(date)) ?? false;
export const isStopped = (h: Pick<Habit, "schedules">, date: string): boolean => scheduleOn(h, date)?.days.length === 0;
export const stateOn = (h: Pick<Habit, "key">, date: string, ticks: Ticks): Tick["state"] => ticks.get(tickKey(h.key, date))?.state ?? "none";

const mondayOf = (date: string) => addDays(date, -weekday(date));
/** How many days a week, when the habit is a number of days rather than set ones. */
export const timesOn = (h: Pick<Habit, "schedules">, date: string): number | undefined => scheduleOn(h, date)?.times;

export type WeekCount = {
  /** Days done so far, and the number aimed for. */
  done: number; times: number;
  /** Skipped, for illness or travel: a mark on any of its days covers the week. */
  skipped: boolean;
  /** A week the habit began, changed or stopped in cannot fall short. */
  whole: boolean;
};
/** How a habit with a weekly number is doing in the week that starts on `monday`; null when it had none that week. */
export function weekCount(h: Pick<Habit, "key" | "schedules">, monday: string, ticks: Ticks): WeekCount | null {
  const c: WeekCount = { done: 0, times: 0, skipped: false, whole: true };
  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i);
    const times = timesOn(h, date);
    if (!times) { c.whole = false; continue; }
    c.times = times;
    const state = stateOn(h, date, ticks);
    if (state === "done") c.done++; else if (state === "skipped") c.skipped = true;
  }
  return c.times ? c : null;
}

/**
 * Whether a day counts against the habit when it is not done on it. A set day always does. With a weekly number,
 * only a day that had to be used does: too few are left after it. A week that falls two short has two such days.
 */
export function isDue(h: Pick<Habit, "key" | "schedules">, date: string, ticks: Ticks): boolean {
  if (!isScheduled(h, date)) return false;
  const times = timesOn(h, date);
  if (!times) return stateOn(h, date, ticks) !== "skipped";
  const day = weekday(date);
  let done = 0;
  for (let i = 0; i < day; i++) if (stateOn(h, addDays(date, i - day), ticks) === "done" && timesOn(h, addDays(date, i - day))) done++;
  if (times - done <= 6 - day) return false;
  const week = weekCount(h, mondayOf(date), ticks)!;
  return week.whole && !week.skipped;
}

/** A change to how often a habit is due applies from `date` on; days before it keep the schedule they had. */
export function reschedule(schedules: Schedule[], date: string, days: number[], times?: number | null): Schedule[] {
  const kept = schedules.filter((s) => s.from < date);
  const sorted = times ? [0, 1, 2, 3, 4, 5, 6] : [...days].sort((a, b) => a - b);
  const last = kept[kept.length - 1];
  // back to what was in force before today: today's change simply never happened
  if (last && last.times === (times || undefined) && last.days.length === sorted.length && last.days.every((d, i) => d === sorted[i])) return kept;
  return [...kept, { from: date, days: sorted, ...(times ? { times } : {}) }];
}

export type HabitItem = { habit: Habit; state: Tick["state"]; due: boolean; /** With a weekly number: its week so far. */ week?: WeekCount };
export type DayItems = {
  habits: HabitItem[];
  tasks: Task[];
  done: number;
  /** What counts: due and not skipped. */
  due: number;
  habitsDone: number; habitsDue: number; tasksDone: number;
};

/**
 * Everything on the list for a day, in order, and how much of it is done. Habits keep the order they were added in, so
 * each stays where the thumb expects it; tasks with a time come first. A habit with a weekly number is there every day,
 * and counts on the days it is done or has to be.
 */
export function dayItems(date: string, habits: Iterable<Habit>, ticks: Ticks, tasks: Iterable<Task>, dayStart = DAY_START): DayItems {
  const at = (t: Task) => (t.time ? timeOrder(t.time, dayStart) : Infinity);
  const hs = [...habits]
    // something ticked stays on its day even if the habit's days changed afterwards
    .filter((habit) => isScheduled(habit, date) || stateOn(habit, date, ticks) === "done")
    .sort((a, b) => a.order - b.order || a.key.localeCompare(b.key))
    .map((habit): HabitItem => {
      const state = stateOn(habit, date, ticks);
      const week = timesOn(habit, date) ? weekCount(habit, mondayOf(date), ticks)! : undefined;
      return { habit, due: state === "done" || isDue(habit, date, ticks), state: week && state !== "done" ? (week.skipped ? "skipped" : "none") : state, ...(week ? { week } : {}) };
    });
  const ts = [...tasks].filter((t) => t.date === date && !t.deleted).sort((a, b) => at(a) - at(b) || a.order - b.order || a.key.localeCompare(b.key));
  const habitsDue = hs.filter((h) => h.due).length;
  const habitsDone = hs.filter((h) => h.state === "done").length;
  const tasksDone = ts.filter((t) => t.done).length;
  return { habits: hs, tasks: ts, done: habitsDone + tasksDone, due: habitsDue + ts.length, habitsDone, habitsDue, tasksDone };
}

/** Runs of set days, or of weeks that reached their number. */
export type Unit = "day" | "week";
/** Streaks are shown from this many up. */
export const STREAK_SHOWN_FROM: Record<Unit, number> = { day: 3, week: 2 };
export const unitOf = (h: Pick<Habit, "schedules">): Unit => (h.schedules.filter((s) => s.days.length).at(-1)?.times ? "week" : "day");

/** The longest and the current run within some days. Runs count in what the habit counts in now, so changing that starts afresh. */
export function runs(h: Habit, dates: string[], ticks: Ticks, today: string): { current: number; longest: number } {
  let [run, longest] = [0, 0];
  if (unitOf(h) === "day") {
    for (const date of dates) {
      if (date > today || timesOn(h, date)) { if (date <= today) run = 0; continue; }
      const state = stateOn(h, date, ticks);
      if (state === "done") longest = Math.max(longest, ++run);
      else if (state === "none" && date !== today && isScheduled(h, date)) run = 0;
    }
  } else if (dates.length) {
    const last = dates[dates.length - 1];
    for (let monday = mondayOf(dates[0]); monday <= last; monday = addDays(monday, 7)) {
      const sunday = addDays(monday, 6);
      // a week belongs with the day it ends on; the one still running counts as soon as it is there
      if (sunday > last && last !== today) break;
      const w = weekCount(h, monday, ticks);
      if (!w) run = 0;
      else if (w.done >= w.times) longest = Math.max(longest, ++run);
      else if (w.whole && !w.skipped && sunday < today) run = 0;
    }
  }
  return { current: run, longest };
}

/**
 * Scheduled days done in a row, or weeks that reached their number. Skipped and unscheduled days neither add nor
 * break, and today, or this week, does not break one until it is over.
 */
export function streak(h: Habit, ticks: Ticks, today: string): { current: number; longest: number; unit: Unit } {
  const start = startOf(h);
  return { ...runs(h, Array.from({ length: Math.max(0, daysBetween(start, today) + 1) }, (_, i) => addDays(start, i)), ticks, today), unit: unitOf(h) };
}

/** Unfinished tasks are offered from this many days back, so nothing old piles up. */
export const CARRY_DAYS = 7;

/** Tasks left unfinished on a recent day and neither moved nor left. */
export const leftovers = (tasks: Iterable<Task>, today: string): Task[] =>
  [...tasks].filter((t) => !t.done && !t.deleted && !t.movedTo && !t.dismissed && t.date < today && t.date >= addDays(today, -CARRY_DAYS))
    .sort((a, b) => b.date.localeCompare(a.date) || a.order - b.order);

const root = (key: string) => key.split("~")[0];
/**
 * The copy of a moved task on its new day. The same move twice gives the same key, so it cannot double.
 * A copy that was itself given another day since keeps its key, and the next one steps past it.
 */
export function movedKey(t: Pick<Task, "key">, to: string, tasks: ReadonlyMap<string, Task>): string {
  let key = `${root(t.key)}~${to}`;
  for (let had = tasks.get(key); key === t.key || (had && !had.deleted && had.date !== to); had = tasks.get(key)) key += "~";
  return key;
}

/**
 * Giving a task that is still to come another day. It was never due, so unlike a move from today nothing
 * stays behind. Days it had been moved from follow it, and on the day it first came from it is that task again.
 */
export function replan(t: Task, to: string, order: number, tasks: ReadonlyMap<string, Task>): { key: string; patch: Patch<"tasks"> }[] {
  const from = [...tasks.values()].filter((o) => o.key !== t.key && !o.deleted && o.movedTo === t.date && root(o.key) === root(t.key));
  const home = from.find((o) => o.date === to);
  return [
    home ? { key: t.key, patch: { deleted: true } } : { key: t.key, patch: { date: to, order } },
    ...from.map((o) => (o === home ? { key: o.key, patch: { movedTo: null, title: t.title, time: t.time ?? null } } : { key: o.key, patch: { movedTo: to } })),
  ];
}

export const hasEntry = (d: Day | undefined): boolean => !!d && !!(d.mood || d.rating || d.note || d.photo || d.learnings?.length);
