import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { WEEKDAYS, addMonths, dayMonth, isDate, monthDays, monthName, weekday } from "@shared/dates";
import type { Task } from "@shared/model";
import { dayItems } from "@shared/rules";
import { Card, Page } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAppState, useToday } from "@/store/context";

export default function ReviewPage() {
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

  return (
    <Page title="Review" sub="Open any day to see it or fill it in.">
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
        <p className="mt-3 text-sm text-pretty text-muted-foreground">The bar is how much of your list got done. The number under it is how you rated the day.</p>
      </Card>
    </Page>
  );
}
