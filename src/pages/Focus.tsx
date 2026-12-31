import { Gift, Music2, Pause, Play, Sparkle, Square, Target } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { tickKey } from "@shared/model";
import { PER_FOCUS_MIN, SESSIONS, SESSIONS_BONUS } from "@shared/room";
import { blocksOf, clock, span } from "@shared/schedule";
import { FaceArt, wearing } from "@/components/art/Bit";
import { DeskScene } from "@/components/art/Rooms";
import { field } from "@/components/day/Fields";
import { Scene } from "@/components/room/Scene";
import { Page } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { play, type Noise } from "@/lib/noise";
import { roomOn } from "@/lib/room";
import { goneOf, setSession, useSession, type Session } from "@/lib/timer";
import { useNow } from "@/lib/useNow";
import { cn } from "@/lib/utils";
import { useActions, useAppState, useSettings, useToday } from "@/store/context";

const LENGTHS = [10, 25, 50, 90];
const NOISE: Record<Noise, string> = { off: "Sound", rain: "Rain", deep: "Deep" };
const time = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** Ended sooner than this, it is as if it had not begun. */
const LEAST = 5;

/** One thing for a while, with company. */
export default function FocusPage() {
  const today = useToday();
  const { data } = useAppState();
  const settings = useSettings();
  const act = useActions();
  const now = useNow();
  const [params, setParams] = useSearchParams();
  const { session, left } = useSession();
  const asked = Number(params.get("mins"));
  const [mins, setMins] = useState(asked >= 5 && asked <= 180 ? asked : 25);
  const [what, setWhat] = useState(params.get("what")?.slice(0, 200) ?? "");
  const [key, setKey] = useState(params.get("key") ?? undefined);
  const [noise, setNoise] = useState<Noise>("off");
  const [finished, setFinished] = useState<{ mins: number; what?: string; key?: string } | null>(null);
  const on = roomOn(settings);
  const sessions = useMemo(() => [...data.focus.values()].filter((f) => f.date === today).length, [data.focus, today]);
  useEffect(() => () => play("off"), []);

  const start = () => {
    const at = Date.now();
    setFinished(null);
    setSession({ began: at, mins, gone: 0, since: at, ...(what.trim() ? { what: what.trim() } : {}), ...(key ? { key } : {}) });
    setParams({}, { replace: true });
  };
  const finish = (s: Session, done: number) => {
    setSession(null);
    play("off"); setNoise("off");
    if (done < LEAST) { toast("Not counted this time. Five minutes is enough next time."); return; }
    act.addFocus(s.began, today, done, s.what);
    setFinished({ mins: done, what: s.what, key: s.key });
  };
  // over, whether it was being watched or not
  useEffect(() => { if (session && session.since !== null && left <= 0) finish(session, session.mins); });

  const thing = (k?: string) => (k ? { task: data.tasks.get(k), habit: data.habits.get(k) } : {});
  const about = thing(session?.key ?? key);
  const block = useMemo(() => (about.task || about.habit ? blocksOf(today, data, settings?.dayStart).find((b) => b.key === (about.task ?? about.habit)!.key) : undefined), [about.task, about.habit, today, data, settings?.dayStart]);
  const planned = block ? `Planned ${clock(block.start)}–${clock(block.end)}${block.start > now && block.start - now < 120 ? ` · starts in ${span(block.start - now)}` : ""}` : null;
  const paused = !!session && session.since === null;
  const shown = session ? left : mins * 60;
  const tick = "flex h-17 flex-col items-center justify-center gap-1 rounded-2xl bg-card text-xs font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-[color-mix(in_oklch,var(--card),var(--foreground)_6%)]";
  const markDone = (f: NonNullable<typeof finished>) => {
    const t = thing(f.key);
    if (t.task) act.editTask(t.task, { done: true }); else if (t.habit) act.tick(t.habit.key, today, "done");
    setFinished(null);
    toast(`${f.what} done`);
  };
  const open = finished ? thing(finished.key) : {};
  const canMark = !!finished && ((!!open.task && !open.task.done) || (!!open.habit && data.ticks.get(tickKey(open.habit.key, today))?.state !== "done"));

  return (
    <Page title="Focus" back={{ to: "/", label: "Back to Today" }}>
      <div className="grid gap-4">
        <Scene to="/room" label="Living room" className="aspect-[1.2] bg-peach"><DeskScene on={on} asleep={paused} className="absolute inset-x-0 top-0 h-[102%] w-full" /></Scene>
        <section aria-label="Session" className="poster rounded-[1.4rem] bg-blue p-1.5 [mask:radial-gradient(9px_at_0_50%,#0000_98%,#000)_left/51%_100%_no-repeat,radial-gradient(9px_at_100%_50%,#0000_98%,#000)_right/51%_100%_no-repeat]">
          <div className="flex items-center rounded-[1.1rem] bg-cream py-3.5 pr-4 pl-5">
            <div className="flex-1"><p className="flex items-center gap-1.5 text-xs font-semibold"><Target className="size-3.5" aria-hidden />{paused ? "Paused" : "Focus session"}</p><p role="timer" className="mt-0.5 text-[2.6rem] leading-none font-bold tracking-[-0.05em] tabular">{time(shown)}</p></div>
            <div className="border-l-2 border-dotted border-ink/50 py-1 pl-4"><p className="text-xs font-semibold">Earn</p><p className="mt-1 flex items-center gap-1 font-bold tabular"><Sparkle className="size-4 fill-lime" aria-hidden />+{((session?.mins ?? mins) * PER_FOCUS_MIN).toLocaleString("en-GB")} pts</p></div>
          </div>
        </section>
        {finished ? (
          <section role="status" className="appear poster rounded-3xl bg-lime p-4"><p className="text-xl font-bold tracking-[-0.035em]">{span(finished.mins)} done. Nice work.</p><p className="mt-0.5 text-sm">{finished.what ? `On “${finished.what}”, and ` : ""}{(finished.mins * PER_FOCUS_MIN).toLocaleString("en-GB")} points for the room.</p><div className="mt-3 flex flex-wrap gap-2">{canMark ? <Button size="lg" className="text-sm" onClick={() => markDone(finished)}>Tick it off</Button> : null}<Button size="lg" variant="outline" className="text-sm" onClick={() => { setFinished(null); setWhat(""); setKey(undefined); }}>Another one</Button></div></section>
        ) : session ? (
          <div className="text-center"><p className="font-bold tracking-[-0.02em] wrap-anywhere">{session.what ?? "Just this, for now"}</p>{planned ? <p className="mt-0.5 text-sm text-muted-foreground tabular">{planned}</p> : null}</div>
        ) : (
          <div className="grid gap-3">
            <label className="block text-sm font-medium">What are you working on?<input type="text" value={what} maxLength={200} placeholder="Portfolio" onChange={(e) => { setWhat(e.target.value); setKey(undefined); }} autoComplete="off" data-1p-ignore data-lpignore="true" className={cn(field, "mt-1.5 font-normal")} /></label>
            {planned ? <p className="-mt-1.5 text-sm text-muted-foreground tabular">{planned}</p> : null}
            <div role="group" aria-label="How long" className="flex gap-1.5">{(LENGTHS.includes(mins) ? LENGTHS : [...LENGTHS, mins].sort((a, b) => a - b).slice(0, 5)).map((m) => <button key={m} type="button" aria-pressed={m === mins} onClick={() => setMins(m)} className={cn("h-11 min-w-0 flex-1 rounded-pill text-sm font-semibold tabular outline-none focus-visible:ring-3 focus-visible:ring-ring/50", m === mins ? "bg-primary text-primary-foreground" : "bg-card")}>{m} min</button>)}</div>
            <Button size="lg" className="mt-1 h-13" onClick={start}><Play className="fill-current" aria-hidden />Start</Button>
          </div>
        )}
        <div>
          <div aria-hidden="true" className="flex items-center">
            <span className="poster flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-lime"><FaceArt className="h-7" wear={wearing(on)} /></span>
            {Array.from({ length: SESSIONS }, (_, i) => <span key={i} className="contents"><span className="h-0 min-w-2 flex-1 border-t-2 border-dashed border-foreground/60" />{i < SESSIONS - 1 ? <span className={cn("size-4 shrink-0 rounded-full border-2 border-foreground", i < sessions && "bg-lime")} /> : null}</span>)}
            <span className={cn("poster flex size-9 shrink-0 items-center justify-center rounded-xl", sessions >= SESSIONS ? "bg-lime" : "bg-blue")}><Gift className="size-5" /></span>
          </div>
          <p className="mt-2 text-center text-sm text-muted-foreground tabular">{Math.min(sessions, SESSIONS)} / {SESSIONS} sessions today · +{SESSIONS_BONUS} pts bonus</p>
        </div>
        {session ? (
          <div className="grid grid-cols-3 gap-2.5">
            <button type="button" className={tick} aria-label={`Sound: ${noise === "off" ? "off" : NOISE[noise]}`} onClick={() => { const next = noise === "off" ? "rain" : noise === "rain" ? "deep" : "off"; setNoise(next); play(next); }}><Music2 className={cn("size-5", noise !== "off" && "text-link")} aria-hidden />{NOISE[noise]}</button>
            <button type="button" className={tick} onClick={() => { const at = Date.now(); setSession(paused ? { ...session, since: at } : { ...session, gone: goneOf(session, at), since: null }); if (!paused) { play("off"); setNoise("off"); } }}>{paused ? <Play className="size-5" aria-hidden /> : <Pause className="size-5" aria-hidden />}{paused ? "Go on" : "Pause"}</button>
            <button type="button" className={tick} onClick={() => finish(session, Math.floor(goneOf(session) / 60))}><Square className="size-5" aria-hidden />End</button>
          </div>
        ) : null}
      </div>
    </Page>
  );
}
