/** Looking back on a month or a year. Worked out each time from what was entered, so a late edit corrects it. */
import { addDays, addMonths, daysBetween, monthDays, weekday } from "./dates.ts";
import { AREAS, MOODS, type Area, type Goal, type Habit, type Mood } from "./model.ts";
import { STREAK_SHOWN_FROM, isScheduled, startOf, stateOn } from "./rules.ts";
import { mondayOf, totals, type Totals, type WeekData } from "./week.ts";

export type ReviewData = WeekData & { goals: ReadonlyMap<string, Goal> };

export type Kept = { done: number; due: number };
export type HabitKept = Kept & { habit: Habit };
/** How often each habit was done when it was due, leaving out skipped days. */
export function habitsKept(dates: string[], d: Pick<WeekData, "habits" | "ticks">): HabitKept[] {
  return [...d.habits.values()].sort((a, b) => a.order - b.order || a.key.localeCompare(b.key)).flatMap((habit) => {
    let [done, due] = [0, 0];
    for (const date of dates) {
      const state = stateOn(habit, date, d.ticks);
      if (state === "done") { done++; due++; } else if (state === "none" && date >= startOf(habit) && isScheduled(habit, date)) due++;
    }
    return due ? [{ habit, done, due }] : [];
  });
}

export function areasKept(habits: HabitKept[]): (Kept & { area: Area })[] {
  return AREAS.flatMap((area) => {
    const mine = habits.filter((h) => h.habit.area === area);
    return mine.length ? [{ area, done: mine.reduce((n, h) => n + h.done, 0), due: mine.reduce((n, h) => n + h.due, 0) }] : [];
  });
}

/** The longest run of scheduled days done within these days; null when none is long enough to name. */
export function longestRun(dates: string[], today: string, d: Pick<WeekData, "habits" | "ticks">): { habit: Habit; days: number } | null {
  let best: { habit: Habit; days: number } | null = null;
  for (const habit of [...d.habits.values()].sort((a, b) => a.order - b.order)) {
    let run = 0;
    for (const date of dates) {
      const state = stateOn(habit, date, d.ticks);
      if (state === "done") { if (++run >= STREAK_SHOWN_FROM && run > (best?.days ?? 0)) best = { habit, days: run }; }
      else if (state === "none" && date !== today && isScheduled(habit, date)) run = 0;
    }
  }
  return best;
}

export const moodCounts = (dates: string[], d: Pick<WeekData, "days">): { mood: Mood; days: number }[] =>
  MOODS.map((mood) => ({ mood, days: dates.filter((x) => d.days.get(x)?.mood === mood).length }));

export type Photo = { date: string; key: string; star: boolean };
export type Learned = { date: string; text: string; star: boolean };
/** Something starred, or a goal's step. */
export type Achievement = { date: string; id: string } & ({ kind: "photo"; photo: string } | { kind: "learning" | "note"; text: string } | { kind: "milestone"; text: string; goal: string });

const photosIn = (dates: string[], d: Pick<WeekData, "days">): Photo[] =>
  dates.flatMap((date) => { const x = d.days.get(date); return x?.photo ? [{ date, key: x.photo, star: !!x.photoStar }] : []; });
const learnedIn = (dates: string[], d: Pick<WeekData, "days">): Learned[] =>
  dates.flatMap((date) => (d.days.get(date)?.learnings ?? []).map((l) => ({ date, text: l.text, star: !!l.star })));

export function achievements(dates: string[], d: Pick<ReviewData, "days" | "goals">): Achievement[] {
  const [from, to] = [dates[0], dates[dates.length - 1]];
  const steps = [...d.goals.values()].filter((g) => !g.deleted).flatMap((g) => g.milestones.flatMap((m): Achievement[] =>
    m.done && m.done >= from && m.done <= to ? [{ date: m.done, id: `${g.key}/${m.id}`, kind: "milestone", text: m.text, goal: g.name }] : []));
  const starred = dates.flatMap((date): Achievement[] => {
    const x = d.days.get(date);
    if (!x) return [];
    return [
      ...(x.photo && x.photoStar ? [{ date, id: `${date}/photo`, kind: "photo" as const, photo: x.photo }] : []),
      ...(x.learnings ?? []).flatMap((l, i) => (l.star ? [{ date, id: `${date}/${i}`, kind: "learning" as const, text: l.text }] : [])),
      ...(x.note && x.noteStar ? [{ date, id: `${date}/note`, kind: "note" as const, text: x.note }] : []),
    ];
  });
  return [...steps, ...starred].sort((a, b) => a.date.localeCompare(b.date));
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export type Month = {
  now: Totals;
  /** The month before, up to the same day while this one is still running. Null when nothing was recorded in it. */
  before: Totals | null;
  running: boolean;
  ratings: { date: string; rating?: number }[];
  /** The average of each Monday-to-Sunday week's days that fall in the month. */
  weeks: { from: string; to: string; average: number }[];
  moods: { mood: Mood; days: number }[];
  habits: HabitKept[];
  areas: (Kept & { area: Area })[];
  best: { date: string; rating: number } | null;
  streak: { habit: Habit; days: number } | null;
  keptBest: HabitKept | null;
  photos: Photo[]; learnings: Learned[]; achievements: Achievement[];
};

/** A habit due less often than this in a month has not shown much either way. */
const ENOUGH = 4;

/** `first` is the first of the month. */
export function monthOf(first: string, today: string, d: ReviewData): Month {
  const all = monthDays(first);
  const dates = all.filter((x) => x <= today);
  const running = today < all[all.length - 1];
  const earlier = monthDays(addMonths(first, -1));
  const before = totals(running ? earlier.slice(0, dates.length) : earlier, d);
  const ratings = all.map((date) => ({ date, rating: d.days.get(date)?.rating }));
  const weeks = [...new Set(all.map(mondayOf))].flatMap((monday) => {
    const days = ratings.filter((r) => mondayOf(r.date) === monday);
    const rated = days.flatMap((r) => r.rating ?? []);
    return rated.length ? [{ from: days[0].date, to: days[days.length - 1].date, average: mean(rated) }] : [];
  });
  const rated = ratings.flatMap((r) => (r.rating ? [{ date: r.date, rating: r.rating }] : []));
  const habits = habitsKept(dates, d);
  const contenders = habits.filter((h) => h.due >= ENOUGH && h.done);
  return {
    now: totals(dates, d), before: before.any ? before : null, running, ratings, weeks,
    moods: moodCounts(dates, d), habits, areas: areasKept(habits),
    best: rated.length > 1 ? rated.reduce((a, b) => (b.rating >= a.rating ? b : a)) : null,
    streak: longestRun(dates, today, d),
    keptBest: contenders.length > 1 ? contenders.reduce((a, b) => (b.done / b.due > a.done / a.due || (b.done / b.due === a.done / a.due && b.done > a.done) ? b : a)) : null,
    photos: photosIn(dates, d), learnings: learnedIn(dates, d), achievements: achievements(dates, d),
  };
}

/** The last evening of a month is when the app suggests looking back on it. */
export const isMonthEnd = (date: string): boolean => addDays(date, 1).endsWith("-01");

export type YearReview = {
  year: number; from: string; to: string;
  /** 31 December has come: this is the finished one. */
  finished: boolean;
  /** Days with anything recorded. */
  days: number;
  totals: Totals;
  bestMonth: { first: string; rating: number } | null;
  streak: { habit: Habit; days: number } | null;
  moods: { mood: Mood; days: number }[];
  /** The weekday most often great or good, when one stands out. 0 is Monday. */
  brightest: number | null;
  photos: Photo[]; learnings: Learned[]; achievements: Achievement[];
  goals: Goal[];
};
const MANY_PHOTOS = 9;

/** The year so far, from the first thing entered in it; null when there is nothing yet. */
export function yearReview(year: number, today: string, d: ReviewData): YearReview | null {
  const [start, end] = [`${year}-01-01`, `${year}-12-31`];
  const to = today < end ? today : end;
  const within = (x: string) => x >= start && x <= to;
  const used = new Set<string>();
  for (const [date, x] of d.days) if (within(date) && (x.mood || x.rating || x.note || x.photo || x.learnings?.length)) used.add(date);
  for (const t of d.ticks.values()) if (t.state === "done" && within(t.date)) used.add(t.date);
  for (const t of d.tasks.values()) if (t.done && !t.deleted && within(t.date)) used.add(t.date);
  for (const g of d.goals.values()) if (!g.deleted) for (const m of g.milestones) if (m.done && within(m.done)) used.add(m.done);
  if (!used.size) return null;
  const from = [...used].reduce((a, b) => (a < b ? a : b));
  const dates = Array.from({ length: daysBetween(from, to) + 1 }, (_, i) => addDays(from, i));

  const months = Array.from({ length: 12 }, (_, m) => addMonths(start, m)).flatMap((first) => {
    const r = dates.filter((x) => x.slice(0, 7) === first.slice(0, 7)).flatMap((x) => d.days.get(x)?.rating ?? []);
    return r.length >= 3 ? [{ first, rating: mean(r) }] : [];
  });
  const byDay = Array.from({ length: 7 }, (_, w) => {
    const moods = dates.filter((x) => weekday(x) === w).flatMap((x) => d.days.get(x)?.mood ?? []);
    return { w, n: moods.length, share: moods.length ? moods.filter((m) => m === "great" || m === "good").length / moods.length : 0 };
  });
  const ranked = [...byDay].sort((a, b) => b.share - a.share);
  const photos = photosIn(dates, d);
  // starred ones first, then those of the best days, shown in the order they were taken
  const favourites = [...photos].sort((a, b) => +b.star - +a.star || (d.days.get(b.date)?.rating ?? 0) - (d.days.get(a.date)?.rating ?? 0) || b.date.localeCompare(a.date))
    .slice(0, MANY_PHOTOS).sort((a, b) => a.date.localeCompare(b.date));
  return {
    year, from, to, finished: today >= end, days: used.size,
    totals: totals(dates, d),
    bestMonth: months.length > 1 ? months.reduce((a, b) => (b.rating >= a.rating ? b : a)) : null,
    streak: longestRun(dates, today, d),
    moods: moodCounts(dates, d),
    brightest: byDay.every((x) => x.n >= 3) && ranked[0].share > ranked[1].share ? ranked[0].w : null,
    photos: favourites, learnings: learnedIn(dates, d), achievements: achievements(dates, d),
    goals: goalsOf(year, today, d.goals.values()),
  };
}

export const stepsDone = (g: Pick<Goal, "milestones">): number => g.milestones.filter((m) => m.done).length;
/** Every step is ticked. */
export const isReached = (g: Pick<Goal, "milestones">): boolean => g.milestones.length > 0 && stepsDone(g) === g.milestones.length;

/** The goals that belong to a year: worked on in it, meant for it, or, this year, still open. */
export function goalsOf(year: number, today: string, goals: Iterable<Goal>): Goal[] {
  const y = String(year);
  const now = today.startsWith(y);
  return [...goals].filter((g) => !g.deleted && (g.month?.startsWith(y) || g.milestones.some((m) => m.done?.startsWith(y)) || (now && !isReached(g))))
    .sort((a, b) => +isReached(a) - +isReached(b) || a.order - b.order || a.key.localeCompare(b.key));
}

/** On a quiet day, a photo or learning from at least a week ago. The same one all day. */
export function lookBack(today: string, d: Pick<WeekData, "days">): { date: string; photo?: string; text?: string } | null {
  const old = [...d.days].filter(([date, x]) => date <= addDays(today, -7) && (x.photo || x.learnings?.length)).map(([date]) => date).sort();
  if (!old.length) return null;
  const n = daysBetween("2020-01-01", today);
  const day = d.days.get(old[(n * 7919) % old.length])!;
  return { date: day.key, photo: day.photo, text: day.learnings?.[n % day.learnings.length]?.text };
}
