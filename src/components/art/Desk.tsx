import { Bit, Limb, line } from "./Bit";

const NIGHT = "#1d2348";
const PAPER = "#fbf6ea";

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

/** At work, for a focus session. */
export function DeskScene({ asleep, className }: { asleep?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 360 300" aria-hidden="true" fill="none" className={className} preserveAspectRatio="xMidYMax slice">
      <Window />
      <path d="M92 268c-8 -60 10 -92 44 -92h64c34 0 44 32 38 92z" fill="#7289f2" {...line} />
      <g className="breathe"><g transform="translate(168 196) scale(1.36)"><Bit phones look={5} down={3} mood={asleep ? "asleep" : "calm"} /></g></g>
      <path d="M-4 304v-49c28 -9 52 -4 82 -6 70 -5 210 -4 286 1v54z" fill={PAPER} {...line} />
      <Limb d="M212 226Q214 244 200 252" w={12} />
      <g {...line}><path d="M178 262l10 -54c1 -4 4 -6 8 -6l66 3c5 0 7 3 6 7l-11 52z" fill="var(--blue)" /><path d="M168 262h92c4 0 4 8 0 8h-92c-5 0 -5 -8 0 -8z" fill="var(--blue)" /><path d="M224 245v-9M224 237c-9 1 -12 -4 -12 -10 8 -1 12 3 12 10zM224 237c0 -8 5 -12 13 -12 0 8 -5 13 -13 12z" fill="var(--lime)" strokeWidth="2.6" /></g>
      <Limb d="M124 226Q130 252 160 256" w={12} />
      <g transform="translate(66 262)"><g {...line}><rect x="-30" y="-14" width="60" height="14" rx="3" fill={PAPER} /><rect x="-24" y="-28" width="54" height="14" rx="3" fill="var(--lime)" /><path d="M-22 -7h40M-14 -21h34" strokeWidth="2.4" /></g></g>
      <g transform="translate(118 278)" {...line}><path className="steam" d="M-5 -36c-4 -5 4 -7 0 -13M6 -36c-4 -5 4 -7 0 -13" strokeWidth="2.6" /><path d="M14 -20c12 -2 12 14 0 13" /><path d="M-14 -28h28v22c0 8 -28 8 -28 0z" fill="#fff" /><path d="M0 -20l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="var(--lime)" strokeWidth="2" /></g>
    </svg>
  );
}
