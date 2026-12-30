import { Check, Flame } from "lucide-react";
import { useMemo, useRef, type ReactNode } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { addDays, weekday } from "@shared/dates";
import { tickKey, type Goal, type Habit, type Milestone, type Task } from "@shared/model";
import { dayItems } from "@shared/rules";
import { LINK_DAYS, going, nextStep, nextUp, ratedHigher, weekSoFar } from "@shared/tiles";
import { Card } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { celebrate } from "@/lib/celebrate";
import { cn } from "@/lib/utils";
import { runText, when } from "@/lib/when";
import { useActions, useAppState, useSettings } from "@/store/context";

const undo = (message: string, onClick: () => void) => toast(message, { duration: 6000, action: { label: "Undo", onClick } });
/** A tile shows the next thing as soon as one is done; a second tap this soon was meant for the first. */
const SETTLE_MS = 600;

function Tile({ label, title, note, action, swap }: { /** Fades the words in when it changes. */ swap?: string; label: string; title: ReactNode; note?: ReactNode; action?: ReactNode }) {
  return (
    <li className="flex min-w-0 flex-col rounded-2xl bg-card p-3.5 shadow-card max-lg:first:nth-last-[odd]:col-span-2">
      <h3 className="text-sm text-muted-foreground">{label}</h3>
      <div key={swap} className="appear mt-0.5 mb-3">
        <p className="line-clamp-3 leading-snug font-semibold wrap-anywhere">{title}</p>
        {note ? <p className="mt-0.5 line-clamp-3 text-sm leading-snug text-pretty text-muted-foreground wrap-anywhere">{note}</p> : null}
      </div>
      {action ? <div className="mt-auto">{action}</div> : null}
    </li>
  );
}
const act = "h-11 w-full px-2 pointer-fine:h-9";

/** What is worth knowing or doing now, at the top of Today. A tile with nothing to say is left out. */
export function Tiles({ today }: { today: string }) {
  const { data } = useAppState();
  const actions = useActions();
  const dayStart = useSettings()?.dayStart;
  const list = useRef<HTMLUListElement>(null);
  const last = useRef(0);
  const t = useMemo(() => {
    const streak = going(today, data);
    const tomorrow = addDays(today, 1);
    const s = dayItems(today, data.habits.values(), data.ticks, data.tasks.values());
    return {
      streak, week: weekSoFar(today, data), goal: nextStep(data.goals.values()),
      next: nextUp(today, data, dayStart, streak?.habit.key),
      left: s.due - s.done,
      tomorrow: [...data.tasks.values()].filter((x) => x.date === tomorrow && !x.deleted && !x.movedTo && !x.done).length,
    };
  }, [today, data, dayStart]);

  const settled = () => { const now = performance.now(); if (now - last.current < SETTLE_MS) return false; last.current = now; return true; };
  // the list below is the same one, so finishing it from here is marked the same way
  const finish = () => { if (t.left === 1 && list.current) celebrate(today, list.current); };
  const tick = (h: Habit, to: "done" | "none") => {
    const was = data.ticks.get(tickKey(h.key, today))?.state ?? "none";
    const counted = dayItems(today, [h], data.ticks, []).due > 0;
    actions.tick(h.key, today, to);
    if (to === "done") { if (counted) finish(); undo(`${h.name} done`, () => actions.tick(h.key, today, was)); }
  };
  const doTask = (x: Task) => { actions.editTask(x, { done: true }); finish(); undo(`${x.title} done`, () => actions.editTask(x, { done: false })); };
  const doStep = (goal: Goal, step: Milestone) => { actions.tickMilestone(goal, step.id, today); undo(`${step.text} done`, () => actions.tickMilestone(goal, step.id, null)); };

  const { next, streak, week, goal } = t;
  if (!data.habits.size && !data.tasks.size && !goal) return null;
  return (
    <section aria-labelledby="glance" className="mb-3 lg:mb-4">
      <h2 id="glance" className="sr-only">At a glance</h2>
      <ul ref={list} className="grid grid-cols-2 gap-3 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none lg:gap-4">
        {next ? (
          <Tile swap={next.key} label="Next up" title={next.name} note={when(next.time, next.cue)}
            action={<Button variant="secondary" className={act} aria-label={`Done: ${next.name}`} onClick={() => { if (!settled()) return; if (next.habit) tick(next.habit, "done"); else doTask(next.task); }}><Check aria-hidden />Done</Button>} />
        ) : (
          <Tile label="Tomorrow" title={t.tomorrow ? `${t.tomorrow} ${t.tomorrow === 1 ? "task" : "tasks"}` : "No tasks yet"} note="Nothing left for today."
            action={<Button asChild variant="secondary" className={act}><Link to={weekday(today) === 6 ? `/plan?week=${addDays(today, 1)}` : "/plan"}>Plan tomorrow</Link></Button>} />
        )}
        {streak ? (
          <Tile label="Longest streak" title={<span className="flex items-center gap-1.5 tabular"><Flame className="size-4 shrink-0 text-flame" aria-hidden />{runText(streak.count, streak.unit)}</span>} note={streak.habit.name}
            action={<Button variant="secondary" className={cn(act, streak.doneToday && "text-done")} aria-pressed={streak.doneToday} aria-label={`${streak.habit.name} done today`} onClick={() => { if (settled()) tick(streak.habit, streak.doneToday ? "none" : "done"); }}><Check strokeWidth={streak.doneToday ? 3 : 2} aria-hidden />{streak.doneToday ? "Done today" : "Mark done"}</Button>} />
        ) : null}
        {week ? (
          <Tile label="Habits this week" title={<span className="tabular">{week.done} of {week.due}</span>} note={week.before ? `${week.before.done} of ${week.before.due} by this day last week` : "Kept so far"}
            action={<Button asChild variant="secondary" className={act}><Link to="/review">See the week</Link></Button>} />
        ) : null}
        {goal ? (
          <Tile label={`${goal.goal.name}, ${goal.done} of ${goal.goal.milestones.length}`} title={goal.step.text} swap={goal.step.id}
            action={<Button variant="secondary" className={act} aria-label={`Step done: ${goal.step.text}`} onClick={() => { if (settled()) doStep(goal.goal, goal.step); }}><Check aria-hidden />Step done</Button>} />
        ) : null}
      </ul>
    </section>
  );
}

/** Days with a habit against days without it, once there are enough of both. It is for reading, so it stays out of the way of the list. */
export function RatedHigher({ today }: { today: string }) {
  const { data } = useAppState();
  const l = useMemo(() => ratedHigher(today, data), [today, data]);
  if (!l) return null;
  return (
    <Card aria-labelledby="noticed">
      <h2 id="noticed" className="text-sm text-muted-foreground">Something in your ratings</h2>
      <p className="mt-0.5 leading-snug text-pretty wrap-anywhere">You rated days <b className="font-semibold tabular">{l.with.toFixed(1)}</b> on average when you did “{l.habit.name}”, and <b className="font-semibold tabular">{l.without.toFixed(1)}</b> when you didn’t.</p>
      <p className="mt-1 text-sm text-pretty text-muted-foreground">Last {LINK_DAYS} days. One may not cause the other.</p>
    </Card>
  );
}
