import { expect, test } from "vitest";
import type { Commitment, Goal, Habit, Task } from "@shared/model";
import { purse } from "@shared/room";
import { backOnTrack, balance, blocksOf, dayScore, firstFree, freeSlot, gaps, lanes, pace, parseQuick, shortOf, weeksOf, type PlanData } from "@shared/schedule";

const today = "2027-01-13"; // a Wednesday
const base = { stamps: {} };
const map = <T extends { key: string }>(xs: T[]) => new Map(xs.map((x) => [x.key, x]));
const task = (key: string, o: Partial<Task> = {}): Task => ({ ...base, key, title: key, date: today, order: 0, done: false, ...o });
const habit = (key: string, o: Partial<Habit> = {}): Habit => ({ ...base, key, name: key, icon: "book", order: 0, schedules: [{ from: "2027-01-01", days: [0, 1, 2, 3, 4, 5, 6] }], ...o });
const fixed = (key: string, o: Partial<Commitment> = {}): Commitment => ({ ...base, key, title: key, days: [0, 1, 2, 3, 4], start: "11:00", end: "16:30", kind: "work", ...o });
const data = (tasks: Task[] = [], habits: Habit[] = [], commitments: Commitment[] = []): PlanData => ({ tasks: map(tasks), habits: map(habits), commitments: map(commitments), ticks: new Map(), days: new Map() });

test("a sentence gives a name, a day, a time and a length", () => {
  expect(parseQuick("Gym tomorrow at 7pm", today)).toEqual({ title: "Gym", date: "2027-01-14", time: "19:00" });
  expect(parseQuick("Call mum on Friday 18:30 for 45 min", today)).toEqual({ title: "Call mum", date: "2027-01-15", time: "18:30", mins: 45 });
  expect(parseQuick("Wed review at 12am", today)).toEqual({ title: "review", date: "2027-01-20", time: "00:00" });
  expect(parseQuick("Study 2 hours tonight", today)).toEqual({ title: "Study", date: today, time: "20:00", mins: 120 });
  // words that only look like days or times stay in the name
  expect(parseQuick("Buy 7 lemons and sunscreen", today)).toEqual({ title: "Buy 7 lemons and sunscreen" });
  expect(parseQuick("tomorrow", today)).toEqual({ title: "tomorrow" });
});

test("the day by the hour, with the end of last night's sleep", () => {
  const d = data([task("dentist", { time: "09:00", mins: 60 }), task("gone", { time: "10:00", movedTo: "2027-01-14" }), task("late", { time: "01:00" })], [], [fixed("work"), fixed("sleep", { days: [0, 1, 2, 3, 4, 5, 6], start: "23:00", end: "07:00", kind: "sleep" })]);
  expect(blocksOf(today, d).map((b) => [b.name, b.start, b.end])).toEqual([["sleep", 0, 420], ["dentist", 540, 600], ["work", 660, 990], ["sleep", 1380, 1860], ["late", 1500, 1530]]);
  expect(gaps(blocksOf(today, d), 420, 1380)).toEqual([{ start: 420, end: 540 }, { start: 600, end: 660 }, { start: 990, end: 1380 }]);
  expect(freeSlot(blocksOf(today, d), 90, 550)).toBe(990);
  expect(firstFree(today, 21 * 60, 90, d)).toEqual({ date: "2027-01-14", time: "09:00" });
  const b = balance(today, d);
  expect(b.sleep).toBe(56);
  expect(b.work).toBe(27.5);
  expect(Math.round(b.sleep + b.work + b.study + b.goals + b.tasks + b.free)).toBe(168);
});

test("things at the same time stand side by side", () => {
  expect(lanes([{ start: 0, end: 60 }, { start: 30, end: 90 }, { start: 60, end: 70 }, { start: 90, end: 100 }]).map((l) => [l.lane, l.of])).toEqual([[0, 2], [1, 2], [0, 2], [0, 1]]);
});

test("too tired: tasks wait, goal sessions and habits get shorter, and nothing lands on something else", () => {
  const d = data([task("bed", { time: "09:45" }), task("sam"), task("run", { goal: "g", mins: 30 }), task("done", { done: true })], [habit("read", { mins: 45, time: "20:30" })], [fixed("work", { start: "07:00", end: "08:00" })]);
  const c = backOnTrack("tired", today, 600, d);
  expect(c.map((x) => [x.name, x.from, x.to])).toEqual([["bed", "Today 09:45", "Tomorrow 08:00"], ["sam", "Today", "Tomorrow 08:30"], ["run", "30 min", "10 min"], ["read", "45 min", "15 min"]]);
  expect(shortOf(10)).toBe(10);
});

test("the other reasons", () => {
  const d = data([task("early", { time: "08:00" }), task("next", { time: "13:00" }), task("loose"), task("old1", { date: "2027-01-10" }), task("old2", { date: "2027-01-11" })]);
  expect(backOnTrack("late", today, 720, d).map((x) => [x.name, x.to])).toEqual([["early", "Today 12:15"]]);
  expect(backOnTrack("changed", today, 720, d, 3, 900).map((x) => [x.name, x.to])).toEqual([["early", "Today 15:00"], ["next", "Today 15:30"]]);
  expect(backOnTrack("tidy", today, 720, d).map((x) => [x.name, x.to])).toEqual([["loose", "Today 12:15"]]);
  expect(backOnTrack("missed", today, 720, d).map((x) => [x.name, x.to])).toEqual([["old1", "Today 12:15"], ["old2", "Tomorrow 07:00"]]);
  // late at night there is no more of today
  expect(backOnTrack("late", today, 1330, d)[0].to).toBe("Tomorrow 07:00");
});

test("the day's score leaves out what was given another day", () => {
  expect(dayScore(today, data([task("a", { done: true }), task("b"), task("c", { movedTo: "2027-01-14" })]))).toEqual({ score: 50, done: 1, due: 2 });
  expect(dayScore(today, data())).toEqual({ score: 0, done: 0, due: 0 });
});

test("a goal against the time it was given", () => {
  const g: Goal = { ...base, key: "g", name: "Run 10k", order: 0, begun: "2026-12-14", month: "2027-02", target: 10, current: 6, unit: "km", milestones: [{ id: "a", text: "5k", done: "2027-01-02" }, { id: "b", text: "8k" }, { id: "c", text: "10k" }] };
  const p = pace(g, today);
  expect(p.done).toBe(0.6);
  expect(p.target).toBeCloseTo(30 / 76);
  expect(p.ahead).toBe(26);
  expect([0, 1, 2].map((i) => weeksOf(g, i, today))).toEqual(["1–3", "4–7", "8–11"]);
  expect(pace({ ...g, target: undefined, month: undefined }, today)).toEqual({ done: 1 / 3, target: null, end: null, ahead: null });
});

test("points come from what was done, and the room is paid for out of them", () => {
  const focus = map(Array.from({ length: 5 }, (_, i) => ({ ...base, key: `f${i}`, date: today, mins: 50 })));
  const d = { ticks: new Map(), tasks: map([task("a", { done: true }), task("b")]), days: map([{ ...base, key: today, rating: 8 }]), focus };
  expect(purse(d, undefined)).toMatchObject({ earned: 1530, left: 1530, level: 6 });
  expect(purse(d, { room: ["cat", "rug"] }).left).toBe(430);
});
