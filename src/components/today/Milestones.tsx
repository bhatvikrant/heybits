import { Bird, Briefcase, Check, Clock, HeartPulse, Sprout, Users, Wallet, type LucideIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import type { Area } from "@shared/model";
import { goalsOf, isReached, stepsDone } from "@shared/review";
import { nextStep } from "@shared/tiles";
import { AREA_LABEL } from "@/components/day/Fields";
import { GoalDialog } from "@/components/goals/Goals";
import { useAppState } from "@/store/context";

const SHOWN: { area: Area; icon: LucideIcon }[] = [
  { area: "career", icon: Briefcase }, { area: "money", icon: Wallet }, { area: "health", icon: HeartPulse }, { area: "relationships", icon: Users },
  { area: "personal", icon: Sprout }, { area: "freedom", icon: Bird }, { area: "time", icon: Clock },
];
const chip = "flex min-h-11 items-center gap-1.5 rounded-pill bg-card px-3.5 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-[color-mix(in_oklch,var(--card),var(--foreground)_6%)]";

/** The parts of life to move forward. Each opens its goal, the one due soonest if it has several, or starts one. */
export function Milestones({ today }: { today: string }) {
  const { data } = useAppState();
  const [adding, setAdding] = useState<Area | null>(null);
  const goals = useMemo(() => {
    const all = goalsOf(Number(today.slice(0, 4)), today, data.goals.values());
    return new Map(SHOWN.map(({ area }) => {
      // learning has no place of its own here
      const own = all.filter((g) => g.area === area || (area === "personal" && g.area === "learning"));
      return [area, nextStep(own)?.goal ?? own[0]];
    }));
  }, [today, data.goals]);
  return (
    <section aria-labelledby="milestones" className="mb-4">
      <h2 id="milestones" className="sr-only">Milestones</h2>
      <ul className="flex flex-wrap gap-2">
        {SHOWN.map(({ area, icon: Icon }) => {
          const goal = goals.get(area);
          const label = <><Icon className="size-4 shrink-0" aria-hidden />{AREA_LABEL[area]}</>;
          return (
            <li key={area}>
              {goal ? (
                <Link to={`/goals/${goal.key}`} className={chip}>
                  {label}
                  {isReached(goal) ? <><Check className="size-4 text-done" strokeWidth={3} aria-hidden /><span className="sr-only">, done</span></>
                    : goal.milestones.length ? <span className="font-normal text-muted-foreground tabular"><span aria-hidden>{stepsDone(goal)}/{goal.milestones.length}</span><span className="sr-only">, {stepsDone(goal)} of {goal.milestones.length} steps done</span></span> : null}
                </Link>
              ) : <button type="button" aria-label={`${AREA_LABEL[area]}, set a goal`} onClick={() => setAdding(area)} className={chip}>{label}</button>}
            </li>
          );
        })}
      </ul>
      <GoalDialog editing={adding ? "new" : null} area={adding ?? undefined} today={today} onClose={() => setAdding(null)} />
    </section>
  );
}
