/** What to do with the next few minutes, and how many days it has been kept up. */
import { DAY_START, addDays } from "./dates.ts";
import type { Day, Energy, Goal, Habit, Task } from "./model.ts";
import { dayItems, hasEntry } from "./rules.ts";
import { DEFAULT_MINS, blocksOf, clock, shortOf, type PlanData } from "./schedule.ts";
import { nextStep } from "./tiles.ts";
import type { WeekData } from "./week.ts";

export type Idea = { id: string; title: string; mins: number; kind: "step" | "habit" | "task" | "rest"; /** After the kind and the length. */ note?: string; habit?: Habit; task?: Task; goal?: Goal };
const REST: { title: string; mins: number; note: string }[] = [
  { title: "Message a friend", mins: 5, note: "Someone you haven’t talked to in a while" },
  { title: "Step outside", mins: 10, note: "Leave the phone in your pocket" },
  { title: "Stretch", mins: 5, note: "Neck, shoulders, back" },
  { title: "Clear one surface", mins: 10, note: "Just the one" },
  { title: "Drink some water", mins: 5, note: "And look out of a window" },
];

/** How long is free from now: until the next thing with a time, or the end of the one going on. */
export function freeNow(today: string, now: number, d: PlanData, dayStart = DAY_START): { until: string | null; busy: string | null; mins: number } {
  const open = blocksOf(today, d, dayStart).filter((b) => !b.done && b.end > now);
  const on = open.find((b) => b.start <= now && b.commitment);
  if (on) return { until: clock(on.end), busy: on.name, mins: 0 };
  const next = open.find((b) => b.start > now);
  return next ? { until: clock(next.start), busy: null, mins: next.start - now } : { until: null, busy: null, mins: 24 * 60 };
}

/** Things worth starting now, best first. Always at least one. */
export function ideas(today: string, now: number, d: PlanData, goals: Iterable<Goal>, energy: Energy | undefined, dayStart = DAY_START): Idea[] {
  const free = freeNow(today, now, d, dayStart);
  const room = free.busy ? 10 : free.mins;
  const s = dayItems(today, d.habits.values(), d.ticks, d.tasks.values(), dayStart);
  const light = !!d.days?.get(today)?.light;
  const step = nextStep(goals);
  const length = (m: number | undefined) => (light && m ? shortOf(m) : (m ?? DEFAULT_MINS));
  const own: Idea[] = [
    ...(step ? [{ id: `s:${step.step.id}`, title: `10 minutes on “${step.step.text}”`, mins: 10, kind: "step" as const, note: `For ${step.goal.name}`, goal: step.goal }] : []),
    // what has a later time is not for now
    ...s.tasks.filter((t) => !t.done && !t.movedTo && !t.time).map((task): Idea => ({ id: `t:${task.key}`, title: task.title, mins: length(task.mins), kind: "task", task })),
    ...s.habits.filter((h) => h.due && h.state === "none" && !h.habit.time).map(({ habit }): Idea => ({ id: `h:${habit.key}`, title: habit.name, mins: habit.mins ? length(habit.mins) : 10, kind: "habit", note: habit.cue, habit })),
  ].filter((i) => i.mins <= Math.max(10, room));
  const start = [...today].reduce((n, c) => n + c.charCodeAt(0), 0) % REST.length;
  const rest = REST.map((_, i) => REST[(start + i) % REST.length]).map((r): Idea => ({ id: `r:${r.title}`, ...r, kind: "rest" }));
  return energy === "low" ? [rest[0], ...own.sort((a, b) => a.mins - b.mins), ...rest.slice(1)] : [...own, ...rest];
}

/** Days in a row with something done or written down. Today does not break it until it is over. */
export function dayRun(today: string, d: Pick<WeekData, "ticks" | "tasks" | "days">): number {
  const on = new Set<string>([...[...d.days].flatMap(([date, x]: [string, Day]) => (hasEntry(x) ? [date] : []))]);
  for (const t of d.ticks.values()) if (t.state === "done") on.add(t.date);
  for (const t of d.tasks.values()) if (t.done && !t.deleted) on.add(t.date);
  let run = on.has(today) ? 1 : 0;
  for (let date = addDays(today, -1); on.has(date); date = addDays(date, -1)) run++;
  return run;
}
