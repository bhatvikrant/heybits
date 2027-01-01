import { ArrowRight, Lock, Moon } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { WEEKDAYS } from "@shared/dates";
import { KINDS, type Commitment, type Kind } from "@shared/model";
import { balance, balanceNote } from "@shared/schedule";
import { DayPicker } from "@/components/day/DayPicker";
import { TimeField, field } from "@/components/day/Fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { KIND_LABEL } from "@/lib/colours";
import { cn } from "@/lib/utils";
import { useActions, useAppState, useSettings } from "@/store/context";

const link = "relative text-sm font-semibold text-link outline-none after:absolute after:-inset-3 focus-visible:underline";

export function WhereItGoes({ from, label }: { from: string; label: string }) {
  const { data } = useAppState();
  const dayStart = useSettings()?.dayStart;
  const b = useMemo(() => balance(from, data, dayStart), [from, data, dayStart]);
  const parts = [["Sleep", b.sleep, "bg-navy dark:bg-[#6f7ef0]"], ["Work", b.work, "bg-foreground"], ["Study", b.study, "bg-blue"], ["Goals", b.goals, "bg-lime"], ["Tasks", b.tasks, "bg-peach"], ["Free", b.free, "bg-free"]] as const;
  return (
    <section aria-labelledby="where" className="rounded-3xl bg-card p-4">
      <h2 id="where" className="text-lg font-bold tracking-[-0.03em]">Where your week goes</h2>
      <p className="text-sm text-muted-foreground">{label}</p>
      <div aria-hidden="true" className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full">{parts.map(([n, h, c]) => (h ? <span key={n} className={cn("min-w-1", c)} style={{ flexGrow: h, flexBasis: 0 }} /> : null))}</div>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">{parts.map(([n, h, c]) => <div key={n} className="flex items-center gap-2"><span aria-hidden className={cn("size-2.5 shrink-0 rounded-[3px]", c)} /><dt className="flex-1 text-muted-foreground">{n}</dt><dd className="font-bold tabular">{h.toLocaleString("en-GB")} h</dd></div>)}</dl>
      <p className="mt-3 text-sm font-medium text-pretty">{balanceNote(b)}</p>
    </section>
  );
}

export function Commitments({ onEdit }: { onEdit: (c: Commitment | "new") => void }) {
  const { data } = useAppState();
  const all = [...data.commitments.values()].filter((c) => !c.deleted).sort((a, b) => a.start.localeCompare(b.start));
  return (
    <section aria-labelledby="fixed" className="on-card rounded-3xl bg-card p-4">
      <div className="flex min-h-11 items-center justify-between gap-3"><h2 id="fixed" className="text-lg font-bold tracking-[-0.03em]">Fixed commitments</h2><button type="button" onClick={() => onEdit("new")} className={link}>+ Add</button></div>
      {all.length ? (
        <ul className="mt-1 grid gap-2">
          {all.map((c) => (
            <li key={c.key}><button type="button" onClick={() => onEdit(c)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-secondary px-3.5 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              {c.kind === "sleep" ? <Moon className="size-4.5 shrink-0" aria-hidden /> : <Lock className="size-4.5 shrink-0" aria-hidden />}
              <span className="min-w-0 flex-1 leading-snug"><span className="block font-bold tracking-[-0.015em] wrap-anywhere">{c.title}</span><span className="block text-[0.8125rem] text-muted-foreground">{c.days.length === 7 ? "Every day" : c.days.join() === "0,1,2,3,4" ? "Weekdays" : c.days.map((d) => WEEKDAYS[d]).join(", ")}</span></span>
              <span className="shrink-0 text-sm font-semibold tabular">{c.start}–{c.end}</span>
            </button></li>
          ))}
        </ul>
      ) : <p className="text-sm text-pretty text-muted-foreground">Work, classes, sleep: hours that are taken every week. The plan fits everything else around them.</p>}
    </section>
  );
}
export function CommitmentSheet({ editing, onClose }: { editing: Commitment | "new" | null; onClose: () => void }) {
  return (
    <Dialog open={!!editing} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={editing === "new" ? "Add a commitment" : "Edit commitment"}>{editing ? <CommitmentForm of={editing === "new" ? null : editing} onClose={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}
const USUAL: Record<Kind, { days: number[]; start: string; end: string }> = {
  work: { days: [0, 1, 2, 3, 4], start: "09:00", end: "17:00" }, study: { days: [1, 3], start: "10:00", end: "14:00" }, sleep: { days: [0, 1, 2, 3, 4, 5, 6], start: "23:00", end: "07:00" }, other: { days: [], start: "18:00", end: "19:00" },
};
function CommitmentForm({ of, onClose }: { of: Commitment | null; onClose: () => void }) {
  const act = useActions();
  const [kind, setKind] = useState<Kind>(of?.kind ?? "work");
  const [title, setTitle] = useState(of?.title ?? "");
  const [days, setDays] = useState(of?.days ?? USUAL.work.days);
  const [start, setStart] = useState(of?.start ?? USUAL.work.start);
  const [end, setEnd] = useState(of?.end ?? USUAL.work.end);
  const ready = days.length > 0 && start !== end && (kind !== "other" || !!title.trim());
  const pick = (k: Kind) => { setKind(k); if (!of) { setDays(USUAL[k].days); setStart(USUAL[k].start); setEnd(USUAL[k].end); } };
  const submit = (e: FormEvent) => { e.preventDefault(); if (!ready) return; act.saveCommitment(of, { title: title.trim() || KIND_LABEL[kind], days, start, end, kind }); onClose(); };
  return (
    <form onSubmit={submit} className="space-y-5">
      <div role="group" aria-label="What it is" className="grid grid-cols-4 gap-1.5">{KINDS.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => pick(k)} className={cn("h-11 rounded-pill text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50", kind === k ? "bg-primary text-primary-foreground" : "bg-secondary")}>{KIND_LABEL[k]}</button>)}</div>
      <label className="block text-sm font-medium">Name<input type="text" value={title} maxLength={60} placeholder={kind === "other" ? "Football practice" : KIND_LABEL[kind]} onChange={(e) => setTitle(e.target.value)} autoComplete="off" className={cn(field, "mt-1.5 font-normal")} /></label>
      <DayPicker value={days} onChange={setDays} />
      <div className="flex gap-2"><div className="flex-1"><TimeField label="From" plain value={start} onChange={(v) => v && setStart(v)} /></div><div className="flex-1"><TimeField label="Until" plain value={end} onChange={(v) => v && setEnd(v)} /></div></div>
      {end < start ? <p className="text-sm text-muted-foreground">It ends the next morning.</p> : null}
      <DialogFooter><div className="flex gap-2">{of ? <Button type="button" variant="destructive" size="lg" onClick={() => { const undo = act.deleteCommitment(of); toast("Deleted", { duration: 6000, action: { label: "Undo", onClick: undo } }); onClose(); }}>Delete</Button> : null}<Button type="submit" size="lg" className="flex-1" disabled={!ready}>{of ? "Save" : "Add"}</Button></div></DialogFooter>
    </form>
  );
}

export function StudioRow() {
  return (
    <Link to="/plan/studio" className="flex min-h-17 items-center gap-3 rounded-3xl bg-card px-4 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <span aria-hidden="true" className="grid size-11 shrink-0 grid-cols-3 gap-0.5 rounded-xl bg-[linear-gradient(160deg,#fbe9f3,#dcd8ff)] p-1.5"><i className="rounded-sm bg-lime" /><i className="mt-2 rounded-sm bg-blue" /><i className="rounded-sm bg-peach" /><i className="rounded-sm bg-teal" /><i className="rounded-sm bg-white" /><i className="mb-1 rounded-sm bg-yellow" /></span>
      <span className="min-w-0 flex-1 leading-snug"><span className="block font-bold tracking-[-0.02em]">Timetable studio</span><span className="block text-sm text-muted-foreground">Make it yours, then save it as a picture</span></span>
      <ArrowRight className="size-5 shrink-0" aria-hidden />
    </Link>
  );
}
