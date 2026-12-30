import { describe, expect, test } from "vitest";
import { addDays, addMonths, dayOf, isDate, monthDays, weekday } from "../../shared/dates";
import { applyPatch, problem, tickKey, type Habit, type Task, type Tick } from "../../shared/model";
import { dayItems, isScheduled, isStopped, leftovers, movedKey, reschedule, streak } from "../../shared/rules";

const EVERY = [0, 1, 2, 3, 4, 5, 6];
const habit = (over: Partial<Habit> = {}): Habit => ({ key: "h", name: "Read", icon: "book", schedules: [{ from: "2027-01-01", days: EVERY }], order: 0, stamps: {}, ...over });
const ticks = (h: string, marks: Record<string, Tick["state"]>) => new Map(Object.entries(marks).map(([date, state]) => [tickKey(h, date), { key: tickKey(h, date), habit: h, date, state, stamps: {} }]));
const task = (over: Partial<Task>): Task => ({ key: "t", title: "Post parcel", date: "2027-01-05", order: 0, done: false, stamps: {}, ...over });

describe("days", () => {
  test("a day ends at 3 am, across midnight, a month and a year", () => {
    expect(dayOf(new Date(2027, 0, 1, 2, 59))).toBe("2026-12-31");
    expect(dayOf(new Date(2027, 0, 1, 3, 0))).toBe("2027-01-01");
    expect(dayOf(new Date(2027, 0, 1, 0, 0), 0)).toBe("2027-01-01");
    expect(dayOf(new Date(2027, 2, 1, 1, 0))).toBe("2027-02-28");
  });
  test("weeks start on Monday", () => {
    expect(weekday("2027-01-04")).toBe(0);
    expect(weekday("2027-01-03")).toBe(6);
  });
  test("months and invalid dates", () => {
    expect(monthDays("2028-02-10")).toHaveLength(29);
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-01");
    expect(isDate("2027-02-30")).toBe(false);
    expect(isDate("2027-2-3")).toBe(false);
    expect(addDays("2027-03-28", 1)).toBe("2027-03-29");
  });
});

describe("progress", () => {
  test("skipped is not due, and tasks count with habits", () => {
    const hs = [habit({ key: "a" }), habit({ key: "b" }), habit({ key: "c" })];
    const t = new Map([...ticks("a", { "2027-01-05": "done" }), ...ticks("b", { "2027-01-05": "skipped" })]);
    const d = dayItems("2027-01-05", hs, t, [task({ key: "x", done: true }), task({ key: "y" }), task({ key: "z", deleted: true })]);
    expect([d.done, d.due]).toEqual([2, 4]);
  });
  test("a moved task stays, not done, on its first day", () => {
    const d = dayItems("2027-01-05", [], new Map(), [task({ movedTo: "2027-01-06" })]);
    expect([d.done, d.due]).toEqual([0, 1]);
  });
  test("a changed schedule applies from today on; stopping keeps history", () => {
    const h = habit({ schedules: reschedule(habit().schedules, "2027-01-10", [0]) });
    expect(isScheduled(h, "2027-01-09")).toBe(true); // a Saturday, on the old schedule
    expect(isScheduled(h, "2027-01-12")).toBe(false);
    expect(isScheduled(h, "2027-01-11")).toBe(true);
    const stopped = habit({ schedules: reschedule(h.schedules, "2027-01-20", []) });
    expect(isStopped(stopped, "2027-01-20")).toBe(true);
    expect(isScheduled(stopped, "2027-01-11")).toBe(true);
  });
  test("changing the days twice in a day, or back again, leaves no trail", () => {
    const once = reschedule(habit().schedules, "2027-01-10", [0]);
    expect(reschedule(once, "2027-01-10", [1, 0])).toHaveLength(2);
    expect(reschedule(once, "2027-01-10", EVERY)).toEqual(habit().schedules);
  });
});

describe("streaks", () => {
  test("skipped days neither add nor break, and today is not a miss yet", () => {
    const t = ticks("h", { "2027-01-01": "done", "2027-01-02": "skipped", "2027-01-03": "done", "2027-01-04": "done" });
    expect(streak(habit(), t, "2027-01-05").current).toBe(3);
    expect(streak(habit(), t, "2027-01-06").current).toBe(0);
    expect(streak(habit(), t, "2027-01-06").longest).toBe(3);
  });
  test("unscheduled days do not break it", () => {
    const weekdays = habit({ schedules: [{ from: "2027-01-01", days: [0, 1, 2, 3, 4] }] });
    const t = ticks("h", { "2027-01-01": "done", "2027-01-04": "done", "2027-01-05": "done" });
    expect(streak(weekdays, t, "2027-01-05").current).toBe(3);
  });
});

describe("leftover tasks", () => {
  test("offered until moved, left, done or a week old", () => {
    const all = [task({ key: "a" }), task({ key: "b", done: true }), task({ key: "c", movedTo: "2027-01-06" }), task({ key: "d", dismissed: true }), task({ key: "e", date: "2026-12-29" }), task({ key: "f", date: "2027-01-06" })];
    expect(leftovers(all, "2027-01-06").map((t) => t.key)).toEqual(["a"]);
  });
  test("moving again keeps the key short", () => {
    expect(movedKey({ key: movedKey({ key: "t" }, "2027-01-06", new Map()) }, "2027-01-07", new Map())).toBe("t~2027-01-07");
  });
});

describe("changes", () => {
  test("the later change to a field wins whatever order they arrive in, and other fields are untouched", () => {
    const newer = applyPatch(undefined, { key: "2027-01-01", patch: { mood: "good" }, at: 200 });
    const after = applyPatch(newer, { key: "2027-01-01", patch: { mood: "bad", rating: 7 }, at: 100 });
    expect(after).toMatchObject({ mood: "good", rating: 7 });
    expect(applyPatch(after, { key: "2027-01-01", patch: { mood: "low" }, at: 50 })).toBe(after);
    expect(applyPatch(after, { key: "2027-01-01", patch: { rating: null }, at: 300 })).not.toHaveProperty("rating");
  });
  test("refuses what the app would never send", () => {
    expect(problem({ table: "days", key: "2027-01-01", patch: { rating: 8 } }, undefined)).toBeNull();
    expect(problem({ table: "days", key: "2027-01-01", patch: { rating: 11 } }, undefined)).toBeTruthy();
    expect(problem({ table: "days", key: "2027-01-01", patch: { userId: "x" } }, undefined)).toBeTruthy();
    expect(problem({ table: "days", key: "2027-01-01", patch: { constructor: 1 } }, undefined)).toBeTruthy();
    expect(problem({ table: "tasks", key: "t", patch: { done: true } }, undefined)).toBeTruthy();
    expect(problem({ table: "ticks", key: "h:2027-01-02", patch: { habit: "h", date: "2027-01-01", state: "done" } }, undefined)).toBeTruthy();
    expect(problem({ table: "habits", key: "h", patch: { schedules: [] } }, habit())).toBeTruthy();
  });
});
