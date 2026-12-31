import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Bit, INK, Limb, line, wearing } from "./Bit";

const NIGHT = "#1d2348";
const PAPER = "#fbf6ea";

/** What points buy, each drawn from its own 0,0: the middle of where it stands, or of where it hangs. */
const DRAWN: Record<string, ReactNode> = {
  scarf: <g {...line}><path d="M-26 -34c14 10 38 10 52 0l3 11c-16 12 -42 12 -58 0z" fill="var(--peach)" /><path d="M8 -20l14 -3 6 24 -15 3z" fill="var(--peach)" /><path d="M-14 -27l-2 9M0 -25v9" /></g>,
  cap: <g {...line}><path d="M-20 0 0 -42 20 0c-12 -6 -28 -6 -40 0z" fill="var(--pink)" /><path d="m-11 -17 17 -7M-16 -6l27 -11" stroke="var(--cream)" /><circle cx="0" cy="-43" r="5" fill="var(--yellow)" /></g>,
  glasses: <g {...line} fill="#fff"><circle cx="-14" cy="-20" r="12" /><circle cx="14" cy="-20" r="12" /><path d="M-2 -21h4M-26 -23l-6 -4M26 -23l6 -4" /></g>,
  bow: <g {...line} fill="var(--navy)"><path d="M0 -20l-22 -12v24zM0 -20l22 -12v24z" /><circle cx="0" cy="-20" r="6" /></g>,
  shelf: <g {...line} fill={PAPER}><path d="M-24 8v14M24 8v14" /><rect x="-36" y="0" width="72" height="9" rx="2" /></g>,
  rug: <path d="M-128 0c-8 -7 0 -12 6 -10 0 -9 12 -11 18 -8 4 -8 16 -9 22 -5 6 -6 18 -7 24 -3 7 -5 18 -5 24 -1 7 -5 19 -5 26 -1 7 -4 18 -4 24 1 7 -4 18 -2 22 4 8 -3 18 0 20 7 9 -1 15 4 12 10 8 3 7 9 -2 12 0 8 -12 10 -18 7 -4 7 -16 8 -22 4 -6 5 -18 6 -24 2 -7 4 -18 4 -24 0 -7 4 -19 3 -25 -1 -6 4 -18 3 -23 -2 -7 3 -18 1 -21 -4 -8 2 -17 -1 -18 -7 -7 0 -11 -3 -9 -5z" fill="#c9d3ff" {...line} />,
  table: <g {...line} fill={PAPER}><path d="M-22 -48v48M22 -48v48M-22 -16h44" /><rect x="-30" y="-56" width="60" height="9" rx="3" /></g>,
  bookcase: <g {...line}><rect x="-34" y="-112" width="68" height="112" rx="3" fill={PAPER} /><path d="M-34 -76h68M-34 -39h68" /><path d="M-26 -76v-25h9v25M-17 -76v-20h8v20M-26 -39v-26h8v26" fill="var(--blue)" /><path d="M6 -76l7 -24 8 3 -6 21M-6 -39v-22h10v22" fill="var(--lime)" /><circle cx="19" cy="-49" r="9" fill="var(--peach)" /><path d="M-24 0v-22h46v22" fill="var(--yellow)" /></g>,
  plant: <g {...line}><path d="M0 -46v14" /><g fill="var(--lime)"><path d="M0 -8c-22 -2 -34 8 -34 26 14 0 30 -8 34 -26zM0 -8c22 -2 34 8 34 26 -14 0 -30 -8 -34 -26zM0 -8c-12 10 -14 28 -4 42 12 -8 14 -28 4 -42zM0 -10c-16 -14 -30 -12 -38 0 12 8 28 10 38 0zM0 -10c16 -14 30 -12 38 0 -12 8 -28 10 -38 0z" /></g><path d="M-15 -32h30l-4 24h-22z" fill={PAPER} /></g>,
  lights: <g {...line}><path d="M-74 -8q36 32 74 12t74 -12" />{[[-52, 11, "var(--lime)"], [-26, 17, "var(--peach)"], [2, 13, "var(--yellow)"], [28, 9, "var(--pink)"], [54, 4, "var(--lime)"]].map(([x, y, f]) => <path key={x} transform={`translate(${x} ${y})`} d="M0 -2c7 4 6 14 0 17 -6 -3 -7 -13 0 -17z" fill={f as string} />)}</g>,
  lamp: <g {...line}><path d="M0 -40V0M-14 0h28" /><path d="M-30 -40c0 -36 60 -36 60 0z" fill="var(--peach)" /></g>,
  books: <g {...line}><rect x="-30" y="-14" width="60" height="14" rx="3" fill={PAPER} /><rect x="-24" y="-28" width="54" height="14" rx="3" fill="var(--lime)" /><path d="M-22 -7h40M-14 -21h34" strokeWidth="2.4" /></g>,
  radio: <g {...line}><path d="M16 -34 28 -56" /><rect x="-28" y="-34" width="56" height="34" rx="7" fill="var(--yellow)" /><circle cx="-10" cy="-17" r="10" fill={PAPER} /><path d="M9 -23h11M9 -12h11" /></g>,
  cat: <g {...line}><path d="M34 -8c14 0 14 -16 4 -18" strokeWidth="9" /><path d="M34 -8c14 0 14 -16 4 -18" stroke={PAPER} strokeWidth="4" /><path d="M-40 0c-6 -14 2 -26 10 -26 10 -8 62 -12 66 14 1 8 -2 12 -6 12z" fill={PAPER} /><path d="M8 -27c8 6 20 8 26 4 -4 -8 -14 -11 -26 -9z" fill={INK} /><path d="M-42 -20l1 -14 10 7c5 -1 8 -1 12 0l10 -7 1 14c3 14 -4 20 -17 20s-20 -6 -17 -20z" fill={PAPER} /><path d="M-34 -12q3 3 6 0M-20 -12q3 3 6 0" strokeWidth="2.6" /><path d="M-26 -7l2 2 2 -2" strokeWidth="2.4" /></g>,
  fish: <g {...line}><path d="M-22 -44c-20 16 -14 44 4 44h36c18 0 24 -28 4 -44z" fill="#dfe7ff" /><path d="M-27 -32h54" /><path d="M-8 -16c6 -10 20 -8 24 0 -4 8 -18 10 -24 0zM-8 -16l-9 -7v14z" fill="var(--peach)" /><circle cx="9" cy="-17" r="1.600" fill={INK} strokeWidth="1" /></g>,
  bird: <g {...line}><path d="M-3 -4v6M7 -4v6" /><path d="M-26 -14c10 2 10 -20 28 -20 14 0 18 12 16 20 -2 10 -26 18 -44 0z" fill="var(--yellow)" /><path d="M18 -24l11 4 -11 4z" fill="var(--peach)" /><path d="M-10 -12c4 8 16 8 18 -2z" fill={PAPER} /><circle cx="9" cy="-24" r="2" fill={INK} strokeWidth="1" /></g>,
};
/** The box each is shown in on its own tile. */
const FRAME: Record<string, string> = { scarf: "-38 -46 76 60", cap: "-38 -54 76 60", glasses: "-40 -50 80 60", bow: "-38 -50 76 60", shelf: "-42 -22 84 64", rug: "-136 -106 272 212", table: "-42 -62 84 66", bookcase: "-74 -118 148 122", plant: "-60 -52 120 92", lights: "-82 -56 164 128", lamp: "-46 -72 92 76", books: "-42 -52 84 66", radio: "-42 -62 84 66", cat: "-54 -60 116 78", fish: "-42 -56 84 66", bird: "-42 -54 84 66" };
export const ThingArt = ({ name, className }: { name: string; className?: string }) => <svg viewBox={FRAME[name]} aria-hidden="true" fill="none" className={cn("shrink-0", className)}>{DRAWN[name]}</svg>;

const At = ({ name, x, y, s = 1, on }: { name: string; x: number; y: number; s?: number; on: ReadonlySet<string> }) => (on.has(name) ? <g className="appear"><g transform={`translate(${x} ${y}) scale(${s})`}>{DRAWN[name]}</g></g> : null);

/** The window has the light of the hour it is. */
const Window = () => {
  const h = new Date().getHours();
  const night = h < 6 || h >= 19;
  return <g {...line}>
    <path d="M288 206V104c0 -62 84 -62 84 0v102z" fill={PAPER} /><path d="M297 197V104c0 -49 66 -49 66 0v93z" fill={night ? NIGHT : h < 17 ? "#cfe0ff" : "#ffc9ae"} />
    <circle cx={night ? 321 : 344} cy={night ? 96 : h < 17 ? 100 : 160} r={night ? 7 : 11} fill="var(--yellow)" stroke="none" />
    {night ? <g fill={PAPER} stroke="none"><circle cx="345" cy="88" r="1.700" /><circle cx="312" cy="128" r="1.500" /><circle cx="348" cy="142" r="1.700" /><circle cx="318" cy="168" r="1.500" /><circle cx="350" cy="176" r="1.400" /></g> : <path d="M303 178c4 -8 12 -8 15 -3 6 -3 12 1 11 7h-26c-3 0 -3 -4 0 -4z" fill="#fff" stroke="none" />}
    <path d="M330 68v129M297 138h66" stroke={PAPER} strokeWidth="5" />
  </g>;
};

/** At work. The words and buttons lie over the top left of it. */
export function DeskScene({ on, asleep, className }: { on: ReadonlySet<string>; asleep?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 360 300" aria-hidden="true" fill="none" className={className} preserveAspectRatio="xMidYMax slice">
      <Window />
      <At name="lights" x={78} y={112} s={0.8} on={on} />
      <At name="plant" x={44} y={170} s={0.8} on={on} />
      <At name="shelf" x={214} y={106} on={on} />{on.has("shelf") ? <At name="radio" x={214} y={104} s={0.62} on={on} /> : null}
      <path d="M92 268c-8 -60 10 -92 44 -92h64c34 0 44 32 38 92z" fill="#7289f2" {...line} />
      <g className="breathe"><g transform="translate(168 196) scale(1.36)"><Bit phones={!on.has("cap")} look={5} down={3} mood={asleep ? "asleep" : "calm"} wear={wearing(on)} /></g></g>
      <path d="M0 300v-46c26 -8 50 -3 78 -5 70 -5 210 -4 282 1v50z" fill={PAPER} {...line} />
      <Limb d="M212 226Q214 244 200 252" w={12} />
      <g {...line}><path d="M178 262l10 -54c1 -4 4 -6 8 -6l66 3c5 0 7 3 6 7l-11 52z" fill="var(--blue)" /><path d="M168 262h92c4 0 4 8 0 8h-92c-5 0 -5 -8 0 -8z" fill="var(--blue)" /><path d="M224 245v-9M224 237c-9 1 -12 -4 -12 -10 8 -1 12 3 12 10zM224 237c0 -8 5 -12 13 -12 0 8 -5 13 -13 12z" fill="var(--lime)" strokeWidth="2.6" /></g>
      <Limb d="M124 226Q130 252 160 256" w={12} />
      <g transform="translate(66 262)">{DRAWN.books}</g>
      <g transform="translate(118 278)" {...line}><path className="steam" d="M-5 -36c-4 -5 4 -7 0 -13M6 -36c-4 -5 4 -7 0 -13" strokeWidth="2.6" /><path d="M14 -20c12 -2 12 14 0 13" /><path d="M-14 -28h28v22c0 8 -28 8 -28 0z" fill="#fff" /><path d="M0 -20l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="var(--lime)" strokeWidth="2" /></g>
      <At name="lamp" x={306} y={262} s={1.05} on={on} />
      <At name="cat" x={302} y={284} s={0.92} on={on} />
      <At name="bird" x={250} y={202} s={0.66} on={on} />
      <At name="fish" x={26} y={280} s={0.72} on={on} />
    </svg>
  );
}

/** At home, with everything it has. */
export function RoomScene({ on, className }: { on: ReadonlySet<string>; className?: string }) {
  return (
    <svg viewBox="0 0 360 350" aria-hidden="true" fill="none" className={className} preserveAspectRatio="xMidYMax slice">
      <Window />
      <At name="lights" x={196} y={92} s={0.9} on={on} />
      <At name="bookcase" x={36} y={264} s={1.28} on={on} />
      <At name="plant" x={48} y={160} s={0.9} on={on} />
      <At name="shelf" x={222} y={142} on={on} />
      <At name="radio" x={222} y={on.has("shelf") ? 141 : 316} s={on.has("shelf") ? 0.7 : 1} on={on} />
      {on.has("rug") ? <g transform="translate(178 304) scale(1.18 1.1)">{DRAWN.rug}</g> : <ellipse cx="178" cy="304" rx="138" ry="27" fill="#b9c6ff" {...line} />}
      <At name="table" x={296} y={286} s={1.1} on={on} />
      <At name="lamp" x={296} y={on.has("table") ? 226 : 290} s={on.has("table") ? 1.1 : 1.5} on={on} />
      <path d="M62 294c-18 -40 4 -96 54 -112 40 -12 60 16 84 34 30 20 62 36 52 66 -5 18 -20 22 -40 22H92c-14 0 -24 -2 -30 -10z" fill="#7289f2" {...line} />
      <path d="M84 284c26 10 110 10 140 0" {...line} />
      <Limb d="M168 252Q196 236 206 276" w={14} /><Limb d="M152 262Q180 252 184 288" w={14} />
      <path d="M176 284c10 -4 16 0 16 5 8 1 13 4 13 9 0 6 -30 6 -34 0 -2 -5 0 -10 5 -14zM199 272c10 -4 16 0 16 5 8 1 13 4 13 9 0 6 -30 6 -34 0 -2 -5 0 -10 5 -14z" fill="var(--lime)" {...line} />
      <g className="breathe"><g transform="translate(130 226) rotate(-8) scale(1.36)"><Bit mood="calm" look={5} wear={wearing(on)} /></g></g>
      <g transform="translate(182 252)" {...line}><path className="steam" d="M0 -22c-4 -5 4 -7 0 -13" strokeWidth="2.6" /><path d="M-10 -16h20v15c0 7 -20 7 -20 0z" fill="var(--peach)" /></g>
      {/* below the scarf, which it would cover */}
      <Limb d={on.has("scarf") ? "M110 274Q138 296 172 256" : "M106 262Q134 280 170 252"} w={12} />
      <At name="books" x={70} y={318} on={on} />
      <At name="fish" x={on.has("shelf") ? 118 : 126} y={332} s={0.7} on={on} />
      <At name="cat" x={274} y={320} on={on} />
      <At name="bird" x={on.has("shelf") ? 248 : 92} y={on.has("shelf") ? 140 : 184} s={0.72} on={on} />
    </svg>
  );
}
