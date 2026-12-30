import { WEEKDAYS, addDays, isDate, isTime, longDate } from "@shared/dates";
import { AREAS, MAX_CUE, type Area } from "@shared/model";
import { mondayOf } from "@shared/week";
import { WEEKS_AHEAD } from "@shared/plan";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const field = "h-11 w-full min-w-0 appearance-none rounded-lg border border-input bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 pointer-fine:text-sm";
const CUES = ["After I wake up", "After breakfast", "After work", "After dinner", "Before bed"];

/** What a habit follows. One tap for the common ones, or the person's own words. */
export function CueField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="block text-sm font-medium">What does it follow?
        <input type="text" value={value} maxLength={MAX_CUE} onChange={(e) => onChange(e.target.value)} placeholder="After I brush my teeth" autoComplete="off" enterKeyHint="done" className={cn(field, "mt-1.5 font-normal")} />
      </label>
      <div role="group" aria-label="Common moments" className="mt-1.5 flex flex-wrap gap-1.5">
        {CUES.map((c) => (
          <button key={c} type="button" aria-pressed={value === c} onClick={() => onChange(value === c ? "" : c)}
            className={cn("h-11 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50", value === c ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>{c}</button>
        ))}
      </div>
      <p className="mt-1.5 text-sm text-pretty text-muted-foreground">Optional. A habit sticks better tied to something you already do.</p>
    </div>
  );
}

export const AREA_LABEL: Record<Area, string> = { health: "Health", career: "Career", learning: "Learning", relationships: "Relationships", personal: "Personal" };
/** The chosen one again takes it off. */
export function AreaField({ value, onChange, hint }: { value: Area | null; onChange: (v: Area | null) => void; hint?: string }) {
  return (
    <div>
      <div id="area" className="mb-1.5 text-sm font-medium">Life area</div>
      <div role="group" aria-labelledby="area" className="flex flex-wrap gap-1.5">
        {AREAS.map((a) => (
          <button key={a} type="button" aria-pressed={value === a} onClick={() => onChange(value === a ? null : a)}
            className={cn("h-11 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50", value === a ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>{AREA_LABEL[a]}</button>
        ))}
      </div>
      {hint ? <p className="mt-1.5 text-sm text-pretty text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function TimeField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-end gap-2">
      <label className="block min-w-0 flex-1 text-sm font-medium">Time
        <input type="time" value={value} onChange={(e) => { if (!e.target.value || isTime(e.target.value)) onChange(e.target.value); }} className={cn(field, "mt-1.5 block text-left font-normal")} />
      </label>
      <Button type="button" variant="secondary" size="lg" className="text-sm" disabled={!value} onClick={() => onChange("")}>Any time</Button>
    </div>
  );
}

/** The days of the week `value` is in, one tap each, and any later one by date. */
export function DayField({ value, onChange, today }: { value: string; onChange: (date: string) => void; today: string }) {
  const monday = mondayOf(value);
  return (
    <div>
      <div role="group" aria-label="Day" className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((d, i) => {
          const date = addDays(monday, i);
          return (
            <button key={d} type="button" aria-pressed={date === value} aria-label={longDate(date)} disabled={date < today} onClick={() => onChange(date)}
              className={cn("flex h-13 flex-col items-center justify-center rounded-lg text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:bg-transparent disabled:text-muted-foreground/60", date === value ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>
              <span>{d}</span><span className="text-base leading-tight font-medium tabular">{Number(date.slice(8))}</span>
            </button>
          );
        })}
      </div>
      <label className="mt-3 block text-sm font-medium">Or another date
        <input type="date" value={value} min={today} max={addDays(today, WEEKS_AHEAD * 7)} required
          onChange={(e) => { const v = e.target.value; if (isDate(v) && v >= today && v <= addDays(today, WEEKS_AHEAD * 7)) onChange(v); }} className={cn(field, "mt-1.5 block text-left font-normal")} />
      </label>
    </div>
  );
}
