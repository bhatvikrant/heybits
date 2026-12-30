/** A day in the week planner: what has a time, in order, then the rest. */
import { DAY_START, timeOrder } from "./dates.ts";
import type { Habit, Task } from "./model.ts";
import { dayItems } from "./rules.ts";
import type { WeekData } from "./week.ts";

export type PlanItem = { key: string; name: string; time?: string; done: boolean } & ({ task: Task; habit?: undefined } | { habit: Habit; task?: undefined });
export type PlanDay = { date: string; timed: PlanItem[]; tasks: PlanItem[]; habits: PlanItem[]; done: number; due: number };

/** How many weeks ahead can be planned. */
export const WEEKS_AHEAD = 52;

export function planDay(date: string, d: Pick<WeekData, "habits" | "ticks" | "tasks">, dayStart = DAY_START): PlanDay {
  const s = dayItems(date, d.habits.values(), d.ticks, d.tasks.values(), dayStart);
  // a task moved to another day is on that day now; a skipped habit is off the plan
  const tasks = s.tasks.filter((t) => t.done || !t.movedTo).map((task): PlanItem => ({ key: task.key, name: task.title, time: task.time, done: task.done, task }));
  const habits = s.habits.filter((h) => h.state !== "skipped").map(({ habit, state }): PlanItem => ({ key: habit.key, name: habit.name, time: habit.time, done: state === "done", habit }));
  return {
    date, done: s.done, due: s.due,
    timed: [...tasks, ...habits].filter((i) => i.time).sort((a, b) => timeOrder(a.time!, dayStart) - timeOrder(b.time!, dayStart)),
    tasks: tasks.filter((i) => !i.time),
    habits: habits.filter((i) => !i.time),
  };
}
