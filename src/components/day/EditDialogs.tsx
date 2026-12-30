import { useState, type FormEvent } from "react";
import type { Habit, Task } from "@shared/model";
import { scheduleOn } from "@shared/rules";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { HABIT_ICONS } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { EVERY_DAY } from "@/store/actions";
import { useActions } from "@/store/context";
import { DayPicker } from "./DayPicker";

const field = "h-11 w-full rounded-lg border border-input bg-transparent px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 pointer-fine:text-sm";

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
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !days.length) return;
    act.editHabit(habit, { name, icon, days }, today);
    onClose();
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <label className="block text-sm font-medium">Name<input type="text" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} autoComplete="off" className={cn(field, "mt-1.5 font-normal")} /></label>
      <div>
        <div className="mb-1.5 text-sm font-medium">Days</div>
        <DayPicker value={days} onChange={setDays} />
        <p className="mt-1.5 text-sm text-muted-foreground">{days.length ? "New days count from today. Earlier days stay as they were." : "Pick at least one day."}</p>
      </div>
      <div>
        <div className="mb-1.5 text-sm font-medium">Icon</div>
        <div role="group" aria-label="Icon" className="grid grid-cols-6 gap-1 sm:grid-cols-8">
          {Object.entries(HABIT_ICONS).map(([key, { icon: Icon, label }]) => (
            <button key={key} type="button" aria-label={label} aria-pressed={icon === key} onClick={() => setIcon(key)}
              className={cn("flex h-11 items-center justify-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50", icon === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary")}>
              <Icon className="size-5" aria-hidden />
            </button>
          ))}
        </div>
      </div>
      <DialogFooter><Button type="submit" size="lg" className="w-full" disabled={!name.trim() || !days.length}>Save</Button></DialogFooter>
    </form>
  );
}

export function EditTask({ task, onClose }: { task: Task | null; onClose: () => void }) {
  return (
    <Dialog open={!!task} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title="Rename">{task ? <TaskForm key={task.key} task={task} onClose={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}
function TaskForm({ task, onClose }: { task: Task; onClose: () => void }) {
  const act = useActions();
  const [title, setTitle] = useState(task.title);
  const submit = (e: FormEvent) => { e.preventDefault(); if (!title.trim()) return; act.editTask(task, { title: title.trim() }); onClose(); };
  return (
    <form onSubmit={submit} className="space-y-4">
      <input type="text" aria-label="Name" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} autoComplete="off" className={field} />
      <Button type="submit" size="lg" className="w-full" disabled={!title.trim()}>Save</Button>
    </form>
  );
}
