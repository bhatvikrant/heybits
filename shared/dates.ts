/**
 * Days as plain "YYYY-MM-DD" strings in the user's own time. A day is a label, never an instant, so
 * nothing here can slip across midnight or a time zone. A day runs until `dayStart` o'clock the next
 * morning (3:00 unless changed in More): ticking a habit at 1 am still counts for the evening before.
 */
export const DAY_START = 3;
const MS = 86_400_000;
const pad = (n: number) => String(n).padStart(2, "0");

export const isDate = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && fromUtc(new Date(`${s}T00:00:00Z`)) === s;

const fromUtc = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const utc = (date: string) => new Date(`${date}T00:00:00Z`);

/** The day `now` belongs to. */
export function dayOf(now: Date, dayStart = DAY_START): string {
  // by calendar fields, not by subtracting hours, so a clock change cannot move it
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return now.getHours() < dayStart ? addDays(date, -1) : date;
}

export const addDays = (date: string, n: number): string => fromUtc(new Date(utc(date).getTime() + n * MS));
export const daysBetween = (from: string, to: string): number => Math.round((utc(to).getTime() - utc(from).getTime()) / MS);

/** 0 is Monday, 6 is Sunday: weeks run Monday to Sunday. */
export const weekday = (date: string): number => (utc(date).getUTCDay() + 6) % 7;
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export const WEEKDAYS_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

const fmt = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("en-GB", { ...o, timeZone: "UTC" });
  return (date: string) => f.format(utc(date));
};
export const dayName = fmt({ weekday: "long" });
export const dayMonth = fmt({ day: "numeric", month: "long" });
export const longDate = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const monthName = fmt({ month: "long", year: "numeric" });

/** The first day of the month `n` months from the one `date` is in. */
export function addMonths(date: string, n: number): string {
  const d = utc(date);
  return fromUtc(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1)));
}
/** Every day of the month `date` is in. */
export function monthDays(date: string): string[] {
  const first = addMonths(date, 0);
  return Array.from({ length: daysBetween(first, addMonths(first, 1)) }, (_, i) => addDays(first, i));
}

/* ---- times of day, "HH:MM" ---- */
export const isTime = (v: unknown): v is string => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
/** "7 pm", "7:30 pm". */
export function timeText(time: string): string {
  const h = Number(time.slice(0, 2));
  const m = time.slice(3);
  return `${h % 12 || 12}${m === "00" ? "" : `:${m}`} ${h < 12 ? "am" : "pm"}`;
}
/** Minutes into the day, for sorting. Before the hour the day ends it is still the night before, so it comes last. */
export const timeOrder = (time: string, dayStart = DAY_START): number => {
  const h = Number(time.slice(0, 2));
  return (h < dayStart ? h + 24 : h) * 60 + Number(time.slice(3));
};
