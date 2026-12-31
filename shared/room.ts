/** Points, and what they buy. Points are counted from what was done, never stored, so two devices cannot disagree. */
import type { Day, Focus, Settings, Task, Tick } from "./model.ts";

export const PER_ITEM = 10;
export const PER_FOCUS_MIN = 4;
export const PER_RATED_DAY = 20;
/** This many sessions in a day earn the present at the end of the row. */
export const SESSIONS = 5;
export const SESSIONS_BONUS = 500;
const PER_LEVEL = 300;

export const SHELVES = ["clothes", "room", "decor", "pets"] as const;
export type Shelf = (typeof SHELVES)[number];
export type Thing = { key: string; label: string; price: number; shelf: Shelf };
export const THINGS: Thing[] = [
  { key: "scarf", label: "Scarf", price: 200, shelf: "clothes" }, { key: "cap", label: "Party hat", price: 250, shelf: "clothes" }, { key: "glasses", label: "Glasses", price: 300, shelf: "clothes" }, { key: "bow", label: "Bow tie", price: 150, shelf: "clothes" },
  { key: "shelf", label: "Shelf", price: 300, shelf: "room" }, { key: "rug", label: "Wavy rug", price: 300, shelf: "room" }, { key: "table", label: "Side table", price: 400, shelf: "room" }, { key: "bookcase", label: "Bookcase", price: 500, shelf: "room" },
  { key: "plant", label: "Hanging plant", price: 250, shelf: "decor" }, { key: "lights", label: "String lights", price: 200, shelf: "decor" }, { key: "lamp", label: "Lamp", price: 400, shelf: "decor" }, { key: "books", label: "Books", price: 150, shelf: "decor" }, { key: "radio", label: "Radio", price: 350, shelf: "decor" },
  { key: "cat", label: "Cat", price: 800, shelf: "pets" }, { key: "fish", label: "Goldfish", price: 500, shelf: "pets" }, { key: "bird", label: "Bird", price: 600, shelf: "pets" },
];

export type Purse = { earned: number; left: number; level: number; /** How far into the level, 0 to 1. */ into: number };
export function purse(d: { ticks: ReadonlyMap<string, Tick>; tasks: ReadonlyMap<string, Task>; days: ReadonlyMap<string, Day>; focus: ReadonlyMap<string, Focus> }, settings: Pick<Settings, "room"> | undefined): Purse {
  const count = <T>(xs: Iterable<T>, f: (x: T) => boolean) => { let n = 0; for (const x of xs) if (f(x)) n++; return n; };
  const items = count(d.ticks.values(), (t) => t.state === "done") + count(d.tasks.values(), (t) => t.done && !t.deleted);
  const sessions = new Map<string, number>();
  let mins = 0;
  for (const f of d.focus.values()) { mins += f.mins; sessions.set(f.date, (sessions.get(f.date) ?? 0) + 1); }
  const earned = items * PER_ITEM + mins * PER_FOCUS_MIN + count(sessions.values(), (n) => n >= SESSIONS) * SESSIONS_BONUS + count(d.days.values(), (x) => !!x.rating) * PER_RATED_DAY;
  const spent = THINGS.reduce((n, t) => n + (settings?.room?.includes(t.key) ? t.price : 0), 0);
  return { earned, left: Math.max(0, earned - spent), level: Math.floor(earned / PER_LEVEL) + 1, into: (earned % PER_LEVEL) / PER_LEVEL };
}
