import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { WEEKDAYS, addMonths, dayMonth, isDate, monthDays, monthName, weekday } from "@shared/dates";
import type { Task } from "@shared/model";
import { monthOf } from "@shared/review";
import { dayItems } from "@shared/rules";
import { Card } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAppState, useToday } from "@/store/context";
import { Highlights, MonthHabits, MonthMoods, MonthNumbers, MonthPhotos, MonthRatings, MonthReflect, MonthWords } from "./MonthLook";

/** The month as a calendar, which is a way to any day, and everything worked out from it. */
export function MonthView() {
  const today = useToday();
  const { data } = useAppState();
  const [params, setParams] = useSearchParams();
  const asked = `${params.get("month")}-01`;
  const month = isDate(asked) && asked <= today ? asked : addMonths(today, 0);
  const go = (n: number) => setParams({ month: addMonths(month, n).slice(0, 7) }, { replace: true });
  const isNow = month === addMonths(today, 0);

  const days = useMemo(() => {
    const byDate = new Map<string, Task[]>();
    for (const t of data.tasks.values()) if (t.date.startsWith(month.slice(0, 7))) byDate.set(t.date, [...(byDate.get(t.date) ?? []), t]);
    return monthDays(month).map((date) => {
      const { done, due } = dayItems(date, data.habits.values(), data.ticks, byDate.get(date) ?? []);
      return { date, done, due, rating: data.days.get(date)?.rating };
    });
  }, [data, month]);

  const look = useMemo(() => monthOf(month, today, data), [month, today, data]);
  const calendar = (
    <Card aria-labelledby="month">
      <div className="flex items-center justify-between">
        <h2 id="month" aria-live="polite" className="text-base font-semibold">{monthName(month)}</h2>
        <div className="-mr-2 flex">
          <Button variant="ghost" size="icon-lg" aria-label="The month before" onClick={() => go(-1)}><ChevronLeft className="size-5" /></Button>
          <Button variant="ghost" size="icon-lg" aria-label="The month after" disabled={isNow} onClick={() => go(1)}><ChevronRight className="size-5" /></Button>
        </div>
      </div>
      <div aria-hidden="true" className="-mx-1 mt-2 grid grid-cols-7 text-center text-xs text-muted-foreground">{WEEKDAYS.map((d) => <span key={d}>{d}</span>)}</div>
      <ul className="-mx-1 mt-1 grid grid-cols-7 gap-y-1">
        {days.map(({ date, done, due, rating }, i) => {
          const n = Number(date.slice(8));
          const style = i === 0 ? { gridColumnStart: weekday(date) + 1 } : undefined;
          if (date > today) return <li key={date} style={style} className="flex h-14 justify-center pt-1.5 text-sm tabular text-muted-foreground">{n}</li>;
          return (
            <li key={date} style={style} className="min-w-0">
              <Link to={date === today ? "/" : `/day/${date}`} aria-current={date === today ? "date" : undefined}
                aria-label={[dayMonth(date), due ? `${done} of ${due} done` : "nothing on the list", rating ? `rated ${rating}` : null].filter(Boolean).join(", ")}
                className="flex h-14 flex-col items-center gap-1 rounded-lg pt-1.5 text-sm tabular outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary">
                <span className={cn("flex h-5 min-w-6 items-center justify-center rounded-full", date === today && "bg-primary px-1 font-medium text-primary-foreground")}>{n}</span>
                <span className="h-1 w-6 overflow-hidden rounded-full bg-secondary">{due ? <span className="block h-full rounded-full bg-done" style={{ width: `${(done / due) * 100}%` }} /> : null}</span>
                <span className="text-xs leading-none text-muted-foreground">{rating}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-pretty text-muted-foreground">The bar is how much of your list got done. The number under it is how you rated the day. Open any day to see it or fill it in.</p>
    </Card>
  );
  // two columns side by side where there is room; one after the other on a phone
  return (
    <div className="grid items-start gap-3 lg:grid-cols-2 lg:gap-4">
      <div className="grid min-w-0 gap-3 lg:gap-4">
        {calendar}
        {look.now.any ? <><MonthNumbers month={look} before={monthName(addMonths(month, -1)).split(" ")[0]} /><Highlights month={look} today={today} /><MonthRatings month={look} /><MonthMoods month={look} /></> : null}
        <MonthPhotos month={look} today={today} />
      </div>
      <div className="grid min-w-0 gap-3 lg:gap-4">
        {look.now.any ? <MonthHabits month={look} /> : null}
        <MonthWords month={look} />
        <MonthReflect key={month} month={month.slice(0, 7)} />
      </div>
    </div>
  );
}
