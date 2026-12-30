/** When the evening reminder is due, in the person's own time zone, and where one may be sent. */
import { DAY_START, addDays } from "./dates.ts";

export const REMIND_AT = "21:00";

const formats = new Map<string, Intl.DateTimeFormat>();
function format(zone: string): Intl.DateTimeFormat {
  let f = formats.get(zone);
  if (!f) formats.set(zone, (f = new Intl.DateTimeFormat("en-CA", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })));
  return f;
}
export function isZone(zone: string): boolean {
  if (!zone || zone.length > 64) return false;
  try { format(zone); return true; } catch { return false; }
}
/** The date and time on a clock in `zone`. */
export function clockIn(zone: string, at: number): { date: string; time: string } {
  const p = Object.fromEntries(format(zone).formatToParts(at).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
const asUtc = (date: string, time: string) => Date.parse(`${date}T${time}:00Z`);
/** The moment a clock in `zone` shows this. In the hour a clock change leaves out, the hour after. */
function momentOf(zone: string, date: string, time: string): number {
  const want = asUtc(date, time);
  const offset = (at: number) => { const c = clockIn(zone, at); return asUtc(c.date, c.time) - at; };
  const guess = want - offset(want);
  return want - offset(guess);
}
/** The next time it is `time` in `zone`, always after `now`. */
export function nextTime(now: number, time: string, zone: string): number {
  const { date } = clockIn(zone, now);
  for (let i = 0; ; i++) {
    const at = momentOf(zone, addDays(date, i), time);
    if (at > now) return at;
  }
}
/** The day being lived at `at`: until `dayStart` it is still the one before. */
export function dayIn(zone: string, at: number, dayStart = DAY_START): string {
  const { date, time } = clockIn(zone, at);
  return Number(time.slice(0, 2)) < dayStart ? addDays(date, -1) : date;
}

/** The services browsers get their notifications from. The server posts to the address a device gives it, so nowhere else will do. */
const HOSTS = [/^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];
export function isPushAddress(endpoint: string): boolean {
  if (endpoint.length > 1000) return false;
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && !u.port && !u.username && !u.password && HOSTS.some((h) => h.test(u.hostname));
  } catch { return false; }
}
