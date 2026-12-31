import { useSearchParams } from "react-router";
import { Goals } from "@/components/goals/Goals";
import { MonthView } from "@/components/review/MonthView";
import { WeekView } from "@/components/review/WeekView";
import { YearStory, YearView } from "@/components/review/YearView";
import { Page } from "@/components/shell/Page";
import { Segmented } from "@/components/ui/segmented";

/** Looking back, a week, a month or a year at a time. The address says which, so Back returns to it. */
export default function ReviewPage() {
  const [params, setParams] = useSearchParams();
  const view = params.has("year") ? "year" : params.has("month") ? "month" : "week";
  return (
    <Page title="Review" wide={view !== "week"}
      right={<Segmented label="Show" className="shrink-0" options={[{ value: "week", label: "Week" }, { value: "month", label: "Month" }, { value: "year", label: "Year" }]} value={view} onPick={(v) => setParams((v === "week" ? {} : { [v]: "now" }) as Record<string, string>, { replace: true })} />}>
      {view === "year" ? <div className="grid gap-3 lg:gap-4"><YearStory /><Goals /><YearView /></div> : view === "month" ? <MonthView /> : <WeekView />}
    </Page>
  );
}
