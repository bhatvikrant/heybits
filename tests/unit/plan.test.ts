import { expect, test } from "vitest";
import { isTime, timeOrder, timeText } from "../../shared/dates";
import { applyPatch, problem, tickKey, type Habit, type Task, type Tick } from "../../shared/model";
import { planDay } from "../../shared/plan";
import { dayItems, movedKey, replan } from "../../shared/rules";
import { when } from "../../src/lib/when";

const task = (key: string, date: string, o: Partial<Task> = {}): Task => ({ key, stamps: {}, title: key, date, order: 0, done: false, ...o });
const map = (...ts: Task[]) => new Map(ts.map((t) => [t.key, t]));
const run = (tasks: Map<string, Task>, ops: { key: string; patch: Record<string, unknown> }[]) => {
  const next = new Map(tasks);
  ops.forEach((o, i) => next.set(o.key, applyPatch(next.get(o.key), { ...o, at: Date.now() + i }) as Task));
  return next;
};
const live = (tasks: Map<string, Task>) => [...tasks.values()].filter((t) => !t.deleted && !t.movedTo).map((t) => `${t.key}@${t.date}`);

test("times", () => {
  expect(["00:00", "19:30", "23:59"].every(isTime)).toBe(true);
  expect(["24:00", "9:00", "19:60", "", null, "19:30:00"].some(isTime)).toBe(false);
  expect(["00:05", "07:00", "12:00", "19:30"].map(timeText)).toEqual(["12:05 am", "7 am", "12 pm", "7:30 pm"]);
  // half past midnight is still the evening before, unless the day ends at midnight
  expect(timeOrder("00:30")).toBeGreaterThan(timeOrder("23:00"));
  expect(timeOrder("00:30", 0)).toBeLessThan(timeOrder("06:00", 0));
  expect([when(), when("19:00"), when(undefined, "After dinner"), when("19:00", "After dinner"), when("19:00", "I get home")]).toEqual([undefined, "7 pm", "After dinner", "7 pm, after dinner", "7 pm, I get home"]);
});

test("a time or cue that is not one is refused", () => {
  const h = { key: "h", stamps: {}, name: "h", icon: "x", order: 0, schedules: [] } as Habit;
  expect(problem({ table: "habits", key: "h", patch: { cue: "After dinner", time: "19:00" } }, h)).toBeNull();
  expect(problem({ table: "habits", key: "h", patch: { cue: null, time: null } }, h)).toBeNull();
  expect(problem({ table: "habits", key: "h", patch: { cue: "x".repeat(81) } }, h)).toMatch(/cannot/);
  expect(problem({ table: "tasks", key: "t", patch: { time: "7pm" } }, task("t", "2027-01-05"))).toMatch(/cannot/);
});

test("a planned day: timed things in order, then the rest; moved, deleted and skipped things are off it", () => {
  const D = "2027-01-05";
  const h = (key: string, o: Partial<Habit> = {}): Habit => ({ key, stamps: {}, name: key, icon: "x", order: 0, schedules: [{ from: "2027-01-01", days: [0, 1, 2, 3, 4, 5, 6] }], ...o });
  const habits = new Map([h("gym", { time: "18:00" }), h("read"), h("ill")].map((x) => [x.key, x]));
  const ticks = new Map<string, Tick>([[tickKey("ill", D), { key: tickKey("ill", D), stamps: {}, habit: "ill", date: D, state: "skipped" }]]);
  const tasks = map(task("late", D, { time: "01:00" }), task("dentist", D, { time: "09:30" }), task("post", D), task("gone", D, { movedTo: "2027-01-06" }), task("no", D, { deleted: true }));
  const p = planDay(D, { habits, ticks, tasks });
  expect(p.timed.map((i) => i.key)).toEqual(["dentist", "gym", "late"]);
  expect(p.tasks.map((i) => i.key)).toEqual(["post"]);
  expect(p.habits.map((i) => i.key)).toEqual(["read"]);
  // on Today, tasks with a time come first
  expect(dayItems(D, [], new Map(), tasks.values()).tasks.map((t) => t.key)).toEqual(["dentist", "late", "gone", "post"]);
});

test("a task still to come just changes day, and what it was moved from follows it", () => {
  let all = map(task("a", "2027-01-08"));
  all = run(all, replan(all.get("a")!, "2027-01-09", 3, all));
  expect(live(all)).toEqual(["a@2027-01-09"]);

  // moved from Tuesday to Friday, then to Saturday, then home to Tuesday
  all = map(task("a", "2027-01-05", { movedTo: "2027-01-08" }), task("a~2027-01-08", "2027-01-08", { title: "renamed", time: "10:00" }));
  all = run(all, replan(all.get("a~2027-01-08")!, "2027-01-09", 0, all));
  expect(all.get("a")!.movedTo).toBe("2027-01-09");
  expect(live(all)).toEqual(["a~2027-01-08@2027-01-09"]);
  all = run(all, replan(all.get("a~2027-01-08")!, "2027-01-05", 0, all));
  expect(live(all)).toEqual(["a@2027-01-05"]);
  expect(all.get("a")).toMatchObject({ title: "renamed", time: "10:00" });
});

test("the next copy never lands on one that was given another day", () => {
  // planned for Saturday, brought forward to Friday, unfinished, moved to Saturday after all
  const t = task("a~2027-01-09", "2027-01-08");
  const key = movedKey(t, "2027-01-09", map(t));
  expect(key).toBe("a~2027-01-09~");
  // and undoing the move finds that same copy
  expect(movedKey(t, "2027-01-09", map(t, task(key, "2027-01-09")))).toBe(key);
  expect(movedKey(task("a", "2027-01-05"), "2027-01-09", map(t))).toBe("a~2027-01-09~");
});
