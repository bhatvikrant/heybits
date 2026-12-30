import { ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { addDays, dayMonth, dayName, longDate } from "@shared/dates";
import { dayItems, hasEntry } from "@shared/rules";
import { DailyQuote } from "@/components/quote/DailyQuote";
import { LookBack, OneThing, ReflectInvite } from "@/components/review/OnToday";
import { Card, CardTitle, Page } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { useActions, useAppState } from "@/store/context";
import { Capture } from "./Capture";
import { DayCard } from "./DayCard";
import { DayList } from "./DayList";
import { MoodPicker } from "./Mood";
import { Rating } from "./Rating";
import { RatedHigher, Tiles } from "./Tiles";

/** Any day, today's included. A past day opens as its card and is edited in place. */
export function DayView({ date, today }: { date: string; today: string }) {
  const { data } = useAppState();
  const act = useActions();
  const isToday = date === today;
  const day = data.days.get(date);
  const filled = hasEntry(day) || dayItems(date, data.habits.values(), data.ticks, data.tasks.values()).done > 0;
  // decided when the day is opened (DayPage gives each day its own key), so the first thing entered does not put the editor away
  const [editing, setEditing] = useState(isToday || !filled);
  const card = isToday ? !!day?.rating : !editing;
  const yearShown = date.slice(0, 4) !== today.slice(0, 4);

  return (
    <Page wide title={isToday ? "Today" : date === addDays(today, -1) ? "Yesterday" : dayName(date)}
      sub={isToday || date === addDays(today, -1) ? `${dayName(date)}, ${dayMonth(date)}` : `${dayMonth(date)}${yearShown ? ` ${date.slice(0, 4)}` : ""}`}
      right={<DayNav date={date} today={today} />}>
      {isToday ? <><DailyQuote today={today} /><OneThing today={today} /><ReflectInvite today={today} /></> : null}
      {card ? (
        <div className="mx-auto mb-3 w-full max-w-xl lg:mb-4">
          <DayCard date={date} day={day} />
          {isToday ? null : <Button variant="outline" size="lg" className="mt-3 w-full bg-card" onClick={() => setEditing(true)}><Pencil />Edit this day</Button>}
        </div>
      ) : null}
      {editing ? (
        <div className="grid items-start gap-3 lg:grid-cols-2 lg:gap-4">
          <div className="grid min-w-0 gap-3 lg:gap-4">
            <Card>
              <CardTitle id="mood">{isToday ? "How are you today?" : "How were you?"}</CardTitle>
              <MoodPicker labelledBy="mood" value={day?.mood} onChange={(mood) => act.setDay(date, { mood })} />
            </Card>
            <DayList date={date} today={today} />
            {isToday ? <Tiles today={today} /> : null}
          </div>
          <div className="grid min-w-0 gap-3 lg:gap-4">
            <Capture date={date} day={day} isToday={isToday} />
            <Card>
              <CardTitle id="rating">Rate the day</CardTitle>
              <Rating labelledBy="rating" value={day?.rating} onChange={(rating) => act.setDay(date, { rating })} />
            </Card>
            {isToday ? <><RatedHigher today={today} /><LookBack today={today} /></> : null}
            {isToday ? null : <Button size="lg" onClick={() => { setEditing(false); window.scrollTo(0, 0); }}>Done</Button>}
          </div>
        </div>
      ) : null}
    </Page>
  );
}

function DayNav({ date, today }: { date: string; today: string }) {
  const [before, after] = [addDays(date, -1), addDays(date, 1)];
  return (
    <nav aria-label="Days" className="-mr-2 flex shrink-0">
      <Button asChild variant="ghost" size="icon-lg"><Link to={`/day/${before}`} aria-label={`The day before, ${longDate(before)}`}><ChevronLeft className="size-5" /></Link></Button>
      {date === today
        ? <Button variant="ghost" size="icon-lg" disabled aria-label="The day after"><ChevronRight className="size-5" /></Button>
        : <Button asChild variant="ghost" size="icon-lg"><Link to={after === today ? "/" : `/day/${after}`} aria-label={`The day after, ${longDate(after)}`}><ChevronRight className="size-5" /></Link></Button>}
    </nav>
  );
}
