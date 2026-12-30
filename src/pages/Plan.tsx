import { Check, ChevronDown, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import { addDays, dayMonth, dayName, daysBetween, isDate, longDate, timeText } from "@shared/dates";
import type { Habit, Task } from "@shared/model";
import { WEEKS_AHEAD, anyDay, planDay, type PlanDay, type PlanItem } from "@shared/plan";
import { mondayOf, weekDates } from "@shared/week";
import { EditHabit } from "@/components/day/EditDialogs";
import { TaskSheet, dayWord, type TaskTarget } from "@/components/day/TaskSheet";
import { weekRange } from "@/components/review/WeekView";
import { Page } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { habitIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { useActions, useAppState, useSettings, useToday } from "@/store/context";

/** The week ahead: a list of days on a phone, seven columns where there is room. Days gone by are Review's. */
export default function PlanPage() {
  const today = useToday();
  const { data } = useAppState();
  const act = useActions();
  const dayStart = useSettings()?.dayStart;
  const [params, setParams] = useSearchParams();
  const thisWeek = mondayOf(today);
  const asked = params.get("week");
  const monday = isDate(asked) && asked >= thisWeek && asked <= addDays(thisWeek, WEEKS_AHEAD * 7) ? mondayOf(asked) : thisWeek;
  const ahead = daysBetween(thisWeek, monday) / 7;
  const go = (n: number) => { const to = addDays(monday, n * 7); setParams(to === thisWeek ? {} : { week: to }, { replace: true }); };
  const days = useMemo(() => weekDates(monday).map((d) => planDay(d, data, dayStart)), [monday, data, dayStart]);
  const anytime = useMemo(() => anyDay(monday, data), [monday, data]);
  const [target, setTarget] = useState<TaskTarget | null>(null);
  const [habit, setHabit] = useState<Habit | null>(null);
  const [dragged, setDragged] = useState<Task | null>(null);

  const drop = (date: string) => {
    const t = dragged;
    setDragged(null);
    if (!t || t.date === date || date < today) return;
    const undo = act.placeTask(t, date, today);
    toast(`Moved to ${dayWord(date, today)}`, { duration: 6000, action: { label: "Undo", onClick: undo } });
  };

  return (
    <Page title="Plan" className="xl:max-w-6xl"
      sub={<span aria-live="polite">{ahead === 0 ? "This week" : ahead === 1 ? "Next week" : "Week of"} {weekRange(monday)}</span>}
      right={
        <div className="-mr-2 flex shrink-0">
          <Button variant="ghost" size="icon-lg" aria-label="The week before" disabled={ahead === 0} onClick={() => go(-1)}><ChevronLeft className="size-5" /></Button>
          <Button variant="ghost" size="icon-lg" aria-label="The week after" disabled={ahead === WEEKS_AHEAD} onClick={() => go(1)}><ChevronRight className="size-5" /></Button>
        </div>
      }>
      {anytime.length ? (
        <section aria-labelledby="any-day" className="mb-3 rounded-2xl bg-card p-3 shadow-card">
          <h2 id="any-day" className="px-1 text-sm font-medium">Any day this week</h2>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {anytime.map(({ habit: h, week }) => {
              const Icon = habitIcon(h.icon);
              return (
                <li key={h.key} className="min-w-0">
                  <button type="button" onClick={() => setHabit(h)} className="flex min-h-11 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-sm leading-snug outline-none hover:bg-secondary/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary">
                    {week.done >= week.times ? <Check className="size-4 shrink-0 text-done" strokeWidth={3} aria-hidden /> : <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
                    <span className="min-w-0 wrap-anywhere">{h.name}</span><span className="shrink-0 text-muted-foreground tabular">{week.skipped ? "Skipped" : `${week.done} of ${week.times}`}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      <ol className="grid gap-3 xl:grid-cols-7 xl:items-stretch xl:gap-2">
        {days.map((d) => (d.date < today
          ? <Past key={d.date} day={d} />
          : <DayColumn key={d.date} day={d} today={today} dragged={dragged} onDrag={setDragged} onDrop={() => drop(d.date)}
              onAdd={() => setTarget({ date: d.date })} onTask={(task) => setTarget({ task })} onHabit={setHabit} />))}
      </ol>
      <TaskSheet target={target} today={today} onClose={() => setTarget(null)} />
      <EditHabit habit={habit} today={today} onClose={() => setHabit(null)} />
    </Page>
  );
}

const Heading = ({ date }: { date: string }) => (
  <h2 className="min-w-0 xl:leading-tight"><span className="font-semibold">{dayName(date)}</span> <span className="text-sm text-muted-foreground xl:block"><span className="xl:hidden">{dayMonth(date)}</span><span aria-hidden className="hidden xl:inline">{dayMonth(date).replace(/ (\w{3})\w*$/, " $1")}</span><span className="sr-only max-xl:hidden">{dayMonth(date)}</span></span></h2>
);

function Past({ day }: { day: PlanDay }) {
  return (
    <li className="min-w-0">
      <Link to={`/day/${day.date}`} className="flex min-h-11 items-baseline justify-between gap-3 rounded-xl px-4 py-2.5 text-muted-foreground outline-none hover:bg-secondary/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary xl:h-full xl:flex-col xl:justify-start xl:gap-2 xl:px-3 xl:py-3">
        <Heading date={day.date} />
        <span className="shrink-0 text-sm tabular">{day.due ? `${day.done} of ${day.due} done` : "Nothing planned"}</span>
      </Link>
    </li>
  );
}

function DayColumn({ day, today, dragged, onDrag, onDrop, onAdd, onTask, onHabit }: {
  day: PlanDay; today: string; dragged: Task | null; onDrag: (t: Task | null) => void; onDrop: () => void;
  onAdd: () => void; onTask: (t: Task) => void; onHabit: (h: Habit) => void;
}) {
  const [over, setOver] = useState(false);
  const { date, timed, tasks, habits } = day;
  const isToday = date === today;
  const canDrop = !!dragged && dragged.date !== date;
  const row = (i: PlanItem) => <Item key={i.key} item={i} onOpen={() => (i.task ? onTask(i.task) : onHabit(i.habit))} onDrag={onDrag} />;
  return (
    <li aria-label={longDate(date)} aria-current={isToday ? "date" : undefined}
      onDragOver={(e) => { if (canDrop) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; setOver(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }}
      onDrop={(e) => { e.preventDefault(); setOver(false); onDrop(); }}
      className={cn("min-w-0 rounded-2xl bg-card p-3 xl:min-h-96", isToday ? "shadow-[0_0_0_1.5px_var(--primary),var(--shadow-card)]" : "shadow-card", over && canDrop && "bg-secondary")}>
      <div className="flex items-start justify-between gap-2 pl-1">
        <div className="min-w-0 pt-2 xl:pt-1"><Heading date={date} /><span className={cn("text-sm font-medium text-done", !isToday && "hidden xl:invisible xl:block")} aria-hidden={!isToday}>Today</span></div>
        <Button variant="ghost" size="icon-lg" className="shrink-0" aria-label={`Add a task to ${isToday ? "today" : `${dayName(date)}, ${dayMonth(date)}`}`} onClick={onAdd}><Plus className="size-5" /></Button>
      </div>
      {timed.length || tasks.length ? <ul className="mt-1 space-y-1">{timed.map(row)}{tasks.map(row)}</ul> : <p className="px-1 pb-1 text-sm text-muted-foreground">No tasks yet</p>}
      {habits.length ? (
        <details className="group mt-1">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-lg px-1 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
            {habits.length}{timed.some((i) => i.habit) ? " more" : ""} {habits.length === 1 ? "habit" : "habits"}<ChevronDown className="size-4 group-open:rotate-180" aria-hidden />
          </summary>
          <ul className="space-y-1">{habits.map(row)}</ul>
        </details>
      ) : null}
    </li>
  );
}

/** Tapping opens it. With a mouse a task can also be dragged to another day. */
function Item({ item, onOpen, onDrag }: { item: PlanItem; onOpen: () => void; onDrag: (t: Task | null) => void }) {
  const { task, habit, time, done, name } = item;
  const Icon = habit ? habitIcon(habit.icon) : null;
  const free = !!task && !done;
  return (
    <li>
      <button type="button" onClick={onOpen} draggable={free}
        onDragStart={(e) => { if (!free) return; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", name); onDrag(task); }} onDragEnd={() => onDrag(null)}
        className={cn("flex min-h-11 w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-sm leading-snug outline-none focus-visible:ring-3 focus-visible:ring-ring/50 xl:flex-col xl:gap-0.5",
          task ? "bg-secondary hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)]" : "border hover:bg-secondary/60", free && "pointer-fine:cursor-grab")}>
        {time ? <span className="w-17 shrink-0 pt-px text-muted-foreground tabular xl:w-auto xl:text-xs">{timeText(time)}</span> : null}
        <span className={cn("flex min-w-0 flex-1 gap-1.5", done && "text-muted-foreground")}>
          {done ? <Check className="mt-0.5 size-4 shrink-0 text-done" strokeWidth={3} aria-label="Done" /> : Icon ? <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden /> : null}
          <span className="min-w-0 wrap-anywhere">{name}{habit?.cue ? <span className="block text-xs text-muted-foreground">{habit.cue}</span> : null}</span>
        </span>
      </button>
    </li>
  );
}
