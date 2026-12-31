import { cn } from "@/lib/utils";

/** One of a few, side by side in a pill; the chosen one is black. */
export function Segmented<T extends string>({ label, options, value, onPick, className }: { label: string; options: readonly { value: T; label: string }[]; value: T; onPick: (v: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("flex rounded-pill bg-card p-1", className)}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => { if (value !== o.value) onPick(o.value); }}
          className={cn("relative h-9 min-w-0 flex-1 rounded-pill px-4 text-sm font-semibold outline-none after:absolute after:-inset-y-1 after:inset-x-0 focus-visible:ring-3 focus-visible:ring-ring/60", value === o.value ? "bg-primary text-primary-foreground" : "hover:bg-[color-mix(in_oklch,var(--foreground)_6%,transparent)]")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** How far along something is, in pieces. */
export function Pieces({ done, of, on = "bg-lime", off = "bg-cream", className }: { done: number; of: number; on?: string; off?: string; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex h-2 gap-1", className)}>
      {Array.from({ length: Math.max(1, of) }, (_, i) => <span key={i} className={cn("min-w-0 flex-1 rounded-full transition-colors duration-300", i < done ? on : off)} />)}
    </span>
  );
}
