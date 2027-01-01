import { ChevronDown, Minus, Pencil, Plus, Share, Zap } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { WEEKDAYS, addDays, longDate, timeOrder, weekday } from "@shared/dates";
import type { Goal } from "@shared/model";
import { isReached, stepsDone } from "@shared/review";
import { isDue } from "@shared/rules";
import { pace, span } from "@shared/schedule";
import { nextStep } from "@shared/tiles";
import { RunArt } from "@/components/art/Bit";
import { AREA_LABEL, field } from "@/components/day/Fields";
import { GoalBar, GoalDialog } from "@/components/goals/Goals";
import { Road } from "@/components/goals/Road";
import { SyncNote, useTitle } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { Pieces } from "@/components/ui/segmented";
import { openAdd } from "@/lib/add";
import { cn } from "@/lib/utils";
import { useActions, useAppState, useToday } from "@/store/context";

const num = (n: number) => n.toLocaleString("en-GB", { maximumFractionDigits: 1 });
const shortDay = (d: string) => longDate(d).replace(/^\w+,? /, "").replace(/^(\d+ \w{3})\w*/, "$1");

/** Up to ten pieces: a goal's own steps, or tenths where it is measured. */
const piecesOf = (g: Goal, today: string) => { const of = g.target || g.milestones.length > 10 || !g.milestones.length ? 10 : g.milestones.length; return { of, done: Math.floor(pace(g, today).done * of + 1e-9) }; };

export default function GoalPage() {
  const { key } = useParams();
  const { data } = useAppState();
  const goal = key ? data.goals.get(key) : undefined;
  if (!goal || goal.deleted) return <Navigate to="/" replace />;
  return <View key={goal.key} goal={goal} />;
}

function View({ goal }: { goal: Goal }) {
  useTitle(goal.name);
  const today = useToday();
  const { data } = useAppState();
  const go = useNavigate();
  const [editing, setEditing] = useState<Goal | "new" | null>(null);
  const p = pace(goal, today);
  const reached = isReached(goal) || p.done >= 1;
  const main = nextStep(data.goals.values())?.goal.key === goal.key;
  const others = [...data.goals.values()].filter((g) => !g.deleted && g.key !== goal.key).sort((a, b) => a.order - b.order);
  const line = reached ? "You got there. Well done." : p.ahead === null ? (p.end ? "The road below shows what comes next." : "No date set, so go at your own pace.")
    : p.ahead > 1 ? `At your current pace you’ll finish about ${p.ahead} days early.` : p.ahead < -1 ? `At your current pace you’ll finish about ${-p.ahead} days late. A small step today helps.` : "You’re right on time.";
  const share = async () => {
    const text = `${goal.name}: ${Math.round(p.done * 100)}% there${p.end ? `, aiming for ${shortDay(p.end)}` : ""}.`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast("Copied, ready to paste"); } } catch { /* changed their mind */ }
  };
  return (
    <div className="rise mx-auto w-full max-w-xl min-w-0 pb-6 md:px-4 md:pt-8 lg:max-w-5xl">
      <header className="poster relative overflow-hidden bg-blue px-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-4 md:rounded-3xl">
        <RunArt className="absolute top-[calc(1.5rem+env(safe-area-inset-top,0px))] right-1 h-42 max-[350px]:h-32 lg:right-8" />
        <Button asChild variant="secondary" size="icon-lg"><Link to="/" aria-label="Back to Today"><ChevronDown className="size-5" /></Link></Button>
        <p className="mt-10 text-[2.75rem] leading-none font-bold tracking-[-0.05em] tabular">{Math.round(p.done * 100)}%</p>
        <p className="mt-1.5 flex w-1/2 flex-wrap items-center gap-x-2 text-sm">{p.end ? `Aiming for ${shortDay(p.end)}` : "No finish date"}<SyncNote /></p>
        <div className="relative mt-3 pb-5"><Pieces {...piecesOf(goal, today)} off="bg-white/45" />{p.target !== null && !reached ? <span className="absolute top-3 text-xs font-semibold whitespace-nowrap" style={{ left: `${p.target * 100}%`, transform: `translateX(-${p.target * 100}%)` }}>▲ Today’s target</span> : null}</div>
        <p className="text-sm font-medium text-pretty">{line}</p>
      </header>
      <div className="grid items-start gap-5 px-4 pt-5 md:px-0 lg:grid-cols-2 lg:gap-8">
        <div className="grid min-w-0 gap-5">
          <div>
            <p className="inline-flex items-center gap-1 rounded-pill bg-card px-2.5 py-1 text-xs font-semibold"><Zap className="size-3.5" aria-hidden />{[goal.area ? AREA_LABEL[goal.area] : "Goal", main ? "Main goal" : null].filter(Boolean).join(" · ")}</p>
            <h1 className="mt-2 text-[1.75rem] leading-[1.1] font-bold tracking-[-0.045em] wrap-anywhere">{goal.name}</h1>
            <div className="mt-3 flex gap-2"><Button variant="outline" size="lg" className="text-sm" onClick={() => void share()}><Share aria-hidden />Share my goal</Button><Button variant="outline" size="lg" className="text-sm" onClick={() => setEditing(goal)}><Pencil aria-hidden />Edit goal</Button></div>
          </div>
          {goal.target ? <Measure key={goal.current ?? 0} goal={goal} target={p.target} /> : <NextStep goal={goal} today={today} />}
          <ComingUp goal={goal} today={today} />
          {goal.why ? <figure className="poster rounded-3xl bg-lime p-4"><figcaption className="text-sm">Why it matters</figcaption><blockquote className="mt-1 text-lg leading-snug font-bold tracking-[-0.03em] text-pretty wrap-anywhere">“{goal.why}”</blockquote></figure> : null}
        </div>
        <div className="grid min-w-0 gap-5">
          <section aria-label="The road"><Road goal={goal} today={today} /></section>
          <section aria-labelledby="others" className="on-card rounded-3xl bg-card p-4">
            <div className="flex min-h-11 items-center justify-between gap-3"><h2 id="others" className="font-bold tracking-[-0.02em]">{others.length ? "Other goals" : "Something else in mind?"}</h2><button type="button" onClick={() => setEditing("new")} className="relative text-sm font-semibold text-link outline-none after:absolute after:-inset-3 focus-visible:underline">+ Add a goal</button></div>
            {others.length ? <ul className="mt-1 grid gap-2">{others.map((g) => <li key={g.key}><Link to={`/goals/${g.key}`} className="block rounded-2xl bg-secondary px-3.5 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"><GoalBar goal={g} /></Link></li>)}</ul> : null}
          </section>
        </div>
      </div>
      <GoalDialog editing={editing} today={today} onClose={() => setEditing(null)} onDeleted={() => void go("/")} />
    </div>
  );
}

/** A goal that is a number: how it stands against today, and the new number. */
function Measure({ goal, target }: { goal: Goal; target: number | null }) {
  const act = useActions();
  const [now, of, unit] = [goal.current ?? 0, goal.target!, goal.unit ?? ""];
  const [text, setText] = useState(num(now).replace(/,/g, ""));
  const by = of >= 100 ? Math.round(of / 100) : of >= 20 ? 1 : 0.1;
  const value = Number(text.replace(",", "."));
  const ok = text.trim() !== "" && value >= 0 && value <= 1_000_000;
  const step = (n: number) => setText(String(Math.max(0, Math.round((value || 0) * 10 + n * by * 10) / 10)));
  const should = target === null ? null : target * of;
  const save = (e: FormEvent) => { e.preventDefault(); if (!ok) return; const was = goal.current ?? null; act.editGoal(goal, { current: value }); toast("Saved", { duration: 6000, action: { label: "Undo", onClick: () => act.editGoal(goal, { current: was }) } }); };
  return (
    <form onSubmit={save} className="rounded-3xl bg-card p-4 text-sm font-semibold">
      {should !== null ? <p>{now >= should ? `${num(now - should)} ${unit} ahead of today’s target (${num(should)} ${unit}).` : `${num(should - now)} ${unit} to go to today’s target (${num(should)} ${unit}).`}</p> : null}
      <p className="mt-1.5 first:mt-0">{num(now)} {unit} now · target {num(of)} {unit}</p>
      <label htmlFor="so-far" className="mt-1.5 block">How {unit ? `many ${unit}` : "much"} have you done so far?</label>
      <div className="mt-2.5 flex gap-2">
        <Button type="button" variant="outline" size="icon-lg" aria-label="Less" onClick={() => step(-1)}><Minus /></Button>
        <input id="so-far" type="text" inputMode="decimal" value={text} maxLength={9} onChange={(e) => setText(e.target.value)} autoComplete="off" className={cn(field, "text-center font-semibold tabular")} />
        <Button type="button" variant="outline" size="icon-lg" aria-label="More" onClick={() => step(1)}><Plus /></Button>
      </div>
      <Button type="submit" size="lg" className="mt-2.5 w-full" disabled={!ok || value === now}>Save</Button>
    </form>
  );
}
function NextStep({ goal, today }: { goal: Goal; today: string }) {
  const act = useActions();
  const next = goal.milestones.find((m) => !m.done);
  if (!next) return null;
  return (
    <section aria-labelledby="next" className="rounded-3xl bg-card p-4">
      <p className="text-sm text-muted-foreground tabular">{stepsDone(goal)} of {goal.milestones.length} steps done</p>
      <h2 id="next" className="mt-1 font-bold tracking-[-0.02em] wrap-anywhere">Next: {next.text}</h2>
      <Button size="lg" className="mt-3 w-full" onClick={() => { act.tickMilestone(goal, next.id, today); toast(`${next.text} done`, { duration: 6000, action: { label: "Undo", onClick: () => act.tickMilestone(goal, next.id, null) } }); }}>It’s done</Button>
    </section>
  );
}

const SHOWN = 4;
/** Sessions for it in the next two weeks. */
function ComingUp({ goal, today }: { goal: Goal; today: string }) {
  const { data } = useAppState();
  const rows = useMemo(() => {
    const at = (t?: string) => (t ? timeOrder(t) : 1e4);
    const tasks = [...data.tasks.values()].filter((t) => t.goal === goal.key && t.date >= today && !t.done && !t.deleted && !t.movedTo).map((t) => ({ key: t.key, date: t.date, time: t.time, name: t.title, mins: t.mins }));
    const habits = [...data.habits.values()].filter((h) => h.goal === goal.key).flatMap((h) => Array.from({ length: 7 }, (_, i) => addDays(today, i)).filter((d) => isDue(h, d, data.ticks) && !data.ticks.get(`${h.key}:${d}`)).map((date) => ({ key: `${h.key}${date}`, date, time: h.time, name: h.name, mins: h.mins })));
    return [...tasks, ...habits].sort((a, b) => a.date.localeCompare(b.date) || at(a.time) - at(b.time)).slice(0, SHOWN);
  }, [data, goal.key, today]);
  return (
    <section aria-labelledby="coming">
      <div className="flex min-h-11 items-center justify-between gap-3"><h2 id="coming" className="text-xl font-bold tracking-[-0.035em]">Coming up</h2><Link to="/plan" className="relative text-sm font-semibold text-link outline-none after:absolute after:-inset-3 focus-visible:underline">Plan my week</Link></div>
      <ul className="mt-1 grid gap-2">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center gap-3 rounded-2xl bg-card p-2">
            <span className="flex min-h-12 w-18 shrink-0 flex-col items-center justify-center rounded-xl bg-[var(--inner)] text-xs leading-tight tabular"><span className="text-muted-foreground">{r.date === today ? "Today" : `${WEEKDAYS[weekday(r.date)]} ${Number(r.date.slice(8))}`}</span>{r.time ? <b className="mt-0.5 text-sm font-bold">{r.time}</b> : null}</span>
            <span className="min-w-0 leading-snug"><span className="block font-bold tracking-[-0.02em] wrap-anywhere">{r.name}</span><span className="block text-[0.8125rem] text-muted-foreground">{r.mins ? span(r.mins) : "Any length"}</span></span>
          </li>
        ))}
      </ul>
      {rows.length ? null : <p className="text-sm text-pretty text-muted-foreground">Nothing booked for this goal yet.</p>}
      <Button variant="secondary" size="lg" className="mt-2 w-full text-sm" onClick={() => openAdd({ goal: goal.key })}><Plus aria-hidden />Add a session</Button>
    </section>
  );
}
