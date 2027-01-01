import { WEEKDAYS, addDays, isDate, isTime, longDate } from "@shared/dates";
import { AREAS, MAX_CUE, RITUALS, type Area, type Goal, type Ritual } from "@shared/model";
import { span } from "@shared/schedule";
import { mondayOf } from "@shared/week";
import { WEEKS_AHEAD } from "@shared/plan";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAppState } from "@/store/context";

export const field = "h-11 w-full min-w-0 appearance-none rounded-lg border border-input bg-field px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 pointer-fine:text-sm";
/** Dates and times. iPhone Safari centres the value only in a flex box; Chrome needs a block to keep its icon at the end. */
export const timeField = cn(field, "block items-center text-left font-normal supports-[-webkit-touch-callout:none]:flex");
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
            className={cn("h-11 rounded-pill px-3 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50", value === c ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>{c}</button>
        ))}
      </div>
      <p className="mt-1.5 text-sm text-pretty text-muted-foreground">Optional. A habit sticks better tied to something you already do.</p>
    </div>
  );
}

export const AREA_LABEL: Record<Area, string> = { career: "Career", money: "Money", health: "Health", relationships: "Relationships", personal: "Personal growth", freedom: "Freedom", time: "Time", learning: "Learning" };
export const RITUAL_LABEL: Record<Ritual, string> = { morning: "Morning", skin: "Skin", hair: "Hair", body: "Body", food: "Food", evening: "Evening" };

/** One of a few, or none: the chosen one again takes it off. */
function OneOf<T extends string>({ id, title, all, labels, value, onChange, hint }: { id: string; title: string; all: readonly T[]; labels: Record<T, string>; value: T | null; onChange: (v: T | null) => void; hint?: string }) {
  return (
    <div>
      <div id={id} className="mb-1.5 text-sm font-medium">{title}</div>
      <div role="group" aria-labelledby={id} className="flex flex-wrap gap-1.5">
        {all.map((a) => (
          <button key={a} type="button" aria-pressed={value === a} onClick={() => onChange(value === a ? null : a)}
            className={cn("h-11 rounded-pill px-3 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50", value === a ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>{labels[a]}</button>
        ))}
      </div>
      {hint ? <p className="mt-1.5 text-sm text-pretty text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
type Choice<T> = { value: T | null; onChange: (v: T | null) => void; hint?: string };
export const AreaField = (p: Choice<Area>) => <OneOf id="area" title="Life area" all={AREAS} labels={AREA_LABEL} {...p} />;
export const RitualField = (p: Choice<Ritual>) => <OneOf id="ritual" title="Ritual" all={RITUALS} labels={RITUAL_LABEL} {...p} />;

export function TimeField({ value, onChange, label = "Time", plain }: { value: string; onChange: (v: string) => void; label?: string; /** It must have one. */ plain?: boolean }) {
  return (
    <div className="flex items-end gap-2">
      <label className="block min-w-0 flex-1 text-sm font-medium">{label}
        <input type="time" value={value} onChange={(e) => { if (!e.target.value || isTime(e.target.value)) onChange(e.target.value); }} className={cn(timeField, "mt-1.5")} />
      </label>
      {plain ? null : <Button type="button" variant="secondary" size="lg" className="text-sm" disabled={!value} onClick={() => onChange("")}>Any time</Button>}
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
          onChange={(e) => { const v = e.target.value; if (isDate(v) && v >= today && v <= addDays(today, WEEKS_AHEAD * 7)) onChange(v); }} className={cn(timeField, "mt-1.5")} />
      </label>
    </div>
  );
}

const LENGTHS = [10, 15, 30, 45, 60, 90];
/** How long it takes; the chosen one again takes it off. */
export function LengthField({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  const all = value && !LENGTHS.includes(value) ? [...LENGTHS, value].sort((a, b) => a - b) : LENGTHS;
  return (
    <div>
      <div id="length" className="mb-1.5 text-sm font-medium">How long</div>
      <div role="group" aria-labelledby="length" className="flex flex-wrap gap-1.5">
        {all.map((m) => (
          <button key={m} type="button" aria-pressed={value === m} onClick={() => onChange(value === m ? null : m)}
            className={cn("h-11 rounded-pill px-3.5 text-sm font-semibold tabular outline-none focus-visible:ring-3 focus-visible:ring-ring/50", value === m ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>{span(m)}</button>
        ))}
      </div>
    </div>
  );
}
/** The goal it is for. Not there until there is one. */
export function GoalField({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const { data } = useAppState();
  const goals: Goal[] = [...data.goals.values()].filter((g) => !g.deleted).sort((a, b) => a.order - b.order);
  if (!goals.length) return null;
  return (
    <label className="block text-sm font-medium">For a goal
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} className={cn(field, "mt-1.5 appearance-auto font-normal")}>
        <option value="">None</option>
        {goals.map((g) => <option key={g.key} value={g.key}>{g.name}</option>)}
      </select>
    </label>
  );
}
