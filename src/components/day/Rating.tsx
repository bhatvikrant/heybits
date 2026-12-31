import { cn } from "@/lib/utils";

/** Ten tap targets: two rows of five on a phone, one row where there is room. */
export function Rating({ value, onChange, labelledBy }: { value: number | undefined; onChange: (n: number | null) => void; labelledBy: string }) {
  return (
    <div role="group" aria-labelledby={labelledBy} className="mt-3 grid grid-cols-5 gap-1.5 sm:grid-cols-10 lg:grid-cols-5 xl:grid-cols-10">
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
        <button key={n} type="button" aria-pressed={value === n} aria-label={`${n} out of 10`} onClick={() => onChange(value === n ? null : n)}
          className={cn("flex h-11 items-center justify-center rounded-pill text-base font-medium tabular outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            value === n ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_6%)] active:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_12%)]")}>
          <span className="pick-pop">{n}</span>
        </button>
      ))}
    </div>
  );
}
