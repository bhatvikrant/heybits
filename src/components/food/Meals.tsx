import { ChevronRight, Plus } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { MEALS, type Food, type Meal } from "@shared/model";
import { field } from "@/components/day/Fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useActions, useAppState } from "@/store/context";

const LABEL: Record<Meal, string> = { breakfast: "Breakfast", lunch: "Lunch", snack: "Snack", dinner: "Dinner" };
export const nice = (n: number) => n.toLocaleString("en-GB");
export const foodsOn = (all: Iterable<Food>, date: string) => [...all].filter((f) => f.date === date && !f.deleted).sort((a, b) => a.order - b.order);

/** The day's four meals, eaten or meant to be. */
export function Meals({ date, ahead }: { date: string; ahead: boolean }) {
  const { data } = useAppState();
  const [editing, setEditing] = useState<{ meal: Meal; food?: Food } | null>(null);
  const foods = useMemo(() => foodsOn(data.foods.values(), date), [data.foods, date]);
  return (
    <div className="grid gap-2.5">
      {MEALS.map((meal) => {
        const of = foods.filter((f) => f.meal === meal);
        return (
          <section key={meal} aria-labelledby={meal} className="rounded-3xl bg-card p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 leading-snug">
                <h2 id={meal} className="text-lg font-bold tracking-[-0.03em]">{LABEL[meal]}</h2>
                <p className="text-sm text-muted-foreground tabular">{of.length ? `${nice(of.reduce((n, f) => n + f.kcal, 0))} kcal` : ahead ? "Nothing planned yet" : "Nothing logged yet"}</p>
              </div>
              <Button variant="lime" size="lg" className="text-sm" aria-label={`Add to ${LABEL[meal].toLowerCase()}`} onClick={() => setEditing({ meal })}><Plus strokeWidth={2.6} aria-hidden />Add</Button>
            </div>
            {of.length ? (
              <ul className="mt-3 grid gap-1.5">
                {of.map((f) => (
                  <li key={f.key}>
                    <button type="button" onClick={() => setEditing({ meal, food: f })} className="flex min-h-12 w-full items-center gap-2 rounded-xl bg-[var(--inner)] px-3.5 py-2 text-left text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                      <span className="min-w-0 flex-1 wrap-anywhere">{f.name}</span><span className="shrink-0 tabular">{nice(f.kcal)}</span><ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        );
      })}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent title={editing?.food ? "Edit food" : `Add to ${editing ? LABEL[editing.meal].toLowerCase() : ""}`}>
          {editing ? <FoodForm key={editing.food?.key ?? editing.meal} date={date} meal={editing.meal} food={editing.food} onClose={() => setEditing(null)} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

const GRAMS = [{ k: "protein", label: "Protein" }, { k: "carbs", label: "Carbs" }, { k: "fat", label: "Fat" }] as const;
const gramsOf = (f?: Food) => ({ protein: String(f?.protein ?? ""), carbs: String(f?.carbs ?? ""), fat: String(f?.fat ?? "") });
const whole = (s: string, max: number) => { const n = Math.round(Number(s.replace(",", "."))); return s.trim() && n >= 0 && n <= max ? n : null; };

function FoodForm({ date, meal, food, onClose }: { date: string; meal: Meal; food?: Food; onClose: () => void }) {
  const { data } = useAppState();
  const act = useActions();
  const [name, setName] = useState(food?.name ?? "");
  const [kcal, setKcal] = useState(food ? String(food.kcal) : "");
  const [g, setG] = useState(gramsOf(food));
  // eaten before: the same meal's ahead of the rest, the latest first
  const before = useMemo(() => {
    const seen = new Map<string, Food>();
    const all = [...data.foods.values()].filter((x) => !x.deleted).sort((a, b) => +(b.meal === meal) - +(a.meal === meal) || b.date.localeCompare(a.date) || b.order - a.order);
    for (const f of all) if (!seen.has(f.name.toLowerCase())) seen.set(f.name.toLowerCase(), f);
    const typed = name.trim().toLowerCase();
    return [...seen.values()].filter((f) => f.name.toLowerCase() !== typed && f.name.toLowerCase().includes(typed)).slice(0, 6);
  }, [data.foods, meal, name]);
  const n = whole(kcal, 10_000);
  const ready = !!name.trim() && n !== null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (n === null || !name.trim()) return;
    const grams = { protein: whole(g.protein, 2000), carbs: whole(g.carbs, 2000), fat: whole(g.fat, 2000) };
    if (food) act.editFood(food, { name: name.trim(), kcal: n, ...grams });
    else act.addFood({ date, meal, name: name.trim(), kcal: n, ...(Object.fromEntries(Object.entries(grams).filter(([, v]) => v !== null)) as { protein?: number }) });
    onClose();
  };
  const remove = () => {
    if (!food) return;
    act.editFood(food, { deleted: true });
    toast("Deleted", { duration: 6000, action: { label: "Undo", onClick: () => act.editFood(food, { deleted: null }) } });
    onClose();
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <label className="block text-sm font-medium">What<input type="text" value={name} maxLength={80} placeholder="Porridge and berries" onChange={(e) => setName(e.target.value)} autoComplete="off" data-1p-ignore data-lpignore="true" className={cn(field, "mt-1.5 font-normal")} /></label>
      {!food && before.length ? (
        <div role="group" aria-label="Had before" className="-mt-2 flex flex-wrap gap-1.5">
          {before.map((f) => (
            <Button key={f.key} type="button" variant="secondary" size="lg" className="max-w-full px-3.5 text-sm" onClick={() => { setName(f.name); setKcal(String(f.kcal)); setG(gramsOf(f)); }}>
              <span className="truncate">{f.name}</span><span className="font-normal text-muted-foreground tabular">{nice(f.kcal)}</span>
            </Button>
          ))}
        </div>
      ) : null}
      <label className="block text-sm font-medium">Energy, kcal<input type="text" inputMode="numeric" value={kcal} maxLength={5} placeholder="380" onChange={(e) => setKcal(e.target.value)} autoComplete="off" className={cn(field, "mt-1.5 font-normal tabular")} /></label>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Grams, if you know them</legend>
        <div className="grid grid-cols-3 gap-2">
          {GRAMS.map(({ k, label }) => <label key={k} className="block text-sm text-muted-foreground">{label}<input type="text" inputMode="numeric" value={g[k]} maxLength={4} onChange={(e) => setG({ ...g, [k]: e.target.value })} autoComplete="off" className={cn(field, "mt-1 text-foreground tabular")} /></label>)}
        </div>
      </fieldset>
      <DialogFooter>
        <div className="flex gap-2">
          {food ? <Button type="button" variant="destructive" size="lg" onClick={remove}>Delete</Button> : null}
          <Button type="submit" size="lg" className="flex-1" disabled={!ready}>{food ? "Save" : "Add"}</Button>
        </div>
      </DialogFooter>
    </form>
  );
}
