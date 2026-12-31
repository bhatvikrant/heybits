import { Pencil } from "lucide-react";
import { useMemo } from "react";
import type { Commitment, Habit, Task } from "@shared/model";
import { blocksOf, clock, gaps, lanes, span, type Block } from "@shared/schedule";
import { FIXED, colourOf } from "@/lib/colours";
import { useNow } from "@/lib/useNow";
import { cn } from "@/lib/utils";
import { useAppState, useSettings } from "@/store/context";

const HOUR = 62;
const y = (m: number, from: number) => ((m - from) / 60) * HOUR;

/** A day by the hour: what is taken, what is free, and where it is now. */
export function Timeline({ date, today, onTask, onHabit, onFixed, onAdd, onDrag }: { date: string; today: string; onTask: (t: Task) => void; onHabit: (h: Habit) => void; onFixed: (c: Commitment) => void; onAdd: (time: string) => void; onDrag: (t: Task | null) => void }) {
  const { data } = useAppState();
  const dayStart = useSettings()?.dayStart;
  const minute = useNow();
  const now = date === today ? minute : -1;
  const blocks = useMemo(() => blocksOf(date, data, dayStart), [date, data, dayStart]);
  // last night's sleep ends the morning before the first hour shown
  const shown = blocks.filter((b) => !(b.commitment && b.start === 0));
  const from = Math.min(7 * 60, ...shown.map((b) => Math.floor(b.start / 60) * 60), now >= 0 ? Math.floor(now / 60) * 60 : 7 * 60);
  const to = Math.max(23 * 60, ...shown.map((b) => Math.ceil(Math.min(b.end, 1440) / 60) * 60), ...shown.filter((b) => b.start >= 1440).map((b) => Math.ceil(b.end / 60) * 60), now >= 0 ? Math.ceil((now + 1) / 60) * 60 : 0);
  const early = now > from ? Math.min(now, to) : from;
  const free = gaps(blocks, Math.max(early, from), to, 45);
  const hours = Array.from({ length: (to - from) / 60 + 1 }, (_, i) => from + i * 60);
  return (
    <div className="relative" style={{ height: y(to, from) + 12 }}>
      <div aria-hidden="true">
        {hours.map((h) => <div key={h} className="absolute inset-x-0 flex h-0 items-center gap-2" style={{ top: y(h, from) }}><span className={cn("w-10 shrink-0 text-xs font-medium text-muted-foreground tabular", now >= 0 && Math.abs(now - h) < 21 && "invisible")}>{clock(h)}</span><span className="h-px flex-1 bg-border" /></div>)}
      </div>
      {early > from ? <div className="absolute right-0 left-12 rounded-xl bg-[color-mix(in_oklch,var(--foreground)_5%,transparent)] px-3 py-1.5 text-xs text-muted-foreground" style={{ top: 0, height: y(early, from) }}>Earlier today</div> : null}
      {/* under the blocks, so it never runs through a name */}
      {now >= from && now <= to ? (
        <div className="pointer-events-none absolute inset-x-0 flex h-0 items-center" style={{ top: y(now, from) }}>
          <span className="poster rounded-pill border-[1.5px] border-ink bg-lime px-1.5 text-xs leading-5 font-bold tabular dark:border-transparent"><span className="sr-only">Now </span>{clock(now)}</span><span className="h-0.5 flex-1 bg-foreground" />
        </div>
      ) : null}
      <ul aria-label="The day by the hour">
        {free.map((g) => (
          <li key={`f${g.start}`} className="absolute right-0 left-12 bg-background" style={{ top: y(g.start, from) + 2, height: y(g.end, g.start) - 4 }}>
            <button type="button" onClick={() => onAdd(clock(Math.ceil(g.start / 15) * 15))} className="flex size-full items-center rounded-xl border border-dashed border-input px-3 text-left text-[0.8125rem] font-medium text-muted-foreground outline-none hover:bg-card/50 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
              <span>Free · {span(g.end - g.start)} · <span className="text-foreground">+ Add task</span></span><span className="sr-only"> at {clock(g.start)}</span>
            </button>
          </li>
        ))}
        {lanes(shown).map((b) => <Row key={b.key} b={b} top={y(b.start, from)} height={y(Math.min(b.end, to), b.start)} goal={data.goals.get((b.task ?? b.habit)?.goal ?? "")?.name}
          onOpen={() => (b.task ? onTask(b.task) : b.habit ? onHabit(b.habit) : onFixed(b.commitment!))} onDrag={onDrag} />)}
      </ul>
    </div>
  );
}

function Row({ b, top, height, goal, onOpen, onDrag }: { b: Block & { lane: number; of: number }; top: number; height: number; goal?: string; onOpen: () => void; onDrag: (t: Task | null) => void }) {
  const tall = height >= 40;
  const colour = b.commitment ? FIXED : colourOf(b);
  const free = !!b.task && !b.done;
  const about = b.commitment ? [`${clock(b.start)}–${clock(b.end)}`, b.kind === "sleep" ? "Sleep" : "Fixed", b.kind === "sleep" ? span(b.end - b.start) : `until ${clock(b.end)}`]
    : [`${clock(b.start)}–${clock(b.end)}`, b.done ? "Done" : goal ? `For ${goal}` : b.habit ? "Habit" : null, span(b.end - b.start)];
  return (
    <li className="absolute rounded-xl bg-background" style={{ top: top + 1, height: Math.max(26, height - 2), left: `calc(3rem + (100% - 3rem) * ${b.lane / b.of})`, width: `calc((100% - 3rem) / ${b.of} - ${b.of > 1 && b.lane < b.of - 1 ? 4 : 0}px)` }}>
      <button type="button" onClick={onOpen} draggable={free} onDragStart={(e) => { if (!free) return; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", b.name); onDrag(b.task!); }} onDragEnd={() => onDrag(null)}
        className={cn("relative flex size-full items-center justify-between gap-2 overflow-hidden rounded-xl px-3 text-left leading-tight outline-none after:absolute after:inset-x-0 after:-inset-y-1 focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2", colour.fill, b.done && "opacity-60", free && "pointer-fine:cursor-grab")}>
        <span className="min-w-0"><span className={cn("block truncate text-sm font-bold tracking-[-0.015em]", b.done && "line-through")}>{b.name}{tall ? null : <span className="sr-only">, {about.filter(Boolean).join(", ")}</span>}</span>{tall ? <span className="mt-0.5 block truncate text-xs font-medium tabular">{about.filter(Boolean).join(" · ")}</span> : null}</span>
        {b.commitment ? null : <Pencil className="size-3.5 shrink-0" aria-hidden />}
      </button>
    </li>
  );
}
