import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { toast } from "sonner";
import { WEEKDAYS, addDays, daysBetween, isDate, longDate } from "@shared/dates";
import type { Commitment, Habit, Task } from "@shared/model";
import { WEEKS_AHEAD, anyDay, planDay, type PlanItem } from "@shared/plan";
import { mondayOf, weekDates } from "@shared/week";
import { PeekArt } from "@/components/art/Bit";
import { EditHabit } from "@/components/day/EditDialogs";
import { TaskSheet, dayWord, type TaskTarget } from "@/components/day/TaskSheet";
import { Meals } from "@/components/food/Meals";
import { CommitmentSheet, Commitments, InboxCard, StudioRow, WhereItGoes } from "@/components/plan/Cards";
import { Timeline } from "@/components/plan/Timeline";
import { weekRange } from "@/components/review/WeekView";
import { Page } from "@/components/shell/Page";
import { BackOnTrack } from "@/components/today/BackOnTrack";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { colourOf } from "@/lib/colours";
import { cn } from "@/lib/utils";
import { FoodTotals, TargetsDialog } from "@/pages/Food";
import { useActions, useAppState, useSettings, useToday } from "@/store/context";

/** The week: a day at a time by the hour, and under it what is waiting, what is fixed and where the hours go. */
export default function PlanPage() {
  const today = useToday();
  const { data } = useAppState();
  const act = useActions();
  const dayStart = useSettings()?.dayStart;
  const { hash } = useLocation();
  const [params, setParams] = useSearchParams();
  const thisWeek = mondayOf(today);
  const last = addDays(thisWeek, WEEKS_AHEAD * 7 + 6);
  const inReach = (d: string | null): d is string => isDate(d) && d >= thisWeek && d <= last;
  const [askedDay, askedWeek] = [params.get("day"), params.get("week")];
  const day = inReach(askedDay) && askedDay >= today ? askedDay : inReach(askedWeek) && mondayOf(askedWeek) > thisWeek ? mondayOf(askedWeek) : today;
  const monday = mondayOf(day);
  const ahead = daysBetween(thisWeek, monday) / 7;
  const meals = params.get("show") === "meals";
  const show = (to: string, food = meals) => setParams({ ...(to === today ? {} : { day: to }), ...(food ? { show: "meals" } : {}) }, { replace: true });
  const go = (n: number) => { const to = addDays(monday, n * 7); show(to <= today ? today : to); };
  const plan = useMemo(() => planDay(day, data, dayStart), [day, data, dayStart]);
  const anytime = useMemo(() => anyDay(monday, data), [monday, data]);
  const [target, setTarget] = useState<TaskTarget | null>(null);
  const [habit, setHabit] = useState<Habit | null>(null);
  const [fixed, setFixed] = useState<Commitment | "new" | null>(null);
  const [track, setTrack] = useState(false);
  const [targets, setTargets] = useState(false);
  const [dragged, setDragged] = useState<Task | null>(null);
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView(); }, [hash]);

  const drop = (date: string) => {
    const t = dragged;
    setDragged(null);
    if (!t || t.date === date || date < today) return;
    const undo = act.placeTask(t, date, today);
    toast(`Moved to ${dayWord(date, today)}`, { duration: 6000, action: { label: "Undo", onClick: undo } });
  };
  const all = [...plan.timed, ...plan.tasks, ...plan.habits];
  const left = all.filter((i) => !i.done).length;
  const open = (i: PlanItem) => (i.task ? setTarget({ task: i.task }) : setHabit(i.habit));
  const loose = [...plan.tasks, ...plan.habits];

  return (
    <Page title="Your week" name="Plan" wide sub={<span aria-live="polite">{weekRange(monday)}</span>} right={<Button variant="secondary" size="lg" className="shrink-0 px-4 text-sm font-bold" onClick={() => setTrack(true)}>Re-plan</Button>}>
      <div className="grid items-start gap-5 lg:grid-cols-[1.15fr_1fr] lg:gap-8">
        <div className="min-w-0">
          <Segmented label="Show" options={[{ value: "schedule", label: "Schedule" }, { value: "meals", label: "Meals" }]} value={meals ? "meals" : "schedule"} onPick={(v) => show(day, v === "meals")} />
          <div className="mt-4 flex items-center gap-0.5">
            <button type="button" aria-label="The week before" disabled={ahead === 0} onClick={() => go(-1)} className="-ml-4 flex h-15 w-10 shrink-0 items-center justify-center rounded-pill outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-25"><ChevronLeft className="size-4.5" aria-hidden /></button>
            <ol className="grid min-w-0 flex-1 grid-cols-7">
              {weekDates(monday).map((d) => {
                const on = d === day;
                const inner = <><span className={cn("text-xs", on ? "font-bold" : "text-muted-foreground")}>{d === today ? "Today" : WEEKDAYS[weekDates(monday).indexOf(d)]}</span><span className={cn("mt-1 flex size-9 items-center justify-center rounded-full text-sm font-bold tabular max-[340px]:size-8", on ? "bg-primary text-primary-foreground" : d < today ? "text-muted-foreground" : "bg-card")}>{Number(d.slice(8))}</span></>;
                const box = "flex w-full flex-col items-center rounded-2xl py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
                return (
                  <li key={d} onDragOver={(e) => { if (dragged && d >= today && d !== dragged.date) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; } }} onDrop={(e) => { e.preventDefault(); drop(d); }} className={cn("min-w-0 rounded-2xl", dragged && d >= today && d !== dragged.date && "bg-lime/40")}>
                    {d < today ? <Link to={`/day/${d}`} aria-label={longDate(d)} className={box}>{inner}</Link> : <button type="button" aria-pressed={on} aria-label={longDate(d)} onClick={() => show(d)} className={box}>{inner}</button>}
                  </li>
                );
              })}
            </ol>
            <button type="button" aria-label="The week after" disabled={ahead === WEEKS_AHEAD} onClick={() => go(1)} className="-mr-4 flex h-15 w-10 shrink-0 items-center justify-center rounded-pill outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-25"><ChevronRight className="size-4.5" aria-hidden /></button>
          </div>
          {meals ? <div className="mt-4 grid gap-2.5"><FoodTotals date={day} today={today} onEdit={() => setTargets(true)} /><Meals date={day} ahead={day > today} /></div> : (
            <section aria-label={longDate(day)}>
              <div className="mt-4 mb-5 flex items-end justify-end gap-3 border-b-2 border-foreground pr-3"><p aria-live="polite" className="pb-2.5 text-sm font-bold tracking-[-0.01em] tabular">{!all.length ? "Nothing planned yet." : day === today ? (left ? `${left} to go today.` : "All done today.") : `${all.length} ${all.length === 1 ? "thing" : "things"} planned.`}</p><PeekArt className="-mb-px h-15" asleep={!all.length || (day === today && !left)} /></div>
              {loose.length ? (
                <div className="mb-5">
                  <h2 className="font-bold tracking-[-0.02em]">No time set</h2>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {loose.map((i) => <li key={i.key} className="max-w-full"><button type="button" onClick={() => open(i)} draggable={!!i.task && !i.done} onDragStart={(e) => { if (!i.task) return; e.dataTransfer.setData("text/plain", i.name); setDragged(i.task); }} onDragEnd={() => setDragged(null)} className="flex min-h-11 max-w-full items-center gap-2 rounded-2xl bg-card py-1.5 pr-3.5 pl-3 text-left text-sm leading-snug font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                      {i.done ? <Check className="size-4 shrink-0" strokeWidth={3} aria-label="Done" /> : <span aria-hidden className={cn("size-3.5 shrink-0 rounded-full border-[1.5px] border-ink", colourOf(i).fill)} />}<span className={cn("min-w-0 wrap-anywhere", i.done && "text-muted-foreground line-through")}>{i.name}</span></button></li>)}
                  </ul>
                </div>
              ) : null}
              <Timeline date={day} today={today} onTask={(task) => setTarget({ task })} onHabit={setHabit} onFixed={setFixed} onAdd={(time) => setTarget({ date: day, time })} onDrag={setDragged} />
              {anytime.length ? (
                <section aria-labelledby="any-day" className="mt-6">
                  <h2 id="any-day" className="font-bold tracking-[-0.02em]">Any day this week</h2>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {anytime.map(({ habit: h, week }) => <li key={h.key} className="max-w-full"><button type="button" onClick={() => setHabit(h)} className="flex min-h-11 max-w-full items-center gap-2 rounded-2xl bg-card py-1.5 pr-3.5 pl-3 text-left text-sm leading-snug font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                      {week.done >= week.times ? <Check className="size-4 shrink-0" strokeWidth={3} aria-hidden /> : <span aria-hidden className={cn("size-3.5 shrink-0 rounded-full border-[1.5px] border-ink", colourOf({ habit: h }).fill)} />}
                      <span className="min-w-0 wrap-anywhere">{h.name}</span><span className="shrink-0 font-normal text-muted-foreground tabular">{week.skipped ? "Skipped" : `${week.done} of ${week.times}`}</span></button></li>)}
                  </ul>
                </section>
              ) : null}
            </section>
          )}
        </div>
        <div className="grid min-w-0 gap-2.5 lg:gap-4">
          <WhereItGoes from={ahead ? monday : today} label={ahead ? weekRange(monday) : "Next 7 days"} />
          <InboxCard today={today} />
          <Commitments onEdit={setFixed} />
          <StudioRow />
        </div>
      </div>
      <TaskSheet target={target} today={today} onClose={() => setTarget(null)} />
      <EditHabit habit={habit} today={today} onClose={() => setHabit(null)} />
      <CommitmentSheet editing={fixed} onClose={() => setFixed(null)} />
      <BackOnTrack open={track} today={today} onClose={() => setTrack(false)} />
      <TargetsDialog open={targets} onClose={() => setTargets(false)} />
    </Page>
  );
}
