import { ChevronLeft } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { addDays } from "@shared/dates";
import { nextStep } from "@shared/tiles";
import type { Reason } from "@shared/schedule";
import { Capture } from "@/components/day/Capture";
import { DayCard } from "@/components/day/DayCard";
import { DayList } from "@/components/day/DayList";
import { MoodCard, RateCard } from "@/components/day/DayView";
import { RatedHigher, Tiles } from "@/components/day/Tiles";
import { GoalDialog } from "@/components/goals/Goals";
import { DailyQuote } from "@/components/quote/DailyQuote";
import { LookBack, OneThing, ReflectInvite } from "@/components/review/OnToday";
import { TodoCard } from "@/components/todo/Todos";
import { useTitle } from "@/components/shell/Page";
import { useAppState } from "@/store/context";
import { BackOnTrack } from "./BackOnTrack";
import { EnergyCard, GoalHero, Hello, NowCard, RoomRow, ScoreCard, Three } from "./Top";

/** Today: where things stand and what to do now, then the plan, then what is worth keeping of the day. */
export function TodayView({ today }: { today: string }) {
  useTitle("Today");
  const { data } = useAppState();
  const day = data.days.get(today);
  const [track, setTrack] = useState<{ start?: Reason } | null>(null);
  const [adding, setAdding] = useState(false);
  const main = useMemo(() => nextStep(data.goals.values())?.goal ?? null, [data.goals]);
  return (
    <div className="appear mx-auto w-full max-w-xl min-w-0 px-4 pt-[calc(1.25rem+env(safe-area-inset-top,0px))] pb-6 md:pt-8 lg:max-w-5xl">
      <Hello today={today} />
      <OneThing today={today} /><ReflectInvite today={today} />
      <div className="grid items-start gap-2.5 lg:grid-cols-2 lg:gap-4">
        <div className="grid min-w-0 gap-2.5">
          <GoalHero goal={main} today={today} onNew={() => setAdding(true)} />
          <EnergyCard today={today} onBusy={(tired) => setTrack(tired ? { start: "tired" } : {})} />
          <ScoreCard today={today} />
          <Three today={today} />
          <div className="my-3"><TodoCard /></div>
          <RoomRow />
          <NowCard today={today} />
          <div className="mt-3"><DayList date={today} today={today} /></div>
        </div>
        <div className="grid min-w-0 gap-2.5 max-lg:mt-3">
          <Tiles today={today} />
          {day?.rating ? <DayCard date={today} day={day} /> : null}
          <MoodCard date={today} isToday />
          <DailyQuote today={today} />
          <Capture date={today} day={day} isToday />
          <RateCard date={today} />
          <RatedHigher today={today} /><LookBack today={today} />
          <Link to={`/day/${addDays(today, -1)}`} className="inline-flex min-h-11 items-center gap-1 justify-self-start pr-2 text-sm font-semibold text-link"><ChevronLeft className="size-4" aria-hidden />The day before</Link>
        </div>
      </div>
      <BackOnTrack open={!!track} start={track?.start} today={today} onClose={() => setTrack(null)} />
      <GoalDialog editing={adding ? "new" : null} today={today} onClose={() => setAdding(false)} />
    </div>
  );
}
