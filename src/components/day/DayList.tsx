import { Lock, Moon, Plus, Share } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { addDays, dayName, timeOrder } from "@shared/dates";
import { mondayOf } from "@shared/week";
import { tickKey, type Habit, type Task } from "@shared/model";
import { STREAK_SHOWN_FROM, dayItems, leftovers, startOf, isStopped, streak, type HabitItem } from "@shared/rules";
import { blocksOf, clock, dayScore, shortOf, span } from "@shared/schedule";
import { RestArt } from "@/components/art/Bit";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { openAdd } from "@/lib/add";
import { celebrate } from "@/lib/celebrate";
import { colourOf } from "@/lib/colours";
import { weekNote, when } from "@/lib/when";
import { useActions, useAppState, useSettings } from "@/store/context";
import { AddItem } from "./AddItem";
import { EditHabit } from "./EditDialogs";
import { RITUAL_LABEL } from "./Fields";
import { ItemRow } from "./ItemRow";
import { TaskSheet, type TaskTarget } from "./TaskSheet";

const undo = (message: string, onClick: () => void) => toast(message, { duration: 6000, action: { label: "Undo", onClick } });
const note = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(" · ") || undefined;

/** A day's list by the clock: what has a time in its place, then the rest in the order it was added. */
export function DayList({ date, today }: { date: string; today: string }) {
  const { data } = useAppState();
  const act = useActions();
  const dayStart = useSettings()?.dayStart;
  const isToday = date === today;
  const which = mondayOf(date) === mondayOf(today) ? "this week" : "that week";
  const items = useMemo(() => dayItems(date, data.habits.values(), data.ticks, data.tasks.values(), dayStart), [date, data.habits, data.ticks, data.tasks, dayStart]);
  const streaks = useMemo(() => new Map(isToday ? [...data.habits.values()].map((h) => [h.key, streak(h, data.ticks, today)]) : []), [isToday, data.habits, data.ticks, today]);
  const fixed = useMemo(() => (isToday ? blocksOf(date, data, dayStart).filter((b) => b.commitment && b.start > 0) : []), [isToday, date, data, dayStart]);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [changing, setChanging] = useState<TaskTarget | null>(null);
  // habits set up after this day, which it could be filled in with
  const later = useMemo(() => (isToday ? [] : [...data.habits.values()].filter((h) => startOf(h) > date && !isStopped(h, today))), [isToday, data.habits, date, today]);

  const score = dayScore(date, data, dayStart);
  /** A tap that finishes the list sets it off; one more arriving from another device does not. */
  const finished = (after: { done: number; due: number }) => {
    const at = document.getElementById("day-score");
    if (isToday && score.done < score.due && after.done > score.done && after.done === after.due && at) celebrate(date, at);
  };
  type State = HabitItem["state"];
  const setHabit = (h: Habit, to: State) => {
    // a week's number can make a day count or stop counting, so what comes after is worked out the same way as what is shown
    const key = tickKey(h.key, date);
    finished(dayScore(date, { ...data, ticks: new Map(data.ticks).set(key, { key, habit: h.key, date, state: to, stamps: {} }) }, dayStart));
    act.tick(h.key, date, to);
  };
  const skip = ({ habit: h, state, week }: HabitItem) => {
    if (state === "skipped") return week ? act.unskipWeek(h, date) : act.tick(h.key, date, "none");
    // the mark would take the place of today's tick
    if (week && state === "done") return;
    setHabit(h, "skipped");
    undo(week ? `${h.name} skipped ${which}` : `${h.name} skipped`, () => act.tick(h.key, date, state));
  };

  const light = !!data.days.get(date)?.light;
  const at = (time?: string) => (time ? timeOrder(time, dayStart) : Infinity);
  const rows: { at: number; el: ReactNode }[] = [
    ...items.habits.map((item) => {
      const { habit: h, state, week } = item;
      const run = streaks.get(h.key);
      const mins = h.mins ? (light && isToday ? shortOf(h.mins) : h.mins) : null;
      return { at: at(h.time), el: (
        <ItemRow key={h.key} name={h.name} fill={colourOf({ habit: h }).fill} state={state} quiet={!!week && week.done >= week.times} skipped={week ? `Skipped ${which}` : undefined}
          note={note(week ? weekNote(week, which, h.time, h.cue) : when(h.time, h.cue) ?? "Any time", h.ritual && `${RITUAL_LABEL[h.ritual]} ritual`, state === "done" ? "Done" : mins ? span(mins) : null)} streak={run && run.current >= STREAK_SHOWN_FROM[run.unit] ? { count: run.current, unit: run.unit } : undefined}
          onToggle={() => setHabit(h, state === "done" ? "none" : "done")} onHold={() => skip(item)}
          menu={<>
            {week && state === "done" ? null : <DropdownMenuItem onSelect={() => skip(item)}>{state === "skipped" ? "Don’t skip" : week ? `Skip ${which}` : isToday ? "Skip today" : "Skip this day"}</DropdownMenuItem>}
            <DropdownMenuItem onSelect={() => setEditing(h)}>Edit</DropdownMenuItem>
            {isToday ? <DropdownMenuItem onSelect={() => { act.stopHabit(h, today); undo(`${h.name} stopped`, () => act.setSchedules(h, h.schedules)); }}>Stop this habit</DropdownMenuItem> : null}
          </>} />
      ) };
    }),
    ...items.tasks.map((t) => ({ at: at(t.time), el: (
      <ItemRow key={t.key} name={t.title} fill={colourOf({ task: t }).fill} state={t.done ? "done" : "none"} note={t.movedTo && !t.done ? (t.movedTo === today ? "Moved to today" : `Moved to ${dayName(t.movedTo)}`) : note(when(t.time), t.done ? "Done" : t.mins ? span(t.mins) : "Task")} quiet={!!t.movedTo}
        onToggle={() => { if (!t.done) finished({ done: score.done + 1, due: score.due + (t.movedTo ? 1 : 0) }); act.editTask(t, { done: !t.done }); }}
        menu={<>
          {isToday && !t.done && !t.movedTo ? <DropdownMenuItem onSelect={() => { const to = addDays(today, 1); act.moveTasks([t], to); undo("Moved to tomorrow", () => act.unmoveTasks([t], to)); }}>Move to tomorrow</DropdownMenuItem> : null}
          <DropdownMenuItem onSelect={() => setChanging({ task: t })}>Edit</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => { act.editTask(t, { deleted: true }); undo("Deleted", () => act.editTask(t, { deleted: null })); }}>Delete</DropdownMenuItem>
        </>} />
    ) })),
    ...fixed.map((b) => ({ at: b.start, el: b.kind === "sleep" ? (
      <li key={b.key} className="flex min-h-15 items-center gap-3.5 rounded-2xl border px-4 py-2 leading-snug"><Moon className="mx-1 size-4.5 shrink-0 text-muted-foreground" aria-hidden /><span className="min-w-0"><span className="block font-bold tracking-[-0.015em] wrap-anywhere">{b.name}</span><span className="block text-[0.8125rem] text-muted-foreground">{clock(b.start)} · Sleep</span></span></li>
    ) : (
      <li key={b.key} className="on-dark flex min-h-15 items-center gap-3.5 rounded-2xl bg-coal px-4 py-2 leading-snug"><Lock className="mx-1 size-4.5 shrink-0" aria-hidden /><span className="min-w-0"><span className="block font-bold tracking-[-0.015em] wrap-anywhere">{b.name}</span><span className="block text-[0.8125rem] text-muted-foreground">{clock(b.start)} · Fixed</span></span></li>
    ) })),
  ].map((r, i) => ({ ...r, i })).sort((a, b) => (a.at === b.at ? a.i - b.i : a.at - b.at));

  return (
    <section aria-labelledby="list" className="min-w-0">
      <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
        <h2 id="list" className="text-xl font-bold tracking-[-0.035em]">{isToday ? "Today’s plan" : "What you did"}</h2>
        {isToday ? (
          <div className="flex shrink-0 gap-2">
            <Button asChild variant="outline" size="lg" className="px-3.5 text-sm"><Link to="/plan/studio?view=today"><Share aria-hidden />Share</Link></Button>
            <Button size="lg" className="px-3.5 text-sm" onClick={() => openAdd()}><Plus strokeWidth={2.6} aria-hidden />Add</Button>
          </div>
        ) : score.due ? <p aria-live="polite" className="text-sm tabular text-muted-foreground">{score.done === score.due ? <span className="font-semibold text-done">All {score.due} done</span> : `${score.done} of ${score.due}`}</p> : null}
      </div>
      {isToday ? <CarryOver today={today} /> : null}
      {rows.length ? <ul aria-labelledby="list" className="grid gap-2">{rows.map((r) => r.el)}</ul> : isToday ? (
        <div className="flex flex-col items-center rounded-2xl border px-4 py-6 text-center"><RestArt className="h-24" /><p className="mt-3 font-bold tracking-[-0.02em]">Nothing on the list yet</p><p className="mt-0.5 text-sm text-pretty text-muted-foreground">Add one thing, for today or for every day.</p></div>
      ) : <p className="rounded-2xl border px-4 py-5 text-sm text-pretty text-muted-foreground">Nothing was on the list this day.</p>}
      {later.length && !items.habits.length ? <Button variant="secondary" size="lg" className="mt-2 w-full text-sm" onClick={() => act.startHabitsFrom(later, date)}>Start my habits from this day</Button> : null}
      {isToday ? null : <AddItem date={date} />}
      <EditHabit habit={editing} today={today} onClose={() => setEditing(null)} />
      <TaskSheet target={changing} today={today} onClose={() => setChanging(null)} />
    </section>
  );
}

/** Tasks left from the last few days, offered once. */
function CarryOver({ today }: { today: string }) {
  const { data } = useAppState();
  const act = useActions();
  const left = useMemo(() => leftovers(data.tasks.values(), today), [data.tasks, today]);
  if (!left.length) return null;
  const move = (ts: Task[]) => { act.moveTasks(ts, today); undo(ts.length > 1 ? `${ts.length} moved to today` : "Moved to today", () => act.unmoveTasks(ts, today)); };
  const leave = (ts: Task[]) => { act.dismissTasks(ts, true); undo("Left where it was", () => act.dismissTasks(ts, false)); };
  return (
    <div className="on-card mb-2 rounded-2xl bg-card p-4">
      <h3 className="font-bold tracking-[-0.02em]">Still open from before</h3>
      <ul className="mt-1 divide-y">
        {left.map((t) => (
          <li key={t.key} className="py-2">
            <div className="text-sm wrap-anywhere">{t.title} <span className="text-muted-foreground">{t.date === addDays(today, -1) ? "yesterday" : dayName(t.date)}</span></div>
            <div className="mt-1.5 flex gap-2">
              <Button className="h-11 flex-1 pointer-fine:h-9" onClick={() => move([t])} aria-label={`Move ${t.title} to today`}>Move to today</Button>
              <Button variant="outline" className="h-11 flex-1 pointer-fine:h-9" onClick={() => leave([t])} aria-label={`Leave ${t.title}`}>Leave it</Button>
            </div>
          </li>
        ))}
      </ul>
      {left.length > 1 ? <Button variant="ghost" className="mt-1 h-11 w-full pointer-fine:h-9" onClick={() => move(left)}>Move all {left.length}</Button> : null}
    </div>
  );
}
