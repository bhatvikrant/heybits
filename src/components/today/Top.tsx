import { ArrowRight, Bell, ChevronRight, Flame, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { dayMonth, dayName } from "@shared/dates";
import { ENERGIES, type Energy, type Goal } from "@shared/model";
import { dayRun, freeNow, ideas } from "@shared/now";
import { purse } from "@shared/room";
import { dayScore, pace, span } from "@shared/schedule";
import { FaceArt, RunArt, wearing } from "@/components/art/Bit";
import { AREA_LABEL } from "@/components/day/Fields";
import { SyncNote } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { Pieces } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";
import { useNow } from "@/lib/useNow";
import { roomOn } from "@/lib/room";
import { useActions, useAppState, useSettings } from "@/store/context";

const greeting = (now: number) => (now >= 24 * 60 ? "Still up" : now < 12 * 60 ? "Morning" : now < 17 * 60 ? "Afternoon" : "Evening");

export function Hello({ today }: { today: string }) {
  const { data, profile } = useAppState();
  const now = useNow();
  const run = useMemo(() => dayRun(today, data), [today, data]);
  const first = profile?.name?.trim().split(/\s+/)[0];
  return (
    <header className="mb-4 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 text-[0.8125rem] text-muted-foreground">{dayName(today)}, {dayMonth(today)}<SyncNote /></div>
        <h1 className="mt-0.5 text-[1.75rem] leading-[1.1] font-bold tracking-[-0.045em] wrap-anywhere">{greeting(now)}{first ? `, ${first}` : ""}</h1>
      </div>
      <div className="flex shrink-0 gap-2">
        {run > 1 ? <Button asChild variant="secondary" size="lg" className="px-3.5 text-base font-bold tabular"><Link to="/review?year=now" aria-label={`${run} days in a row. See the year`}><Flame className="text-flame" aria-hidden />{run}</Link></Button> : null}
        <Button asChild variant="secondary" size="icon-lg"><Link to="/more#reminder" aria-label="Evening reminder"><Bell className="size-5" /></Link></Button>
      </div>
    </header>
  );
}

/** Up to ten pieces: a goal's own steps, or tenths where it is measured. */
export const piecesOf = (g: Goal, today: string) => { const of = g.target || g.milestones.length > 10 || !g.milestones.length ? 10 : g.milestones.length; return { of, done: Math.floor(pace(g, today).done * of + 1e-9) }; };

export function GoalHero({ goal, today, onNew }: { goal: Goal | null; today: string; onNew: () => void }) {
  const card = "poster relative flex min-h-42 w-full overflow-hidden rounded-3xl bg-blue p-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2";
  const art = <RunArt className="absolute right-0 bottom-1 h-38 max-[350px]:h-30" />;
  if (!goal) {
    return (
      <button type="button" onClick={onNew} className={card}>
        {art}
        <span className="relative flex w-1/2 flex-col items-start"><span className="text-xl leading-[1.12] font-bold tracking-[-0.035em]">What are you working towards?</span><span className="mt-1.5 text-sm text-muted-foreground">A few steps, and a road to follow.</span><span className="mt-auto rounded-pill bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground">Set a goal</span></span>
      </button>
    );
  }
  const p = piecesOf(goal, today);
  return (
    <Link to={`/goals/${goal.key}`} className={card}>
      {art}
      <span className="relative flex w-[54%] flex-col items-start">
        <span className="text-xs font-bold tracking-[0.14em]">HEYBITS</span>
        <span className="mt-2.5 inline-flex items-center gap-1 rounded-pill bg-cream px-2.5 py-1 text-xs font-semibold"><Zap className="size-3.5" aria-hidden />{goal.area ? AREA_LABEL[goal.area] : "Goal"}</span>
        <span className="mt-2.5 line-clamp-3 text-xl leading-[1.12] font-bold tracking-[-0.035em] wrap-anywhere">{goal.name}</span>
        <Pieces {...p} className="mt-auto w-full pt-3 [&]:h-5" />
        <span className="sr-only">{Math.round(pace(goal, today).done * 100)}% done</span>
      </span>
    </Link>
  );
}

const ENERGY: Record<Energy, string> = { low: "Low", ok: "OK", great: "Great" };
export function EnergyCard({ today, onBusy }: { today: string; onBusy: (tired: boolean) => void }) {
  const { data } = useAppState();
  const act = useActions();
  const energy = data.days.get(today)?.energy;
  return (
    <section aria-labelledby="energy" className="rounded-3xl bg-card p-4">
      <div className="flex min-h-6 items-center justify-between gap-3">
        <h2 id="energy" className="font-bold tracking-[-0.02em]">How’s your energy?</h2>
        <button type="button" onClick={() => onBusy(energy === "low")} className="relative text-sm font-semibold text-link outline-none after:absolute after:-inset-3 focus-visible:underline">{energy === "low" ? "Lighten today" : "Busy day?"}</button>
      </div>
      <div role="group" aria-labelledby="energy" className="mt-3 grid grid-cols-3 gap-2">
        {ENERGIES.map((e) => (
          <button key={e} type="button" aria-pressed={energy === e} onClick={() => act.setDay(today, { energy: energy === e ? null : e })}
            className={cn("h-11 rounded-pill border text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50", energy === e ? "border-primary bg-primary text-primary-foreground" : "border-input")}>{ENERGY[e]}</button>
        ))}
      </div>
    </section>
  );
}

export function ScoreCard({ today }: { today: string }) {
  const { data } = useAppState();
  const s = dayScore(today, data, useSettings()?.dayStart);
  return (
    <section id="day-score" aria-labelledby="score" className="on-dark flex items-center gap-4 rounded-3xl bg-coal px-5 py-4">
      <p className="min-w-[2ch] text-[3.25rem] leading-none font-bold tracking-[-0.06em] tabular"><span key={s.score} className="appear inline-block">{s.score}</span></p>
      <div className="min-w-0 flex-1">
        <h2 id="score" className="font-bold tracking-[-0.02em]">Day score</h2>
        <p aria-live="polite" className="text-sm text-muted-foreground tabular">{!s.due ? "Nothing planned yet" : s.done === s.due ? `All ${s.due} done` : `${s.done} of ${s.due} done`}</p>
        <Pieces done={s.done} of={Math.min(s.due, 14) || 4} off="bg-white/20" className="mt-2.5 h-1.5" />
      </div>
    </section>
  );
}

const small = "flex min-w-0 flex-col rounded-2xl bg-card p-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-[color-mix(in_oklch,var(--card),var(--foreground)_6%)]";
export function Three({ today }: { today: string }) {
  const { data } = useAppState();
  const settings = useSettings();
  const mins = [...data.focus.values()].reduce((n, f) => n + (f.date === today ? f.mins : 0), 0);
  const kcal = [...data.foods.values()].reduce((n, f) => n + (f.date === today && !f.deleted ? f.kcal : 0), 0);
  const waiting = [...data.inbox.values()].filter((i) => !i.deleted).length;
  const all = [
    { to: "/focus", name: "Focus", n: String(mins), what: "min today" },
    { to: "/food", name: "Food", n: kcal.toLocaleString("en-GB"), what: `/ ${(settings?.kcal ?? 2000).toLocaleString("en-GB")} kcal` },
    { to: "/plan#inbox", name: "Inbox", n: String(waiting), what: waiting ? "to plan" : "all clear" },
  ];
  return (
    <ul className="grid grid-cols-3 gap-2.5">
      {all.map((t) => <li key={t.to} className="grid min-w-0"><Link to={t.to} className={small}><span className="text-sm font-bold tracking-[-0.02em]">{t.name}</span><span className="mt-1 text-2xl leading-tight font-bold tracking-[-0.04em] tabular">{t.n}</span><span className="truncate text-xs text-muted-foreground">{t.what}</span></Link></li>)}
    </ul>
  );
}

export function RoomRow() {
  const { data } = useAppState();
  const settings = useSettings();
  const p = purse(data, settings);
  return (
    <Link to="/room" className="poster flex min-h-17 items-center gap-3 rounded-3xl bg-blue px-4 py-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/60">
      <FaceArt className="h-13" wear={wearing(roomOn(settings))} />
      <span className="min-w-0 flex-1"><span className="block font-bold tracking-[-0.02em] wrap-anywhere">{settings?.pet ?? "Bit"}’s living room</span><span className="block text-sm text-muted-foreground tabular">Level {p.level} · {p.left.toLocaleString("en-GB")} pts</span></span>
      <ArrowRight className="size-5 shrink-0" aria-hidden />
    </Link>
  );
}

const KIND = { step: "Small step", habit: "Habit", task: "Task", rest: "Recharge" };
export function NowCard({ today }: { today: string }) {
  const { data } = useAppState();
  const dayStart = useSettings()?.dayStart;
  const now = useNow();
  const [at, setAt] = useState(0);
  const energy = data.days.get(today)?.energy;
  const all = useMemo(() => ideas(today, now, data, data.goals.values(), energy, dayStart), [today, now, data, energy, dayStart]);
  const free = freeNow(today, now, data, dayStart);
  const i = all[at % all.length];
  const key = i.task?.key ?? i.habit?.key;
  return (
    <section aria-labelledby="now" className="poster rounded-3xl bg-lime p-4">
      <div className="flex items-baseline justify-between gap-3 text-sm"><h2 id="now" className="font-bold tracking-[-0.02em]">What can I do now?</h2><p className="shrink-0 tabular">{free.busy ? `${free.busy} until ${free.until}` : free.until ? `Free until ${free.until}` : "Nothing else booked"}</p></div>
      <div key={i.id} className="appear" aria-live="polite">
        <p className="mt-2 text-xl leading-tight font-bold tracking-[-0.035em] text-balance wrap-anywhere">{i.title}</p>
        <p className="mt-1 text-sm text-pretty text-muted-foreground wrap-anywhere">{[KIND[i.kind], span(i.mins), i.note].filter(Boolean).join(" · ")}</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button asChild size="lg" className="text-sm"><Link to={`/focus?${new URLSearchParams({ mins: String(i.mins), what: i.title, ...(key ? { key } : {}) })}`}>Start now</Link></Button>
        <Button variant="outline" size="lg" className="border-ink/70 text-sm" onClick={() => setAt(at + 1)}>Something else</Button>
      </div>
    </section>
  );
}

export const MoreLink = ({ to, children }: { to: string; children: string }) => <Link to={to} className="inline-flex min-h-11 items-center gap-0.5 text-sm font-semibold text-link">{children}<ChevronRight className="size-4" aria-hidden /></Link>;
