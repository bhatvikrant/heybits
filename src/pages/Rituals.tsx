import { Pencil, Plus } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { RITUALS, type Habit, type Ritual } from "@shared/model";
import { isScheduled, isStopped, scheduleOn, timesOn } from "@shared/rules";
import { DayPicker, daysText } from "@/components/day/DayPicker";
import { EditHabit } from "@/components/day/EditDialogs";
import { RITUAL_LABEL, TimeField, field } from "@/components/day/Fields";
import { Card, CardTitle, Page } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { when } from "@/lib/when";
import { EVERY_DAY } from "@/store/actions";
import { useActions, useAppState, useToday } from "@/store/context";

const IDEAS: Record<Ritual, string[]> = {
  morning: ["Glass of water", "Stretch", "Make the bed"],
  skin: ["Face massage", "Face mask", "Sunscreen"],
  hair: ["Hair wash", "Hair massage", "Hair mask"],
  body: ["Cut nails", "Body scrub", "Foot care"],
  food: ["Plan the week’s meals", "Shop for food", "Cook at home"],
  evening: ["Wash face", "Phone away", "Read in bed"],
};
type Adding = { ritual: Ritual; name: string };

/** Everything that comes back, by ritual, with its days. */
export default function RitualsPage() {
  const today = useToday();
  const { data } = useAppState();
  const [adding, setAdding] = useState<Adding | null>(null);
  const [editing, setEditing] = useState<Habit | null>(null);
  const all = useMemo(() => [...data.habits.values()].filter((h) => h.ritual && !isStopped(h, today)).sort((a, b) => a.order - b.order), [data.habits, today]);
  return (
    <Page title="Rituals" back={{ to: "/", label: "Back to Today" }} sub="What comes back, and when" wide>
      <div className="grid items-start gap-3 lg:grid-cols-2 lg:gap-4">
        {RITUALS.map((r) => <Group key={r} ritual={r} today={today} habits={all.filter((h) => h.ritual === r)} onAdd={(name) => setAdding({ ritual: r, name })} onEdit={setEditing} />)}
      </div>
      <Dialog open={!!adding} onOpenChange={(o) => !o && setAdding(null)}>
        <DialogContent title={adding ? `${RITUAL_LABEL[adding.ritual]} ritual` : ""}>{adding ? <RitualForm {...adding} today={today} onClose={() => setAdding(null)} /> : null}</DialogContent>
      </Dialog>
      <EditHabit habit={editing} today={today} onClose={() => setEditing(null)} />
    </Page>
  );
}

function Group({ ritual, habits, today, onAdd, onEdit }: { ritual: Ritual; habits: Habit[]; today: string; onAdd: (name: string) => void; onEdit: (h: Habit) => void }) {
  const act = useActions();
  const id = `ritual-${ritual}`;
  const has = new Set(habits.map((h) => h.name.toLowerCase()));
  const ideas = IDEAS[ritual].filter((i) => !has.has(i.toLowerCase()));
  const stop = (h: Habit) => { act.stopHabit(h, today); toast(`${h.name} stopped`, { duration: 6000, action: { label: "Undo", onClick: () => act.setSchedules(h, h.schedules) } }); };
  return (
    <Card aria-labelledby={id}>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <CardTitle id={id}>{RITUAL_LABEL[ritual]} ritual</CardTitle>
        <Button variant="ghost" size="lg" className="-mr-3 px-3 text-sm" aria-label={`Add to ${RITUAL_LABEL[ritual].toLowerCase()} ritual`} onClick={() => onAdd("")}><Plus aria-hidden />Add</Button>
      </div>
      {habits.length ? (
        <ul className="divide-y">
          {habits.map((h) => {
            const at = when(h.time, h.cue);
            return (
              <li key={h.key} className="flex items-center gap-1 py-2">
                <span className="min-w-0 flex-1 leading-snug">
                  <span className="block font-semibold wrap-anywhere">{h.name}</span>
                  <span className="block text-sm text-muted-foreground wrap-anywhere">{daysText(scheduleOn(h, today) ?? { days: [] })}{at ? ` · ${at}` : ""}{isScheduled(h, today) && !timesOn(h, today) ? <span className="font-semibold text-link"> · Today</span> : null}</span>
                </span>
                <Button variant="ghost" size="icon-lg" aria-label={`Edit ${h.name}`} onClick={() => onEdit(h)}><Pencil className="size-4.5" /></Button>
                <Button variant="ghost" size="lg" className="-mr-3 px-3 text-sm text-muted-foreground" aria-label={`Stop ${h.name}`} onClick={() => stop(h)}>Stop</Button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {ideas.length ? (
        <ul aria-label="Ideas" className={cn("flex flex-wrap gap-2", habits.length ? "mt-2" : "mt-1")}>
          {ideas.map((i) => <li key={i}><button type="button" onClick={() => onAdd(i)} className="flex min-h-11 items-center gap-1.5 rounded-pill border border-input px-3.5 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary"><Plus className="size-4 shrink-0" aria-hidden />{i}</button></li>)}
        </ul>
      ) : null}
    </Card>
  );
}

function RitualForm({ ritual, name: start, today, onClose }: Adding & { today: string; onClose: () => void }) {
  const act = useActions();
  const [name, setName] = useState(start);
  // the two that frame a day are for every day until said otherwise
  const [days, setDays] = useState<number[]>(ritual === "morning" || ritual === "evening" ? EVERY_DAY : []);
  const [time, setTime] = useState("");
  const ready = !!name.trim() && days.length > 0;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    act.addHabits([{ name, time, ritual }], today, days);
    onClose();
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <label className="block text-sm font-medium">Name<input type="text" value={name} maxLength={80} placeholder={IDEAS[ritual][0]} onChange={(e) => setName(e.target.value)} autoComplete="off" data-1p-ignore data-lpignore="true" className={cn(field, "mt-1.5 font-normal")} /></label>
      <div>
        <div className="mb-1.5 text-sm font-medium">Which days</div>
        <DayPicker value={days} onChange={setDays} />
        <p className="mt-1.5 text-sm text-muted-foreground">{days.length ? `${daysText({ days })}. It will be on Today’s plan then.` : "Pick at least one day."}</p>
      </div>
      <TimeField value={time} onChange={setTime} />
      <DialogFooter><Button type="submit" size="lg" className="w-full" disabled={!ready}>Add</Button></DialogFooter>
    </form>
  );
}
