import { StarIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Marks something as an achievement. */
export function StarButton({ on, onChange, what, className }: { on: boolean; onChange: (on: boolean) => void; what: string; className?: string }) {
  return (
    <button type="button" aria-pressed={on} aria-label={`Star ${what} as an achievement`} title="Achievement" onClick={() => onChange(!on)}
      className={cn("flex size-11 shrink-0 items-center justify-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50", on ? "text-star" : "text-muted-foreground hover:text-foreground", className)}>
      <span className="pick-pop"><StarIcon className="size-5" fill={on ? "currentColor" : "none"} aria-hidden /></span>
    </button>
  );
}
export const StarMark = () => <StarIcon className="mt-0.5 size-4 shrink-0 text-star" fill="currentColor" role="img" aria-label="Achievement" />;
