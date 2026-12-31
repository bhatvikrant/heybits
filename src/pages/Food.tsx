import { Pencil } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { WEEKDAYS, addDays, dayMonth, dayName, isDate, longDate, weekday } from "@shared/dates";
import { field } from "@/components/day/Fields";
import { Meals, foodsOn, nice } from "@/components/food/Meals";
import { Page } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useActions, useAppState, useSettings, useToday } from "@/store/context";

export const TARGETS = { kcal: 2000, protein: 150, carbs: 225, fat: 55 };

export function FoodTotals({ date, today, onEdit }: { date: string; today: string; onEdit: () => void }) {
  const { data } = useAppState();
  const set = useSettings();
  const foods = useMemo(() => foodsOn(data.foods.values(), date), [data.foods, date]);
  const sum = (k: "kcal" | "protein" | "carbs" | "fat") => foods.reduce((n, f) => n + (f[k] ?? 0), 0);
  const want = { kcal: set?.kcal ?? TARGETS.kcal, protein: set?.protein ?? TARGETS.protein, carbs: set?.carbs ?? TARGETS.carbs, fat: set?.fat ?? TARGETS.fat };
  const kcal = sum("kcal");
  return (
    <section aria-label="Totals" className="poster rounded-3xl bg-blue p-4">
      <div className="flex items-start justify-between gap-3"><p className="text-sm font-medium">{date === today ? "Today" : `${dayName(date)}, ${dayMonth(date)}`}</p><Button variant="outline" size="icon" aria-label="Change the targets" onClick={onEdit}><Pencil /></Button></div>
      <p className="-mt-1 tabular"><span className="text-[2.75rem] leading-none font-bold tracking-[-0.05em]">{nice(kcal)}</span> <span className="text-sm font-semibold">of {nice(want.kcal)} kcal</span></p>
      <div aria-hidden="true" className="mt-3 h-3.5 overflow-hidden rounded-full bg-white/40"><div className="bar-fill h-full rounded-full border-2 border-ink bg-lime" style={{ transform: `translateX(${Math.min(0, (kcal / want.kcal) * 100 - 100)}%)` }} /></div>
      <p className="mt-2 text-sm font-semibold tabular">{kcal <= want.kcal ? `${nice(want.kcal - kcal)} kcal left` : `${nice(kcal - want.kcal)} kcal over`}</p>
      <ul className="mt-3 grid grid-cols-3 gap-2">
        {(["protein", "carbs", "fat"] as const).map((k) => (
          <li key={k} className="min-w-0 rounded-2xl bg-cream p-3 tabular"><span className="block text-xs">{k[0].toUpperCase() + k.slice(1)}</span><span className="block text-xl leading-tight font-bold tracking-[-0.04em]">{nice(sum(k))} g</span><span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-ink/12"><span className="bar-fill block h-full rounded-full bg-navy" style={{ transform: `translateX(${want[k] ? Math.min(0, (sum(k) / want[k]) * 100 - 100) : 0}%)` }} /></span><span className="mt-1.5 block text-xs text-muted-foreground">of {nice(want[k])} g</span></li>
        ))}
      </ul>
    </section>
  );
}

export function TargetsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <Dialog open={open} onOpenChange={(o) => !o && onClose()}><DialogContent title="Daily targets">{open ? <TargetsForm onClose={onClose} /> : null}</DialogContent></Dialog>;
}
function TargetsForm({ onClose }: { onClose: () => void }) {
  const set = useSettings();
  const act = useActions();
  const [v, setV] = useState(() => Object.fromEntries(Object.entries(TARGETS).map(([k, d]) => [k, String(set?.[k as keyof typeof TARGETS] ?? d)])) as Record<keyof typeof TARGETS, string>);
  const n = (k: keyof typeof TARGETS) => Math.round(Number(v[k].replace(",", ".")));
  const ok = n("kcal") >= 500 && n("kcal") <= 10_000 && (["protein", "carbs", "fat"] as const).every((k) => v[k].trim() !== "" && n(k) >= 0 && n(k) <= 2000);
  const submit = (e: FormEvent) => { e.preventDefault(); if (!ok) return; act.setSettings({ kcal: n("kcal"), protein: n("protein"), carbs: n("carbs"), fat: n("fat") }); onClose(); };
  return (
    <form onSubmit={submit} className="space-y-4">
      {(Object.keys(TARGETS) as (keyof typeof TARGETS)[]).map((k) => <label key={k} className="flex items-center justify-between gap-4 text-sm font-medium">{k === "kcal" ? "Energy, kcal" : `${k[0].toUpperCase()}${k.slice(1)}, g`}<input type="text" inputMode="numeric" value={v[k]} maxLength={5} onChange={(e) => setV({ ...v, [k]: e.target.value })} autoComplete="off" className={cn(field, "w-28 text-right tabular")} /></label>)}
      <p className="text-sm text-pretty text-muted-foreground">These start as common figures, not advice for you. Set your own.</p>
      <DialogFooter><Button type="submit" size="lg" className="w-full" disabled={!ok}>Save</Button></DialogFooter>
    </form>
  );
}

/** What was eaten today, and what is planned for the next few days. */
export default function FoodPage() {
  const today = useToday();
  const [params, setParams] = useSearchParams();
  const asked = params.get("date");
  const date = isDate(asked) && asked >= addDays(today, -7) && asked <= addDays(today, 7) ? asked : today;
  const [targets, setTargets] = useState(false);
  return (
    <Page title="Food log" wide back={{ to: "/", label: "Back to Today" }}>
      <div className="grid gap-2.5">
        <FoodTotals date={date} today={today} onEdit={() => setTargets(true)} />
        <div role="group" aria-label="Day" className="no-bar -mx-4 flex gap-1.5 overflow-x-auto px-4 py-1">
          {Array.from({ length: 6 }, (_, i) => addDays(today, i - 1)).map((d) => <button key={d} type="button" aria-pressed={d === date} aria-label={longDate(d)} onClick={() => setParams(d === today ? {} : { date: d }, { replace: true })} className={cn("h-11 shrink-0 rounded-pill px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset", d === date ? "bg-primary text-primary-foreground" : "bg-card")}>{d === today ? "Today" : d === addDays(today, -1) ? "Yesterday" : d === addDays(today, 1) ? "Tomorrow" : `${WEEKDAYS[weekday(d)]} ${Number(d.slice(8))}`}</button>)}
        </div>
        <Meals date={date} ahead={date > today} />
      </div>
      <TargetsDialog open={targets} onClose={() => setTargets(false)} />
    </Page>
  );
}
