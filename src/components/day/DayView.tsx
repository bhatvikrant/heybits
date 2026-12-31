import { ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { addDays, dayMonth, dayName, longDate } from "@shared/dates";
import { dayItems, hasEntry } from "@shared/rules";
import { Card, CardTitle, Page } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { useActions, useAppState } from "@/store/context";
import { Capture } from "./Capture";
import { DayCard } from "./DayCard";
import { DayList } from "./DayList";
import { MoodPicker } from "./Mood";
import { Rating } from "./Rating";

export function MoodCard({ date, isToday }: { date: string; isToday: boolean }) {
  const { data } = useAppState();
  const act = useActions();
  return <Card><CardTitle id="mood">{isToday ? "How are you today?" : "How were you?"}</CardTitle><MoodPicker labelledBy="mood" value={data.days.get(date)?.mood} onChange={(mood) => act.setDay(date, { mood })} /></Card>;
}
export function RateCard({ date }: { date: string }) {
  const { data } = useAppState();
  const act = useActions();
  return <Card><CardTitle id="rating">Rate the day</CardTitle><Rating labelledBy="rating" value={data.days.get(date)?.rating} onChange={(rating) => act.setDay(date, { rating })} /></Card>;
}

/** A day gone by. It opens as its card and is edited in place. */
export function DayView({ date, today }: { date: string; today: string }) {
  const { data } = useAppState();
  const day = data.days.get(date);
  const filled = hasEntry(day) || dayItems(date, data.habits.values(), data.ticks, data.tasks.values()).done > 0;
  // decided when the day is opened (DayPage gives each day its own key), so the first thing entered does not put the editor away
  const [editing, setEditing] = useState(!filled);
  const yesterday = date === addDays(today, -1);
  return (
    <Page wide title={yesterday ? "Yesterday" : dayName(date)} sub={yesterday ? `${dayName(date)}, ${dayMonth(date)}` : `${dayMonth(date)}${date.slice(0, 4) !== today.slice(0, 4) ? ` ${date.slice(0, 4)}` : ""}`} right={<DayNav date={date} today={today} />}>
      {editing ? (
        <div className="grid items-start gap-3 lg:grid-cols-2 lg:gap-4">
          <div className="grid min-w-0 gap-3 lg:gap-4"><MoodCard date={date} isToday={false} /><DayList date={date} today={today} /></div>
          <div className="grid min-w-0 gap-3 lg:gap-4"><Capture date={date} day={day} isToday={false} /><RateCard date={date} /><Button size="lg" onClick={() => { setEditing(false); window.scrollTo(0, 0); }}>Done</Button></div>
        </div>
      ) : (
        <div className="mx-auto mb-3 w-full max-w-xl lg:mb-4"><DayCard date={date} day={day} /><Button variant="outline" size="lg" className="mt-3 w-full" onClick={() => setEditing(true)}><Pencil />Edit this day</Button></div>
      )}
    </Page>
  );
}

function DayNav({ date, today }: { date: string; today: string }) {
  const [before, after] = [addDays(date, -1), addDays(date, 1)];
  return (
    <nav aria-label="Days" className="flex shrink-0 gap-1.5">
      <Button asChild variant="secondary" size="icon-lg"><Link to={`/day/${before}`} aria-label={`The day before, ${longDate(before)}`}><ChevronLeft className="size-5" /></Link></Button>
      <Button asChild variant="secondary" size="icon-lg"><Link to={after === today ? "/" : `/day/${after}`} aria-label={`The day after, ${longDate(after)}`}><ChevronRight className="size-5" /></Link></Button>
    </nav>
  );
}
