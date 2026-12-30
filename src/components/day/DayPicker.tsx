import { WEEKDAYS_LONG } from "@shared/dates";
import { cn } from "@/lib/utils";

export function DayPicker({ value, onChange }: { value: number[]; onChange: (days: number[]) => void }) {
  return (
    <div role="group" aria-label="Which days" className="grid grid-cols-7 gap-1">
      {WEEKDAYS_LONG.map((d, i) => {
        const on = value.includes(i);
        return (
          <button key={d} type="button" aria-pressed={on} aria-label={d} onClick={() => onChange(on ? value.filter((x) => x !== i) : [...value, i].sort((a, b) => a - b))}
            className={cn("flex h-11 items-center justify-center rounded-lg text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50", on ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground")}>
            {d.slice(0, 2)}
          </button>
        );
      })}
    </div>
  );
}
/** "Every day", "Weekdays" or the days by name. */
export const daysText = (days: number[]): string =>
  days.length === 7 ? "Every day" : days.join() === "0,1,2,3,4" ? "Weekdays" : days.join() === "5,6" ? "Weekends" : days.map((d) => WEEKDAYS_LONG[d].slice(0, 3)).join(", ");
