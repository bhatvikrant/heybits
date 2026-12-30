/** Pieces the month and the year in review share. */
import { Flag } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { dayMonth } from "@shared/dates";
import type { Mood } from "@shared/model";
import type { Achievement, Photo } from "@shared/review";
import { PhotoFrame } from "@/components/day/Capture";
import { MOOD_LABEL, MoodFace } from "@/components/day/Mood";
import { StarMark } from "@/components/day/Star";
import { usePhoto } from "@/lib/usePhoto";
import { cn } from "@/lib/utils";
import { dayLink } from "./WeekView";

export const shortDay = (date: string) => { const [d, m] = dayMonth(date).split(" "); return `${d} ${m.slice(0, 3)}`; };

/** How much of something, as a bar with the numbers beside its name. */
export function BarRow({ name, value, share, strong }: { name: ReactNode; value: ReactNode; share: number; strong?: boolean }) {
  return (
    <li className="py-2">
      <div className="flex items-baseline justify-between gap-3"><span className="min-w-0 leading-snug wrap-anywhere">{name}</span><span className="shrink-0 text-sm text-muted-foreground tabular">{value}</span></div>
      <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary"><div className={cn("h-full rounded-full", strong ? "bg-done" : "bg-bar")} style={{ width: `${share * 100}%` }} /></div>
    </li>
  );
}

export function Moods({ moods }: { moods: { mood: Mood; days: number }[] }) {
  const most = Math.max(...moods.map((m) => m.days));
  return (
    <ul className="grid gap-2">
      {moods.map(({ mood, days }) => (
        <li key={mood} className="grid grid-cols-[1.75rem_3rem_1fr_auto] items-center gap-2 text-sm">
          <MoodFace mood={mood} className="size-6" /><span>{MOOD_LABEL[mood]}</span>
          <span aria-hidden="true" className="h-3 overflow-hidden rounded-sm"><span className="block h-full rounded-sm bg-bar" style={{ width: `${(days / most) * 100}%` }} /></span>
          <span className="min-w-5 text-right text-muted-foreground tabular">{days}<span className="sr-only"> {days === 1 ? "day" : "days"}</span></span>
        </li>
      ))}
    </ul>
  );
}

export function PhotoTile({ photo, today }: { photo: Photo; today?: string }) {
  const { url } = usePhoto(photo.key);
  const inside = <><PhotoFrame small url={url} alt={today ? "" : `Photo from ${dayMonth(photo.date)}`} className="aspect-square rounded-xl" />
    <span aria-hidden="true" className="mt-1 flex items-center gap-1 text-xs whitespace-nowrap text-muted-foreground">{shortDay(photo.date)}{photo.star ? <span className="[&_svg]:mt-0 [&_svg]:size-3.5"><StarMark /></span> : null}</span></>;
  return (
    <li className="min-w-0">
      {today ? <Link to={dayLink(photo.date, today)} aria-label={`Photo from ${dayMonth(photo.date)}${photo.star ? ", an achievement" : ""}. Opens the day`} className="block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">{inside}</Link> : inside}
    </li>
  );
}

/** Starred things and goals' steps. A starred photo is only named: the photos themselves are shown nearby. */
export function Achieved({ items, className }: { items: Achievement[]; className?: string }) {
  return (
    <ul className={cn("divide-y", className)}>
      {items.map((a) => (
        <li key={a.id} className="flex gap-2.5 py-2.5">
          {a.kind === "milestone" ? <Flag className="mt-1 size-4 shrink-0 text-done" aria-hidden /> : <span aria-hidden="true" className="[&_svg]:mt-1"><StarMark /></span>}
          <div className="min-w-0 flex-1">
            <p className="line-clamp-4 wrap-anywhere whitespace-pre-wrap">{a.kind === "photo" ? "A photo you starred" : a.text}</p>
            <p className="text-sm wrap-anywhere text-muted-foreground">{shortDay(a.date)}{a.kind === "milestone" ? `, ${a.goal}` : ""}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
