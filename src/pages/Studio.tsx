import { Check, Download, Share } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { dayMonth, dayName, isDate } from "@shared/dates";
import { blocksOf } from "@shared/schedule";
import { mondayOf, weekDates } from "@shared/week";
import { weekRange } from "@/components/review/WeekView";
import { Page } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { SHAPES, STICKER, STICKERS, describe, draw, type Page as Sheet, type Shape, type Sticker, type StickerName } from "@/lib/picture";
import { cn } from "@/lib/utils";
import { useAppState, useSettings, useToday } from "@/store/context";

const KEY = "heybits:stickers";
const stored = (): Sticker[] => { try { return (JSON.parse(localStorage.getItem(KEY) ?? "[]") as Sticker[]).filter((s) => s.name in STICKERS); } catch { return []; } };
const names = Object.keys(STICKERS) as StickerName[];
const clamp = (n: number) => Math.min(0.97, Math.max(0.03, n));

const Drawn = ({ name, className }: { name: StickerName; className?: string }) => <svg viewBox="-50 -50 100 100" aria-hidden="true" className={className}><path d={STICKERS[name].d} fill={STICKERS[name].fill} stroke="var(--ink)" strokeWidth="4" strokeLinejoin="round" /></svg>;

/** The week, or today, as a picture to keep, send or put behind the clock. */
export default function StudioPage() {
  const today = useToday();
  const { data, profile } = useAppState();
  const dayStart = useSettings()?.dayStart;
  const [params, setParams] = useSearchParams();
  const only = params.get("view") === "today";
  const asked = params.get("day");
  const day = isDate(asked) ? asked : today;
  const [shape, setShape] = useState<Shape>("picture");
  const [stickers, setStickers] = useState(stored);
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const first = profile?.name?.trim().split(/\s+/)[0];
  const sheet = useMemo((): Sheet => {
    const whose = first ? `${first}’s` : "My";
    const dates = only ? [day] : weekDates(mondayOf(day));
    return { shape, title: `${whose} ${only ? "day" : "week"}`, sub: only ? `${dayName(day)}, ${dayMonth(day)}` : weekRange(mondayOf(day)), days: dates.map((date) => ({ date, blocks: blocksOf(date, data, dayStart) })) };
  }, [first, only, day, shape, data, dayStart]);
  useEffect(() => {
    let live = true;
    // drawn again once the font is there
    const go = () => { if (live && canvas.current) draw(canvas.current, sheet); };
    go();
    void Promise.all([document.fonts.load('700 20px "Inter Variable"'), document.fonts.ready]).then(go);
    return () => { live = false; };
  }, [sheet]);
  const keep = (next: Sticker[]) => { setStickers(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ } };
  const change = (id: string, patch: Partial<Sticker>) => keep(stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const add = (name: StickerName) => { const n = stickers.length; const s: Sticker = { id: `${Date.now()}${n}`, name, x: 0.8 - (n % 4) * 0.12, y: 0.12 + (n % 3) * 0.05, size: 1, turn: 0 }; keep([...stickers, s]); setChosen(s.id); };

  const hold = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const at = (e: PointerEvent) => { const b = frame.current!.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }; };
  const down = (s: Sticker) => (e: PointerEvent<HTMLButtonElement>) => { e.currentTarget.setPointerCapture(e.pointerId); const p = at(e); hold.current = { id: s.id, dx: s.x - p.x, dy: s.y - p.y }; setChosen(s.id); };
  const move = (e: PointerEvent) => { const h = hold.current; if (!h) return; const p = at(e); setStickers((all) => all.map((s) => (s.id === h.id ? { ...s, x: clamp(p.x + h.dx), y: clamp(p.y + h.dy) } : s))); };
  const up = () => { if (hold.current) keep(stickers); hold.current = null; };
  const nudge = (s: Sticker) => (e: KeyboardEvent) => { const d = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key]; if (d) { e.preventDefault(); change(s.id, { x: clamp(s.x + d[0]), y: clamp(s.y + d[1]) }); } else if (e.key === "Delete" || e.key === "Backspace") { keep(stickers.filter((x) => x.id !== s.id)); setChosen(null); } };
  const s = stickers.find((x) => x.id === chosen);

  const blob = async () => { const c = document.createElement("canvas"); await document.fonts.ready; draw(c, sheet, stickers); return new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("No picture"))), "image/png")); };
  const file = `heybits-${only ? day : `week-${mondayOf(day)}`}.png`;
  const run = async (f: () => Promise<void>) => { setBusy(true); try { await f(); } catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) toast.error("The picture could not be made. Try again"); } finally { setBusy(false); } };
  const save = () => run(async () => { const url = URL.createObjectURL(await blob()); const a = document.createElement("a"); a.href = url; a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000); setSaved(true); setTimeout(() => setSaved(false), 2000); });
  const canShare = typeof navigator.canShare === "function" && navigator.canShare({ files: [new File([], "a.png", { type: "image/png" })] });
  const share = () => run(async () => navigator.share({ files: [new File([await blob()], file, { type: "image/png" })] }));

  return (
    <Page title="Timetable studio" wide sub="Make it yours, then save it as a picture" back={{ to: "/plan", label: "Back to Plan" }}>
      <div className="grid items-start gap-3 lg:grid-cols-2 lg:gap-8">
        <div className="grid gap-2.5 lg:order-2">
          <Segmented label="What to show" options={[{ value: "week", label: "Week" }, { value: "today", label: "Today" }]} value={only ? "today" : "week"} onPick={(v) => setParams({ ...(v === "today" ? { view: "today" } : {}), ...(day === today ? {} : { day }) }, { replace: true })} />
          <Segmented label="Shape" options={[{ value: "picture", label: "Picture" }, { value: "wallpaper", label: "Wallpaper" }]} value={shape} onPick={setShape} />
        </div>
        <div ref={frame} className={cn("relative mx-auto w-full overflow-hidden rounded-2xl border lg:row-span-3", shape === "wallpaper" ? "max-w-72 lg:max-w-80" : "max-w-xl")} onPointerDown={(e) => { if (e.target === e.currentTarget || e.target === canvas.current) setChosen(null); }}>
          <canvas ref={canvas} role="img" aria-label={`${sheet.title}. ${describe(sheet)}`} style={{ aspectRatio: `${SHAPES[shape].w} / ${SHAPES[shape].h}` }} className="block w-full" />
          {stickers.map((x) => (
            <button key={x.id} type="button" aria-label={`${STICKERS[x.name].label} sticker. The arrow keys move it`} aria-pressed={x.id === chosen} onPointerDown={down(x)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={nudge(x)} onFocus={() => setChosen(x.id)}
              className={cn("absolute aspect-square cursor-grab touch-none rounded-full outline-none active:cursor-grabbing", x.id === chosen && "shadow-[0_0_0_2px_#7a6ff0]")} style={{ left: `${x.x * 100}%`, top: `${x.y * 100}%`, width: `${STICKER * x.size * 100}%`, transform: `translate(-50%, -50%) rotate(${x.turn}deg)` }}><Drawn name={x.name} className="size-full" /></button>
          ))}
        </div>
        <section aria-labelledby="stickers" className="on-card rounded-3xl bg-card p-4 lg:order-3">
          <h2 id="stickers" className="text-lg font-bold tracking-[-0.03em]">Stickers</h2>
          <p className="text-sm text-muted-foreground">Tap to add, then drag it where you like.</p>
          <div className="mt-2 grid grid-cols-6">{names.map((n) => <button key={n} type="button" aria-label={`Add a ${STICKERS[n].label.toLowerCase()}`} disabled={stickers.length >= 20} onClick={() => add(n)} className="flex h-13 items-center justify-center rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary disabled:opacity-40"><Drawn name={n} className="size-9" /></button>)}</div>
          {s ? <div role="group" aria-label={`Change the ${STICKERS[s.name].label.toLowerCase()}`} className="appear mt-2 grid grid-cols-4 gap-1.5">
            <Button variant="secondary" size="lg" className="px-1 text-sm" disabled={s.size <= 0.5} onClick={() => change(s.id, { size: Math.max(0.5, s.size - 0.25) })}>Smaller</Button>
            <Button variant="secondary" size="lg" className="px-1 text-sm" disabled={s.size >= 3} onClick={() => change(s.id, { size: Math.min(3, s.size + 0.25) })}>Bigger</Button>
            <Button variant="secondary" size="lg" className="px-1 text-sm" onClick={() => change(s.id, { turn: (s.turn + 15) % 360 })}>Turn</Button>
            <Button variant="secondary" size="lg" className="px-1 text-sm" onClick={() => { keep(stickers.filter((x) => x.id !== s.id)); setChosen(null); }}>Remove</Button>
          </div> : null}
        </section>
        <div className="flex gap-2 lg:order-4"><Button size="lg" className="h-12 flex-1" disabled={busy} onClick={() => void save()}>{saved ? <Check aria-hidden /> : <Download aria-hidden />}{saved ? "Saved" : "Save picture"}</Button><span role="status" className="sr-only">{saved ? "Picture saved" : ""}</span>{canShare ? <Button variant="lime" size="lg" className="h-12 px-5" disabled={busy} onClick={() => void share()}><Share aria-hidden />Share</Button> : null}</div>
      </div>
    </Page>
  );
}
