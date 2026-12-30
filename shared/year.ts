/** A year of days as a heatmap: how strong each square is. */
import { addDays } from "./dates.ts";
import type { Mood, Task } from "./model.ts";
import { dayItems } from "./rules.ts";
import type { WeekData } from "./week.ts";

/** 0 is a blank square: nothing recorded, never a bad mark. */
export type Level = 0 | 1 | 2 | 3 | 4 | 5;
export type YearDay = { date: string; done: number; due: number; mood?: Mood; rating?: number };

export function yearDays(year: number, d: WeekData): YearDay[] {
  const byDate = new Map<string, Task[]>();
  for (const t of d.tasks.values()) if (t.date.startsWith(`${year}-`)) byDate.set(t.date, [...(byDate.get(t.date) ?? []), t]);
  const out: YearDay[] = [];
  for (let date = `${year}-01-01`; date.startsWith(`${year}-`); date = addDays(date, 1)) {
    const { done, due } = dayItems(date, d.habits.values(), d.ticks, byDate.get(date) ?? []);
    const day = d.days.get(date);
    out.push({ date, done, due, mood: day?.mood, rating: day?.rating });
  }
  return out;
}

/** The strongest square is a whole list done, and only that. */
export const doneLevel = (done: number, due: number): Level => (!due || !done ? 0 : done >= due ? 5 : (Math.min(4, Math.ceil((done / due) * 4)) as Level));
export const ratingLevel = (r: number | undefined): Level => (r ? (Math.ceil(r / 2) as Level) : 0);
const MOODS: Mood[] = ["bad", "low", "okay", "good", "great"];
export const moodLevel = (m: Mood | undefined): Level => (m ? ((MOODS.indexOf(m) + 1) as Level) : 0);
