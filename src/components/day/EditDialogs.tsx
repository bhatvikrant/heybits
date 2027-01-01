import { useState, type FormEvent } from "react";
import type { Habit } from "@shared/model";
import { scheduleOn } from "@shared/rules";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { HABIT_ICONS } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { EVERY_DAY } from "@/store/actions";
import { useActions } from "@/store/context";
import { DEFAULT_TIMES, DayPicker, TIMES_HINT, TimesPicker } from "./DayPicker";
import { AreaField, CueField, GoalField, LengthField, RitualField, TimeField, field } from "./Fields";

export function EditHabit({ habit, today, onClose }: { habit: Habit | null; today: string; onClose: () => void }) {
  return (
    <Dialog open={!!habit} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title="Edit habit">{habit ? <HabitForm key={habit.key} habit={habit} today={today} onClose={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}
function HabitForm({ habit, today, onClose }: { habit: Habit; today: string; onClose: () => void }) {
  const act = useActions();
  const [name, setName] = useState(habit.name);
  const [icon, setIcon] = useState(habit.icon);
  const [days, setDays] = useState(() => scheduleOn(habit, today)?.days ?? EVERY_DAY);
  const [weekly, setWeekly] = useState(() => !!scheduleOn(habit, today)?.times);
  const [times, setTimes] = useState(() => scheduleOn(habit, today)?.times ?? DEFAULT_TIMES);
  const ready = !!name.trim() && (weekly || days.length > 0);
  const [cue, setCue] = useState(habit.cue ?? "");
  const [time, setTime] = useState(habit.time ?? "");
  const [area, setArea] = useState(habit.area ?? null);
  const [mins, setMins] = useState(habit.mins ?? null);
  const [goal, setGoal] = useState(habit.goal ?? null);
  const [ritual, setRitual] = useState(habit.ritual ?? null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    act.editHabit(habit, { name, icon, days, times: weekly ? times : null, cue, time, area, mins, goal, ritual }, today);
    onClose();
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <label className="block text-sm font-medium">Name<input type="text" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} autoComplete="off" className={cn(field, "mt-1.5 font-normal")} /></label>
      <CueField value={cue} onChange={setCue} />
      <div>
        <div id="often" className="mb-1.5 text-sm font-medium">How often</div>
        <div role="group" aria-labelledby="often" className="mb-1.5 grid grid-cols-2 gap-1.5">
          {[{ is: false, label: "Set days" }, { is: true, label: "Times a week" }].map((c) => (
            <button key={c.label} type="button" aria-pressed={weekly === c.is} onClick={() => setWeekly(c.is)}
              className={cn("h-11 rounded-pill text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50", weekly === c.is ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>{c.label}</button>
          ))}
        </div>
        {weekly ? <TimesPicker value={times} onChange={setTimes} /> : <DayPicker value={days} onChange={setDays} />}
        <p className="mt-1.5 text-sm text-pretty text-muted-foreground">{weekly ? `${TIMES_HINT} Earlier weeks stay as they were.` : days.length ? "New days count from today. Earlier days stay as they were." : "Pick at least one day."}</p>
      </div>
      <TimeField value={time} onChange={setTime} />
      <LengthField value={mins} onChange={setMins} />
      <RitualField value={ritual} onChange={setRitual} hint="Optional. Puts it in your list of rituals." />
      <GoalField value={goal} onChange={setGoal} />
      <AreaField value={area} onChange={setArea} hint="Optional. The month review adds up each area, past days too." />
      <div>
        <div className="mb-1.5 text-sm font-medium">Icon</div>
        <div role="group" aria-label="Icon" className="grid grid-cols-6 gap-1 sm:grid-cols-8">
          {Object.entries(HABIT_ICONS).map(([key, { icon: Icon, label }]) => (
            <button key={key} type="button" aria-label={label} aria-pressed={icon === key} onClick={() => setIcon(key)}
              className={cn("flex h-11 items-center justify-center rounded-pill outline-none focus-visible:ring-3 focus-visible:ring-ring/50", icon === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary")}>
              <Icon className="size-5" aria-hidden />
            </button>
          ))}
        </div>
      </div>
      <DialogFooter><Button type="submit" size="lg" className="w-full" disabled={!ready}>Save</Button></DialogFooter>
    </form>
  );
}
