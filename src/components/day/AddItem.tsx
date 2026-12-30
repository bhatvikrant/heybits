import { Plus } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EVERY_DAY, WORKDAYS } from "@/store/actions";
import { useActions } from "@/store/context";
import { DEFAULT_TIMES, DayPicker, TIMES_HINT, TimesPicker } from "./DayPicker";
import { CueField } from "./Fields";

type When = "once" | "every" | "weekdays" | "pick" | "times";
const CHOICES: { value: When; label: string }[] = [
  { value: "once", label: "Just today" }, { value: "every", label: "Every day" }, { value: "weekdays", label: "Weekdays" }, { value: "pick", label: "Pick days" }, { value: "times", label: "Times a week" },
];

/** One field for both kinds: something for today, or a habit that comes back. How often is asked once there is something to ask about. */
export function AddItem({ date, isToday }: { date: string; isToday: boolean }) {
  const act = useActions();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [when, setWhen] = useState<When>("once");
  const [days, setDays] = useState<number[]>([]);
  const [times, setTimes] = useState(DEFAULT_TIMES);
  const [cue, setCue] = useState("");
  const ready = !!text.trim() && (when !== "pick" || days.length > 0);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    if (!isToday || when === "once") act.addTask(text, date);
    else act.addHabits([{ name: text, cue }], date, when === "every" ? EVERY_DAY : when === "weekdays" ? WORKDAYS : days, when === "times" ? times : undefined);
    setText("");
    setWhen("once");
    setDays([]);
    setTimes(DEFAULT_TIMES);
    setCue("");
    input.current?.focus();
  };

  return (
    <form onSubmit={submit} className="mt-2">
      <div className="relative">
        <Plus className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input ref={input} type="text" value={text} onChange={(e) => setText(e.target.value)} maxLength={when === "once" ? 200 : 80} autoComplete="off" data-1p-ignore data-lpignore="true" enterKeyHint="done"
          aria-label="Add something" placeholder={isToday ? "Add something" : "Add something from that day"}
          className="h-11 w-full rounded-lg border border-input bg-transparent pr-3 pl-10 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 pointer-fine:text-sm" />
      </div>
      {text.trim() ? (
        <div className="appear mt-2 space-y-2">
          {isToday ? (
            <div role="group" aria-label="How often" className="grid grid-cols-6 gap-1.5">
              {CHOICES.map((c, i) => (
                <button key={c.value} type="button" aria-pressed={when === c.value} onClick={() => setWhen(c.value)}
                  className={cn("h-11 rounded-lg px-1 text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50", i < 3 ? "col-span-2" : "col-span-3", when === c.value ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>
                  {c.label}
                </button>
              ))}
            </div>
          ) : null}
          {isToday && when === "times" ? <div><TimesPicker value={times} onChange={setTimes} /><p className="mt-1.5 text-sm text-muted-foreground">{TIMES_HINT}</p></div> : null}
          {isToday && when === "pick" ? <DayPicker value={days} onChange={setDays} /> : null}
          {isToday && when !== "once" ? <div className="py-1"><CueField value={cue} onChange={setCue} /></div> : null}
          <Button type="submit" size="lg" className="w-full" disabled={!ready}>Add</Button>
        </div>
      ) : null}
    </form>
  );
}
