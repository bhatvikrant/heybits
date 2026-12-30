import { expect, test } from "vitest";
import { addDays } from "../../shared/dates";
import { tickKey, type Day, type Goal, type Habit, type Task, type Tick } from "../../shared/model";
import { going, nextStep, nextUp, ratedHigher, weekSoFar } from "../../shared/tiles";

const T = "2027-01-20"; // a Wednesday
const EVERY = [0, 1, 2, 3, 4, 5, 6];
const habit = (key: string, order: number, o: Partial<Habit> = {}): Habit => ({ key, name: key, icon: "x", order, stamps: {}, schedules: [{ from: "2026-10-01", days: EVERY }], ...o });
const task = (key: string, o: Partial<Task> = {}): Task => ({ key, title: key, date: T, order: 0, done: false, stamps: {}, ...o });
/** `ago` counts back from today. */
const tick = (h: string, ago: number, state: Tick["state"] = "done"): Tick => ({ key: tickKey(h, addDays(T, -ago)), habit: h, date: addDays(T, -ago), state, stamps: {} });
const map = <X extends { key: string }>(xs: X[]) => new Map(xs.map((x) => [x.key, x]));
const data = (o: { habits?: Habit[]; ticks?: Tick[]; tasks?: Task[]; days?: Day[] }) => ({ habits: map(o.habits ?? []), ticks: map(o.ticks ?? []), tasks: map(o.tasks ?? []), days: map(o.days ?? []) });

test("next up goes by time, then the list; skipped, moved and done are left out", () => {
  const all = { habits: [habit("read", 0), habit("run", 1, { time: "18:30" }), habit("bed", 2)], tasks: [task("bank", { time: "11:00" }), task("moved", { time: "08:00", movedTo: addDays(T, 1) }), task("late", { time: "01:00" })] };
  expect(nextUp(T, data(all))?.key).toBe("bank");
  const done = { ...all, tasks: [] , ticks: [tick("run", 0)] };
  expect(nextUp(T, data(done))?.key).toBe("read");
  expect(nextUp(T, data(done), 3, "read")?.key).toBe("bed");
  expect(nextUp(T, data({ ...done, ticks: [tick("run", 0), tick("bed", 0, "skipped")] }), 3, "read")?.key).toBe("read");
  expect(nextUp(T, data({ ...done, ticks: [tick("run", 0), tick("bed", 0, "skipped"), tick("read", 0)] }))).toBeNull();
  // a weekly number that can still wait is not next
  expect(nextUp(T, data({ habits: [habit("gym", 0, { schedules: [{ from: "2026-10-05", days: EVERY, times: 2 }] })] }))).toBeNull();
});

test("the streak tile keeps its habit when that is ticked", () => {
  const habits = [habit("a", 0), habit("b", 1)];
  const ticks = [1, 2, 3, 4].flatMap((n) => [tick("a", n), tick("b", n)]);
  expect(going(T, data({ habits, ticks }))).toMatchObject({ habit: { key: "a" }, count: 4, doneToday: false });
  expect(going(T, data({ habits, ticks: [...ticks, tick("b", 0)] }))).toMatchObject({ habit: { key: "a" } });
  expect(going(T, data({ habits, ticks: [...ticks, tick("a", 0)] }))).toMatchObject({ habit: { key: "a" }, count: 5, doneToday: true });
  expect(going(T, data({ habits, ticks: [...ticks, tick("a", 0, "skipped")] }))).toMatchObject({ habit: { key: "b" } });
  expect(going(T, data({ habits, ticks: ticks.slice(0, 4) }))).toBeNull();
});

test("the week so far is set against the same days last week", () => {
  expect(weekSoFar(T, data({ habits: [habit("a", 0)], ticks: [tick("a", 0), tick("a", 1), tick("a", 7), tick("a", 5)] }))).toEqual({ done: 2, due: 3, before: { done: 1, due: 3 } });
  expect(weekSoFar(T, data({ habits: [habit("a", 0, { schedules: [{ from: T, days: EVERY }] })] }))).toBeNull();
  expect(weekSoFar(T, data({ habits: [habit("a", 0, { schedules: [{ from: addDays(T, -1), days: EVERY }] })] }))).toEqual({ done: 0, due: 2, before: null });
  expect(weekSoFar(T, data({}))).toBeNull();
});

test("the goal due soonest, at its first open step", () => {
  const goal = (key: string, o: Partial<Goal>): Goal => ({ key, name: key, order: 0, stamps: {}, milestones: [{ id: "1", text: "one", done: T }, { id: "2", text: "two" }], ...o });
  expect(nextStep([goal("some day", {}), goal("june", { month: "2027-06" }), goal("gone", { month: "2027-02", deleted: true }), goal("reached", { month: "2027-01", milestones: [{ id: "1", text: "x", done: T }] })]))
    .toMatchObject({ goal: { key: "june" }, step: { id: "2" }, done: 1 });
  expect(nextStep([goal("empty", { milestones: [] })])).toBeNull();
});

test("a habit is linked to ratings only with enough days on both sides and a clear gap", () => {
  const with_ = (n: number, on: number, off: number) => data({ habits: [habit("walk", 0)], ticks: Array.from({ length: n }, (_, i) => tick("walk", 1 + i * 2)),
    days: Array.from({ length: n * 2 }, (_, i) => ({ key: addDays(T, -1 - i), rating: i % 2 ? off : on, stamps: {} })) });
  expect(ratedHigher(T, with_(8, 8, 6))).toMatchObject({ habit: { key: "walk" }, with: 8, without: 6 });
  expect(ratedHigher(T, with_(7, 8, 6))).toBeNull();
  expect(ratedHigher(T, with_(20, 6, 8))).toBeNull();
  expect(ratedHigher(T, with_(20, 7, 7))).toBeNull();
});
