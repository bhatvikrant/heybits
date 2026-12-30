import { useSearchParams } from "react-router";
import { Goals } from "@/components/goals/Goals";
import { MonthView } from "@/components/review/MonthView";
import { WeekView } from "@/components/review/WeekView";
import { YearStory, YearView } from "@/components/review/YearView";
import { Page } from "@/components/shell/Page";
import { cn } from "@/lib/utils";

/** Looking back, a week, a month or a year at a time. The address says which, so Back returns to it. */
export default function ReviewPage() {
  const [params, setParams] = useSearchParams();
  const view = params.has("year") ? "year" : params.has("month") ? "month" : "week";
  return (
    <Page title="Review" wide={view !== "week"}
      right={
        <div role="group" aria-label="Show" className="flex shrink-0 rounded-xl bg-secondary p-1">
          {[{ on: view === "week", label: "Week", to: {} }, { on: view === "month", label: "Month", to: { month: "now" } }, { on: view === "year", label: "Year", to: { year: "now" } }].map((t) => (
            <button key={t.label} type="button" aria-pressed={t.on} onClick={() => { if (!t.on) setParams(t.to as Record<string, string>, { replace: true }); }}
              className={cn("relative h-9 rounded-lg px-3 text-sm font-medium outline-none after:absolute after:-inset-y-1 after:inset-x-0 focus-visible:ring-3 focus-visible:ring-ring/50", t.on ? "bg-card shadow-card" : "text-muted-foreground hover:text-foreground")}>
              {t.label}
            </button>
          ))}
        </div>
      }>
      {view === "year" ? <div className="grid gap-3 lg:gap-4"><YearStory /><Goals /><YearView /></div> : view === "month" ? <MonthView /> : <WeekView />}
    </Page>
  );
}
