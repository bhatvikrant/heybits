import type { Habit, Kind, Task } from "@shared/model";

/** A colour for a thing that has none of its own: always the same one, and the same on the list, the timeline and the picture. */
const ALL = [
  { fill: "bg-lime poster", hex: "#d5e65a" }, { fill: "bg-blue poster", hex: "#9aaefe" }, { fill: "bg-peach poster", hex: "#fbb795" }, { fill: "bg-teal poster", hex: "#8ccbbd" },
  { fill: "bg-yellow poster", hex: "#f6cc59" }, { fill: "bg-navy on-dark", hex: "#3a48c0", light: true }, { fill: "bg-pink poster", hex: "#f0a3bb" }, { fill: "bg-green on-dark", hex: "#215850", light: true },
] as { fill: string; hex: string; light?: boolean }[];
export type Colour = (typeof ALL)[number];

const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export const colourOf = (x: { task?: Task; habit?: Habit }): Colour => (x.habit ? ALL[(Math.round(x.habit.order) % 8 + 8) % 8] : ALL[hash((x.task?.title ?? "").toLowerCase()) % 8]);
export const FIXED: Colour = { fill: "bg-coal on-dark", hex: "#141414", light: true };
export const KIND_LABEL: Record<Kind, string> = { work: "Work", study: "Study", sleep: "Sleep", other: "Other" };
