/**
 * Bit, who keeps you company: one square of the HeyBits mark with a sprout on top. Everything is drawn here in the same flat
 * style, a thick ink line around plain colours, which are the poster colours of index.css, so it is the same in dark mode.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const INK = "var(--ink)";
const SKIN = "#fbf6ea";
export const line = { stroke: INK, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** An arm or a leg: a thick line with an outline. */
export const Limb = ({ d, w = 10, fill = SKIN }: { d: string; w?: number; fill?: string }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={INK} strokeWidth={w + 6} /><path d={d} stroke={fill} strokeWidth={w} /></g>
);
const Shoe = ({ x, y, r = 0, flip = false }: { x: number; y: number; r?: number; flip?: boolean }) => (
  <path transform={`translate(${x} ${y}) rotate(${r}) scale(${flip ? -1 : 1} 1)`} d="M-8 -7c4 1 7 0 9 -1 2 5 7 7 13 8 4 1 5 7 0 7h-20c-5 0 -5 -9 -2 -14z" fill="var(--lime)" {...line} />
);

export type Wear = { scarf?: boolean; cap?: boolean; glasses?: boolean; bow?: boolean };
export const wearing = (on: ReadonlySet<string>): Wear => ({ scarf: on.has("scarf"), cap: on.has("cap"), glasses: on.has("glasses"), bow: on.has("bow") });

/** Head and body in one, 64 wide and 60 high around 0,0. */
export function Bit({ mood = "happy", look = 0, down = 0, phones, wear = {}, children }: { mood?: "happy" | "calm" | "effort" | "asleep"; /** Where it looks, sideways and down. */ look?: number; down?: number; phones?: boolean; wear?: Wear; children?: ReactNode }) {
  return (
    <g>
      {wear.cap ? null : (
        <g {...line}>
          <path d="M0 -29c0 -6 1 -9 3 -13" fill="none" />
          <path d="M3 -42c-3 -9 -12 -12 -20 -9 2 8 11 13 20 9z" fill="var(--lime)" />
          <path d="M3 -42c1 -10 10 -16 20 -14 0 10 -9 17 -20 14z" fill="var(--lime)" />
        </g>
      )}
      <rect x="-32" y="-30" width="64" height="60" rx="23" fill={SKIN} {...line} />
      {wear.cap ? <g {...line}><path d="M-19 -27 2 -62 20 -27c-12 -5 -27 -5 -39 0z" fill="var(--pink)" /><path d="m-11 -40 20 -7M-16 -31 14 -38" fill="none" stroke="var(--cream)" /><circle cx="2" cy="-63" r="5" fill="var(--yellow)" /></g> : null}
      <g transform={`translate(${look} ${down})`}>
        {mood === "asleep" ? <path d="M-14 -3q4 4 8 0M6 -3q4 4 8 0" fill="none" {...line} /> : (
          <g className="blink" fill={INK}><ellipse cx="-10" cy="-3" rx="3" ry="3.8" /><ellipse cx="10" cy="-3" rx="3" ry="3.8" /></g>
        )}
        {mood === "effort" ? <path d="M-16 -10l7 -3M16 -10l-7 -3" fill="none" {...line} strokeWidth="2.6" /> : null}
        <ellipse cx="-19" cy="6" rx="4.5" ry="3" fill="var(--peach)" /><ellipse cx="19" cy="6" rx="4.5" ry="3" fill="var(--peach)" />
        {mood === "effort" ? <path d="M-4 8q4 3 8 0" fill="none" {...line} strokeWidth="2.6" /> : mood === "calm" || mood === "asleep" ? <path d="M-4 7q4 3 8 0" fill="none" {...line} strokeWidth="2.6" /> : <path d="M-6 5q6 9 12 0z" fill={INK} {...line} strokeWidth="2.6" />}
        {wear.glasses ? <g fill="none" {...line} strokeWidth="2.6"><circle cx="-10" cy="-3" r="8.5" /><circle cx="10" cy="-3" r="8.5" /><path d="M-1.500 -4h3M-18.500 -5l-7 -2M18.500 -5l7 -2" /></g> : null}
      </g>
      {phones ? <g {...line}><path d="M-33 -4c-2 -40 68 -40 66 0" fill="none" strokeWidth="8" /><path d="M-33 -4c-2 -40 68 -40 66 0" fill="none" stroke="var(--peach)" strokeWidth="3" /><rect x="-41" y="-11" width="13" height="23" rx="6.500" fill="var(--peach)" /><rect x="28" y="-11" width="13" height="23" rx="6.500" fill="var(--peach)" /></g> : null}
      {wear.scarf ? <g {...line}><path d="M-29 15c16 9 42 9 58 0l1 9c-17 10 -43 10 -60 0z" fill="var(--peach)" /><path d="M10 24l12 -2 5 22 -13 2z" fill="var(--peach)" /><path d="M-16 21l-2 8M0 22v8" /></g> : null}
      {wear.bow ? <g {...line} fill="var(--navy)"><path d="M0 23l-13 -7v14zM0 23l13 -7v14z" /><circle cx="0" cy="23" r="3.500" /></g> : null}
      {children}
    </g>
  );
}

type Art = { className?: string };
const Svg = ({ box, className, children }: { box: string; className?: string; children: ReactNode }) => <svg viewBox={box} aria-hidden="true" className={cn("shrink-0", className)} fill="none">{children}</svg>;

/** Out running, on a goal. */
export const RunArt = ({ className }: Art) => (
  <Svg box="0 0 200 172" className={className}>
    <path d="M22 160C80 150 196 128 184 78c-6 -24 -40 -14 -62 -2" stroke="var(--peach)" strokeWidth="9" strokeLinecap="round" />
    <path d="M62 24l8 12M46 40l12 7M84 14l3 13" {...line} />
    <Limb d="M96 68Q74 74 66 92" />
    <Limb d="M98 98Q92 126 58 120" w={12} /><Shoe x={48} y={116} r={66} />
    <Limb d="M122 100Q152 100 148 134" w={12} /><Shoe x={150} y={143} r={-4} />
    <g transform="translate(114 72) rotate(12)"><Bit look={5} /></g>
    <Limb d="M134 92Q152 104 166 88" />
  </Svg>
);
/** Writing it down before it is forgotten. */
export const WriteArt = ({ className }: Art) => (
  <Svg box="0 0 180 146" className={className}>
    <path d="M24 118 66 92l108 8 -30 40 -110 -6z" fill="#fffdf6" {...line} />
    <path d="M62 116c12 -7 14 5 26 -1s14 6 26 0" {...line} />
    <path d="M22 44l12 7M36 24l9 11M14 66h13" {...line} />
    <g transform="translate(82 74) rotate(-7)"><Bit look={6} down={4} mood="effort" /></g>
    <g transform="translate(126 70) rotate(24)" {...line}>
      <rect x="-10" y="-52" width="20" height="78" fill="var(--lime)" /><path d="M-10 26 0 46l10 -20z" fill="#fbf6ea" /><path d="M-3.500 39 0 46l3.500 -7z" fill={INK} />
      <path d="M-10 -52v-8c0 -6 20 -6 20 0v8z" fill="var(--pink)" /><path d="M-3 -46v66" />
    </g>
    <Limb d="M102 88Q118 98 128 84" /><Limb d="M60 98Q58 112 74 112" />
  </Svg>
);
/** A slow stretch in the sun, for a lighter day. */
export const StretchArt = ({ className }: Art) => (
  <Svg box="0 0 180 146" className={className}>
    <g {...line}><circle cx="146" cy="34" r="12" fill="var(--yellow)" /><path d="M146 8v7M146 53v7M120 34h7M165 34h7M128 16l5 5M159 47l5 5M164 16l-5 5M133 47l-5 5" /></g>
    <path d="M10 134h160" stroke="var(--blue)" strokeWidth="11" strokeLinecap="round" />
    <Limb d="M66 100Q38 102 28 122" w={12} /><Shoe x={24} y={123} flip />
    <Limb d="M86 100Q112 94 110 120" w={12} /><Shoe x={112} y={123} />
    <Limb d="M54 72Q30 74 18 60" />
    <g transform="translate(76 76) rotate(9)"><Bit look={4} mood="calm" /></g>
    <Limb d="M104 88Q126 88 136 72" />
  </Svg>
);
/** Looking over a line. The bottom of the drawing is the line. */
export const PeekArt = ({ className, asleep }: Art & { asleep?: boolean }) => (
  <Svg box="0 0 96 74" className={className}>
    <g transform="translate(48 62)"><Bit look={-4} mood={asleep ? "asleep" : "calm"} /></g>
    <g fill={SKIN} {...line}><path d="M9 76v-6c0 -9 15 -9 15 0v6M72 76v-6c0 -9 15 -9 15 0v6" /></g>
  </Svg>
);
export const FaceArt = ({ className, wear }: Art & { wear?: Wear }) => (
  <Svg box="0 0 84 92" className={className}><g transform="translate(42 58)"><Bit wear={wear} /></g></Svg>
);
/** Nothing here yet. */
export const RestArt = ({ className }: Art) => (
  <Svg box="0 0 150 116" className={className}>
    <path d="M14 104h122" {...line} />
    <Limb d="M58 88Q52 100 36 98" w={11} /><Limb d="M92 88Q98 100 114 98" w={11} />
    <g transform="translate(75 68)"><Bit mood="asleep" /></g>
    <path d="M122 34h10l-10 12h10M138 14h8l-8 9h8" {...line} strokeWidth="2.6" />
  </Svg>
);
