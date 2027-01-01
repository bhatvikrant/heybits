/** The day by the hour: what takes up time, what is free, and a gentler plan when a day goes wrong. Minutes count from midnight; the night after a day runs past 1440. */
import { DAY_START, addDays, isTime, timeOrder, weekday } from "./dates.ts";
import type { Commitment, Goal, Habit, Kind, Task, Tick } from "./model.ts";
import { dayItems, leftovers } from "./rules.ts";

export type PlanData = { habits: ReadonlyMap<string, Habit>; ticks: ReadonlyMap<string, Tick>; tasks: ReadonlyMap<string, Task>; commitments: ReadonlyMap<string, Commitment>; days?: ReadonlyMap<string, { light?: boolean }> };
/** What a thing with a time and no length is taken to need. */
export const DEFAULT_MINS = 30;
export const clock = (m: number): string => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`;
export const span = (m: number): string => { const [h, r] = [Math.floor(m / 60), Math.round(m % 60)]; return [h ? `${h} h` : "", r || !h ? `${r} min` : ""].filter(Boolean).join(" "); };
/** A third of the time, never under ten minutes: enough to still count as showing up. */
export const shortOf = (mins: number): number => Math.min(mins, Math.max(10, Math.round(mins / 15) * 5));

export type Block = { key: string; name: string; start: number; end: number; done: boolean; /** One left behind when the task was given another day is not here. */ kind: "task" | "habit" | Kind; task?: Task; habit?: Habit; commitment?: Commitment };

/** The hours a commitment takes on a day, the end of last night's included. */
function taken(date: string, c: Commitment): { start: number; end: number }[] {
  const [s, e] = [timeOrder(c.start, 0), timeOrder(c.end, 0)];
  const over = e <= s;
  return [
    ...(over && c.days.includes(weekday(addDays(date, -1))) && e > 0 ? [{ start: 0, end: e }] : []),
    ...(c.days.includes(weekday(date)) ? [{ start: s, end: over ? e + 1440 : e }] : []),
  ];
}

/** Everything with a time on a day, by when it starts. */
export function blocksOf(date: string, d: PlanData, dayStart = DAY_START): Block[] {
  const s = dayItems(date, d.habits.values(), d.ticks, d.tasks.values(), dayStart);
  const light = !!d.days?.get(date)?.light;
  const at = (time: string, mins = DEFAULT_MINS) => { const start = timeOrder(time, dayStart); return { start, end: start + mins }; };
  return [
    ...[...d.commitments.values()].filter((c) => !c.deleted).flatMap((c) => taken(date, c).map((t, i): Block => ({ key: `${c.key}:${i}`, name: c.title, ...t, done: false, kind: c.kind, commitment: c }))),
    ...s.tasks.filter((t) => t.time && (t.done || !t.movedTo)).map((task): Block => ({ key: task.key, name: task.title, ...at(task.time!, task.mins), done: task.done, kind: "task", task })),
    ...s.habits.filter((h) => h.habit.time && h.state !== "skipped" && (!h.week || h.due)).map(({ habit, state }): Block => ({ key: habit.key, name: habit.name, ...at(habit.time!, habit.mins && light ? shortOf(habit.mins) : habit.mins), done: state === "done", kind: "habit", habit })),
  ].sort((a, b) => a.start - b.start || b.end - a.end || a.key.localeCompare(b.key));
}

/** What is left between the blocks. */
export function gaps(blocks: Pick<Block, "start" | "end">[], from: number, to: number, least = 15): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = [];
  let at = from;
  for (const b of [...blocks].sort((a, c) => a.start - c.start)) {
    if (Math.min(b.start, to) - at >= least) out.push({ start: at, end: Math.min(b.start, to) });
    at = Math.max(at, b.end);
  }
  if (to - at >= least) out.push({ start: at, end: to });
  return out;
}

/** Blocks that overlap stand side by side. */
export function lanes<T extends Pick<Block, "start" | "end">>(blocks: T[]): (T & { lane: number; of: number })[] {
  const out: (T & { lane: number; of: number })[] = [];
  let group: (T & { lane: number; of: number })[] = [];
  let until = -1;
  const close = () => { const of = Math.max(0, ...group.map((g) => g.lane)) + 1; for (const g of group) g.of = of; group = []; };
  for (const b of [...blocks].sort((a, c) => a.start - c.start)) {
    if (b.start >= until) close();
    const busy = new Set(group.filter((g) => g.end > b.start).map((g) => g.lane));
    let lane = 0;
    while (busy.has(lane)) lane++;
    const item = { ...b, lane, of: 1 };
    group.push(item); out.push(item);
    until = Math.max(until, b.end);
  }
  close();
  return out;
}

export const DAY_FROM = 7 * 60;
export const DAY_TO = 22 * 60;
const up = (m: number) => Math.ceil(m / 15) * 15;
/** The first time from `after` on with room, within the waking day. */
export function freeSlot(blocks: Pick<Block, "start" | "end">[], mins: number, after = DAY_FROM): number | null {
  for (const g of gaps(blocks, up(Math.max(after, DAY_FROM)), DAY_TO, 5)) { const s = up(g.start); if (g.end - s >= mins) return s; }
  return null;
}
/** The first free place from now on, looking up to two weeks ahead. */
export function firstFree(today: string, now: number, mins: number, d: PlanData, dayStart = DAY_START): { date: string; time: string } {
  for (let i = 0; i < 14; i++) {
    const date = addDays(today, i);
    const s = freeSlot(blocksOf(date, d, dayStart), mins, i ? 9 * 60 : now + 15);
    if (s !== null) return { date, time: clock(s) };
  }
  return { date: addDays(today, 1), time: "09:00" };
}

/* ---- where a week goes ---- */
export type Balance = { sleep: number; work: number; study: number; goals: number; tasks: number; free: number };
/** Hours over the seven days from `from`. Time that two things share is counted once, for the first of them here. */
export function balance(from: string, d: PlanData, dayStart = DAY_START): Balance {
  const mins = { sleep: 0, work: 0, study: 0, goals: 0, tasks: 0 };
  for (let i = 0; i < 7; i++) {
    const day = new Uint8Array(1440);
    const order = ["sleep", "work", "study", "goals", "tasks"] as const;
    const of = (b: Block): (typeof order)[number] => (b.kind === "sleep" || b.kind === "work" || b.kind === "study" ? b.kind : (b.task ?? b.habit)?.goal ? "goals" : "tasks");
    for (const b of blocksOf(addDays(from, i), d, dayStart).sort((a, c) => order.indexOf(of(a)) - order.indexOf(of(c))))
      for (let m = Math.max(0, b.start); m < Math.min(1440, b.end); m++) if (!day[m]) { day[m] = 1; mins[of(b)]++; }
  }
  const h = (m: number) => Math.round((m / 60) * 10) / 10;
  const used = Object.values(mins).reduce((a, b) => a + b, 0);
  return { sleep: h(mins.sleep), work: h(mins.work), study: h(mins.study), goals: h(mins.goals), tasks: h(mins.tasks), free: h(7 * 1440 - used) };
}
export function balanceNote(b: Balance): string {
  if (!b.sleep) return "Add your sleep and work hours below to see what is really free.";
  if (b.sleep < 49) return `About ${Math.round((b.sleep / 7) * 10) / 10} hours of sleep a night. Worth a little more.`;
  if (b.free < 25) return "A full week. Leave some of it empty if you can.";
  return b.goals ? "A balanced week: sleep, work and time for your goals all fit." : "There is room this week. Give some of it to a goal.";
}

/* ---- "Gym tomorrow at 7pm for 45 min" ---- */
const DAYS = ["mon(?:day)?", "tue(?:s|sday)?", "wed(?:nesday)?", "thu(?:r|rs|rsday)?", "fri(?:day)?", "sat(?:urday)?", "sun(?:day)?"];
export type Quick = { title: string; date?: string; time?: string; mins?: number };
/** Takes a day, a time and a length out of what was typed; the rest is the name. */
export function parseQuick(text: string, today: string): Quick {
  let rest = ` ${text.trim()} `;
  const out: Quick = { title: "" };
  const take = (re: RegExp, apply: (m: RegExpMatchArray) => boolean | void) => { const m = rest.match(re); if (m && apply(m) !== false) rest = rest.replace(m[0], " "); };
  take(/\s(?:for\s+)?(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|min)(?=\s)/i, (m) => { const n = Math.round(Number(m[1]) * (/^h/i.test(m[2]) ? 60 : 1)); if (n < 5 || n > 600) return false; out.mins = n; });
  const time = (h: number, m: number) => { const t = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`; if (!isTime(t)) return false; out.time = t; };
  take(/\s(?:at\s+)?(1[0-2]|0?[1-9])(?:[:.]([0-5]\d))?\s*(am|pm)(?=\s)/i, (m) => time((Number(m[1]) % 12) + (/pm/i.test(m[3]) ? 12 : 0), Number(m[2] ?? 0)));
  if (!out.time) take(/\s(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)(?=\s)/i, (m) => time(Number(m[1]), Number(m[2])));
  if (!out.time) take(/\sat\s+(noon|midday)(?=\s)/i, () => time(12, 0));
  take(/\s(today|tonight|tomorrow|tmrw)(?=\s)/i, (m) => { out.date = /^tom|^tm/i.test(m[1]) ? addDays(today, 1) : today; if (/tonight/i.test(m[1])) out.time ??= "20:00"; });
  if (!out.date) DAYS.forEach((name, i) => { if (!out.date) take(new RegExp(`\\s(?:on\\s+|next\\s+)?${name}(?=\\s)`, "i"), () => { out.date = addDays(today, (i - weekday(today) + 7) % 7 || 7); }); });
  out.title = rest.replace(/\s+/g, " ").trim();
  if (!out.title) return { title: text.trim() };
  return out;
}

/* ---- back on track ---- */
export type Reason = "late" | "tired" | "changed" | "missed" | "tidy";
export type Change = { key: string; name: string; from: string; to: string; why: string; task?: Task; habit?: Habit; date?: string; time?: string; mins?: number };
const word = (date: string, today: string) => (date === today ? "Today" : date === addDays(today, 1) ? "Tomorrow" : date === addDays(today, -1) ? "Yesterday" : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][weekday(date)]);

/** What would change, and nothing is changed: that takes a yes (acceptPlan). `now` is the minute of the day; `free` is when the day is one's own again. */
export function backOnTrack(reason: Reason, today: string, now: number, d: PlanData, dayStart = DAY_START, free = now): Change[] {
  const open = [...d.tasks.values()].filter((t) => t.date === today && !t.deleted && !t.done && !t.movedTo).sort((a, b) => (a.time ? timeOrder(a.time, dayStart) : 1e4) - (b.time ? timeOrder(b.time, dayStart) : 1e4) || a.order - b.order);
  const start = (t: Task) => (t.time ? timeOrder(t.time, dayStart) : Infinity);
  const len = (t: Task) => t.mins ?? DEFAULT_MINS;
  const books = new Map<string, Pick<Block, "start" | "end">[]>();
  const moving = new Set<string>();
  const book = (date: string) => { if (!books.has(date)) books.set(date, blocksOf(date, d, dayStart).filter((b) => !b.task || !moving.has(b.key)).map(({ start, end }) => ({ start, end }))); return books.get(date)!; };
  const said = (date: string, time?: string) => `${word(date, today)}${time ? ` ${time}` : ""}`;
  /** The first room for a task from a day and a minute on. */
  const place = (t: Task, date: string, after: number, why: string): Change => {
    for (let i = 0; i < 14; i++) {
      const on = addDays(date, i);
      const s = freeSlot(book(on), len(t), i ? DAY_FROM : after);
      if (s === null) continue;
      book(on).push({ start: s, end: s + len(t) });
      return { key: t.key, name: t.title, from: said(t.date, t.time), to: said(on, clock(s)), why, task: t, date: on, time: clock(s) };
    }
    return { key: t.key, name: t.title, from: said(t.date, t.time), to: said(addDays(date, 1)), why, task: t, date: addDays(date, 1) };
  };
  const all = (ts: Task[], f: (t: Task) => Change) => { for (const t of ts) moving.add(t.key); return ts.map(f); };

  if (reason === "late") return all(open.filter((t) => start(t) < now), (t) => place(t, today, now + 10, "You can still get to it"));
  if (reason === "changed") return all(open.filter((t) => t.time && start(t) < free), (t) => place(t, today, free, "After you’re free again"));
  if (reason === "tidy") return all(open.filter((t) => !t.time), (t) => place(t, today, now + 10, "It has a time now"));
  if (reason === "missed") return all(leftovers(d.tasks.values(), today).reverse(), (t) => { const c = place(t, today, now + 10, "One at a time, no pile-up"); book(c.date!).push({ start: 0, end: 1440 }); return c; });
  const shorter = (mins: number) => ({ from: span(mins), to: span(shortOf(mins)), why: "Shorter version for a low-energy day" });
  const habits = d.days?.get(today)?.light ? [] : dayItems(today, d.habits.values(), d.ticks, [], dayStart).habits.filter((h) => h.due && h.state === "none" && h.habit.mins && shortOf(h.habit.mins) < h.habit.mins);
  return [
    ...all(open.filter((t) => !t.goal), (t) => place(t, addDays(today, 1), DAY_FROM, "Can wait until you’ve rested")),
    ...open.filter((t) => t.goal && shortOf(len(t)) < len(t)).map((t): Change => ({ key: t.key, name: t.title, ...shorter(len(t)), task: t, mins: shortOf(len(t)) })),
    ...habits.map(({ habit }): Change => ({ key: habit.key, name: habit.name, ...shorter(habit.mins!), habit })),
  ];
}

/* ---- the day's number ---- */
/** Out of 100: how much of the day's list is done. What was given another day does not count against today. */
export function dayScore(date: string, d: PlanData, dayStart = DAY_START): { score: number; done: number; due: number } {
  const s = dayItems(date, d.habits.values(), d.ticks, d.tasks.values(), dayStart);
  const due = s.due - s.tasks.filter((t) => t.movedTo && !t.done).length;
  return { score: due ? Math.round((s.done / due) * 100) : 0, done: s.done, due };
}

/* ---- the road to a goal ---- */
export type Pace = { done: number; /** Where today's date would have it; null without an end. */ target: number | null; end: string | null; ahead: number | null };
/** How far along a goal is, from 0 to 1, and how that compares with the time gone. */
export function pace(g: Goal, today: string): Pace {
  const steps = g.milestones.length ? g.milestones.filter((m) => m.done).length / g.milestones.length : 0;
  const done = Math.min(1, g.target ? (g.current ?? 0) / g.target : steps);
  if (!g.month) return { done, target: null, end: null, ahead: null };
  const [y, m] = g.month.split("-").map(Number);
  const end = `${g.month}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`;
  const first = begunOn(g, today);
  const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
  const whole = Math.max(1, days(first, end));
  const gone = Math.min(whole, Math.max(0, days(first, today)));
  return { done, target: gone / whole, end, ahead: done > 0 && done < 1 && gone > 6 ? Math.round(whole - gone / done) : null };
}
export function begunOn(g: Goal, today: string): string {
  if (g.begun) return g.begun;
  const stamps = Object.values(g.stamps);
  const made = stamps.length ? new Date(Math.min(...stamps)).toISOString().slice(0, 10) : today;
  return [made, ...g.milestones.flatMap((m) => (m.done ? [m.done] : []))].sort()[0];
}
/** The weeks a step is meant for when the steps share the time evenly: "4–6". */
export function weeksOf(g: Goal, i: number, today: string): string | null {
  const p = pace(g, today);
  if (!p.end) return null;
  const weeks = Math.max(1, Math.ceil((Date.parse(p.end) - Date.parse(begunOn(g, today))) / (7 * 86_400_000)));
  const [a, b] = [Math.floor((i * weeks) / g.milestones.length) + 1, Math.max(1, Math.floor(((i + 1) * weeks) / g.milestones.length))];
  return b > a ? `${a}–${b}` : String(Math.min(a, weeks));
}
