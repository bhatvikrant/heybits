import { Flame, Pencil } from "lucide-react";
import type { ReactNode } from "react";
import type { Unit } from "@shared/rules";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLongPress } from "@/lib/useLongPress";
import { runText } from "@/lib/when";
import { cn } from "@/lib/utils";

function Tick({ skipped, fill }: { skipped: boolean; fill?: string }) {
  return (
    <span className={cn("relative flex size-6.5 shrink-0 items-center justify-center rounded-full border-2 border-foreground in-aria-checked:border-transparent", skipped ? "border-dashed border-muted-foreground" : cn(fill, "border-ink dark:border-foreground"))}>
      {skipped ? <span className="h-0.5 w-2.5 rounded-full bg-muted-foreground" /> : null}
      <span className="tick-disc absolute -inset-0.5 rounded-full bg-primary" />
      <svg viewBox="0 0 24 24" className="absolute size-4 text-primary-foreground opacity-0 in-aria-checked:opacity-100" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className="tick-mark" pathLength={1} d="m5.5 12.5 4.3 4.3 8.7-9.3" />
      </svg>
    </span>
  );
}

const end = "flex w-12 shrink-0 items-center justify-center rounded-2xl text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50";

/** One thing on the day's list. The whole row ticks it; the button at its end has everything else. */
export function ItemRow({ id, name, fill = "bg-lime", state, quiet, streak, skipped = "Skipped today", note, onToggle, onHold, onEdit, menu }: {
  /** Marks the row, for finding it again. */
  id?: string; name: string; /** The colour of its circle until it is done. */ fill?: string; state: "done" | "skipped" | "none";
  streak?: { count: number; unit: Unit };
  /** Nothing left to do about it, though it can still be ticked. */
  quiet?: boolean;
  /** What a skipped one says. */
  skipped?: string;
  note?: string; onToggle: () => void; onHold?: () => void;
  /** The button at its end goes straight to this, in place of a menu. */
  onEdit?: () => void; menu?: ReactNode;
}) {
  const press = useLongPress(() => onHold?.(), onToggle);
  const done = state === "done";
  return (
    <li data-row={id} className="flex items-stretch rounded-2xl bg-card">
      <button type="button" role="checkbox" aria-checked={done} {...press}
        className="flex min-h-15 min-w-0 flex-1 items-center gap-3.5 rounded-2xl py-2 pr-1 pl-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-[color-mix(in_oklch,var(--foreground)_6%,transparent)] active:delay-100">
        <Tick skipped={state === "skipped"} fill={fill} />
        <span className={cn("min-w-0 flex-1 leading-snug wrap-anywhere", (done || quiet || state === "skipped") && "text-muted-foreground")}>
          <span className={cn("font-bold tracking-[-0.015em]", done && "line-through decoration-[1.5px]")}>{name}</span>
          {state === "skipped" ? <span className="block text-[0.8125rem]">{skipped}</span> : note ? <span className="block text-[0.8125rem] text-muted-foreground">{note}</span> : null}
        </span>
        {streak ? (
          <span className="flex shrink-0 items-center gap-1 text-sm tabular text-muted-foreground"><Flame className="size-4 text-flame" aria-hidden /><span aria-hidden>{streak.count}{streak.unit === "week" ? " wk" : ""}</span><span className="sr-only">, {runText(streak.count, streak.unit)} in a row</span></span>
        ) : null}
      </button>
      {onEdit ? <button type="button" aria-label={`Edit ${name}`} onClick={onEdit} className={end}><Pencil className="size-4.5" aria-hidden /></button> : null}
      {menu ? <DropdownMenu>
        <DropdownMenuTrigger aria-label={`More for ${name}`} className={cn(end, "data-[state=open]:text-foreground")}>
          <Pencil className="size-4.5" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">{menu}</DropdownMenuContent>
      </DropdownMenu> : null}
    </li>
  );
}
