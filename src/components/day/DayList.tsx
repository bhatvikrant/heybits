import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { addDays, dayName } from "@shared/dates";
import { mondayOf } from "@shared/week";
import { tickKey, type Habit, type Task } from "@shared/model";
import { STREAK_SHOWN_FROM, dayItems, leftovers, startOf, isStopped, streak, type HabitItem } from "@shared/rules";
import { Card, CardTitle } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { celebrate } from "@/lib/celebrate";
import { habitIcon } from "@/lib/icons";
import { weekNote, when } from "@/lib/when";
import { useActions, useAppState, useSettings } from "@/store/context";
import { AddItem } from "./AddItem";
import { EditHabit } from "./EditDialogs";
import { ItemRow } from "./ItemRow";
import { TaskSheet, type TaskTarget } from "./TaskSheet";

const undo = (message: string, onClick: () => void) => toast(message, { duration: 6000, action: { label: "Undo", onClick } });

export function DayList({ date, today }: { date: string; today: string }) {
  const { data } = useAppState();
  const act = useActions();
  const dayStart = useSettings()?.dayStart;
  const isToday = date === today;
  const which = mondayOf(date) === mondayOf(today) ? "this week" : "that week";
  const items = useMemo(() => dayItems(date, data.habits.values(), data.ticks, data.tasks.values(), dayStart), [date, data.habits, data.ticks, data.tasks, dayStart]);
  const streaks = useMemo(() => new Map(isToday ? [...data.habits.values()].map((h) => [h.key, streak(h, data.ticks, today)]) : []), [isToday, data.habits, data.ticks, today]);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [changing, setChanging] = useState<TaskTarget | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  // habits set up after this day, which it could be filled in with
  const later = useMemo(() => (isToday ? [] : [...data.habits.values()].filter((h) => startOf(h) > date && !isStopped(h, today))), [isToday, data.habits, date, today]);

  const { done, due } = items;
  const all = due > 0 && done === due;
  /** A tap that finishes the list sets it off; one more arriving from another device does not. */
  const finished = (after: { done: number; due: number }) => { if (isToday && !all && after.done > done && after.done === after.due && bar.current) celebrate(date, bar.current); };
  type State = HabitItem["state"];
  const setHabit = (h: Habit, to: State) => {
    // a week's number can make a day count or stop counting, so what comes after is worked out the same way as what is shown
    const key = tickKey(h.key, date);
    finished(dayItems(date, data.habits.values(), new Map(data.ticks).set(key, { key, habit: h.key, date, state: to, stamps: {} }), items.tasks));
    act.tick(h.key, date, to);
  };
  const skip = ({ habit: h, state, week }: HabitItem) => {
    if (state === "skipped") return week ? act.unskipWeek(h, date) : act.tick(h.key, date, "none");
    // the mark would take the place of today's tick
    if (week && state === "done") return;
    setHabit(h, "skipped");
    undo(week ? `${h.name} skipped ${which}` : `${h.name} skipped`, () => act.tick(h.key, date, state));
  };

  return (
    <Card aria-labelledby="list">
      <div className="flex items-baseline justify-between gap-3">
        <CardTitle id="list">{isToday ? "To do" : "What you did"}</CardTitle>
        {due ? <p aria-live="polite" className="text-sm tabular text-muted-foreground">{all ? <span className="font-medium text-done">All {due} done</span> : `${done} of ${due}`}</p> : null}
      </div>
      {due ? (
        <div ref={bar} aria-hidden="true" className="mt-2.5 mb-2 h-1.5 overflow-hidden rounded-full bg-secondary">
          <div className="bar-fill h-full w-full rounded-full bg-done" style={{ transform: `translateX(${(done / due) * 100 - 100}%)` }} />
        </div>
      ) : null}
      {isToday ? <CarryOver today={today} /> : null}
      {items.habits.length || items.tasks.length ? (
        <ul aria-labelledby="list" className="mt-1">
          {items.habits.map((item) => {
            const { habit: h, state, week } = item;
            const Icon = habitIcon(h.icon);
            const run = streaks.get(h.key);
            return (
              <ItemRow key={h.key} name={h.name} icon={<Icon aria-hidden />} state={state} quiet={!!week && week.done >= week.times} skipped={week ? `Skipped ${which}` : undefined}
                note={week ? weekNote(week, which, h.time, h.cue) : when(h.time, h.cue)} streak={run && run.current >= STREAK_SHOWN_FROM[run.unit] ? { count: run.current, unit: run.unit } : undefined}
                onToggle={() => setHabit(h, state === "done" ? "none" : "done")} onHold={() => skip(item)}
                menu={<>
                  {week && state === "done" ? null : <DropdownMenuItem onSelect={() => skip(item)}>{state === "skipped" ? "Don’t skip" : week ? `Skip ${which}` : isToday ? "Skip today" : "Skip this day"}</DropdownMenuItem>}
                  <DropdownMenuItem onSelect={() => setEditing(h)}>Edit</DropdownMenuItem>
                  {isToday ? <DropdownMenuItem onSelect={() => { act.stopHabit(h, today); undo(`${h.name} stopped`, () => act.setSchedules(h, h.schedules)); }}>Stop this habit</DropdownMenuItem> : null}
                </>} />
            );
          })}
          {items.tasks.map((t) => (
            <ItemRow key={t.key} name={t.title} state={t.done ? "done" : "none"} note={t.movedTo && !t.done ? (t.movedTo === today ? "Moved to today" : `Moved to ${dayName(t.movedTo)}`) : when(t.time)}
              onToggle={() => { if (!t.done) finished({ done: done + 1, due }); act.editTask(t, { done: !t.done }); }}
              menu={<>
                {isToday && !t.done && !t.movedTo ? <DropdownMenuItem onSelect={() => { const to = addDays(today, 1); act.moveTasks([t], to); undo("Moved to tomorrow", () => act.unmoveTasks([t], to)); }}>Move to tomorrow</DropdownMenuItem> : null}
                <DropdownMenuItem onSelect={() => setChanging({ task: t })}>Edit</DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onSelect={() => { act.editTask(t, { deleted: true }); undo("Deleted", () => act.editTask(t, { deleted: null })); }}>Delete</DropdownMenuItem>
              </>} />
          ))}
        </ul>
      ) : <p className="py-3 text-sm text-pretty text-muted-foreground">{isToday ? "Nothing on the list yet. Add one thing below, for today or for every day." : "Nothing was on the list this day."}</p>}
      {later.length && !items.habits.length ? <Button variant="secondary" size="lg" className="mt-1 w-full text-sm" onClick={() => act.startHabitsFrom(later, date)}>Start my habits from this day</Button> : null}
      <AddItem date={date} isToday={isToday} />
      <EditHabit habit={editing} today={today} onClose={() => setEditing(null)} />
      <TaskSheet target={changing} today={today} onClose={() => setChanging(null)} />
    </Card>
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
    <div className="mt-3 mb-2 rounded-xl bg-secondary p-3">
      <h3 className="text-sm font-medium">Still open from before</h3>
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
