/** What the tiles at the top of Today say. Each is null when there is nothing worth a tile. */
import { DAY_START, addDays, timeOrder } from "./dates.ts";
import type { Goal, Habit, Milestone, Task } from "./model.ts";
import { STREAK_SHOWN_FROM, dayItems, isScheduled, stateOn, streak, type Unit } from "./rules.ts";
import { mondayOf, totals, weekDates, type WeekData } from "./week.ts";

export type Next = { key: string; name: string; time?: string; cue?: string } & ({ habit: Habit; task?: undefined } | { task: Task; habit?: undefined });
/** The next thing to do on a day: by time first, then in the list's order. `spare` is a habit shown elsewhere, taken only when nothing else is left. */
export function nextUp(date: string, d: WeekData, dayStart = DAY_START, spare?: string): Next | null {
  const s = dayItems(date, d.habits.values(), d.ticks, d.tasks.values(), dayStart);
  const open: Next[] = [
    ...s.habits.filter((h) => h.due && h.state === "none").map(({ habit }) => ({ key: habit.key, name: habit.name, time: habit.time, cue: habit.cue, habit })),
    ...s.tasks.filter((t) => !t.done && !t.movedTo).map((task) => ({ key: task.key, name: task.title, time: task.time, task })),
  ];
  const at = (n: Next) => (n.key === spare ? 1e6 : n.time ? timeOrder(n.time, dayStart) : 1e5);
  return open.sort((a, b) => at(a) - at(b))[0] ?? null;
}

export type Going = { habit: Habit; count: number; unit: Unit; doneToday: boolean };
/**
 * The longest streak going among today's habits. Chosen by how long it was before today, so ticking it does
 * not put another in its place.
 */
export function going(today: string, d: WeekData): Going | null {
  let best: (Going & { span: number }) | null = null;
  for (const { habit, state } of dayItems(today, d.habits.values(), d.ticks, []).habits) {
    if (state === "skipped") continue;
    const { current: count, unit } = streak(habit, d.ticks, today);
    const doneToday = state === "done";
    const before = unit === "week" ? count * 7 : count - +doneToday;
    if (before >= STREAK_SHOWN_FROM[unit] * (unit === "week" ? 7 : 1) && (!best || before > best.span)) best = { habit, count, unit, doneToday, span: before };
  }
  return best && { habit: best.habit, count: best.count, unit: best.unit, doneToday: best.doneToday };
}

/** Habits kept this week so far, and by the same day last week. With neither an earlier day nor last week it would only repeat the list. */
export function weekSoFar(today: string, d: WeekData): { done: number; due: number; before: { done: number; due: number } | null } | null {
  const days = weekDates(mondayOf(today)).filter((x) => x <= today);
  const [now, was] = [totals(days, d), totals(days.map((x) => addDays(x, -7)), d)];
  if (!now.habitsDue || (!was.habitsDue && !totals(days.slice(0, -1), d).habitsDue)) return null;
  return { done: now.habitsDone, due: now.habitsDue, before: was.habitsDue ? { done: was.habitsDone, due: was.habitsDue } : null };
}

/** The next step of the goal meant to be finished soonest. */
export function nextStep(goals: Iterable<Goal>): { goal: Goal; step: Milestone; done: number } | null {
  const goal = [...goals].filter((g) => !g.deleted && g.milestones.some((m) => !m.done)).sort((a, b) => (a.month ?? "9999").localeCompare(b.month ?? "9999") || a.order - b.order)[0];
  return goal ? { goal, step: goal.milestones.find((m) => !m.done)!, done: goal.milestones.filter((m) => m.done).length } : null;
}

export const LINK_DAYS = 90;
/** Fewer days than this on either side, or a smaller gap, is as likely chance. */
const LINK_ENOUGH = 8;
const LINK_GAP = 0.7;
export type Linked = { habit: Habit; with: number; without: number };
/** The habit whose days were rated highest against the days it was due and not done. Only ever the good side, and never said to be the cause. */
export function ratedHigher(today: string, d: WeekData): Linked | null {
  const rated = Array.from({ length: LINK_DAYS }, (_, i) => addDays(today, -1 - i)).flatMap((date) => { const r = d.days.get(date)?.rating; return r ? [{ date, r }] : []; });
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  let best: Linked | null = null;
  for (const habit of [...d.habits.values()].sort((a, b) => a.order - b.order)) {
    const [on, off]: [number[], number[]] = [[], []];
    for (const { date, r } of rated) {
      const state = stateOn(habit, date, d.ticks);
      if (state === "done") on.push(r); else if (state === "none" && isScheduled(habit, date)) off.push(r);
    }
    if (on.length < LINK_ENOUGH || off.length < LINK_ENOUGH) continue;
    const l = { habit, with: mean(on), without: mean(off) };
    if (l.with - l.without >= LINK_GAP && (!best || l.with - l.without > best.with - best.without)) best = l;
  }
  return best;
}
