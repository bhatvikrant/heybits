import { expect, test } from "vitest";
import { addDays } from "../../shared/dates";
import { problem, tickKey, type Day, type Goal, type Habit, type Task, type Tick } from "../../shared/model";
import { goalsOf, isMonthEnd, lookBack, monthOf, yearReview, type ReviewData } from "../../shared/review";
import { clockIn, dayIn, isPushAddress, isZone, nextTime } from "../../shared/remind";

const base = { stamps: {} };
const habit = (key: string, o: Partial<Habit> = {}): Habit => ({ ...base, key, name: key, icon: "x", order: 0, schedules: [{ from: "2027-01-01", days: [0, 1, 2, 3, 4, 5, 6] }], ...o });
const tick = (h: string, date: string, state: Tick["state"] = "done"): Tick => ({ ...base, key: tickKey(h, date), habit: h, date, state });
const map = <T extends { key: string }>(xs: T[]) => new Map(xs.map((x) => [x.key, x]));
const data = (o: { habits?: Habit[]; ticks?: Tick[]; tasks?: Task[]; days?: (Partial<Day> & { key: string })[]; goals?: Goal[] }): ReviewData =>
  ({ habits: map(o.habits ?? []), ticks: map(o.ticks ?? []), tasks: map(o.tasks ?? []), days: map((o.days ?? []).map((d) => ({ ...base, ...d }))), goals: map(o.goals ?? []) });
const goal = (key: string, done: (string | null)[], o: Partial<Goal> = {}): Goal => ({ ...base, key, name: key, order: 0, milestones: done.map((d, i) => ({ id: `${i}`, text: `step ${i}`, ...(d ? { done: d } : {}) })), ...o });

test("a month still running is set against the same days of the month before", () => {
  const d = data({ days: [{ key: "2027-01-02", rating: 4 }, { key: "2027-01-20", rating: 10 }, { key: "2027-02-01", rating: 6 }, { key: "2027-02-03", rating: 9 }] });
  const feb = monthOf("2027-02-01", "2027-02-03", d);
  expect(feb.running).toBe(true);
  expect(feb.now.rating).toBe(7.5);
  expect(feb.before!.rating).toBe(4);
  expect(feb.best).toEqual({ date: "2027-02-03", rating: 9 });
  // over, it is month against month, whatever their lengths
  expect(monthOf("2027-02-01", "2027-02-28", d)).toMatchObject({ running: false, before: { rating: 7 } });
  expect(monthOf("2027-01-01", "2027-02-03", d).before).toBeNull();
});

test("a week's average covers only its days in the month, and blank days are not zeros", () => {
  // 1 January 2027 is a Friday
  const m = monthOf("2027-01-01", "2027-01-31", data({ days: [{ key: "2026-12-31", rating: 1 }, { key: "2027-01-01", rating: 6 }, { key: "2027-01-03", rating: 9 }, { key: "2027-01-12", rating: 5 }] }));
  expect(m.weeks).toEqual([{ from: "2027-01-01", to: "2027-01-03", average: 7.5 }, { from: "2027-01-11", to: "2027-01-17", average: 5 }]);
  expect(m.ratings).toHaveLength(31);
});

test("habits: skipped days are left out, areas add up, the best kept and longest run are named", () => {
  const days = Array.from({ length: 10 }, (_, i) => addDays("2027-01-01", i));
  const m = monthOf("2027-01-01", "2027-01-10", data({
    habits: [habit("run", { area: "health" }), habit("sleep", { area: "health", order: 1 }), habit("read", { area: "learning", order: 2 }), habit("late", { order: 3, schedules: [{ from: "2027-01-09", days: [5, 6] }] })],
    ticks: [...days.slice(0, 5).map((x) => tick("run", x)), tick("run", days[5], "skipped"), tick("run", days[6]), ...days.slice(0, 4).map((x) => tick("sleep", x)), ...days.map((x) => tick("read", x)), tick("late", "2027-01-09"), tick("late", "2027-01-10")],
  }));
  expect(m.habits.map((h) => [h.habit.key, h.done, h.due])).toEqual([["run", 6, 9], ["sleep", 4, 10], ["read", 10, 10], ["late", 2, 2]]);
  expect(m.areas).toEqual([{ area: "health", done: 10, due: 19 }, { area: "learning", done: 10, due: 10 }]);
  expect(m.streak).toMatchObject({ habit: { key: "read" }, count: 10, unit: "day" });
  expect(m.keptBest!.habit.key).toBe("read");
  // a skip in the middle neither adds nor breaks
  expect(monthOf("2027-01-01", "2027-01-07", data({ habits: [habit("run")], ticks: [...days.slice(0, 5).map((x) => tick("run", x)), tick("run", days[5], "skipped"), tick("run", days[6])] })).streak!.count).toBe(6);
});

test("achievements are what was starred and the steps ticked in the month", () => {
  const m = monthOf("2027-01-01", "2027-01-31", data({
    days: [{ key: "2027-01-04", photo: "p", photoStar: true, note: "n", learnings: [{ text: "a", star: true }, { text: "b" }] }, { key: "2027-01-02", note: "kept", noteStar: true }],
    goals: [goal("career", ["2027-01-03", null, "2027-02-01"]), goal("gone", ["2027-01-05"], { deleted: true })],
  }));
  expect(m.achievements.map((a) => `${a.date.slice(8)} ${a.kind}`)).toEqual(["02 note", "03 milestone", "04 photo", "04 learning"]);
  expect(m.learnings).toHaveLength(2);
});

test("goals belong to the years they were worked on, meant for, or are open in", () => {
  const goals = [goal("open", [null]), goal("done26", ["2026-05-01"]), goal("for28", [null], { month: "2028-03" }), goal("half", ["2026-05-01", null])];
  const keys = (year: number, today = "2027-06-01") => goalsOf(year, today, goals).map((g) => g.key).sort();
  expect(keys(2027)).toEqual(["for28", "half", "open"]);
  expect(keys(2026)).toEqual(["done26", "half"]);
  expect(problem({ table: "goals", key: "g", patch: { name: "x", order: 0, milestones: [{ id: "1", text: "a" }], month: "2027-06" } }, undefined)).toBeNull();
  for (const patch of [{ month: "2027-13" }, { milestones: [{ id: "1", text: "a" }, { id: "1", text: "b" }] }, { milestones: [{ id: "1", text: "" }] }, { area: "weather" }])
    expect(problem({ table: "goals", key: "g", patch }, goal("g", [null]))).toMatch(/cannot/);
  expect(problem({ table: "reflections", key: "m:2027-01", patch: { well: "a", rating: 8 } }, undefined)).toBeNull();
  expect(problem({ table: "reflections", key: "m:2027-1", patch: { well: "a" } }, undefined)).toBe("Unknown item");
});

test("the year starts at the first entry and is finished on 31 December", () => {
  expect(yearReview(2027, "2027-06-01", data({ habits: [habit("h")] }))).toBeNull();
  const days = Array.from({ length: 60 }, (_, i) => addDays("2027-03-10", i));
  const d = data({
    habits: [habit("h")], ticks: days.slice(5, 12).map((x) => tick("h", x)),
    // Saturdays are the good ones
    days: days.map((key, i) => ({ key, mood: (Date.parse(key) / 864e5 + 4) % 7 === 6 ? "great" as const : "okay" as const, rating: key < "2027-04-01" ? 5 : 8, photo: `p${i}`, ...(i === 0 ? { photoStar: true } : {}) })),
  });
  const y = yearReview(2027, "2027-05-20", d)!;
  expect(y).toMatchObject({ from: "2027-03-10", to: "2027-05-20", finished: false, days: 60, bestMonth: { first: "2027-05-01", rating: 8 }, streak: { count: 7 }, brightest: 5 });
  expect(y.photos).toHaveLength(9);
  expect(y.photos[0].key).toBe("p0");
  // days before the first entry do not count as missed
  expect(y.totals.habitsDue).toBe(72);
  expect(yearReview(2027, "2027-12-31", d)!.finished).toBe(true);
  expect(yearReview(2027, "2028-02-01", d)).toMatchObject({ finished: true, to: "2027-12-31" });
  expect(["2027-01-31", "2027-02-28", "2028-02-28"].map(isMonthEnd)).toEqual([true, true, false]);
});

test("a look back is at least a week old and stays the same all day", () => {
  expect(lookBack("2027-01-10", data({ days: [{ key: "2027-01-04", photo: "p" }, { key: "2027-01-01", mood: "good" }] }))).toBeNull();
  const d = data({ days: [{ key: "2027-01-01", learnings: [{ text: "a" }] }, { key: "2027-01-02", photo: "p" }] });
  expect(lookBack("2027-01-20", d)).toEqual(lookBack("2027-01-20", d));
  expect(new Set(Array.from({ length: 8 }, (_, i) => lookBack(addDays("2027-01-20", i), d)!.date)).size).toBe(2);
});

test("reminder times follow the clock on the wall", () => {
  const at = (s: string) => Date.parse(s);
  const iso = (n: number) => new Date(n).toISOString();
  expect(iso(nextTime(at("2027-01-05T10:00:00Z"), "21:00", "Asia/Kolkata"))).toBe("2027-01-05T15:30:00.000Z");
  // exactly now is tomorrow, so a run never books itself again at once
  expect(iso(nextTime(at("2027-01-05T15:30:00Z"), "21:00", "Asia/Kolkata"))).toBe("2027-01-06T15:30:00.000Z");
  // clocks change on 14 March 2027 in New York: still nine in the evening
  expect(iso(nextTime(at("2027-03-13T12:00:00Z"), "21:00", "America/New_York"))).toBe("2027-03-14T02:00:00.000Z");
  expect(iso(nextTime(at("2027-03-14T12:00:00Z"), "21:00", "America/New_York"))).toBe("2027-03-15T01:00:00.000Z");
  // half past two does not exist that morning
  expect(clockIn("America/New_York", nextTime(at("2027-03-14T06:00:00Z"), "02:30", "America/New_York")).date).toBe("2027-03-14");
  expect(dayIn("Asia/Kolkata", at("2027-01-05T20:00:00Z"))).toBe("2027-01-05"); // half past one in the morning
  expect(dayIn("Asia/Kolkata", at("2027-01-05T20:00:00Z"), 0)).toBe("2027-01-06");
  expect([isZone("Asia/Kolkata"), isZone("Nowhere/At_All"), isZone("")]).toEqual([true, false, false]);
  expect([isPushAddress("https://web.push.apple.com/abc"), isPushAddress("https://updates.push.services.mozilla.com/wpush/v2/x"), isPushAddress("https://notpush.apple.com.x/")]).toEqual([true, true, false]);
});
