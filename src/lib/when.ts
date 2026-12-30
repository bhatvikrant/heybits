import { timeText } from "@shared/dates";

/** "7 pm, after dinner": when something is meant to happen, or undefined when nothing was said. */
export function when(time?: string, cue?: string): string | undefined {
  if (!time || !cue) return time ? timeText(time) : cue;
  return `${timeText(time)}, ${/^[A-Z][a-z]/.test(cue) ? cue[0].toLowerCase() + cue.slice(1) : cue}`;
}
