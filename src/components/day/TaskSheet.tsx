import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { addDays, dayMonth, dayName } from "@shared/dates";
import type { Task } from "@shared/model";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { useActions } from "@/store/context";
import { DayField, GoalField, LengthField, TimeField, field } from "./Fields";

/** A task to change, or a day to add one to. */
export type TaskTarget = { task: Task } | { date: string; time?: string };
/** "tomorrow", "Friday", "14 January". */
export const dayWord = (date: string, today: string) =>
  date === today ? "today" : date === addDays(today, 1) ? "tomorrow" : date < addDays(today, 7) && date > today ? dayName(date) : dayMonth(date);

export function TaskSheet({ target, today, onClose }: { target: TaskTarget | null; today: string; onClose: () => void }) {
  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={target && "task" in target ? "Edit task" : "Add a task"}>{target ? <Form target={target} today={today} onClose={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}

function Form({ target, today, onClose }: { target: TaskTarget; today: string; onClose: () => void }) {
  const act = useActions();
  const task = "task" in target ? target.task : null;
  const [title, setTitle] = useState(task?.title ?? "");
  const [date, setDate] = useState("date" in target ? target.date : target.task.date);
  const [time, setTime] = useState(task?.time ?? ("time" in target ? target.time : undefined) ?? "");
  const [mins, setMins] = useState(task?.mins ?? null);
  const [goal, setGoal] = useState(task?.goal ?? null);
  // what a past day held is history: only its name can be put right
  const open = !task || (task.date >= today && !task.done && !task.movedTo);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = title.trim();
    if (!name) return;
    if (!task) act.addTask(name, date, time, { ...(mins ? { mins } : {}), ...(goal ? { goal } : {}) });
    else {
      const change = { title: name, time: time || null, mins, goal };
      if (name !== task.title || time !== (task.time ?? "") || mins !== (task.mins ?? null) || goal !== (task.goal ?? null)) act.editTask(task, change);
      if (date !== task.date) {
        const undo = act.placeTask({ ...task, title: name, time: time || undefined, mins: mins ?? undefined, goal: goal ?? undefined }, date, today);
        toast(`Moved to ${dayWord(date, today)}`, { duration: 6000, action: { label: "Undo", onClick: undo } });
      }
    }
    onClose();
  };
  const remove = () => {
    if (!task) return;
    act.editTask(task, { deleted: true });
    toast("Deleted", { duration: 6000, action: { label: "Undo", onClick: () => act.editTask(task, { deleted: null }) } });
    onClose();
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <label className="block text-sm font-medium">Name<input type="text" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} autoComplete="off" data-1p-ignore data-lpignore="true" enterKeyHint="done" className={`${field} mt-1.5 font-normal`} /></label>
      {open ? <><DayField value={date} onChange={setDate} today={today} /><TimeField value={time} onChange={setTime} /></> : null}
      <LengthField value={mins} onChange={setMins} />
      <GoalField value={goal} onChange={setGoal} />
      <DialogFooter>
        <div className="flex gap-2">
          {task ? <Button type="button" variant="destructive" size="lg" onClick={remove}>Delete</Button> : null}
          <Button type="submit" size="lg" className="flex-1" disabled={!title.trim()}>{task ? "Save" : "Add"}</Button>
        </div>
      </DialogFooter>
    </form>
  );
}
