import { Flame, MoreHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import type { Unit } from "@shared/rules";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLongPress } from "@/lib/useLongPress";
import { runText } from "@/lib/when";
import { cn } from "@/lib/utils";

function Tick({ skipped }: { skipped: boolean }) {
  return (
    <span className={cn("relative flex size-7 shrink-0 items-center justify-center rounded-full border-[1.5px] border-muted-foreground/70 in-aria-checked:border-transparent", skipped && "border-dashed")}>
      {skipped ? <span className="h-0.5 w-2.5 rounded-full bg-muted-foreground" /> : null}
      <span className="tick-disc absolute -inset-0.5 rounded-full bg-done" />
      <svg viewBox="0 0 24 24" className="absolute size-4.5 text-done-foreground opacity-0 in-aria-checked:opacity-100" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className="tick-mark" pathLength={1} d="m5.5 12.5 4.3 4.3 8.7-9.3" />
      </svg>
    </span>
  );
}

/** One thing on the day's list. The whole row ticks it; the button at its end has everything else. */
export function ItemRow({ name, icon, state, quiet, streak, skipped = "Skipped today", note, onToggle, onHold, menu }: {
  name: string; icon?: ReactNode; state: "done" | "skipped" | "none";
  streak?: { count: number; unit: Unit };
  /** Nothing left to do about it, though it can still be ticked. */
  quiet?: boolean;
  /** What a skipped one says. */
  skipped?: string;
  note?: string; onToggle: () => void; onHold?: () => void; menu?: ReactNode;
}) {
  const press = useLongPress(() => onHold?.(), onToggle);
  const done = state === "done";
  return (
    <li className="flex items-stretch">
      <button type="button" role="checkbox" aria-checked={done} {...press}
        className="-ml-2 flex min-h-13 min-w-0 flex-1 items-center gap-3 rounded-xl py-1.5 pr-1 pl-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary active:delay-100 pointer-fine:hover:bg-secondary/50">
        <Tick skipped={state === "skipped"} />
        {icon ? <span className="shrink-0 text-muted-foreground max-[359px]:hidden [&_svg]:size-5">{icon}</span> : null}
        <span className={cn("min-w-0 flex-1 leading-snug wrap-anywhere", (done || quiet || state === "skipped") && "text-muted-foreground")}>
          {name}
          {state === "skipped" ? <span className="block text-xs">{skipped}</span> : note ? <span className="block text-xs text-muted-foreground">{note}</span> : null}
        </span>
        {streak ? (
          <span className="flex shrink-0 items-center gap-1 text-sm tabular text-muted-foreground"><Flame className="size-4 text-flame" aria-hidden /><span aria-hidden>{streak.count}{streak.unit === "week" ? " wk" : ""}</span><span className="sr-only">, {runText(streak.count, streak.unit)} in a row</span></span>
        ) : null}
      </button>
      {menu ? <DropdownMenu>
        <DropdownMenuTrigger aria-label={`More for ${name}`} className="-mr-2 flex w-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:bg-secondary">
          <MoreHorizontal className="size-5" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">{menu}</DropdownMenuContent>
      </DropdownMenu> : null}
    </li>
  );
}
