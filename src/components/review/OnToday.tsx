import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { addDays, weekday } from "@shared/dates";
import { weekKey } from "@shared/model";
import { hasReflection, mondayOf, timeToReflect } from "@shared/week";
import { Card } from "@/components/shell/Page";
import { useAppState } from "@/store/context";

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

/** On Sunday evening, until something is written. */
export function ReflectInvite({ today }: { today: string }) {
  const { data } = useAppState();
  if (!timeToReflect(today, new Date()) || hasReflection(data.reflections.get(weekKey(mondayOf(today))))) return null;
  return (
    <Link to="/review" className="mb-3 flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3 shadow-card outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary lg:mb-4">
      <span><span className="block font-medium">Look back on your week</span><span className="block text-sm text-muted-foreground">See how it went and pick one thing for the next.</span></span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}
