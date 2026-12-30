import { DayView } from "@/components/day/DayView";
import { useAppState, useSettings, useToday } from "@/store/context";
import Onboarding from "./Onboarding";

export default function TodayPage() {
  const today = useToday();
  const { data } = useAppState();
  const onboarded = useSettings()?.onboarded;
  if (!onboarded && !data.habits.size && !data.tasks.size && !data.days.size) return <Onboarding today={today} />;
  return <DayView key={today} date={today} today={today} />;
}
