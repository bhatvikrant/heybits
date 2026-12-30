import { expect, test } from "vitest";
import { problem, tickKey, type Day, type Habit, type Task, type Tick } from "../../shared/model";
import { habitWeek, hasReflection, mondayOf, timeToReflect, totals, weekDates, weekOf, type WeekData } from "../../shared/week";

const all = [0, 1, 2, 3, 4, 5, 6];
const habit = (key: string, from: string, days = all): Habit => ({ key, stamps: {}, name: key, icon: "x", order: 0, schedules: [{ from, days }] });
const task = (key: string, date: string, done: boolean): Task => ({ key, stamps: {}, title: key, date, order: 0, done });
function data(o: { habits?: Habit[]; ticks?: [string, string, Tick["state"]][]; tasks?: Task[]; days?: Record<string, Partial<Day>> } = {}): WeekData {
  return {
    habits: new Map((o.habits ?? []).map((h) => [h.key, h])),
    ticks: new Map((o.ticks ?? []).map(([h, date, state]) => [tickKey(h, date), { key: tickKey(h, date), stamps: {}, habit: h, date, state }])),
    tasks: new Map((o.tasks ?? []).map((t) => [t.key, t])),
    days: new Map(Object.entries(o.days ?? {}).map(([k, d]) => [k, { key: k, stamps: {}, ...d }])),
  };
}

test("weeks start on Monday, across a year's end too", () => {
  expect(mondayOf("2027-01-01")).toBe("2026-12-28");
  expect(mondayOf("2026-12-28")).toBe("2026-12-28");
  expect(mondayOf("2027-01-03")).toBe("2026-12-28");
  expect(weekDates("2026-12-28").at(-1)).toBe("2027-01-03");
});

test("the first, three-day week counts only from when the habits began", () => {
  const d = data({ habits: [habit("read", "2027-01-01")], ticks: [["read", "2027-01-01", "done"], ["read", "2027-01-03", "done"]], days: { "2027-01-01": { rating: 8, mood: "good" }, "2027-01-03": { rating: 6 } } });
  const w = weekOf("2026-12-28", "2027-01-03", d);
  expect(w.now).toMatchObject({ habitsDone: 2, habitsDue: 3, rating: 7, any: true });
  expect(w.before).toBeNull();
  expect(w.habits[0].cells).toEqual(["off", "off", "off", "off", "done", "missed", "done"]);
  expect(w.best).toEqual({ date: "2027-01-01", rating: 8 });
});

test("half a week is set against half of the one before", () => {
  const d = data({
    habits: [habit("read", "2026-12-28")], ticks: weekDates("2026-12-28").map((x) => ["read", x, "done"]),
    tasks: [task("a", "2026-12-29", true), task("late", "2027-01-02", true), task("b", "2027-01-05", false)],
  });
  const w = weekOf("2027-01-04", "2027-01-05", d);
  expect(w.before).toMatchObject({ habitsDone: 2, habitsDue: 2, tasksDone: 1, tasksDue: 1 });
  expect(w.now).toMatchObject({ habitsDone: 0, habitsDue: 2, tasksDone: 0, tasksDue: 1, any: false });
  expect(w.days.map((x) => x.future)).toEqual([false, false, true, true, true, true, true]);
});

test("a skipped day is not due, today is still open, and days nobody rated are not zeros", () => {
  const h = habit("run", "2027-01-04", [0, 1, 2]);
  const d = data({ habits: [h], ticks: [["run", "2027-01-04", "skipped"], ["run", "2027-01-05", "done"]], days: { "2027-01-04": { rating: 4 }, "2027-01-05": { mood: "low" } } });
  expect(habitWeek("2027-01-04", "2027-01-06", d)[0]).toMatchObject({ cells: ["skipped", "done", "open", "off", "off", "off", "off"], done: 1, due: 2 });
  expect(totals(weekDates("2027-01-04"), d).rating).toBe(4);
  // one rated day is not a best day
  expect(weekOf("2027-01-04", "2027-01-06", d).best).toBeNull();
});

test("a habit stopped before the week is left out; one ticked then stays", () => {
  const gone = { ...habit("gone", "2026-12-01"), schedules: [{ from: "2026-12-01", days: all }, { from: "2026-12-20", days: [] }] };
  expect(habitWeek("2026-12-28", "2027-01-03", data({ habits: [gone] }))).toEqual([]);
});

test("photos and learnings come with their day", () => {
  const w = weekOf("2027-01-04", "2027-01-10", data({ days: { "2027-01-06": { photo: "p", photoStar: true, learnings: [{ text: "a", star: true }, { text: "b" }] } } }));
  expect(w.photos).toEqual([{ date: "2027-01-06", key: "p", star: true }]);
  expect(w.learnings).toEqual([{ date: "2027-01-06", text: "a", star: true }, { date: "2027-01-06", text: "b", star: false }]);
});

test("looking back is suggested on Sunday evening until the day ends", () => {
  const sunday = "2027-01-03";
  expect(timeToReflect(sunday, new Date(2027, 0, 3, 16, 59))).toBe(false);
  expect(timeToReflect(sunday, new Date(2027, 0, 3, 17, 0))).toBe(true);
  expect(timeToReflect(sunday, new Date(2027, 0, 4, 1, 30))).toBe(true);
  expect(timeToReflect("2027-01-02", new Date(2027, 0, 2, 20, 0))).toBe(false);
  expect(hasReflection(undefined)).toBe(false);
  expect(hasReflection({ key: "w:2026-12-28", stamps: {}, next: "x" })).toBe(true);
});

test("a reflection belongs to a Monday, and nobody can write their own quote", () => {
  const p = (table: "reflections" | "quotes" | "settings", key: string, patch: Record<string, unknown>) => problem({ table, key, patch }, undefined);
  expect(p("reflections", "w:2026-12-28", { best: "x" })).toBeNull();
  expect(p("reflections", "w:2026-12-29", { best: "x" })).toBe("Unknown item");
  expect(p("reflections", "2026-12-28", { best: "x" })).toBe("Unknown item");
  expect(p("reflections", "w:2026-12-28", { best: "x".repeat(2001) })).toMatch(/cannot be saved/);
  expect(p("quotes", "2026-12-28", {})).toBe("Unknown kind of change");
  expect(p("settings", "settings", { quoteKinds: ["calm", "funny"], quoteOwn: "Mary Oliver" })).toBeNull();
  expect(p("settings", "settings", { quoteKinds: ["calm", "calm"] })).toMatch(/cannot be saved/);
  expect(p("settings", "settings", { quoteKinds: ["rude"] })).toMatch(/cannot be saved/);
});
