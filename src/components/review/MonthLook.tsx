import type { ReactNode } from "react";
import { Link } from "react-router";
import { dayMonth, weekday } from "@shared/dates";
import { monthKey } from "@shared/model";
import type { Month } from "@shared/review";
import { AREA_LABEL } from "@/components/day/Fields";
import { AutoText } from "@/components/day/AutoText";
import { Rating } from "@/components/day/Rating";
import { StarMark } from "@/components/day/Star";
import { Card, CardTitle } from "@/components/shell/Page";
import { cn } from "@/lib/utils";
import { runText } from "@/lib/when";
import { useActions, useAppState } from "@/store/context";
import { Achieved, BarRow, Moods, PhotoTile, shortDay } from "./Parts";
import { Figure, dayLink, one } from "./WeekView";

export function MonthNumbers({ month, before }: { month: Month; before: string }) {
  const { now, before: was, running } = month;
  return (
    <Card aria-label="The month in numbers">
      <dl className="grid grid-cols-3 grid-rows-[auto_auto] gap-x-3 gap-y-1">
        <Figure label="Tasks done" value={now.tasksDue ? now.tasksDone : null} of={now.tasksDue} was={was?.tasksDue ? `${was.tasksDone} of ${was.tasksDue}` : null} />
        <Figure label="Habits kept" value={now.habitsDue ? now.habitsDone : null} of={now.habitsDue} was={was?.habitsDue ? `${was.habitsDone} of ${was.habitsDue}` : null} />
        <Figure label="Average rating" value={now.rating === null ? null : one(now.rating)} of={10} was={was && was.rating !== null ? one(was.rating) : null} />
      </dl>
      {was ? <p className="mt-3 border-t pt-3 text-sm text-pretty text-muted-foreground">The smaller numbers are {before}{running ? ", up to the same day" : ""}.</p> : null}
    </Card>
  );
}

export function Highlights({ month, today }: { month: Month; today: string }) {
  const { best, streak, keptBest } = month;
  const rows: { label: string; value: ReactNode }[] = [];
  if (best) rows.push({ label: "Best day", value: <Link to={dayLink(best.date, today)} className="relative underline decoration-muted-foreground/50 decoration-from-font underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-3 hover:decoration-foreground">{dayMonth(best.date)}, rated {best.rating}</Link> });
  if (streak) rows.push({ label: "Longest streak", value: `${streak.habit.name}, ${runText(streak.count, streak.unit).replace(" ", "\u00a0")}` });
  if (keptBest) rows.push({ label: "Best-kept habit", value: `${keptBest.habit.name}, ${keptBest.done}\u00a0of\u00a0${keptBest.due}` });
  if (!rows.length) return null;
  return (
    <Card aria-labelledby="highlights">
      <CardTitle id="highlights">Highlights</CardTitle>
      <dl className="mt-1 divide-y">{rows.map((r) => <div key={r.label} className="py-2.5"><dt className="text-sm text-muted-foreground">{r.label}</dt><dd className="font-medium wrap-anywhere">{r.value}</dd></div>)}</dl>
    </Card>
  );
}

/** A thin bar for each day, with each week's average as a line across its days. The calendar has every day's number. */
export function MonthRatings({ month }: { month: Month }) {
  const { ratings, weeks } = month;
  const n = ratings.length;
  if (!weeks.length) return null;
  const col = (date: string) => Number(date.slice(8)) - 1;
  return (
    <Card aria-labelledby="month-ratings">
      <CardTitle id="month-ratings">How the days went</CardTitle>
      <p className="mt-0.5 text-sm text-muted-foreground">Bars are your daily ratings. Lines are each week’s average, with its number above.</p>
      <div aria-hidden="true" className="mt-4 grid grid-cols-[1rem_1fr] gap-x-1.5 text-xs text-muted-foreground tabular">
        <span />
        <div className="relative mb-2.5 h-4 font-semibold text-foreground">{weeks.map((w) => <span key={w.from} className="absolute -translate-x-1/2" style={{ left: `${((col(w.from) + col(w.to) + 1) / 2 / n) * 100}%` }}>{one(w.average)}</span>)}</div>
        <div className="relative h-36">{[10, 5, 0].map((v) => <span key={v} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${v * 10}%` }}>{v}</span>)}</div>
        <div className="relative h-36 border-b">
          {[10, 5].map((v) => <span key={v} className="absolute inset-x-0 border-t" style={{ bottom: `${v * 10}%` }} />)}
          {ratings.map((r, i) => r.rating ? <span key={r.date} title={`${dayMonth(r.date)}, rated ${r.rating}`} className="absolute bottom-0 flex h-full items-end justify-center" style={{ left: `${(i / n) * 100}%`, width: `${100 / n}%` }}><span className="w-3/5 rounded-t-sm bg-bar/55" style={{ height: `${r.rating * 10}%` }} /></span> : null)}
          {weeks.map((w) => {
            const wide = col(w.to) - col(w.from) + 1;
            return (
              <span key={w.from} className="absolute" style={{ left: `${(col(w.from) / n) * 100}%`, width: `${(wide / n) * 100}%`, bottom: `${w.average * 10}%` }}>
                <span className="absolute inset-x-0.5 -bottom-px h-0.5 rounded-full bg-foreground ring-2 ring-card" />
              </span>
            );
          })}
        </div>
        <span />
        <div className="relative mt-1.5 h-4">{ratings.map((r, i) => (i === 0 || weekday(r.date) === 0) && n - i > 1 && !(i > 0 && i < 3) ? <span key={r.date} className="absolute -translate-x-1/2" style={{ left: `${((i + 0.5) / n) * 100}%` }}>{i + 1}</span> : null)}</div>
      </div>
      <p className="sr-only">{weeks.map((w) => `${shortDay(w.from)} to ${shortDay(w.to)}: average ${one(w.average)}`).join(". ")}</p>
    </Card>
  );
}

export function MonthMoods({ month }: { month: Month }) {
  const days = month.moods.reduce((n, m) => n + m.days, 0);
  if (!days) return null;
  return <Card aria-labelledby="month-moods"><CardTitle id="month-moods">Mood</CardTitle><p className="mt-0.5 mb-3 text-sm text-muted-foreground">Over the {days === 1 ? "one day" : `${days} days`} you chose one.</p><Moods moods={month.moods} /></Card>;
}

const percent = (k: { done: number; due: number }) => `${Math.round((k.done / k.due) * 100)}%`;
export function MonthHabits({ month }: { month: Month }) {
  const { habits, areas } = month;
  if (!habits.length) return null;
  const row = (key: string, name: string, k: { done: number; due: number }) => <BarRow key={key} name={name} share={k.done / k.due} strong value={<>{k.done} of {k.due}<span className="ml-2 inline-block w-9 text-right text-foreground">{percent(k)}</span></>} />;
  return (
    <Card aria-labelledby="month-habits">
      <CardTitle id="month-habits">Habits</CardTitle>
      <p className="mt-0.5 text-sm text-muted-foreground">How often each was done, out of when it was due. Skipped ones are left out.</p>
      <ul className="mt-1">{habits.map((h) => row(h.habit.key, h.habit.name, h))}</ul>
      {areas.length
        ? <><h3 className="mt-3 border-t pt-3 text-sm font-medium">By life area</h3><ul>{areas.map((a) => row(a.area, AREA_LABEL[a.area], a))}</ul></>
        : <p className="mt-2 border-t pt-3 text-sm text-pretty text-muted-foreground">To see these by life area, <Link to="/more" className="relative text-foreground underline underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-3">edit a habit in Profile</Link> and choose one.</p>}
    </Card>
  );
}

export function MonthPhotos({ month, today }: { month: Month; today: string }) {
  if (!month.photos.length) return null;
  return (
    <Card aria-labelledby="month-photos">
      <CardTitle id="month-photos">The month in pictures</CardTitle>
      <ul className={cn("mt-3 grid gap-2", month.photos.length < 3 ? "grid-cols-2" : "grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4")}>{month.photos.map((p) => <PhotoTile key={p.date} photo={p} today={today} />)}</ul>
    </Card>
  );
}

export function MonthWords({ month }: { month: Month }) {
  const { learnings, achievements } = month;
  return (
    <>
      {achievements.length ? <Card aria-labelledby="month-achieved"><CardTitle id="month-achieved">Achievements</CardTitle><Achieved items={achievements} className="mt-1" /></Card> : null}
      {learnings.length ? (
        <Card aria-labelledby="month-learned">
          <CardTitle id="month-learned">What you learned</CardTitle>
          <ul className="mt-1 divide-y">
            {learnings.map((l, i) => <li key={i} className="flex gap-2 py-2.5"><div className="min-w-0 flex-1"><p className="wrap-anywhere whitespace-pre-wrap">{l.text}</p><p className="text-sm text-muted-foreground">{shortDay(l.date)}</p></div>{l.star ? <StarMark /> : null}</li>)}
          </ul>
        </Card>
      ) : null}
    </>
  );
}

const QUESTIONS = [{ field: "well", ask: "What went well?" }, { field: "change", ask: "What will I change?" }] as const;
/** `month` is "2027-01". */
export function MonthReflect({ month }: { month: string }) {
  const act = useActions();
  const value = useAppState().data.reflections.get(monthKey(month));
  return (
    <Card aria-labelledby="month-reflect">
      <CardTitle id="month-reflect">Look back on it</CardTitle>
      <p className="mt-0.5 text-sm text-muted-foreground">Answer any you like.</p>
      <div className="mt-3 space-y-4">
        {QUESTIONS.map((q) => (
          <label key={q.field} className="block text-sm font-medium">{q.ask}
            <AutoText className="mt-1.5 font-normal" maxLength={2000} value={value?.[q.field] ?? ""} onSave={(t) => act.reflectMonth(month, { [q.field]: t || null })} />
          </label>
        ))}
        <div><div id="rate-month" className="text-sm font-medium">Rate the month</div><Rating labelledBy="rate-month" value={value?.rating} onChange={(rating) => act.reflectMonth(month, { rating })} /></div>
      </div>
    </Card>
  );
}
