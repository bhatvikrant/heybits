import { useId, type ReactNode } from "react";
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

/** Only lines, in the text colour: for somewhere tiny, or with a colour of its own. */
export function MoodLine({ mood, className }: { mood: Mood; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-8", className)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="16" cy="16" r="13" />
      <circle cx="11.5" cy="14" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="20.5" cy="14" r="1.1" fill="currentColor" stroke="none" />
      <path d={MOUTH[mood]} fill={mood === "great" ? "currentColor" : "none"} />
    </svg>
  );
}

/** Lit from the top left: the light, the colour itself and the shade, then the lines of the face on it. */
const SKIN: Record<Mood, { light: string; base: string; shade: string; ink: string }> = {
  great: { light: "oklch(0.95 0.1 98)", base: "oklch(0.85 0.165 88)", shade: "oklch(0.7 0.155 62)", ink: "oklch(0.32 0.07 50)" },
  good: { light: "oklch(0.93 0.11 138)", base: "oklch(0.79 0.17 143)", shade: "oklch(0.6 0.145 150)", ink: "oklch(0.29 0.06 150)" },
  okay: { light: "oklch(0.93 0.055 225)", base: "oklch(0.78 0.115 232)", shade: "oklch(0.59 0.125 245)", ink: "oklch(0.28 0.06 250)" },
  low: { light: "oklch(0.88 0.07 295)", base: "oklch(0.7 0.145 295)", shade: "oklch(0.51 0.165 290)", ink: "oklch(0.25 0.08 290)" },
  bad: { light: "oklch(0.86 0.085 35)", base: "oklch(0.69 0.185 28)", shade: "oklch(0.51 0.175 24)", ink: "oklch(0.25 0.07 22)" },
};
const BROWS: Record<Mood, string> = {
  great: "M11.500 14.500q4-3.600 8-1.400M28.500 13.100q4-2.200 8 1.400",
  good: "M12 15.300q3.600-2.400 7-1M29 14.300q3.400-1.400 7 1",
  okay: "M12 15h7M29 15h7",
  low: "M11.500 17q3.800-.8 7-3.400M29.500 13.600q3.200 2.600 7 3.400",
  bad: "M11.500 13.400q4 .6 7.800 3.400M28.700 16.800q3.800-2.800 7.800-3.400",
};
/** Where the eyes look, and how far the lids are down. */
const LOOK: Record<Mood, { dy: number; lid: number }> = { great: { dy: 0, lid: 0 }, good: { dy: 0, lid: 0 }, okay: { dy: 0, lid: 1.4 }, low: { dy: 1.5, lid: 2.6 }, bad: { dy: 0.6, lid: 1.8 } };
const TEETH = "oklch(0.99 0.005 90)";
const TONGUE = "oklch(0.68 0.16 18)";

/** A face to recognise a day by, each mood in its own colour. The same in light and dark. */
export function MoodFace({ mood, className }: { mood: Mood; className?: string }) {
  const id = useId();
  const c = SKIN[mood];
  const { dy, lid } = LOOK[mood];
  const line = { stroke: c.ink, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
  const mouth: Record<Mood, ReactNode> = {
    great: <><clipPath id={`${id}m`}><path d="M13 27.500h22c0 7.600-4.800 11.800-11 11.800s-11-4.200-11-11.800z" /></clipPath><g clipPath={`url(#${id}m)`}><path d="M12 27h24v13H12z" fill={c.ink} /><path d="M12 27h24v4H12z" fill={TEETH} /><ellipse cx="24" cy="39.500" rx="6.500" ry="4.500" fill={TONGUE} /></g><path d="M13 27.500h22c0 7.600-4.800 11.800-11 11.800s-11-4.200-11-11.800z" {...line} strokeWidth="1.400" /></>,
    good: <path d="M15 30.500q9 8 18 0" {...line} strokeWidth="2.400" />,
    okay: <path d="M17 33q7 .8 14-.4" {...line} strokeWidth="2.400" />,
    low: <path d="M16.500 35.500q7.500-5.600 15 0" {...line} strokeWidth="2.400" />,
    bad: <><path d="M15.500 37.500c1-5.600 4.400-7.800 8.500-7.800s7.500 2.200 8.500 7.800q-8.500-2.600-17 0z" fill={c.ink} {...{ stroke: c.ink, strokeWidth: 1.4, strokeLinejoin: "round" as const }} /><path d="M18.800 32.300c1.400-1 3.200-1.500 5.200-1.500s3.800.5 5.200 1.500z" fill={TEETH} /></>,
  };
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={cn("size-8", className)} fill="none">
      <defs>
        <radialGradient id={`${id}s`} cx="0.36" cy="0.28" r="0.78"><stop offset="0" stopColor={c.light} /><stop offset="0.5" stopColor={c.base} /><stop offset="1" stopColor={c.shade} /></radialGradient>
        <clipPath id={`${id}l`}><ellipse cx="16" cy="22" rx="4" ry="4.800" /></clipPath>
        <clipPath id={`${id}r`}><ellipse cx="32" cy="22" rx="4" ry="4.800" /></clipPath>
      </defs>
      <circle cx="24" cy="24" r="22" fill={`url(#${id}s)`} />
      <ellipse cx="16.500" cy="8.800" rx="7" ry="3" fill="oklch(1 0 0 / 45%)" transform="rotate(-24 16.500 8.800)" />
      {mood === "great" || mood === "good" ? <g fill="oklch(0.7 0.17 30 / 45%)"><ellipse cx="9.500" cy="28.500" rx="3.600" ry="2.300" /><ellipse cx="38.500" cy="28.500" rx="3.600" ry="2.300" /></g> : null}
      {[{ x: 16, k: "l" }, { x: 32, k: "r" }].map(({ x, k }) => (
        <g key={k} clipPath={`url(#${id}${k})`}>
          <ellipse cx={x} cy="22" rx="4" ry="4.800" fill={TEETH} />
          <circle cx={x} cy={22.6 + dy} r="2.900" fill={c.ink} />
          <circle cx={x - 1} cy={21.4 + dy} r="1" fill={TEETH} />
          {lid ? <path d={`M${x - 5} 16h10v${1.2 + lid}h-10z`} fill={c.base} stroke={c.shade} strokeWidth="0.800" /> : null}
        </g>
      ))}
      <path d={BROWS[mood]} {...line} />
      {mouth[mood]}
      {mood === "bad" ? <path d="M36.500 26.500c2.400 3.200 3.400 4.800 3.400 6.400a3.400 3.400 0 0 1-6.800 0c0-1.600 1-3.200 3.400-6.400z" fill="oklch(0.82 0.1 230)" stroke="oklch(0.98 0.02 230)" strokeWidth="0.800" /> : null}
    </svg>
  );
}

/** One tap; the chosen one again takes it off. */
export function MoodPicker({ value, onChange, labelledBy }: { value: Mood | undefined; onChange: (m: Mood | null) => void; labelledBy: string }) {
  return (
    <div role="group" aria-labelledby={labelledBy} className="mt-2 -mx-2 grid grid-cols-5">
      {ORDER.map((m) => (
        <button key={m} type="button" aria-pressed={value === m} onClick={() => onChange(value === m ? null : m)}
          className={cn("flex min-h-21 flex-col items-center justify-center gap-1.5 rounded-2xl text-xs font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary",
            value === m ? "bg-secondary text-foreground" : "text-muted-foreground pointer-fine:hover:text-foreground")}>
          <span className="pick-pop"><MoodFace mood={m} className="size-11" /></span>
          {MOOD_LABEL[m]}
        </button>
      ))}
    </div>
  );
}
