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

/** A change to a habit's days applies from `date` on; days before it keep the schedule they had. */
export function reschedule(schedules: Schedule[], date: string, days: number[]): Schedule[] {
  const kept = schedules.filter((s) => s.from < date);
  const sorted = [...days].sort((a, b) => a - b);
  const last = kept[kept.length - 1];
  // back to what was in force before today: today's change simply never happened
  if (last && last.days.length === sorted.length && last.days.every((d, i) => d === sorted[i])) return kept;
  return [...kept, { from: date, days: sorted }];
}

export type DayItems = {
  habits: { habit: Habit; state: Tick["state"] }[];
  tasks: Task[];
  done: number;
  /** What counts: due and not skipped. */
  due: number;
  habitsDone: number; habitsDue: number; tasksDone: number;
};

/** Everything on the list for a day, in order, and how much of it is done. Habits keep the order they were added in, so each stays where the thumb expects it; tasks with a time come first. */
export function dayItems(date: string, habits: Iterable<Habit>, ticks: Ticks, tasks: Iterable<Task>, dayStart = DAY_START): DayItems {
  const at = (t: Task) => (t.time ? timeOrder(t.time, dayStart) : Infinity);
  const hs = [...habits]
    .map((habit) => ({ habit, state: stateOn(habit, date, ticks) }))
    // something ticked stays on its day even if the habit's days changed afterwards
    .filter(({ habit, state }) => isScheduled(habit, date) || state === "done")
    .sort((a, b) => a.habit.order - b.habit.order || a.habit.key.localeCompare(b.habit.key));
  const ts = [...tasks].filter((t) => t.date === date && !t.deleted).sort((a, b) => at(a) - at(b) || a.order - b.order || a.key.localeCompare(b.key));
  const habitsDue = hs.filter((h) => h.state !== "skipped").length;
  const habitsDone = hs.filter((h) => h.state === "done").length;
  const tasksDone = ts.filter((t) => t.done).length;
  return { habits: hs, tasks: ts, done: habitsDone + tasksDone, due: habitsDue + ts.length, habitsDone, habitsDue, tasksDone };
}

/** Streaks are shown from this many days up. */
export const STREAK_SHOWN_FROM = 3;

/**
 * Scheduled days done in a row. Skipped and unscheduled days neither add nor break, and today does not
 * break one until it is over.
 */
export function streak(h: Habit, ticks: Ticks, today: string): { current: number; longest: number } {
  let run = 0;
  let longest = 0;
  const start = startOf(h);
  for (let date = start, left = daysBetween(start, today); left >= 0; left--, date = addDays(date, 1)) {
    const state = stateOn(h, date, ticks);
    if (state === "done") longest = Math.max(longest, ++run);
    else if (state === "none" && date !== today && isScheduled(h, date)) run = 0;
  }
  return { current: run, longest };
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
