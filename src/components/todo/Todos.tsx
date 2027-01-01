import { ChevronRight, Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import type { Todo } from "@shared/model";
import { field } from "@/components/day/Fields";
import { ItemRow } from "@/components/day/ItemRow";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useActions, useAppState } from "@/store/context";

const typing = { maxLength: 200, autoComplete: "off", "data-1p-ignore": true, "data-lpignore": "true", enterKeyHint: "done" } as const;

/** Newest first. One ticked here keeps its place until the screen is left, so a slip is easy to take back. */
export function useTodos() {
  const { data } = useAppState();
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());
  return useMemo(() => {
    const all = [...data.todos.values()].filter((t) => !t.deleted).sort((a, b) => b.order - a.order || a.key.localeCompare(b.key));
    return {
      open: all.filter((t) => !t.done || kept.has(t.key)),
      done: all.filter((t) => t.done && !kept.has(t.key)).sort((a, b) => (b.stamps.done ?? 0) - (a.stamps.done ?? 0)),
      left: all.filter((t) => !t.done).length,
      keep: (key: string) => setKept((k) => new Set(k).add(key)),
    };
  }, [data.todos, kept]);
}

export function AddTodo() {
  const act = useActions();
  const [text, setText] = useState("");
  const submit = (e: FormEvent) => { e.preventDefault(); if (!text.trim()) return; act.addTodo(text); setText(""); };
  return (
    <form onSubmit={submit} className="flex gap-2">
      <input type="text" {...typing} value={text} onChange={(e) => setText(e.target.value)} aria-label="Add a to-do" placeholder="Add a to-do" className={field} />
      <Button type="submit" size="icon-lg" aria-label="Add to the list" disabled={!text.trim()}><Plus className="size-5" strokeWidth={2.4} /></Button>
    </form>
  );
}

export function TodoRows({ todos, label, onTick }: { todos: Todo[]; label: string; onTick?: (key: string) => void }) {
  const act = useActions();
  const [editing, setEditing] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  /** Back to the button the form was opened with, or a neighbour's when that one is gone. */
  const close = (key: string | undefined) => {
    setEditing(null);
    if (!key) return;
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(key)}"] button:last-of-type`)?.focus({ preventScroll: true }));
  };
  return (
    <ul ref={list} aria-label={label} className="grid gap-2">
      {todos.map((t, i) => editing === t.key ? <EditTodo key={t.key} todo={t} onClose={() => close(t.key)} onDeleted={() => close((todos[i + 1] ?? todos[i - 1])?.key)} /> : (
        <ItemRow key={t.key} id={t.key} name={t.title} fill="bg-field" state={t.done ? "done" : "none"}
          onToggle={() => { if (!t.done) onTick?.(t.key); act.editTodo(t, { done: !t.done }); }} onEdit={() => setEditing(t.key)} />
      ))}
    </ul>
  );
}

function EditTodo({ todo, onClose, onDeleted }: { todo: Todo; onClose: () => void; onDeleted: () => void }) {
  const act = useActions();
  const input = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(todo.title);
  // opened by a tap on this very row, so the keyboard is expected on a phone too
  useEffect(() => { const el = input.current; el?.focus(); el?.setSelectionRange(el.value.length, el.value.length); }, []);
  const save = (e: FormEvent) => {
    e.preventDefault();
    const title = text.trim();
    if (!title) return;
    if (title !== todo.title) act.editTodo(todo, { title });
    onClose();
  };
  const remove = () => { const undo = act.deleteTodos([todo]); toast("Deleted", { duration: 6000, action: { label: "Undo", onClick: undo } }); onDeleted(); };
  return (
    <li className="on-card rounded-2xl bg-card p-3">
      <form onSubmit={save} onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
        {/* grows with the words, so a long one is all in view; Enter saves, as in a one-line field */}
        <textarea ref={input} rows={1} {...typing} value={text} onChange={(e) => setText(e.target.value.replace(/\n/g, " "))} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} aria-label="Edit to-do" className={cn(field, "block h-auto min-h-11 resize-none py-2.5 leading-snug [field-sizing:content]")} />
        <div className="mt-2 flex gap-2">
          <Button type="button" variant="destructive" size="lg" className="mr-auto text-sm" onClick={remove}>Delete</Button>
          <Button type="button" variant="secondary" size="lg" className="text-sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="lg" className="text-sm" disabled={!text.trim()}>Save</Button>
        </div>
      </form>
    </li>
  );
}

const SHOWN = 4;
/** The list on Today: the newest few, with the rest a tap away. */
export function TodoCard() {
  const { open, done, left, keep } = useTodos();
  // what is ticked here stays in view without taking the place of what is still to do
  const shown = open.slice(0, SHOWN + open.filter((t) => t.done).length);
  return (
    <section aria-labelledby="todos" className="min-w-0">
      <div className="mb-1 flex min-h-11 items-center justify-between gap-3">
        <h2 id="todos" className="text-xl font-bold tracking-[-0.035em]">To-do list</h2>
        {open.length || done.length ? <Link to="/todos" className="inline-flex min-h-11 items-center gap-0.5 rounded-lg text-sm font-semibold text-link tabular outline-none focus-visible:underline">{left > shown.length ? `See all ${left}` : "Open the list"}<ChevronRight className="size-4" aria-hidden /></Link> : null}
      </div>
      <AddTodo />
      {shown.length ? <div className="mt-2"><TodoRows todos={shown} label="To-do list" onTick={keep} /></div>
        : <p className="mt-2 text-sm text-pretty text-muted-foreground">{done.length ? "All done." : "For things with no date. They stay here until you tick them off."}</p>}
    </section>
  );
}

export function DoneTodos({ todos }: { todos: Todo[] }) {
  const act = useActions();
  const clear = () => { const undo = act.deleteTodos(todos); toast(`Cleared ${todos.length} done`, { duration: 6000, action: { label: "Undo", onClick: undo } }); };
  return (
    <section aria-labelledby="done" className="mt-8">
      <div className="mb-1 flex min-h-11 items-center justify-between gap-3">
        <h2 id="done" className="font-bold tracking-[-0.02em] tabular">Done · {todos.length}</h2>
        <Button variant="ghost" size="lg" className="-mr-2 text-sm" onClick={clear}>Clear done</Button>
      </div>
      <TodoRows todos={todos} label="Done" />
    </section>
  );
}
