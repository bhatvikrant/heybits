import { expect, test } from "vitest";
import { addDays } from "../../shared/dates";
import { problem, tickKey, type Habit, type Tick } from "../../shared/model";
import { anyDay, planDay } from "../../shared/plan";
import { monthOf } from "../../shared/review";
import { dayItems, isDue, reschedule, streak, weekCount } from "../../shared/rules";
import { habitWeek, totals } from "../../shared/week";

// 4 January 2027 is a Monday
const MON = "2027-01-04";
const EVERY = [0, 1, 2, 3, 4, 5, 6];
const gym = (o: Partial<Habit> = {}): Habit => ({ key: "gym", name: "Gym", icon: "x", order: 0, stamps: {}, schedules: [{ from: MON, days: EVERY, times: 3 }], ...o });
/** Offsets from the Monday. */
const marks = (done: number[], skipped: number[] = []) => new Map([...done.map((n) => [n, "done"] as const), ...skipped.map((n) => [n, "skipped"] as const)].map(([n, state]) => {
  const date = addDays(MON, n); const key = tickKey("gym", date);
  return [key, { key, habit: "gym", date, state, stamps: {} } as Tick];
}));
const data = (h: Habit, ticks: Map<string, Tick>): Parameters<typeof monthOf>[2] => ({ habits: new Map([[h.key, h]]), ticks, tasks: new Map(), days: new Map(), goals: new Map() });
const week = (from = 0) => Array.from({ length: 7 }, (_, i) => addDays(MON, from + i));

test("a day counts only when it was done, or could no longer be put off", () => {
  const due = (done: number[]) => week().map((d) => (isDue(gym(), d, marks(done)) && !done.includes(week().indexOf(d)) ? "x" : done.includes(week().indexOf(d)) ? "o" : "."));
  expect(due([]).join("")).toBe("....xxx");
  expect(due([0]).join("")).toBe("o....xx");
  expect(due([0, 2, 4]).join("")).toBe("o.o.o..");
  expect(due([5]).join("")).toBe("....xox");
  expect(due([4, 5, 6]).join("")).toBe("....ooo");
});

test("whatever was done, a finished week adds up to the number aimed for", () => {
  for (let set = 0; set < 128; set++) for (const times of [1, 3, 6]) {
    const done = EVERY.filter((d) => set & (1 << d));
    const t = totals(week(), data(gym({ schedules: [{ from: MON, days: EVERY, times }] }), marks(done)));
    expect([t.habitsDone, t.habitsDue]).toEqual([done.length, Math.max(done.length, times)]);
  }
});

test("on the list every day, and the day is complete without it until it has to be done", () => {
  const items = (n: number, done: number[], skipped: number[] = []) => dayItems(addDays(MON, n), [gym()], marks(done, skipped), []);
  expect(items(1, [])).toMatchObject({ done: 0, due: 0, habits: [{ state: "none", week: { done: 0, times: 3 } }] });
  expect(items(1, [1])).toMatchObject({ done: 1, due: 1, habits: [{ state: "done" }] });
  expect(items(5, [])).toMatchObject({ done: 0, due: 1 });
  // skipped on Tuesday: the whole week is, but doing it still counts
  expect(items(6, [], [1])).toMatchObject({ due: 0, habits: [{ state: "skipped" }] });
  expect(items(6, [6], [1])).toMatchObject({ done: 1, due: 1, habits: [{ state: "done" }] });
});

test("a week it began, changed or stopped in cannot fall short", () => {
  const late = gym({ schedules: [{ from: addDays(MON, 3), days: EVERY, times: 3 }] });
  expect(totals(week(), data(late, marks([3]))).habitsDue).toBe(1);
  const stopped = gym({ schedules: reschedule(gym().schedules, addDays(MON, 5), []) });
  expect(totals(week(), data(stopped, marks([]))).habitsDue).toBe(0);
  // raised on Thursday from three to four: still a whole week of it, aimed at the new number
  const raised = gym({ schedules: reschedule(gym().schedules, addDays(MON, 3), EVERY, 4) });
  expect(weekCount(raised, MON, marks([0]))).toEqual({ done: 1, times: 4, skipped: false, whole: true });
  expect(reschedule(raised.schedules, addDays(MON, 3), EVERY, 3)).toEqual(gym().schedules);
  expect(reschedule(gym().schedules, addDays(MON, 3), EVERY)).toHaveLength(2);
});

test("its streak is in weeks; a skipped week and the one still running do not break it", () => {
  const good = (w: number) => [w * 7, w * 7 + 2, w * 7 + 5];
  const at = (n: number, done: number[], skipped: number[] = []) => streak(gym(), marks(done, skipped), addDays(MON, n));
  expect(at(16, [...good(0), ...good(1)])).toEqual({ current: 2, longest: 2, unit: "week" });
  expect(at(19, [...good(0), ...good(1), ...good(2)]).current).toBe(3); // reached before the week is over
  expect(at(23, [...good(0), ...good(1), 14]).current).toBe(0);
  expect(at(30, [...good(0), ...good(1), ...good(3)], [15]).current).toBe(3);
  // from every day to a number: counted afresh, in weeks
  const changed = gym({ schedules: [{ from: MON, days: EVERY }, { from: addDays(MON, 7), days: EVERY, times: 3 }] });
  expect(streak(changed, marks([...EVERY, ...good(1), ...good(2)]), addDays(MON, 21))).toEqual({ current: 2, longest: 2, unit: "week" });
  const back = gym({ schedules: [{ from: MON, days: EVERY, times: 3 }, { from: addDays(MON, 7), days: EVERY }] });
  expect(streak(back, marks([...good(0), 7, 8, 9]), addDays(MON, 9))).toEqual({ current: 3, longest: 3, unit: "day" });
});

test("the week, month and plan", () => {
  const good = [0, 2, 5, 7, 9, 12, 14, 16, 19];
  const d = data(gym(), marks(good));
  expect(habitWeek(MON, addDays(MON, 9), d)[0]).toMatchObject({ done: 3, due: 3, cells: ["done", "off", "done", "off", "off", "done", "off"] });
  expect(habitWeek(addDays(MON, 21), addDays(MON, 21), d)[0]).toMatchObject({ done: 0, due: 3 });
  const m = monthOf("2027-01-01", "2027-01-31", d);
  expect(m.streak).toMatchObject({ count: 3, unit: "week" });
  expect(m.habits[0]).toMatchObject({ done: 9, due: 12 });
  expect(planDay(addDays(MON, 1), d).habits).toHaveLength(0);
  expect(planDay(MON, d).habits).toMatchObject([{ done: true }]);
  expect(anyDay(MON, d)).toMatchObject([{ habit: { key: "gym" }, week: { done: 3, times: 3 } }]);
  expect(anyDay(addDays(MON, -7), d)).toEqual([]);
});

test("only sensible numbers are stored", () => {
  const with_ = (s: object) => problem({ table: "habits", key: "h", patch: { name: "x", icon: "x", order: 0, schedules: [{ from: MON, days: EVERY, ...s }] } }, undefined);
  expect(with_({ times: 3 })).toBeNull();
  expect(with_({})).toBeNull();
  for (const s of [{ times: 0 }, { times: 7 }, { times: 2.5 }, { times: "3" }, { times: 3, days: [0] }]) expect(with_(s)).toMatch(/cannot/);
});
