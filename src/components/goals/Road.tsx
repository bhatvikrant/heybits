import { Check, Flag } from "lucide-react";
import type { Goal } from "@shared/model";
import { weeksOf } from "@shared/schedule";
import { useActions } from "@/store/context";
import { cn } from "@/lib/utils";

const [W, LEFT, RIGHT, ROW, TOP] = [360, 58, 302, 122, 66];
const PIN = "M0 0C-5 -11 -21 -21 -21 -38a21 21 0 0 1 42 0C21 -21 5 -11 0 0z";

/** The way to a goal, from the bottom up: a pin for each step, the one being worked on in blue, and the goal at the end of it. */
export function Road({ goal, today }: { goal: Goal; today: string }) {
  const act = useActions();
  const steps = goal.milestones;
  const here = steps.findIndex((m) => !m.done);
  // the goal is at the top right, and each step back from it is on the other side
  const at = Array.from({ length: steps.length + 1 }, (_, i) => ({ x: i % 2 ? LEFT : RIGHT, y: TOP + i * ROW }));
  const end = at[at.length - 1];
  const height = end.y + 78;
  const way = at.reduce((d, p, i) => (i ? `${d}C${at[i - 1].x} ${at[i - 1].y + 62} ${p.x} ${p.y - 62} ${p.x} ${p.y}` : `M${p.x} ${p.y}`), "") + `C${end.x} ${end.y + 40} ${W / 2} ${height - 34} ${W / 2} ${height + 12}`;
  return (
    <div className="relative mx-auto w-full max-w-md" style={{ aspectRatio: `${W} / ${height}` }}>
      <svg viewBox={`0 0 ${W} ${height}`} aria-hidden="true" className="absolute inset-0 size-full overflow-hidden" fill="none" strokeLinecap="round">
        <path d={way} className="stroke-coal" strokeWidth="21" />
        <path d={way} stroke="var(--cream)" strokeWidth="2.2" strokeDasharray="9 9" />
        {at.map((p, i) => {
          const step = steps.length - i;
          const done = i > 0 && !!steps[step].done;
          return (
            <g key={i} transform={`translate(${p.x} ${p.y})`}>
              <path d={PIN} fill={!i ? "var(--peach)" : done ? "var(--lime)" : step === here ? "var(--blue)" : "var(--cream)"} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
              {!i ? <Flag x={-9} y={-47} width={18} height={18} color="var(--ink)" strokeWidth={2.4} /> : done ? <Check x={-9} y={-47} width={18} height={18} color="var(--ink)" strokeWidth={3} />
                : <text y="-32" textAnchor="middle" fill="var(--ink)" fontSize="17" fontWeight="750">{step + 1}</text>}
            </g>
          );
        })}
      </svg>
      <ol className="absolute inset-0">
        {at.map((p, i) => {
          const left = p.x === LEFT;
          const place = { top: `${(p.y / height) * 100}%`, ...(left ? { left: `${(LEFT + 46) / W * 100}%`, right: "4%" } : { right: `${(W - RIGHT + 46) / W * 100}%`, left: "4%" }) };
          const box = cn("absolute flex min-h-11 -translate-y-1/2 flex-col justify-center rounded-xl leading-snug outline-none", left ? "items-start text-left" : "items-end text-right");
          if (!i) return <li key="goal"><div className={cn(box, "-translate-y-3/4")} style={place}><span className="text-[0.6875rem] font-semibold tracking-[0.03em] text-muted-foreground">THE GOAL</span><span className="line-clamp-2 text-[0.9375rem] font-bold tracking-[-0.02em] wrap-anywhere">{goal.name}</span></div></li>;
          const n = steps.length - i;
          const m = steps[n];
          const weeks = weeksOf(goal, n, today);
          return (
            <li key={m.id}>
              <button type="button" role="checkbox" aria-checked={!!m.done} aria-label={m.text} onClick={() => act.tickMilestone(goal, m.id, m.done ? null : today)} className={cn(box, "focus-visible:ring-3 focus-visible:ring-ring/60")} style={place}>
                <span className="text-[0.6875rem] font-semibold tracking-[0.03em] text-muted-foreground">{[n === here ? "YOU’RE HERE" : m.done ? "DONE" : null, weeks ? `WEEK ${weeks}` : n === here || m.done ? null : `STEP ${n + 1}`].filter(Boolean).join(" · ")}</span>
                <span className="line-clamp-2 text-[0.9375rem] font-bold tracking-[-0.02em] wrap-anywhere">{m.text}</span>
                {n === here ? <span className="text-[0.8125rem] text-muted-foreground">Tap when it’s done</span> : null}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
