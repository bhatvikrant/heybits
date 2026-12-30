import { Check, ChevronLeft, ChevronRight, Minus } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { WEEKDAYS, WEEKDAYS_LONG, addDays, dayMonth, dayName, daysBetween, isDate, weekday } from "@shared/dates";
import { weekKey, type Reflection } from "@shared/model";
import { mondayOf, weekOf, type Cell, type HabitWeek, type Week, type WeekDay } from "@shared/week";
import { AutoText } from "@/components/day/AutoText";
import { PhotoFrame } from "@/components/day/Capture";
import { MOOD_LABEL, MoodFace } from "@/components/day/Mood";
import { StarMark } from "@/components/day/Star";
import { Card, CardTitle } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { usePhoto } from "@/lib/usePhoto";
import { cn } from "@/lib/utils";
import { useActions, useAppState, useToday } from "@/store/context";

export const dayLink = (date: string, today: string) => (date === today ? "/" : `/day/${date}`);
const shortDate = (date: string) => { const [d, m] = dayMonth(date).split(" "); return `${d} ${m.slice(0, 3)}`; };
/** "28 Dec to 3 Jan", or "4 to 10 Jan". */
export const weekRange = (monday: string) => {
  const sunday = addDays(monday, 6);
  return monday.slice(0, 7) === sunday.slice(0, 7) ? `${Number(monday.slice(8))} to ${shortDate(sunday)}` : `${shortDate(monday)} to ${shortDate(sunday)}`;
};

export const one = (n: number) => n.toFixed(1).replace(/\.0$/, "");

export function WeekView() {
  const today = useToday();
  const { data } = useAppState();
  const [params, setParams] = useSearchParams();
  const asked = params.get("week");
  const thisWeek = mondayOf(today);
  const monday = isDate(asked) && asked <= today ? mondayOf(asked) : thisWeek;
  const go = (n: number) => { const to = addDays(monday, n * 7); setParams(to === thisWeek ? {} : { week: to }, { replace: true }); };
  const week = useMemo(() => weekOf(monday, today, data), [monday, today, data]);
  const ago = daysBetween(monday, thisWeek) / 7;

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2 pl-1">
        <h2 aria-live="polite" className="text-base font-semibold">
          {ago === 0 ? "This week" : ago === 1 ? "Last week" : weekRange(monday)}
          <span className="ml-2 text-sm font-normal text-muted-foreground">{ago < 2 ? weekRange(monday) : monday.slice(0, 4) !== today.slice(0, 4) ? monday.slice(0, 4) : null}</span>
        </h2>
        <div className="-mr-2 flex">
          <Button variant="ghost" size="icon-lg" aria-label="The week before" onClick={() => go(-1)}><ChevronLeft className="size-5" /></Button>
          <Button variant="ghost" size="icon-lg" aria-label="The week after" disabled={ago === 0} onClick={() => go(1)}><ChevronRight className="size-5" /></Button>
        </div>
      </div>
      {week.now.any ? <Look week={week} today={today} running={ago === 0 && weekday(today) !== 6} /> : (
        <Card>
          <p className="font-medium">Nothing recorded {ago === 0 ? "yet this week" : "this week"}</p>
          <p className="mt-0.5 text-sm text-pretty text-muted-foreground">Open any day to fill it in.</p>
          <div className="mt-3"><Days days={week.days} best={null} today={today} /></div>
        </Card>
      )}
      <Reflect key={monday} monday={monday} value={data.reflections.get(weekKey(monday))} current={ago === 0} />
    </div>
  );
}

function Look({ week, today, running }: { week: Week; today: string; running: boolean }) {
  const { now, before, best } = week;
  return (
    <>
      <Card aria-label="The week in numbers">
        <dl className="grid grid-cols-3 grid-rows-[auto_auto] gap-x-3 gap-y-1">
          <Figure label="Tasks done" value={now.tasksDue ? now.tasksDone : null} of={now.tasksDue} was={before?.tasksDue ? `${before.tasksDone} of ${before.tasksDue}` : null} />
          <Figure label="Habits kept" value={now.habitsDue ? now.habitsDone : null} of={now.habitsDue} was={before?.habitsDue ? `${before.habitsDone} of ${before.habitsDue}` : null} />
          <Figure label="Average rating" value={now.rating === null ? null : one(now.rating)} of={10} was={before && before.rating !== null ? one(before.rating) : null} />
        </dl>
        {before ? <p className="mt-3 border-t pt-3 text-sm text-pretty text-muted-foreground">The smaller numbers are {running ? `the week before, up to ${dayName(today)}` : "the week before"}.</p> : null}
      </Card>
      <Card aria-labelledby="ratings">
        <CardTitle id="ratings">How the days went</CardTitle>
        <p className="mt-0.5 text-sm text-muted-foreground">{best ? <>Best day: <Link to={dayLink(best.date, today)} className="relative font-medium text-foreground underline after:absolute after:-inset-x-2 after:-inset-y-3 decoration-muted-foreground/50 decoration-from-font underline-offset-4 hover:decoration-foreground">{dayName(best.date)}, rated {best.rating}</Link></> : "Your rating out of ten, and your mood."}</p>
        <div className="mt-3"><Days days={week.days} best={best?.date ?? null} today={today} /></div>
      </Card>
      {week.habits.length ? <Habits habits={week.habits} /> : null}
      {week.photos.length || week.learnings.length ? <Memories week={week} today={today} /> : null}
    </>
  );
}

export function Figure({ label, value, of, was }: { label: string; value: number | string | null; of: number; was: string | null }) {
  return (
    <div className="row-span-2 grid min-w-0 grid-rows-subgrid">
      <dt className="self-end text-sm leading-snug text-muted-foreground">{label}</dt>
      <dd>
        {value === null ? <span className="text-2xl font-semibold text-muted-foreground">None</span> : <><span className="text-2xl font-semibold tracking-[-0.01em]">{value}</span><span className="text-sm text-muted-foreground"> of {of}</span></>}
        {was ? <span className="mt-0.5 block text-sm text-muted-foreground tabular"><span className="sr-only">Before that: </span>{was}</span> : null}
      </dd>
    </div>
  );
}

/** A column for each day: its rating as a bar with the number on it, its mood below. Each opens its day. */
function Days({ days, best, today }: { days: WeekDay[]; best: string | null; today: string }) {
  const rated = days.some((d) => d.rating);
  return (
    <ul className="-mx-1 grid grid-cols-7">
      {days.map((d) => {
        const name = <span className={cn("text-xs", d.date === today ? "font-semibold text-foreground" : "text-muted-foreground")}>{WEEKDAYS[weekday(d.date)]}</span>;
        const mood = <span className="flex h-7 items-center">{d.mood ? <MoodFace mood={d.mood} className="size-6" /> : null}</span>;
        const plot = !rated ? null : (
          <span className="flex h-32 w-full flex-col items-center justify-end border-b">
            {d.rating ? <><span className={cn("text-sm tabular", d.date === best ? "font-semibold" : "text-muted-foreground")}>{d.rating}</span><span className={cn("mt-1 w-5 rounded-t-sm", d.date === best ? "bg-foreground" : "bg-bar")} style={{ height: `${d.rating * 10}px` }} /></> : null}
          </span>
        );
        if (d.future) return <li key={d.date} className="flex flex-col items-center gap-1 py-1" aria-label={`${dayName(d.date)}, still to come`}>{plot}{mood}{name}</li>;
        return (
          <li key={d.date} className="min-w-0">
            <Link to={dayLink(d.date, today)} aria-label={[`${dayName(d.date)} ${dayMonth(d.date)}`, d.rating ? `rated ${d.rating} out of 10` : "not rated", d.mood ? `mood ${MOOD_LABEL[d.mood].toLowerCase()}` : null].filter(Boolean).join(", ")}
              className="flex flex-col items-center gap-1 rounded-lg py-1 outline-none hover:bg-secondary/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary">
              {plot}{mood}{name}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

const MARK: Record<Cell, ReactNode> = {
  done: <span className="flex size-5 items-center justify-center rounded-full bg-done max-[359px]:size-4.5 text-done-foreground"><Check className="size-3.5" strokeWidth={3} /></span>,
  missed: <span className="size-5 rounded-full border-2 border-bar max-[359px]:size-4.5" />,
  skipped: <span className="flex size-5 items-center justify-center text-muted-foreground"><Minus className="size-4" strokeWidth={2.5} /></span>,
  open: <span className="size-5 rounded-full bg-secondary max-[359px]:size-4.5" />,
  off: <span className="size-1 rounded-full bg-bar/60" />,
};
const SAID: Record<Cell, string> = { done: "done", missed: "missed", skipped: "skipped", open: "still open", off: "" };

function Habits({ habits }: { habits: HabitWeek[] }) {
  const used = (["done", "missed", "skipped", "off"] as const).filter((c) => habits.some((h) => h.cells.includes(c)));
  return (
    <Card aria-labelledby="week-habits">
      <div className="flex items-end justify-between gap-3">
        <CardTitle id="week-habits">Habits</CardTitle>
        <div aria-hidden="true" className="grid w-42 shrink-0 max-[359px]:w-34 grid-cols-7 text-center text-xs text-muted-foreground">{WEEKDAYS.map((d, i) => <span key={i}>{d[0]}</span>)}</div>
      </div>
      <ul className="mt-1 divide-y">
        {habits.map(({ habit, cells, done, due, week }) => (
          <li key={habit.key} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <span className="block leading-snug wrap-anywhere">{habit.name}</span>
              <span className="text-sm text-muted-foreground tabular">{week ? `${done} of ${due}, any days${week.skipped ? ", skipped" : ""}` : due ? `${done} of ${due}` : "Not due yet"}</span>
              <span className="sr-only">{cells.map((c, i) => (SAID[c] ? `, ${WEEKDAYS_LONG[i]} ${SAID[c]}` : "")).join("")}</span>
            </div>
            <div aria-hidden="true" className="grid w-42 shrink-0 max-[359px]:w-34 grid-cols-7">{cells.map((c, i) => <span key={i} className="flex h-5 items-center justify-center">{MARK[c]}</span>)}</div>
          </li>
        ))}
      </ul>
      <p aria-hidden="true" className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        {used.map((c) => <span key={c} className="flex items-center gap-1.5"><span className="flex w-5 justify-center">{MARK[c]}</span>{c === "off" ? "Not due" : c[0].toUpperCase() + c.slice(1)}</span>)}
      </p>
    </Card>
  );
}

function Memories({ week, today }: { week: Week; today: string }) {
  const { photos, learnings } = week;
  return (
    <Card aria-labelledby="memories">
      <CardTitle id="memories">{learnings.length ? (photos.length ? "Photos and learnings" : "What you learned") : "Photos"}</CardTitle>
      {photos.length ? <ul className={cn("mt-3 grid gap-2", photos.length === 1 ? "grid-cols-1" : photos.length === 2 || photos.length === 4 ? "grid-cols-2" : "grid-cols-3")}>{photos.map((p) => <WeekPhoto key={p.key} photo={p} today={today} />)}</ul> : null}
      {learnings.length ? (
        <ul className={cn("divide-y", photos.length ? "mt-2" : "mt-1")}>
          {learnings.map((l, i) => (
            <li key={i} className="flex gap-2 py-2.5"><div className="min-w-0 flex-1"><p className="wrap-anywhere whitespace-pre-wrap">{l.text}</p><p className="text-sm text-muted-foreground">{dayName(l.date)}</p></div>{l.star ? <StarMark /> : null}</li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
function WeekPhoto({ photo, today }: { photo: Week["photos"][number]; today: string }) {
  const { url } = usePhoto(photo.key);
  return (
    <li className="min-w-0">
      <Link to={dayLink(photo.date, today)} aria-label={`Photo from ${dayName(photo.date)}${photo.star ? ", an achievement" : ""}. Opens the day`} className="block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <PhotoFrame small url={url} alt="" className="aspect-square rounded-xl" />
        <span aria-hidden="true" className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">{dayName(photo.date).slice(0, 3)}{photo.star ? <span className="[&_svg]:mt-0"><StarMark /></span> : null}</span>
      </Link>
    </li>
  );
}

const QUESTIONS = [
  { field: "best", ask: "Best moment?", max: 2000 },
  { field: "drained", ask: "What drained me?", max: 2000 },
  { field: "next", ask: "One thing for next week?", max: 500 },
] as const;

function Reflect({ monday, value, current }: { monday: string; value: Reflection | undefined; current: boolean }) {
  const act = useActions();
  return (
    <Card aria-labelledby="reflect" id="reflection" className="scroll-mt-4">
      <CardTitle id="reflect">Look back on it</CardTitle>
      <p className="mt-0.5 text-sm text-pretty text-muted-foreground">Answer any you like.{current ? " The last one shows on Today on Monday." : ""}</p>
      <div className="mt-3 space-y-4">
        {QUESTIONS.map((q) => (
          <label key={q.field} className="block text-sm font-medium">{q.ask}
            <AutoText className="mt-1.5 font-normal" maxLength={q.max} value={value?.[q.field] ?? ""} onSave={(t) => act.reflect(monday, { [q.field]: t || null })} />
          </label>
        ))}
      </div>
    </Card>
  );
}
