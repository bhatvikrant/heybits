import { timeText } from "@shared/dates";
import type { Unit, WeekCount } from "@shared/rules";

const inside = (cue: string) => (/^[A-Z][a-z]/.test(cue) ? cue[0].toLowerCase() + cue.slice(1) : cue);
/** "7 pm, after dinner": when something is meant to happen, or undefined when nothing was said. */
export function when(time?: string, cue?: string): string | undefined {
  if (!time || !cue) return time ? timeText(time) : cue;
  return `${timeText(time)}, ${inside(cue)}`;
}

/** "1 of 3 this week, after work"; once the number is reached there is nothing left to prompt. */
export function weekNote(w: WeekCount, which: "this week" | "that week", time?: string, cue?: string): string {
  if (w.done >= w.times) return `Done for ${which}, ${w.done} of ${w.times}`;
  const at = when(time, cue);
  return `${w.done} of ${w.times} ${which}${at ? `, ${inside(at)}` : ""}`;
}

export const runText = (count: number, unit: Unit): string => `${count} ${unit}${count === 1 ? "" : "s"}`;
