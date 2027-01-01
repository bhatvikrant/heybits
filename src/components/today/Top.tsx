import { Bell, ChevronRight, Flame } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { dayMonth, dayName } from "@shared/dates";
import { ENERGIES, type Energy } from "@shared/model";
import { dayRun, freeNow, ideas } from "@shared/now";
import { dayItems, isStopped } from "@shared/rules";
import { dayScore, span } from "@shared/schedule";
import { SyncNote } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { Pieces } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";
import { useNow } from "@/lib/useNow";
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

export function FocusRow({ today }: { today: string }) {
  const { data } = useAppState();
  const mins = [...data.focus.values()].reduce((n, f) => n + (f.date === today ? f.mins : 0), 0);
  return (
    <Link to="/focus" className="flex min-h-15 items-center gap-3 rounded-3xl bg-card px-4 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-[color-mix(in_oklch,var(--card),var(--foreground)_6%)]">
      <span className="min-w-0 flex-1 font-bold tracking-[-0.02em]">Focus</span>
      <span className="text-sm text-muted-foreground"><span className="text-xl font-bold tracking-[-0.04em] text-foreground tabular">{mins}</span> min today</span>
      <ChevronRight className="size-4.5 shrink-0" aria-hidden />
    </Link>
  );
}

/** The way to the rituals, with how many of today's are left. */
export function RitualsRow({ today }: { today: string }) {
  const { data } = useAppState();
  const due = useMemo(() => dayItems(today, [...data.habits.values()].filter((h) => h.ritual), data.ticks, []), [today, data.habits, data.ticks]);
  const any = [...data.habits.values()].some((h) => h.ritual && !isStopped(h, today));
  const left = due.habitsDue - due.habitsDone;
  return (
    <Link to="/rituals" className="flex min-h-15 items-center gap-3 rounded-3xl bg-card px-4 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-[color-mix(in_oklch,var(--card),var(--foreground)_6%)]">
      <span className="min-w-0 flex-1 font-bold tracking-[-0.02em]">Rituals</span>
      <span className="text-sm text-muted-foreground tabular">{!any ? "Hair, skin, morning" : left ? `${left} left today` : due.habitsDue ? "Done for today" : "None today"}</span>
      <ChevronRight className="size-4.5 shrink-0" aria-hidden />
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
