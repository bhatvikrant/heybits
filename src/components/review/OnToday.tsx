import { ChevronRight, X } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { Link } from "react-router";
import { addDays, dayMonth, monthName, weekday } from "@shared/dates";
import { monthKey, weekKey } from "@shared/model";
import { isMonthEnd, lookBack, yearReview } from "@shared/review";
import { hasReflection, isEvening, mondayOf, timeToReflect } from "@shared/week";
import { PhotoFrame } from "@/components/day/Capture";
import { Card } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { usePhoto } from "@/lib/usePhoto";
import { cn } from "@/lib/utils";
import { useActions, useAppState, useSettings } from "@/store/context";

/** On Monday: what last week's look back said to do. */
export function OneThing({ today }: { today: string }) {
  const { data } = useAppState();
  const next = weekday(today) === 0 ? data.reflections.get(weekKey(addDays(today, -7)))?.next : undefined;
  if (!next) return null;
  return (
    <Card aria-labelledby="one-thing" className="mb-3 lg:mb-4">
      <h2 id="one-thing" className="text-sm text-muted-foreground">Your one thing for this week</h2>
      <p className="mt-0.5 font-medium wrap-anywhere whitespace-pre-wrap text-pretty">{next}</p>
    </Card>
  );
}

/** A way to somewhere worth a look now. */
export function Invite({ to, title, text, className, end }: { to: string; title: string; text: string; className?: string; end?: ReactNode }) {
  return (
    <div className={cn("mb-3 flex items-stretch rounded-2xl bg-card shadow-card lg:mb-4", className)}>
      <Link to={to} className="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-3 rounded-2xl px-4 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary">
        <span><span className="block font-medium">{title}</span><span className="block text-sm text-pretty text-muted-foreground">{text}</span></span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
      {end}
    </div>
  );
}

/** A finished year is offered for its last day and the week after, from this many days recorded. */
const YEAR_OFFERED_DAYS = 7;
const YEAR_ENOUGH = 14;

/** What there is to look back on tonight: the week on Sunday, the month on its last evening, the year from 31 December. */
export function ReflectInvite({ today }: { today: string }) {
  const { data } = useAppState();
  const act = useActions();
  const settings = useSettings();
  const now = new Date();
  const month = today.slice(0, 7);
  const m = data.reflections.get(monthKey(month));
  const year = Number((today.endsWith("-12-31") ? today : addDays(today, -YEAR_OFFERED_DAYS)).slice(0, 4));
  const offerYear = (today.endsWith("-12-31") || year < Number(today.slice(0, 4))) && (settings?.yearSeen ?? 0) < year;
  const enough = useMemo(() => offerYear && (yearReview(year, today, data)?.days ?? 0) >= YEAR_ENOUGH, [offerYear, year, today, data]);
  return (
    <>
      {enough ? <Invite to={`/year/${year}`} title={`Your ${year} is ready`} text="The year you recorded, as a set of cards."
        end={<Button variant="ghost" size="icon-lg" className="mr-1 self-center text-muted-foreground" aria-label={`Hide your ${year}`} onClick={() => act.setSettings({ yearSeen: year })}><X className="size-5" /></Button>} /> : null}
      {isMonthEnd(today) && isEvening(today, now) && !(m?.well || m?.change || m?.rating)
        ? <Invite to="/review?month=now" title={`Look back on ${monthName(today).split(" ")[0]}`} text="See how the month went and say what you’d change." /> : null}
      {timeToReflect(today, now) && !hasReflection(data.reflections.get(weekKey(mondayOf(today))))
        ? <Invite to="/review" title="Look back on your week" text="See how it went and pick one thing for the next." /> : null}
    </>
  );
}

/** On a day with no tasks of its own: something from before. */
export function LookBack({ today }: { today: string }) {
  const { data } = useAppState();
  const quiet = useMemo(() => ![...data.tasks.values()].some((t) => t.date === today && !t.deleted), [data.tasks, today]);
  const found = useMemo(() => (quiet ? lookBack(today, data) : null), [quiet, today, data]);
  const { url } = usePhoto(found?.photo);
  // a photo that cannot be had now is not worth an empty frame
  if (!found || (!found.text && url === null)) return null;
  const year = found.date.slice(0, 4) === today.slice(0, 4) ? "" : ` ${found.date.slice(0, 4)}`;
  return (
    <Link to={`/day/${found.date}`} className="flex min-w-0 items-center gap-3 rounded-2xl bg-card p-3 shadow-card outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary">
      {found.photo && url !== null ? <span className="block w-20 shrink-0"><PhotoFrame small url={url} alt="" className="aspect-square rounded-xl" /></span> : null}
      <span className="min-w-0 flex-1 px-1">
        <span className="block text-sm text-muted-foreground">From {dayMonth(found.date)}{year}</span>
        <span className="mt-0.5 line-clamp-3 wrap-anywhere">{found.text ?? "A photo you kept"}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}
