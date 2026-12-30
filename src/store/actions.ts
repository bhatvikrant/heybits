/** Everything a person can do, as changes to documents (shared/model.ts). */
import { addDays } from "@shared/dates";
import { SETTINGS_KEY, op, tickKey, weekKey, type Habit, type Patch, type Schedule, type Task, type Tick } from "@shared/model";
import { movedKey, reschedule } from "@shared/rules";
import { guessIcon } from "@/lib/icons";
import { newKey, type Store } from "./store";

export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
export const WORKDAYS = [0, 1, 2, 3, 4];

export type Actions = ReturnType<typeof actions>;
export function actions(store: Store) {
  const data = () => store.getState().data;
  const nextOrder = (xs: Iterable<{ order: number }>) => Math.max(0, ...[...xs].map((x) => x.order + 1));
  return {
    tick(habit: string, date: string, state: Tick["state"]) {
      store.dispatch(op("ticks", tickKey(habit, date), { habit, date, state }));
    },
    addHabits(items: { name: string; icon?: string }[], from: string, days: number[] = EVERY_DAY) {
      const first = nextOrder(data().habits.values());
      store.dispatch(...items.map((h, i) => op("habits", newKey(), { name: h.name.trim(), icon: h.icon ?? guessIcon(h.name), order: first + i, schedules: [{ from, days: [...days].sort((a, b) => a - b) }] })));
    },
    /** Name and icon change everywhere; the days change from `today` on. */
    editHabit(h: Habit, change: { name: string; icon: string; days: number[] }, today: string) {
      store.dispatch(op("habits", h.key, { name: change.name.trim(), icon: change.icon, schedules: reschedule(h.schedules, today, change.days) }));
    },
    stopHabit(h: Habit, today: string) { store.dispatch(op("habits", h.key, { schedules: reschedule(h.schedules, today, []) })); },
    setSchedules(h: Habit, schedules: Schedule[]) { store.dispatch(op("habits", h.key, { schedules })); },
    /** For filling in days before the habits were set up. */
    startHabitsFrom(habits: Habit[], date: string) {
      store.dispatch(...habits.map((h) => op("habits", h.key, { schedules: [{ ...h.schedules[0], from: date }, ...h.schedules.slice(1)] })));
    },

    addTask(title: string, date: string, done = false) {
      store.dispatch(op("tasks", newKey(), { title: title.trim(), date, done, order: nextOrder([...data().tasks.values()].filter((t) => t.date === date)) }));
    },
    editTask(t: Task, patch: Patch<"tasks">) { store.dispatch(op("tasks", t.key, patch)); },
    /** The task stays on its day as not done, and a copy is due on `to`. */
    moveTasks(tasks: Task[], to: string) {
      const order = nextOrder([...data().tasks.values()].filter((t) => t.date === to));
      store.dispatch(...tasks.flatMap((t, i) => [
        op("tasks", movedKey(t, to), { title: t.title, date: to, done: false, order: order + i, deleted: null, movedTo: null }),
        op("tasks", t.key, { movedTo: to }),
      ]));
    },
    unmoveTasks(tasks: Task[], to: string) {
      store.dispatch(...tasks.flatMap((t) => [op("tasks", movedKey(t, to), { deleted: true }), op("tasks", t.key, { movedTo: null })]));
    },
    dismissTasks(tasks: Task[], dismissed: boolean) { store.dispatch(...tasks.map((t) => op("tasks", t.key, { dismissed: dismissed || null }))); },

    setDay(date: string, patch: Patch<"days">) { store.dispatch(op("days", date, patch)); },
    setSettings(patch: Patch<"settings">) { store.dispatch(op("settings", SETTINGS_KEY, patch)); },
    reflect(monday: string, patch: Patch<"reflections">) { store.dispatch(op("reflections", weekKey(monday), patch)); },
    tomorrow: (today: string) => addDays(today, 1),
  };
}
