/** Looking back on a week. Like the day's numbers (rules.ts), nothing here is stored. */
import { addDays, daysBetween, weekday } from "./dates.ts";
import type { Day, Habit, Mood, Reflection, Task } from "./model.ts";
import { dayItems, isScheduled, startOf, stateOn, weekCount, type Ticks, type WeekCount } from "./rules.ts";

export type WeekData = { habits: ReadonlyMap<string, Habit>; ticks: Ticks; tasks: ReadonlyMap<string, Task>; days: ReadonlyMap<string, Day> };

/** Weeks run Monday to Sunday. */
export const mondayOf = (date: string): string => addDays(date, -weekday(date));
export const weekDates = (monday: string): string[] => Array.from({ length: 7 }, (_, i) => addDays(monday, i));

export type Totals = {
  tasksDone: number; tasksDue: number; habitsDone: number; habitsDue: number;
  /** The average over the days that were rated; null when none was. */
  rating: number | null;
  /** Something was recorded. */
  any: boolean;
};

/** A run of days added up. */
export function totals(dates: string[], d: WeekData): Totals {
  const [from, to] = [dates[0] ?? "", dates[dates.length - 1] ?? ""];
  const tasks = [...d.tasks.values()].filter((t) => t.date >= from && t.date <= to);
  const t: Totals = { tasksDone: 0, tasksDue: 0, habitsDone: 0, habitsDue: 0, rating: null, any: false };
  const ratings: number[] = [];
  for (const date of dates) {
    const s = dayItems(date, d.habits.values(), d.ticks, tasks);
    t.tasksDone += s.tasksDone; t.tasksDue += s.tasks.length; t.habitsDone += s.habitsDone; t.habitsDue += s.habitsDue;
    const day = d.days.get(date);
    if (day?.rating) ratings.push(day.rating);
    if (s.done || day?.rating || day?.mood || day?.note || day?.photo || day?.learnings?.length) t.any = true;
  }
  if (ratings.length) t.rating = ratings.reduce((a, b) => a + b, 0) / ratings.length;
  return t;
}

/** `open`: still to come, or today and not done yet. `off`: not due that day. */
export type Cell = "done" | "missed" | "skipped" | "open" | "off";
export type HabitWeek = { habit: Habit; cells: Cell[]; done: number; due: number; /** With a weekly number, which is then what is due. */ week?: WeekCount };

export function habitWeek(monday: string, today: string, d: Pick<WeekData, "habits" | "ticks">): HabitWeek[] {
  const dates = weekDates(monday);
  return [...d.habits.values()]
    .sort((a, b) => a.order - b.order || a.key.localeCompare(b.key))
    .map((habit): HabitWeek => {
      const week = weekCount(habit, monday, d.ticks);
      if (week) return { habit, cells: dates.map((date): Cell => (stateOn(habit, date, d.ticks) === "done" ? "done" : "off")), done: week.done, due: week.times, week };
      const cells = dates.map((date): Cell => {
        const state = stateOn(habit, date, d.ticks);
        if (state === "done") return "done";
        if (date < startOf(habit) || !isScheduled(habit, date)) return "off";
        if (state === "skipped") return "skipped";
        return date >= today ? "open" : "missed";
      });
      const done = cells.filter((c) => c === "done").length;
      return { habit, cells, done, due: done + cells.filter((c, i) => c === "missed" || (c === "open" && dates[i] === today)).length };
    })
    .filter((h) => h.week || h.cells.some((c) => c !== "off"));
}

export type WeekDay = { date: string; rating?: number; mood?: Mood; future: boolean };
export type Week = {
  /** The days so far. */
  now: Totals;
  /** The week before, up to the same weekday, so half a week is never set against a whole one. Null when nothing was recorded in it. */
  before: Totals | null;
  days: WeekDay[];
  habits: HabitWeek[];
  /** The highest rated; the later one of equals. Only worth naming from two rated days up. */
  best: { date: string; rating: number } | null;
  photos: { date: string; key: string; star: boolean }[];
  learnings: { date: string; text: string; star: boolean }[];
};

export function weekOf(monday: string, today: string, d: WeekData): Week {
  const dates = weekDates(monday);
  const past = dates.filter((x) => x <= today);
  const before = totals(past.map((x) => addDays(x, -7)), d);
  const rated = past.flatMap((date) => { const rating = d.days.get(date)?.rating; return rating ? [{ date, rating }] : []; });
  return {
    now: totals(past, d),
    before: before.any ? before : null,
    days: dates.map((date) => ({ date, rating: d.days.get(date)?.rating, mood: d.days.get(date)?.mood, future: date > today })),
    habits: habitWeek(monday, today, d),
    best: rated.length > 1 ? rated.reduce((a, b) => (b.rating >= a.rating ? b : a)) : null,
    photos: past.flatMap((date) => { const x = d.days.get(date); return x?.photo ? [{ date, key: x.photo, star: !!x.photoStar }] : []; }),
    learnings: past.flatMap((date) => (d.days.get(date)?.learnings ?? []).map((l) => ({ date, text: l.text, star: !!l.star }))),
  };
}

export const hasReflection = (r: Reflection | undefined): boolean => !!(r?.best || r?.drained || r?.next);

/** Sunday from five in the afternoon until the day ends is when the app suggests looking back. */
export const REFLECT_FROM = 17;
export const timeToReflect = (today: string, now: Date): boolean => weekday(today) === 6 && isEvening(today, now);
/** From five in the afternoon until the day ends. */
export const isEvening = (today: string, now: Date): boolean =>
  (now.getHours() >= REFLECT_FROM || daysBetween(today, `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`) === 1);
