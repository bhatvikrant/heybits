import type { Mood } from "@shared/model";
import { cn } from "@/lib/utils";

export const MOOD_LABEL: Record<Mood, string> = { great: "Great", good: "Good", okay: "Okay", low: "Low", bad: "Bad" };
const ORDER: Mood[] = ["great", "good", "okay", "low", "bad"];
const MOUTH: Record<Mood, string> = {
  great: "M10 18.5h12c0 4-2.6 6.2-6 6.2s-6-2.2-6-6.2z",
  good: "M10.5 19.5c1.4 2.4 3.3 3.5 5.5 3.5s4.1-1.1 5.5-3.5",
  okay: "M11 21.5h10",
  low: "M11 23c1.3-1.8 3-2.6 5-2.6s3.7.8 5 2.6",
  bad: "M10.5 24.5c1.2-3 3.1-4.4 5.5-4.4s4.3 1.4 5.5 4.4M9.5 10.5l3.5 1.6M22.5 10.5 19 12.1",
};

export function MoodFace({ mood, className }: { mood: Mood; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-8", className)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="16" cy="16" r="13" />
      <circle cx="11.5" cy="14" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="20.5" cy="14" r="1.1" fill="currentColor" stroke="none" />
      <path d={MOUTH[mood]} fill={mood === "great" ? "currentColor" : "none"} />
    </svg>
  );
}

/** One tap; the chosen one again takes it off. */
export function MoodPicker({ value, onChange, labelledBy }: { value: Mood | undefined; onChange: (m: Mood | null) => void; labelledBy: string }) {
  return (
    <div role="group" aria-labelledby={labelledBy} className="mt-2 -mx-2 grid grid-cols-5">
      {ORDER.map((m) => (
        <button key={m} type="button" aria-pressed={value === m} onClick={() => onChange(value === m ? null : m)}
          className={cn("flex min-h-17 flex-col items-center justify-center gap-1 rounded-xl text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary",
            value === m ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground")}>
          <span className="pick-pop"><MoodFace mood={m} /></span>
          {MOOD_LABEL[m]}
        </button>
      ))}
    </div>
  );
}
