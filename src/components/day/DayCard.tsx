import { useMemo } from "react";
import type { Day } from "@shared/model";
import { dayItems } from "@shared/rules";
import { Card } from "@/components/shell/Page";
import { usePhoto } from "@/lib/usePhoto";
import { useAppState } from "@/store/context";
import { PhotoFrame } from "./Capture";
import { MOOD_LABEL, MoodFace } from "./Mood";
import { StarMark } from "./Star";

/** The day as it is remembered: whatever was entered, and nothing about what was not. */
export function DayCard({ date, day }: { date: string; day: Day | undefined }) {
  const { data } = useAppState();
  const s = useMemo(() => dayItems(date, data.habits.values(), data.ticks, data.tasks.values()), [date, data.habits, data.ticks, data.tasks]);
  const { url } = usePhoto(day?.photo);
  const counts = [
    s.tasks.length ? { n: s.tasksDone, of: s.tasks.length, what: s.tasks.length === 1 ? "task done" : "tasks done" } : null,
    s.habitsDue ? { n: s.habitsDone, of: s.habitsDue, what: s.habitsDue === 1 ? "habit kept" : "habits kept" } : null,
  ].filter((x) => x !== null);
  const learnings = day?.learnings ?? [];
  return (
    <Card aria-label="Your day" className="overflow-hidden p-0" data-testid="day-card">
      {day?.photo ? (
        <div className="relative">
          <PhotoFrame url={url} className="aspect-4/3 rounded-t-2xl" />
          {day.photoStar ? <span className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full bg-card shadow-card [&_svg]:mt-0"><StarMark /></span> : null}
        </div>
      ) : null}
      <div className="p-5">
        {day?.rating || day?.mood ? (
          <div className="flex items-center justify-between gap-4">
            {day.rating ? <p className="tabular"><span className="text-5xl leading-none font-semibold tracking-[-0.03em]">{day.rating}</span><span className="text-lg text-muted-foreground"> / 10</span></p> : null}
            {day.mood ? <p className="flex items-center gap-2 font-medium"><MoodFace mood={day.mood} />{MOOD_LABEL[day.mood]}</p> : null}
          </div>
        ) : null}
        {counts.length ? (
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground first:mt-0">
            {counts.map((c) => <span key={c.what}><b className="font-semibold text-foreground tabular">{c.n} of {c.of}</b> {c.what}</span>)}
          </p>
        ) : null}
        {learnings.length ? (
          <div className="mt-4 border-t pt-4 first:mt-0 first:border-0 first:pt-0">
            <h2 className="text-sm font-medium text-muted-foreground">{learnings.length === 1 ? "Learned" : `${learnings.length} things learned`}</h2>
            <ul className="mt-1.5 space-y-1.5">{learnings.map((l, i) => <li key={i} className="flex gap-2"><span className="min-w-0 flex-1 wrap-anywhere whitespace-pre-wrap">{l.text}</span>{l.star ? <StarMark /> : null}</li>)}</ul>
          </div>
        ) : null}
        {day?.note ? (
          <div className="mt-4 flex gap-2 border-t pt-4 first:mt-0 first:border-0 first:pt-0"><p className="min-w-0 flex-1 wrap-anywhere whitespace-pre-wrap text-pretty">{day.note}</p>{day.noteStar ? <StarMark /> : null}</div>
        ) : null}
      </div>
    </Card>
  );
}
