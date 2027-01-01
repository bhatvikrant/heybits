import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { addDays } from "@shared/dates";
import type { Reason } from "@shared/schedule";
import { Capture } from "@/components/day/Capture";
import { DayCard } from "@/components/day/DayCard";
import { DayList } from "@/components/day/DayList";
import { MoodCard, RateCard } from "@/components/day/DayView";
import { RatedHigher, Tiles } from "@/components/day/Tiles";
import { DailyQuote } from "@/components/quote/DailyQuote";
import { LookBack, OneThing, ReflectInvite } from "@/components/review/OnToday";
import { TodoCard } from "@/components/todo/Todos";
import { useTitle } from "@/components/shell/Page";
import { useAppState } from "@/store/context";
import { BackOnTrack } from "./BackOnTrack";
import { Fold } from "./Fold";
import { Milestones } from "./Milestones";
import { EnergyCard, FocusRow, Hello, NowCard, RitualsRow, ScoreCard } from "./Top";

/** Today: the plan and the to-do list, then the mood. The rest is put away until wanted, and how the day stands comes last. */
export function TodayView({ today }: { today: string }) {
  useTitle("Today");
  const { data } = useAppState();
  const day = data.days.get(today);
  const [track, setTrack] = useState<{ start?: Reason } | null>(null);
  return (
    <div className="appear mx-auto w-full max-w-xl min-w-0 px-4 pt-[calc(1.25rem+env(safe-area-inset-top,0px))] pb-6 md:pt-8 lg:max-w-5xl">
      <Hello today={today} />
      <Milestones today={today} />
      <OneThing today={today} /><ReflectInvite today={today} />
      <div className="grid items-start gap-2.5 lg:grid-cols-2 lg:gap-4">
        <div className="grid min-w-0 gap-6"><DayList date={today} today={today} /><TodoCard /></div>
        <div className="grid min-w-0 gap-2.5 max-lg:mt-4">
          <MoodCard date={today} isToday />
          <RitualsRow today={today} />
          <FocusRow today={today} />
          <Fold name="keep" title="Keep today" hint="Photo, notes and rating">
            {day?.rating ? <DayCard date={today} day={day} /> : null}
            <Capture date={today} day={day} isToday />
            <RateCard date={today} />
          </Fold>
          <Fold name="more" title="More" hint="Ideas, streaks and a quote">
            <NowCard today={today} />
            <Tiles today={today} />
            <DailyQuote today={today} />
            <RatedHigher today={today} /><LookBack today={today} />
            <Link to={`/day/${addDays(today, -1)}`} className="inline-flex min-h-11 items-center gap-1 justify-self-start pr-2 text-sm font-semibold text-link"><ChevronLeft className="size-4" aria-hidden />The day before</Link>
          </Fold>
        </div>
      </div>
      <div className="mt-2.5 grid items-start gap-2.5 lg:mt-4 lg:grid-cols-2 lg:gap-4">
        <EnergyCard today={today} onBusy={(tired) => setTrack(tired ? { start: "tired" } : {})} />
        <ScoreCard today={today} />
      </div>
      <BackOnTrack open={!!track} start={track?.start} today={today} onClose={() => setTrack(null)} />
    </div>
  );
}
