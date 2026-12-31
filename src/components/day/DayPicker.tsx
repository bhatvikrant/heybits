import { WEEKDAYS_LONG } from "@shared/dates";
import { MAX_TIMES, type Schedule } from "@shared/model";
import { cn } from "@/lib/utils";

export function DayPicker({ value, onChange }: { value: number[]; onChange: (days: number[]) => void }) {
  return (
    <div role="group" aria-label="Which days" className="grid grid-cols-7 gap-1">
      {WEEKDAYS_LONG.map((d, i) => {
        const on = value.includes(i);
        return (
          <button key={d} type="button" aria-pressed={on} aria-label={d} onClick={() => onChange(on ? value.filter((x) => x !== i) : [...value, i].sort((a, b) => a - b))}
            className={cn("flex h-11 items-center justify-center rounded-pill text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50", on ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground")}>
            {d.slice(0, 2)}
          </button>
        );
      })}
    </div>
  );
}
/** A number of days a week, whichever they are. */
export function TimesPicker({ value, onChange }: { value: number; onChange: (times: number) => void }) {
  return (
    <div role="group" aria-label="How many times a week" className="grid grid-cols-6 gap-1">
      {Array.from({ length: MAX_TIMES }, (_, i) => i + 1).map((n) => (
        <button key={n} type="button" aria-pressed={n === value} aria-label={timesText(n)} onClick={() => onChange(n)}
          className={cn("flex h-11 items-center justify-center rounded-pill text-sm font-medium tabular outline-none focus-visible:ring-3 focus-visible:ring-ring/50", n === value ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>{n}</button>
      ))}
    </div>
  );
}
export const DEFAULT_TIMES = 3;
export const TIMES_HINT = "On any days you like, Monday to Sunday.";
const timesText = (n: number) => (n === 1 ? "Once a week" : n === 2 ? "Twice a week" : `${n} times a week`);

/** "Every day", "Weekdays", the days by name, or "3 times a week". */
export const daysText = ({ days, times }: Pick<Schedule, "days" | "times">): string =>
  times ? timesText(times) : days.length === 7 ? "Every day" : days.join() === "0,1,2,3,4" ? "Weekdays" : days.join() === "5,6" ? "Weekends" : days.map((d) => WEEKDAYS_LONG[d].slice(0, 3)).join(", ");
