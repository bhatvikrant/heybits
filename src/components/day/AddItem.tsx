import { Inbox, Plus } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { parseQuick, span } from "@shared/schedule";
import { Button } from "@/components/ui/button";
import type { AddTo } from "@/lib/add";
import { cn } from "@/lib/utils";
import { EVERY_DAY, WORKDAYS } from "@/store/actions";
import { useActions } from "@/store/context";
import { DEFAULT_TIMES, DayPicker, TIMES_HINT, TimesPicker } from "./DayPicker";
import { CueField, DayField, GoalField, LengthField, TimeField, field } from "./Fields";
import { dayWord } from "./TaskSheet";

type When = "once" | "every" | "weekdays" | "pick" | "times";
const CHOICES: { value: When; label: string }[] = [
  { value: "once", label: "Just once" }, { value: "every", label: "Every day" }, { value: "weekdays", label: "Weekdays" }, { value: "pick", label: "Pick days" }, { value: "times", label: "Times a week" },
];
const same = { autoComplete: "off", "data-1p-ignore": true, "data-lpignore": "true", enterKeyHint: "done" } as const;

/** Filling in a day gone by: a name is all it takes. */
export function AddItem({ date }: { date: string }) {
  const act = useActions();
  const [text, setText] = useState("");
  const submit = (e: FormEvent) => { e.preventDefault(); if (!text.trim()) return; act.addTask(text, date); setText(""); };
  return (
    <form onSubmit={submit} className="relative mt-2 flex gap-2">
      <input type="text" value={text} onChange={(e) => setText(e.target.value)} maxLength={200} {...same} aria-label="Add something" placeholder="Something from that day" className={field} />
      <Button type="submit" size="icon-lg" aria-label="Add" disabled={!text.trim()}><Plus className="size-5" /></Button>
    </form>
  );
}

/** One form for both kinds: something for a day, or a habit that comes back. A day, a time and a length can be typed with the name. */
export function AddForm({ to, today, onClose }: { to: AddTo; today: string; onClose: () => void }) {
  const act = useActions();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [when, setWhen] = useState<When>("once");
  const [days, setDays] = useState<number[]>([]);
  const [times, setTimes] = useState(DEFAULT_TIMES);
  const [cue, setCue] = useState("");
  const [date, setDate] = useState(to.date ?? today);
  const [time, setTime] = useState(to.time ?? "");
  const [mins, setMins] = useState<number | null>(null);
  const [goal, setGoal] = useState(to.goal ?? null);
  const once = when === "once";
  // typed words win over the fields, which are shown as they will be saved
  const q = once ? parseQuick(text, today) : { title: text.trim() };
  const said = { date: q.date ?? date, time: q.time ?? time, mins: q.mins ?? mins };
  const ready = !!q.title && (when !== "pick" || days.length > 0);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    const more = { ...(said.mins ? { mins: said.mins } : {}), ...(goal ? { goal } : {}) };
    if (once) act.addTask(q.title, said.date, said.time, more);
    else act.addHabits([{ name: q.title.slice(0, 80), cue, time, ...more }], today, when === "every" ? EVERY_DAY : when === "weekdays" ? WORKDAYS : days, when === "times" ? times : undefined);
    if (once && said.date !== today) toast(`${q.title} is on for ${dayWord(said.date, today)}${said.time ? ` at ${said.time}` : ""}`);
    onClose();
  };
  const read = [q.date ? dayWord(q.date, today) : null, q.time, q.mins ? span(q.mins) : null].filter(Boolean).join(", ");
  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <input ref={input} type="text" value={text} onChange={(e) => setText(e.target.value)} maxLength={once ? 200 : 80} {...same} aria-label="Add something" placeholder={once ? "Gym tomorrow at 7pm" : "Read ten pages"} className={cn(field, "h-13 text-base font-medium pointer-fine:text-base")} />
        <p aria-live="polite" className={cn("mt-1.5 text-sm", read ? "font-medium text-link" : "text-muted-foreground")}>{read ? `Understood: ${read}` : once ? "You can type the day and the time too." : "It comes back by itself."}</p>
      </div>
      <div role="group" aria-label="How often" className="flex flex-wrap gap-1.5">
        {CHOICES.map((c) => (
          <button key={c.value} type="button" aria-pressed={when === c.value} onClick={() => setWhen(c.value)}
            className={cn("h-11 rounded-pill px-3.5 text-sm font-semibold whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50", when === c.value ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>{c.label}</button>
        ))}
      </div>
      {when === "times" ? <div><TimesPicker value={times} onChange={setTimes} /><p className="mt-1.5 text-sm text-muted-foreground">{TIMES_HINT}</p></div> : null}
      {when === "pick" ? <DayPicker value={days} onChange={setDays} /> : null}
      {once ? <DayField value={said.date} onChange={setDate} today={today} /> : <CueField value={cue} onChange={setCue} />}
      <TimeField value={said.time} onChange={setTime} />
      <LengthField value={said.mins} onChange={setMins} />
      <GoalField value={goal} onChange={setGoal} />
      <div className="sticky -bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] -mx-5 -mb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] flex gap-2 border-t bg-popover px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:-bottom-5 sm:-mb-5 sm:pb-5">
        {once ? <Button type="button" variant="secondary" size="lg" className="text-sm" disabled={!text.trim()} onClick={() => { act.jot(text); toast("Kept in your inbox"); onClose(); }}><Inbox />Inbox</Button> : null}
        <Button type="submit" size="lg" className="flex-1" disabled={!ready}>Add</Button>
      </div>
    </form>
  );
}
