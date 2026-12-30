/** Everything a person can do, as changes to documents (shared/model.ts). */
import { addDays, weekday } from "@shared/dates";
import { SETTINGS_KEY, op, tickKey, monthKey, weekKey, type Area, type Goal, type Habit, type Milestone, type Op, type Patch, type Schedule, type Task, type Tick } from "@shared/model";
import { movedKey, replan, reschedule } from "@shared/rules";
import { guessIcon } from "@/lib/icons";
import { newKey, type Store } from "./store";

export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
export const WORKDAYS = [0, 1, 2, 3, 4];

export type Actions = ReturnType<typeof actions>;
export function actions(store: Store) {
  const data = () => store.getState().data;
  const nextOrder = (xs: Iterable<{ order: number }>) => Math.max(0, ...[...xs].map((x) => x.order + 1));
  /** Makes the changes and gives back what undoes them. */
  const undoable = (ops: Pick<Op, "table" | "key" | "patch">[]) => {
    const back = ops.map((o) => {
      const was = data()[o.table].get(o.key) as Record<string, unknown> | undefined;
      return { ...o, patch: was ? Object.fromEntries(Object.keys(o.patch).map((k) => [k, was[k] ?? null])) : { deleted: true } };
    });
    store.dispatch(...ops);
    return () => store.dispatch(...back);
  };
  return {
    tick(habit: string, date: string, state: Tick["state"]) {
      store.dispatch(op("ticks", tickKey(habit, date), { habit, date, state }));
    },
    /** Takes the skip off a week of a habit with a weekly number, on whichever days it was put. */
    unskipWeek(h: Habit, date: string) {
      const monday = addDays(date, -weekday(date));
      const marks = Array.from({ length: 7 }, (_, i) => addDays(monday, i)).filter((d) => data().ticks.get(tickKey(h.key, d))?.state === "skipped");
      store.dispatch(...marks.map((d) => op("ticks", tickKey(h.key, d), { habit: h.key, date: d, state: "none" })));
    },
    addHabits(items: { name: string; icon?: string; cue?: string }[], from: string, days: number[] = EVERY_DAY, times?: number) {
      const first = nextOrder(data().habits.values());
      store.dispatch(...items.map((h, i) => op("habits", newKey(), { name: h.name.trim(), icon: h.icon ?? guessIcon(h.name), order: first + i, schedules: reschedule([], from, days, times), ...(h.cue?.trim() ? { cue: h.cue.trim() } : {}) })));
    },
    /** Everything but the days changes everywhere; the days change from `today` on. */
    editHabit(h: Habit, change: { name: string; icon: string; days: number[]; times: number | null; cue: string; time: string; area: Area | null }, today: string) {
      store.dispatch(op("habits", h.key, { name: change.name.trim(), icon: change.icon, cue: change.cue.trim() || null, time: change.time || null, area: change.area, schedules: reschedule(h.schedules, today, change.days, change.times) }));
    },
    stopHabit(h: Habit, today: string) { store.dispatch(op("habits", h.key, { schedules: reschedule(h.schedules, today, []) })); },
    setSchedules(h: Habit, schedules: Schedule[]) { store.dispatch(op("habits", h.key, { schedules })); },
    /** For filling in days before the habits were set up. */
    startHabitsFrom(habits: Habit[], date: string) {
      store.dispatch(...habits.map((h) => op("habits", h.key, { schedules: [{ ...h.schedules[0], from: date }, ...h.schedules.slice(1)] })));
    },

    addTask(title: string, date: string, time = "") {
      store.dispatch(op("tasks", newKey(), { title: title.trim(), date, done: false, ...(time ? { time } : {}), order: nextOrder([...data().tasks.values()].filter((t) => t.date === date)) }));
    },
    editTask(t: Task, patch: Patch<"tasks">) { store.dispatch(op("tasks", t.key, patch)); },
    /** Another day for a task: from today or before, a move; from a day still to come, simply that day instead. */
    placeTask(t: Task, to: string, today: string): () => void {
      const tasks = data().tasks;
      const order = nextOrder([...tasks.values()].filter((x) => x.date === to));
      if (t.date > today) return undoable(replan(t, to, order, tasks).map((c) => op("tasks", c.key, c.patch)));
      this.moveTasks([t], to);
      return () => this.unmoveTasks([t], to);
    },
    /** The task stays on its day as not done, and a copy is due on `to`. */
    moveTasks(tasks: Task[], to: string) {
      const order = nextOrder([...data().tasks.values()].filter((t) => t.date === to));
      const all = data().tasks;
      store.dispatch(...tasks.flatMap((t, i) => [
        op("tasks", movedKey(t, to, all), { title: t.title, time: t.time ?? null, date: to, done: false, order: order + i, deleted: null, movedTo: null }),
        op("tasks", t.key, { movedTo: to }),
      ]));
    },
    unmoveTasks(tasks: Task[], to: string) {
      const all = data().tasks;
      store.dispatch(...tasks.flatMap((t) => [op("tasks", movedKey(t, to, all), { deleted: true }), op("tasks", t.key, { movedTo: null })]));
    },
    dismissTasks(tasks: Task[], dismissed: boolean) { store.dispatch(...tasks.map((t) => op("tasks", t.key, { dismissed: dismissed || null }))); },

    setDay(date: string, patch: Patch<"days">) { store.dispatch(op("days", date, patch)); },
    setSettings(patch: Patch<"settings">) { store.dispatch(op("settings", SETTINGS_KEY, patch)); },
    reflect(monday: string, patch: Patch<"reflections">) { store.dispatch(op("reflections", weekKey(monday), patch)); },
    reflectMonth(month: string, patch: Patch<"reflections">) { store.dispatch(op("reflections", monthKey(month), patch)); },

    saveGoal(goal: Goal | null, change: { name: string; milestones: Milestone[]; area: Area | null; month: string | null }) {
      store.dispatch(goal ? op("goals", goal.key, change)
        : op("goals", newKey(), { name: change.name, milestones: change.milestones, order: nextOrder(data().goals.values()), ...(change.area ? { area: change.area } : {}), ...(change.month ? { month: change.month } : {}) }));
    },
    tickMilestone(goal: Goal, id: string, date: string | null) {
      store.dispatch(op("goals", goal.key, { milestones: goal.milestones.map((m) => (m.id === id ? { id: m.id, text: m.text, ...(date ? { done: date } : {}) } : m)) }));
    },
    deleteGoal(goal: Goal, deleted: boolean) { store.dispatch(op("goals", goal.key, { deleted: deleted || null })); },
    tomorrow: (today: string) => addDays(today, 1),
  };
}
