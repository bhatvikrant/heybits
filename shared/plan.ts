/** A day in the week planner: what has a time, in order, then the rest. */
import { DAY_START, addDays, timeOrder } from "./dates.ts";
import type { Habit, Task } from "./model.ts";
import { dayItems, isStopped, weekCount, type WeekCount } from "./rules.ts";
import type { WeekData } from "./week.ts";

export type PlanItem = { key: string; name: string; time?: string; done: boolean } & ({ task: Task; habit?: undefined } | { habit: Habit; task?: undefined });
export type PlanDay = { date: string; timed: PlanItem[]; tasks: PlanItem[]; habits: PlanItem[]; done: number; due: number };

/** How many weeks ahead can be planned. */
export const WEEKS_AHEAD = 52;

export function planDay(date: string, d: Pick<WeekData, "habits" | "ticks" | "tasks">, dayStart = DAY_START): PlanDay {
  const s = dayItems(date, d.habits.values(), d.ticks, d.tasks.values(), dayStart);
  // a task moved to another day is on that day now; a skipped habit is off the plan
  const tasks = s.tasks.filter((t) => t.done || !t.movedTo).map((task): PlanItem => ({ key: task.key, name: task.title, time: task.time, done: task.done, task }));
  // one with a weekly number is on no day in particular until it is done (anyDay)
  const habits = s.habits.filter((h) => h.state !== "skipped" && (!h.week || h.state === "done")).map(({ habit, state }): PlanItem => ({ key: habit.key, name: habit.name, time: habit.time, done: state === "done", habit }));
  return {
    date, done: s.done, due: s.due,
    timed: [...tasks, ...habits].filter((i) => i.time).sort((a, b) => timeOrder(a.time!, dayStart) - timeOrder(b.time!, dayStart)),
    tasks: tasks.filter((i) => !i.time),
    habits: habits.filter((i) => !i.time),
  };
}

/** Habits with a weekly number, for the week that starts on `monday`, and how far each has got. */
export const anyDay = (monday: string, d: Pick<WeekData, "habits" | "ticks">): { habit: Habit; week: WeekCount }[] =>
  [...d.habits.values()].filter((h) => !isStopped(h, addDays(monday, 6))).sort((a, b) => a.order - b.order || a.key.localeCompare(b.key))
    .flatMap((habit) => { const week = weekCount(habit, monday, d.ticks); return week ? [{ habit, week }] : []; });
