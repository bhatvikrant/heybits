import { Check, ChevronDown, Plus, X } from "lucide-react";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { addMonths, monthName } from "@shared/dates";
import { MAX_MILESTONES, type Area, type Goal } from "@shared/model";
import { goalsOf, isReached, stepsDone } from "@shared/review";
import { AREA_LABEL, AreaField, field } from "@/components/day/Fields";
import { useYear } from "@/components/review/YearView";
import { Card, CardTitle } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useActions, useAppState, useToday } from "@/store/context";
import { newKey } from "@/store/store";
import { STARTERS } from "./starters";

/** The year's goals, each a name and a few steps. */
export function Goals() {
  const today = useToday();
  const { data } = useAppState();
  const year = useYear();
  const goals = useMemo(() => goalsOf(year, today, data.goals.values()), [year, today, data.goals]);
  const [editing, setEditing] = useState<Goal | "new" | null>(null);
  const isNow = today.startsWith(String(year));
  if (!goals.length && !isNow) return null;
  return (
    <Card aria-labelledby="goals">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <CardTitle id="goals">Goals</CardTitle>
        {isNow ? <Button variant="ghost" size="lg" className="-mr-3 px-3 text-sm" onClick={() => setEditing("new")}><Plus />Add a goal</Button> : null}
      </div>
      {goals.length ? <ul className="divide-y lg:grid lg:grid-cols-2 lg:gap-x-8 lg:divide-y-0">{goals.map((g) => <GoalRow key={g.key} goal={g} today={today} onEdit={() => setEditing(g)} />)}</ul>
        : <p className="text-sm text-pretty text-muted-foreground">Something bigger than a day, in a few steps you can tick off.</p>}
      <GoalDialog editing={editing} today={today} onClose={() => setEditing(null)} />
    </Card>
  );
}

export function GoalDialog({ editing, area, today, onClose, onDeleted }: { editing: Goal | "new" | null; /** What a new one starts as. */ area?: Area; today: string; onClose: () => void; onDeleted?: () => void }) {
  return (
    <Dialog open={!!editing} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={editing === "new" ? "Add a goal" : "Edit goal"}>{editing ? <GoalForm goal={editing === "new" ? null : editing} startArea={area} today={today} onClose={onClose} onDeleted={onDeleted} /> : null}</DialogContent>
    </Dialog>
  );
}

export function GoalBar({ goal }: { goal: Goal }) {
  const [done, of] = [stepsDone(goal), goal.milestones.length];
  return (
    <span className="block">
      <span className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 font-medium wrap-anywhere">{goal.name}</span>
        {of ? <span className="shrink-0 text-sm font-normal text-muted-foreground tabular">{isReached(goal) ? <span className="inline-flex items-center gap-1 font-medium text-done"><Check className="size-4" strokeWidth={3} aria-hidden />{of} of {of}<span className="sr-only">, all done</span></span> : `${done} of ${of}`}</span> : null}
      </span>
      {of ? <span aria-hidden="true" className="mt-2 block h-1.5 overflow-hidden rounded-full bg-secondary"><span className="bar-fill block h-full rounded-full bg-done" style={{ transform: `translateX(${(done / of) * 100 - 100}%)` }} /></span> : null}
    </span>
  );
}

function GoalRow({ goal, today, onEdit }: { goal: Goal; today: string; onEdit: () => void }) {
  const act = useActions();
  const about = [goal.area ? AREA_LABEL[goal.area] : null, goal.month ? `by ${monthName(`${goal.month}-01`)}` : null].filter(Boolean).join(", ");
  return (
    <li className="min-w-0">
      <details className="group">
        <summary className="-mx-2 flex cursor-pointer list-none items-center gap-2 rounded-xl px-2 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1"><GoalBar goal={goal} />{about ? <span className="mt-1.5 block text-sm text-muted-foreground">{about}</span> : null}</span>
          <ChevronDown className="size-5 shrink-0 text-muted-foreground group-open:rotate-180" aria-hidden />
        </summary>
        <div className="pb-3">
          <ul>
            {goal.milestones.map((m) => (
              <li key={m.id}>
                <button type="button" role="checkbox" aria-checked={!!m.done} onClick={() => act.tickMilestone(goal, m.id, m.done ? null : today)}
                  className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 py-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary pointer-fine:hover:bg-secondary/50">
                  <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px]", m.done ? "border-transparent bg-done text-done-foreground" : "border-muted-foreground/70")}>{m.done ? <Check className="size-4" strokeWidth={3} aria-hidden /> : null}</span>
                  <span className={cn("min-w-0 flex-1 leading-snug wrap-anywhere", m.done && "text-muted-foreground")}>{m.text}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2"><Button asChild size="lg" className="text-sm"><Link to={`/goals/${goal.key}`}>See the road</Link></Button><Button variant="secondary" size="lg" className="text-sm" aria-label={`Edit ${goal.name}`} onClick={onEdit}>Edit goal</Button></div>
        </div>
      </details>
    </li>
  );
}

function GoalForm({ goal, startArea, today, onClose, onDeleted }: { goal: Goal | null; startArea?: Area; today: string; onClose: () => void; onDeleted?: () => void }) {
  const act = useActions();
  const starter = !goal && startArea ? STARTERS[startArea] : undefined;
  const [name, setName] = useState(goal?.name ?? starter?.name ?? "");
  const [steps, setSteps] = useState(() => goal?.milestones.length ? goal.milestones : (starter?.steps ?? [""]).map((text) => ({ id: newKey(), text })));
  const [area, setArea] = useState(goal ? goal.area ?? null : startArea ?? null);
  const [month, setMonth] = useState(goal?.month ?? "");
  const [why, setWhy] = useState(goal?.why ?? "");
  const [target, setTarget] = useState(goal?.target ? String(goal.target) : "");
  const [unit, setUnit] = useState(goal?.unit ?? "");
  const list = useRef<HTMLUListElement>(null);
  const kept = steps.filter((s) => s.text.trim()).map((s) => ({ ...s, text: s.text.trim() }));
  const months = Array.from({ length: 24 }, (_, i) => addMonths(today, i).slice(0, 7));
  if (month && !months.includes(month)) months.unshift(month);

  const focus = (i: number) => requestAnimationFrame(() => list.current?.querySelectorAll("input")[i]?.focus());
  const add = () => { if (steps.length >= MAX_MILESTONES) return; setSteps([...steps, { id: newKey(), text: "" }]); focus(steps.length); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !kept.length) return;
    const n = Number(target.replace(",", "."));
    const measured = n > 0 && n <= 1_000_000;
    act.saveGoal(goal, { name: name.trim(), milestones: kept, area, month: month || null, why: why.trim() || null, target: measured ? n : null, unit: measured && unit.trim() ? unit.trim() : null, current: measured ? (goal?.current ?? null) : null }, today);
    onClose();
  };
  const remove = () => {
    if (!goal) return;
    act.deleteGoal(goal, true);
    toast("Goal deleted", { duration: 6000, action: { label: "Undo", onClick: () => act.deleteGoal(goal, false) } });
    onClose();
    onDeleted?.();
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      {starter ? <p className="-mt-2 text-sm text-pretty text-muted-foreground">Somewhere to start. Change anything to make it yours.</p> : null}
      <label className="block text-sm font-medium">Name<input type="text" value={name} maxLength={80} placeholder="Career growth" onChange={(e) => setName(e.target.value)} autoComplete="off" data-1p-ignore data-lpignore="true" className={cn(field, "mt-1.5 font-normal")} /></label>
      <div>
        <div id="steps" className="mb-1.5 text-sm font-medium">Milestones</div>
        <ul ref={list} aria-labelledby="steps" className="space-y-1.5">
          {steps.map((s, i) => (
            <li key={s.id} className="flex gap-1">
              <input type="text" value={s.text} maxLength={120} aria-label={`Milestone ${i + 1}`} placeholder={i ? "Another step" : "The first step"} autoComplete="off" enterKeyHint="next" className={field}
                onChange={(e) => setSteps(steps.map((x) => (x.id === s.id ? { ...x, text: e.target.value } : x)))}
                // on to the next step; the button below saves
                onKeyDown={(e) => { if (e.key !== "Enter" || e.nativeEvent.isComposing) return; e.preventDefault(); if (i < steps.length - 1) focus(i + 1); else if (s.text.trim()) add(); }} />
              <Button type="button" variant="ghost" size="icon-lg" className="shrink-0 text-muted-foreground" aria-label={`Remove milestone ${i + 1}`} disabled={steps.length === 1} onClick={() => { setSteps(steps.filter((x) => x.id !== s.id)); focus(Math.max(0, i - 1)); }}><X className="size-5" /></Button>
            </li>
          ))}
        </ul>
        {steps.length < MAX_MILESTONES ? <Button type="button" variant="ghost" size="lg" className="mt-1 -ml-3 px-3 text-sm" onClick={add}><Plus />Add a milestone</Button> : null}
      </div>
      <label className="block text-sm font-medium">Finish by
        <select value={month} onChange={(e) => setMonth(e.target.value)} className={cn(field, "mt-1.5 bg-popover font-normal appearance-auto")}>
          <option value="">No date</option>
          {months.map((m) => <option key={m} value={m}>{monthName(`${m}-01`)}</option>)}
        </select>
      </label>
      <label className="block text-sm font-medium">Why it matters<input type="text" value={why} maxLength={200} placeholder="To feel strong again" onChange={(e) => setWhy(e.target.value)} autoComplete="off" className={cn(field, "mt-1.5 font-normal")} /></label>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Measure it</legend>
        <div className="flex gap-2">
          <input type="text" inputMode="decimal" value={target} maxLength={9} aria-label="Target" placeholder="10" onChange={(e) => setTarget(e.target.value)} autoComplete="off" className={cn(field, "w-24 flex-none")} />
          <input type="text" value={unit} maxLength={20} aria-label="Unit" placeholder="km, pages, kg" onChange={(e) => setUnit(e.target.value)} autoComplete="off" autoCapitalize="none" className={field} />
        </div>
        <p className="mt-1.5 text-sm text-pretty text-muted-foreground">Optional. Without a number, the milestones are what counts.</p>
      </fieldset>
      <AreaField value={area} onChange={setArea} />
      <DialogFooter>
        <div className="flex gap-2">
          {goal ? <Button type="button" variant="destructive" size="lg" onClick={remove}>Delete</Button> : null}
          <Button type="submit" size="lg" className="flex-1" disabled={!name.trim() || !kept.length}>{goal ? "Save" : "Add goal"}</Button>
        </div>
      </DialogFooter>
    </form>
  );
}
