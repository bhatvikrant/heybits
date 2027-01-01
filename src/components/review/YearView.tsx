import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { addDays, addMonths, dayMonth, monthName } from "@shared/dates";
import type { Mood } from "@shared/model";
import { yearReview } from "@shared/review";
import { doneLevel, moodLevel, ratingLevel, yearDays, type Level, type YearDay } from "@shared/year";
import { MOOD_LABEL, MoodLine } from "@/components/day/Mood";
import { Card } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAppState, useToday } from "@/store/context";
import { Invite } from "./OnToday";

export const yearTitle = (r: { year: number; finished: boolean }) => (r.finished ? `Your ${r.year}` : `${r.year} so far`);

type By = "done" | "mood" | "rating";
const BY: { by: By; label: string }[] = [{ by: "done", label: "List done" }, { by: "mood", label: "Mood" }, { by: "rating", label: "Rating" }];
const LEVELS: Level[] = [0, 1, 2, 3, 4, 5];
const levelOf = (d: YearDay, by: By): Level => (by === "done" ? doneLevel(d.done, d.due) : by === "mood" ? moodLevel(d.mood) : ratingLevel(d.rating));
const said = (d: YearDay) => [dayMonth(d.date), d.due ? `${d.done} of ${d.due} done` : "nothing on the list", d.mood ? `mood ${MOOD_LABEL[d.mood].toLowerCase()}` : null, d.rating ? `rated ${d.rating}` : null].filter(Boolean).join(", ");
const LEGEND_MOODS: Mood[] = ["bad", "low", "okay", "good", "great"];

/** The year the address asks for. */
export function useYear(): number {
  const now = Number(useToday().slice(0, 4));
  const asked = Number(useSearchParams()[0].get("year"));
  return Number.isInteger(asked) && asked >= 2000 && asked <= now ? asked : now;
}

/** The way to the year in review, once there is something in it. */
export function YearStory() {
  const today = useToday();
  const { data } = useAppState();
  const year = useYear();
  const review = useMemo(() => yearReview(year, today, data), [year, today, data]);
  if (!review) return null;
  return <Invite to={`/year/${year}`} title={yearTitle(review)} text={`${review.days} ${review.days === 1 ? "day" : "days"} recorded, as a set of cards to swipe through.`} className="mb-0 lg:mb-0" />;
}

/** One square for each day of the year. On a phone months run across and days down; with more room it is turned on its side. */
export function YearView() {
  const today = useToday();
  const { data } = useAppState();
  const [params, setParams] = useSearchParams();
  const thisYear = Number(today.slice(0, 4));
  const year = useYear();
  const by = BY.find((b) => b.by === params.get("by"))?.by ?? "done";
  const go = (y: number, b: By) => setParams({ year: y === thisYear ? "now" : String(y), ...(b === "done" ? {} : { by: b }) }, { replace: true });
  const days = useMemo(() => yearDays(year, data), [year, data]);
  const filled = days.filter((d) => d.date <= today && levelOf(d, by) > 0).length;

  // one stop for the Tab key; the arrows go from day to day
  const grid = useRef<HTMLUListElement>(null);
  const last = year === thisYear ? today : `${year}-12-31`;
  const [at, setAt] = useState(last);
  const stop = at.startsWith(`${year}-`) && at <= last ? at : last;
  const onKeyDown = (e: KeyboardEvent) => {
    const turned = window.matchMedia("(min-width: 64rem)").matches;
    const step: Record<string, () => string> = {
      [turned ? "ArrowRight" : "ArrowDown"]: () => addDays(stop, 1), [turned ? "ArrowLeft" : "ArrowUp"]: () => addDays(stop, -1),
      [turned ? "ArrowDown" : "ArrowRight"]: () => sameDay(stop, 1), [turned ? "ArrowUp" : "ArrowLeft"]: () => sameDay(stop, -1),
      Home: () => `${year}-01-01`, End: () => last,
    };
    const to = step[e.key]?.();
    if (!to) return;
    e.preventDefault();
    if (!to.startsWith(`${year}-`) || to > last) return;
    setAt(to);
    grid.current?.querySelector<HTMLElement>(`[data-date="${to}"]`)?.focus();
  };

  return (
    <Card aria-labelledby="year">
      <div className="flex items-center justify-between">
        <h2 id="year" aria-live="polite" className="text-base font-semibold tabular">{year}</h2>
        <div className="-mr-2 flex">
          <Button variant="ghost" size="icon-lg" aria-label="The year before" onClick={() => go(year - 1, by)}><ChevronLeft className="size-5" /></Button>
          <Button variant="ghost" size="icon-lg" aria-label="The year after" disabled={year === thisYear} onClick={() => go(year + 1, by)}><ChevronRight className="size-5" /></Button>
        </div>
      </div>
      <div role="group" aria-label="Colour the days by" className="mt-1 flex gap-1.5">
        {BY.map((b) => (
          <button key={b.by} type="button" aria-pressed={by === b.by} onClick={() => go(year, b.by)}
            className={cn("h-11 flex-1 rounded-lg px-2 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:flex-none md:px-3.5", by === b.by ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>
            {b.label}
          </button>
        ))}
      </div>
      <div className="year mt-4">
        {Array.from({ length: 12 }, (_, m) => {
          const name = monthName(addMonths(`${year}-01-01`, m));
          return <span key={m} aria-hidden="true" className="year-month text-xs text-muted-foreground" style={{ "--m": m + 2 } as React.CSSProperties}><span className="lg:hidden">{name[0]}</span><span className="hidden lg:inline">{name.slice(0, 3)}</span></span>;
        })}
        {[1, 5, 10, 15, 20, 25, 30].map((n) => <span key={n} aria-hidden="true" className="year-day text-xs text-muted-foreground tabular" style={{ "--d": n + 1 } as React.CSSProperties}>{n}</span>)}
        <ul ref={grid} aria-label={`Days of ${year}`} className="contents" onKeyDown={onKeyDown}>
          {days.map((d) => {
            const style = { "--m": Number(d.date.slice(5, 7)) + 1, "--d": Number(d.date.slice(8)) + 1 } as React.CSSProperties;
            if (d.date > today) return <li key={d.date} aria-hidden="true" style={style} className="year-cell p-px"><span className="block size-full rounded-sm border border-border" /></li>;
            const level = levelOf(d, by);
            return (
              <li key={d.date} style={style} className="year-cell">
                <Link to={d.date === today ? "/" : `/day/${d.date}`} data-date={d.date} tabIndex={d.date === stop ? 0 : -1} onFocus={() => setAt(d.date)} aria-label={said(d)} aria-current={d.date === today ? "date" : undefined} title={said(d)}
                  className="group block size-full p-px outline-none">
                  <Square level={level} className={cn("size-full group-hover:ring-2 group-hover:ring-foreground/40 group-focus-visible:ring-3 group-focus-visible:ring-ring", d.date === today && "ring-2 ring-foreground")}>
                    {by === "mood" && d.mood ? <MoodLine mood={d.mood} className="size-4" /> : by === "rating" ? d.rating : by === "done" && level === 5 ? <Check className="size-3" strokeWidth={3} /> : null}
                  </Square>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <p>{filled ? `${filled} ${filled === 1 ? "day" : "days"} ${by === "done" ? "with something done" : by === "mood" ? "with a mood" : "rated"}` : "Days fill in as you record them"}</p>
        <p className="flex items-center gap-1" aria-hidden="true">
          <span className="mr-1">{by === "done" ? "None" : by === "mood" ? "Bad" : "1"}</span>
          {(by === "done" ? LEVELS : LEVELS.slice(1)).map((l) => <Square key={l} level={l} className="size-5">{by === "mood" ? <MoodLine mood={LEGEND_MOODS[l - 1]} className="size-4" /> : by === "done" && l === 5 ? <Check className="size-3" strokeWidth={3} /> : null}</Square>)}
          <span className="ml-1">{by === "done" ? "All" : by === "mood" ? "Great" : "10"}</span>
        </p>
      </div>
    </Card>
  );
}

export function Square({ level, className, children }: { level: Level; className?: string; children?: React.ReactNode }) {
  return <span data-level={level} className={cn("heat flex items-center justify-center rounded-sm text-[0.6875rem] leading-none font-medium tabular", className)}>{children}</span>;
}

/** The same day of the month before or after, or that month's last. */
function sameDay(date: string, n: number): string {
  const first = addMonths(date, n);
  const day = addDays(first, Number(date.slice(8)) - 1);
  return day.slice(0, 7) === first.slice(0, 7) ? day : addDays(addMonths(first, 1), -1);
}
