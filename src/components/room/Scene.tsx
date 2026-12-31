import { ArrowRight, Heart, Pencil, Sparkle } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { purse } from "@shared/room";
import { field } from "@/components/day/Fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useActions, useAppState, useSettings } from "@/store/context";

export const PET = "Bit";

/** A picture of the desk or the room, with the way to the other one, the points and the name over it. */
export function Scene({ to, label, className, children }: { to: string; label: string; className?: string; children: ReactNode }) {
  const { data } = useAppState();
  const settings = useSettings();
  const [naming, setNaming] = useState(false);
  const p = purse(data, settings);
  const pet = settings?.pet ?? PET;
  return (
    <section aria-label={`${pet}, level ${p.level}`} className={cn("poster relative overflow-hidden rounded-3xl", className)}>
      {children}
      <div className="relative flex items-start justify-between gap-2 p-3">
        <Link to={to} className="relative inline-flex h-8 items-center gap-1 rounded-pill border-[1.5px] border-ink bg-lime px-3 text-sm font-bold outline-none after:absolute after:-inset-2 focus-visible:ring-3 focus-visible:ring-ring/60">{label}<ArrowRight className="size-3.5" aria-hidden /></Link>
        <p className="inline-flex h-8 items-center gap-1 rounded-pill border-[1.5px] border-ink bg-cream px-3 text-sm font-bold tabular"><Sparkle className="size-3.5 fill-lime" aria-hidden />{p.left.toLocaleString("en-GB")} pts</p>
      </div>
      <div className="relative -mt-1 px-4">
        <p className="flex items-center gap-1.5 text-xl font-bold tracking-[-0.04em]"><span className="max-w-40 truncate">{pet}</span><button type="button" aria-label={`Rename ${pet}`} onClick={() => setNaming(true)} className="relative flex size-7 items-center justify-center rounded-full bg-cream outline-none after:absolute after:-inset-2 focus-visible:ring-3 focus-visible:ring-ring/60"><Pencil className="size-3.5" aria-hidden /></button></p>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs font-bold tabular"><Heart className="size-3.5 fill-peach" aria-hidden />Lv.{p.level}<span aria-hidden className="ml-1 block h-1.5 w-22 overflow-hidden rounded-full bg-white/60"><span className="bar-fill block h-full rounded-full bg-ink" style={{ transform: `translateX(${p.into * 100 - 100}%)` }} /></span></p>
      </div>
      <Dialog open={naming} onOpenChange={setNaming}><DialogContent title="What’s the name?">{naming ? <NameForm name={pet} onClose={() => setNaming(false)} /> : null}</DialogContent></Dialog>
    </section>
  );
}
function NameForm({ name: was, onClose }: { name: string; onClose: () => void }) {
  const act = useActions();
  const [name, setName] = useState(was);
  const submit = (e: FormEvent) => { e.preventDefault(); act.setSettings({ pet: name.trim() && name.trim() !== PET ? name.trim() : null }); onClose(); };
  return <form onSubmit={submit} className="space-y-5"><input type="text" value={name} maxLength={20} aria-label="Name" onChange={(e) => setName(e.target.value)} autoComplete="off" className={field} /><DialogFooter><Button type="submit" size="lg" className="w-full">Save</Button></DialogFooter></form>;
}
