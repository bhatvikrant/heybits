import { CalendarClock, Clock3, Moon, RotateCcw, type LucideIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { backOnTrack, type Change, type Reason } from "@shared/schedule";
import { RunArt, StretchArt } from "@/components/art/Bit";
import { TimeField } from "@/components/day/Fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useNow } from "@/lib/useNow";
import { timeOrder } from "@shared/dates";
import { clock } from "@shared/schedule";
import { useActions, useAppState, useSettings } from "@/store/context";

const REASONS: { value: Reason; icon: LucideIcon; label: string; text: string }[] = [
  { value: "late", icon: Clock3, label: "I woke up late", text: "Move what I’ve missed so far today" },
  { value: "tired", icon: Moon, label: "I’m too tired", text: "Shorter sessions, move what can wait" },
  { value: "changed", icon: CalendarClock, label: "My schedule changed", text: "A shift ran over or something new came up" },
  { value: "missed", icon: RotateCcw, label: "I missed a few days", text: "Start this week fresh, no pile-up" },
];
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** What the new plan comes to, in a sentence. */
function summary(reason: Reason, c: Change[]): { title: string; text: string } {
  const [moved, shorter] = [c.filter((x) => x.time || x.date).length, c.filter((x) => !x.time && !x.date).length];
  const title = [shorter ? `${count(shorter, "shorter session")} today` : null, moved ? `${count(moved, "task")} ${reason === "late" || reason === "changed" ? "moved to later" : reason === "tidy" ? "given a time" : reason === "missed" ? "spread out" : "moved to another day"}` : null].filter(Boolean).join(", ");
  return { title: `${title}.`, text: reason === "tired" ? "Low on energy? Ten minutes still counts as showing up." : reason === "missed" ? "One a day at most, so nothing piles up." : "Fixed commitments and what has a time already stay where they are." };
}

export function BackOnTrack({ open, start, today, onClose }: { open: boolean; /** A reason already given. */ start?: Reason; today: string; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title="Let’s get back on track">{open ? <Body start={start} today={today} onClose={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}

function Body({ start, today, onClose }: { start?: Reason; today: string; onClose: () => void }) {
  const { data } = useAppState();
  const act = useActions();
  const dayStart = useSettings()?.dayStart;
  const now = useNow();
  const [reason, setReason] = useState<Reason | null>(start ?? null);
  const [free, setFree] = useState(() => clock(Math.min(21 * 60, Math.ceil((now + 60) / 30) * 30)));
  const changes = useMemo(() => (reason ? backOnTrack(reason, today, now, data, dayStart, timeOrder(free, dayStart)) : []), [reason, today, now, data, dayStart, free]);
  const s = reason && changes.length ? summary(reason, changes) : null;
  const accept = () => {
    const undo = act.acceptPlan(changes, today);
    toast("Your plan is lighter now", { duration: 8000, action: { label: "Undo", onClick: undo } });
    onClose();
  };
  if (!reason) {
    return (
      <div className="appear">
        <div className="poster relative min-h-36 overflow-hidden rounded-3xl bg-lime p-4"><div className="w-[52%]"><p className="text-xl leading-tight font-bold tracking-[-0.035em]">What happened?</p><p className="mt-1.5 text-sm text-pretty">You’ll see a new plan first. Nothing changes until you accept it.</p></div><RunArt className="absolute right-1 bottom-2 h-31" /></div>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          {REASONS.map((r) => (
            <button key={r.value} type="button" onClick={() => setReason(r.value)} className="flex flex-col items-start rounded-2xl bg-card p-3.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-[color-mix(in_oklch,var(--card),var(--foreground)_6%)]">
              <span className="flex size-9 items-center justify-center rounded-full bg-blue text-ink"><r.icon className="size-4.5" aria-hidden /></span>
              <span className="mt-2.5 leading-tight font-bold tracking-[-0.02em]">{r.label}</span><span className="mt-1 text-[0.8125rem] leading-snug text-pretty text-muted-foreground">{r.text}</span>
            </button>
          ))}
        </div>
        <Button variant="ghost" size="lg" className="mt-2 w-full text-sm" onClick={() => setReason("tidy")}>Nothing went wrong, just tidy my day</Button>
      </div>
    );
  }
  return (
    <div className="appear">
      {reason === "changed" ? <div className="mb-4"><TimeField value={free} onChange={(t) => t && setFree(t)} label="When are you free again?" plain /></div> : null}
      <div aria-live="polite" className="poster relative min-h-34 overflow-hidden rounded-3xl bg-lime p-4"><div className="w-[56%]"><p className="text-lg leading-tight font-bold tracking-[-0.03em]">{s?.title ?? "Nothing needs to change."}</p><p className="mt-1.5 text-sm text-pretty">{s?.text ?? (reason === "missed" ? "No open tasks from the last week. Today is a fresh start." : "Nothing on today’s list needs moving.")}</p></div><StretchArt className="absolute right-0 bottom-2 h-29" /></div>
      {changes.length ? (
        <section aria-labelledby="changes" className="mt-2.5 rounded-3xl bg-card p-4">
          <h3 id="changes" className="text-xs font-bold tracking-[0.05em] text-muted-foreground uppercase">What changes</h3>
          <ul className="mt-1 divide-y">
            {changes.map((c) => <li key={c.key} className="py-2.5 leading-snug"><p className="font-bold tracking-[-0.02em] wrap-anywhere">{c.name}</p><p className="text-sm tabular">{c.from} <span aria-hidden>→</span><span className="sr-only">becomes</span> <b className="font-bold text-link">{c.to}</b></p><p className="text-[0.8125rem] text-muted-foreground">{c.why}</p></li>)}
          </ul>
        </section>
      ) : null}
      <div className="sticky -bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] -mx-5 -mb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] mt-3 flex gap-2 border-t bg-popover px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:-bottom-5 sm:-mb-5 sm:pb-5">
        <Button variant="secondary" size="lg" className="text-sm" onClick={() => setReason(null)}>Back</Button>
        {changes.length ? <Button size="lg" className="flex-1" onClick={accept}>Accept the new plan</Button> : <Button size="lg" className="flex-1" onClick={onClose}>Good</Button>}
      </div>
    </div>
  );
}
