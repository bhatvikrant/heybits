import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router";
import { WEEKDAYS_LONG, dayMonth, monthName } from "@shared/dates";
import { yearReview, type YearReview } from "@shared/review";
import { doneLevel, yearDays } from "@shared/year";
import { GoalBar } from "@/components/goals/Goals";
import { StarMark } from "@/components/day/Star";
import { Achieved, Moods, PhotoTile, shortDay } from "@/components/review/Parts";
import { one } from "@/components/review/WeekView";
import { yearTitle } from "@/components/review/YearView";
import { Page } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { runText } from "@/lib/when";
import { useActions, useAppState, useSettings, useToday } from "@/store/context";

/** More than this on one card is a list, not a memory. */
const FEW = 5;

/** The year as cards to swipe through. Only what there is something to say about gets one. */
export default function YearReviewPage() {
  const today = useToday();
  const { data } = useAppState();
  const act = useActions();
  const seen = useSettings()?.yearSeen ?? 0;
  const { year: asked } = useParams();
  const year = /^\d{4}$/.test(asked ?? "") ? Number(asked) : 0;
  const review = useMemo(() => (year ? yearReview(year, today, data) : null), [year, today, data]);
  const finished = review?.finished ?? false;
  useEffect(() => { if (finished && seen < year) act.setSettings({ yearSeen: year }); }, [finished, seen, year, act]);
  if (!review) return <Navigate to="/review?year=now" replace />;
  return (
    <Page title={yearTitle(review)} sub={`${dayMonth(review.from)} to ${dayMonth(review.to)}`}
      right={<Button asChild variant="ghost" size="icon-lg" className="-mr-2"><Link to={`/review?year=${today.startsWith(String(year)) ? "now" : year}`} aria-label="Close"><X className="size-5" /></Link></Button>}>
      <Deck cards={cardsOf(review, <Squares year={year} today={today} />)} />
    </Page>
  );
}

/** The year's heatmap, small, as the picture on the first card. */
function Squares({ year, today }: { year: number; today: string }) {
  const { data } = useAppState();
  const days = useMemo(() => yearDays(year, data), [year, data]);
  return (
    <div aria-hidden="true" className="grid grid-cols-[repeat(31,minmax(0,1fr))] gap-0.5">
      {days.map((d) => <span key={d.date} data-level={d.date > today ? 0 : doneLevel(d.done, d.due)} className="heat aspect-square rounded-[2px]" style={d.date.endsWith("-01") ? { gridColumnStart: 1 } : undefined} />)}
    </div>
  );
}

type CardOf = { key: string; label: string; body: ReactNode };
const Big = ({ children }: { children: ReactNode }) => <p className="text-4xl leading-tight font-semibold tracking-[-0.02em] text-balance wrap-anywhere">{children}</p>;
const Small = ({ children }: { children: ReactNode }) => <p className="mt-2 text-pretty text-muted-foreground">{children}</p>;

function cardsOf(r: YearReview, squares: ReactNode): CardOf[] {
  const t = r.totals;
  const cards: (CardOf | null)[] = [
    { key: "cover", label: "The year", body: <><Big>{r.days} {r.days === 1 ? "day" : "days"} recorded</Big><Small>{r.finished ? "This is what they add up to." : "This grows as you add to it."}</Small><div className="mt-8">{squares}</div></> },
    t.tasksDue || t.habitsDue || t.rating !== null ? { key: "totals", label: "All together", body: (
      <dl className="space-y-6">
        {t.habitsDone ? <Total n={t.habitsDone.toLocaleString("en-GB")} what={t.habitsDone === 1 ? "habit kept" : "habits kept"} /> : null}
        {t.tasksDone ? <Total n={t.tasksDone.toLocaleString("en-GB")} what={t.tasksDone === 1 ? "task done" : "tasks done"} /> : null}
        {t.rating !== null ? <Total n={one(t.rating)} what="out of 10, your average day" /> : null}
      </dl>
    ) } : null,
    r.bestMonth || r.streak ? { key: "best", label: "Highlights", body: (
      <div className="space-y-8">
        {r.bestMonth ? <div><p className="mb-1 text-sm">Best month</p><Big>{monthName(r.bestMonth.first).split(" ")[0]}</Big><Small>Your highest rated, at {one(r.bestMonth.rating)} out of 10 on average.</Small></div> : null}
        {r.streak ? <div><p className="mb-1 text-sm">Longest streak</p><Big>{runText(r.streak.count, r.streak.unit)}</Big><Small>{r.streak.habit.name}, {r.streak.unit === "week" ? "as many times a week as you aimed for" : "every time it was due"}.</Small></div> : null}
      </div>
    ) } : null,
    r.moods.some((m) => m.days) ? { key: "moods", label: "Mood", body: <><Moods moods={r.moods} />{r.brightest !== null ? <p className="mt-6 text-pretty"><b className="font-semibold">{WEEKDAYS_LONG[r.brightest]}s</b> were most often great or good.</p> : null}</> } : null,
    r.photos.length ? { key: "photos", label: r.photos.some((p) => p.star) ? "Favourite photos" : "Photos", body: <ul className={cn("grid gap-2", r.photos.length === 1 ? "grid-cols-1" : r.photos.length < 5 ? "grid-cols-2" : "grid-cols-3")}>{r.photos.map((p) => <PhotoTile key={p.date} photo={p} />)}</ul> } : null,
    learned(r),
    r.achievements.length ? { key: "achieved", label: "Achievements", body: <><Achieved items={r.achievements.slice(-FEW)} />{more(r.achievements.length)}</> } : null,
    r.goals.length ? { key: "goals", label: "Goals", body: <ul className="space-y-5">{r.goals.map((g) => <li key={g.key}><GoalBar goal={g} /></li>)}</ul> } : null,
  ];
  return cards.filter((c) => c !== null);
}
const more = (n: number) => (n > FEW ? <p className="mt-2 border-t pt-3 text-sm text-muted-foreground">The latest {FEW} of {n}. Each month’s review has all of its own.</p> : null);
function learned(r: YearReview): CardOf | null {
  if (!r.learnings.length) return null;
  const starred = r.learnings.filter((l) => l.star);
  const shown = (starred.length ? starred : r.learnings).slice(-FEW);
  return { key: "learned", label: "What you learned", body: <>
    <p className="mb-2 text-muted-foreground">{r.learnings.length} {r.learnings.length === 1 ? "thing" : "things"} written down.{shown.length === r.learnings.length ? "" : starred.length > FEW ? ` The latest ${FEW} you starred:` : starred.length ? " The ones you starred:" : ` The latest ${FEW}:`}</p>
    <ul className="divide-y">{shown.map((l, i) => <li key={i} className="flex gap-2 py-2.5"><div className="min-w-0 flex-1"><p className="line-clamp-4 wrap-anywhere">{l.text}</p><p className="text-sm text-muted-foreground">{shortDay(l.date)}</p></div>{l.star ? <StarMark /> : null}</li>)}</ul>
  </> };
}
const Total = ({ n, what }: { n: string; what: string }) => <div className="flex flex-col-reverse"><dt className="text-muted-foreground">{what}</dt><dd className="text-5xl leading-none font-semibold tracking-[-0.03em] tabular">{n}</dd></div>;

/** The browser's own sideways scrolling, stopping at each card; the buttons and arrow keys do the same. */
function Deck({ cards }: { cards: CardOf[] }) {
  const deck = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const go = (to: number) => {
    const el = deck.current;
    const i = Math.max(0, Math.min(cards.length - 1, to));
    if (!el) return;
    el.scrollTo({ left: (el.children[i] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const onScroll = () => { const el = deck.current; if (el) setAt(Math.round(el.scrollLeft / (el.scrollWidth / cards.length))); };
  const onKeyDown = (e: KeyboardEvent) => {
    const to = e.key === "ArrowRight" ? at + 1 : e.key === "ArrowLeft" ? at - 1 : e.key === "Home" ? 0 : e.key === "End" ? cards.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    go(to);
  };
  return (
    <section aria-label="Cards" aria-roledescription="carousel">
      <ul ref={deck} tabIndex={0} aria-label="The year, card by card" onScroll={onScroll} onKeyDown={onKeyDown}
        className="deck relative -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-4 pt-1 pb-3 outline-none">
        {cards.map((c, i) => (
          <li key={c.key} aria-label={`${i + 1} of ${cards.length}: ${c.label}`} className="flex min-h-112 w-full shrink-0 snap-center flex-col rounded-2xl bg-card p-6 shadow-card">
            <h2 className="text-sm font-medium text-muted-foreground">{c.label}</h2>
            <div className="mt-5 flex-1">{c.body}</div>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between">
        <Button variant="outline" size="icon-lg" className="bg-card" aria-label="The card before" disabled={at === 0} onClick={() => go(at - 1)}><ChevronLeft className="size-5" /></Button>
        <p aria-live="polite" className="text-sm text-muted-foreground tabular"><span className="sr-only">Card </span>{at + 1} of {cards.length}<span className="sr-only">, {cards[Math.min(at, cards.length - 1)].label}</span></p>
        <Button variant="outline" size="icon-lg" className="bg-card" aria-label="The next card" disabled={at >= cards.length - 1} onClick={() => go(at + 1)}><ChevronRight className="size-5" /></Button>
      </div>
    </section>
  );
}
