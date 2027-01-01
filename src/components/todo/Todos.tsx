import { Check, ChevronRight, Plus, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import type { Todo } from "@shared/model";
import { field } from "@/components/day/Fields";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useActions, useAppState } from "@/store/context";

const typing = { maxLength: 200, autoComplete: "off", "data-1p-ignore": true, "data-lpignore": "true", enterKeyHint: "done" } as const;

const isSettled = (t: Todo) => t.done || !!t.missed;
/** Newest first. One ticked or crossed off here keeps its place until the screen is left, so a slip is easy to take back. */
export function useTodos() {
  const { data } = useAppState();
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());
  return useMemo(() => {
    const all = [...data.todos.values()].filter((t) => !t.deleted).sort((a, b) => b.order - a.order || a.key.localeCompare(b.key));
    return {
      open: all.filter((t) => !isSettled(t) || kept.has(t.key)),
      done: all.filter((t) => t.done && !kept.has(t.key)).sort((a, b) => (b.stamps.done ?? 0) - (a.stamps.done ?? 0)),
      missed: all.filter((t) => t.missed && !t.done && !kept.has(t.key)).sort((a, b) => (b.stamps.missed ?? 0) - (a.stamps.missed ?? 0)),
      left: all.filter((t) => !isSettled(t)).length,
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
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(key)}"] [data-edit]`)?.focus({ preventScroll: true }));
  };
  return (
    <ul ref={list} aria-label={label} className="grid gap-2">
      {todos.map((t, i) => editing === t.key ? <EditTodo key={t.key} todo={t} onClose={() => close(t.key)} onDeleted={() => close((todos[i + 1] ?? todos[i - 1])?.key)} /> : (
        <TodoRow key={t.key} todo={t} onEdit={() => setEditing(t.key)} onSettle={(as) => { if (as !== "open") onTick?.(t.key); act.settleTodo(t, as); }} />
      ))}
    </ul>
  );
}

const mark = "flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&>span]:flex [&>span]:size-9 [&>span]:items-center [&>span]:justify-center [&>span]:rounded-full [&>span]:border-[1.5px] [&>span]:transition-transform [&>span]:duration-150 [&>span]:ease-out active:[&>span]:scale-90 motion-reduce:[&>span]:transition-none";
/** Its words open it; the two buttons say how it went, and the chosen one again takes that back. */
function TodoRow({ todo: t, onEdit, onSettle }: { todo: Todo; onEdit: () => void; onSettle: (as: "done" | "missed" | "open") => void }) {
  const missed = !!t.missed && !t.done;
  return (
    <li data-row={t.key} className="flex min-h-15 items-center rounded-2xl bg-card pr-2">
      <button type="button" data-edit aria-label={`Edit ${t.title}`} onClick={onEdit} className="min-h-15 min-w-0 flex-1 rounded-2xl py-2 pr-2 pl-4 text-left leading-snug outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <span className={cn("font-bold tracking-[-0.015em] wrap-anywhere", (t.done || missed) && "text-muted-foreground line-through decoration-[1.5px]")}>{t.title}</span>
      </button>
      <button type="button" role="checkbox" aria-checked={t.done} aria-label={`Done: ${t.title}`} onClick={() => onSettle(t.done ? "open" : "done")} className={mark}>
        <span className={t.done ? "border-done bg-done text-done-foreground" : "border-muted-foreground/60 text-done"}><Check className="size-4.5" strokeWidth={2.8} aria-hidden /></span>
      </button>
      <button type="button" role="checkbox" aria-checked={missed} aria-label={`Missed: ${t.title}`} onClick={() => onSettle(missed ? "open" : "missed")} className={mark}>
        <span className={missed ? "border-destructive bg-destructive text-background" : "border-muted-foreground/60 text-destructive"}><X className="size-4.5" strokeWidth={2.8} aria-hidden /></span>
      </button>
    </li>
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
  const { open, done, missed, left, keep } = useTodos();
  // what is settled here stays in view without taking the place of what is still to do
  const shown = open.slice(0, SHOWN + open.filter(isSettled).length);
  return (
    <section aria-labelledby="todos" className="min-w-0">
      <div className="mb-1 flex min-h-11 items-center justify-between gap-3">
        <h2 id="todos" className="text-xl font-bold tracking-[-0.035em]">To-do list</h2>
        {open.length || done.length || missed.length ? <Link to="/todos" className="inline-flex min-h-11 items-center gap-0.5 rounded-lg text-sm font-semibold text-link tabular outline-none focus-visible:underline">{left > shown.length ? `See all ${left}` : "Open the list"}<ChevronRight className="size-4" aria-hidden /></Link> : null}
      </div>
      <AddTodo />
      {shown.length ? <div className="mt-2"><TodoRows todos={shown} label="To-do list" onTick={keep} /></div>
        : <p className="mt-2 text-sm text-pretty text-muted-foreground">{done.length || missed.length ? "Nothing left to do." : "For things with no date."}</p>}
    </section>
  );
}

/** What is off the list: the done, or the missed. */
export function SettledTodos({ todos, as }: { todos: Todo[]; as: "Done" | "Missed" }) {
  const id = as.toLowerCase();
  const act = useActions();
  const clear = () => { const undo = act.deleteTodos(todos); toast(`Cleared ${todos.length} ${id}`, { duration: 6000, action: { label: "Undo", onClick: undo } }); };
  return (
    <section aria-labelledby={id} className="mt-8">
      <div className="mb-1 flex min-h-11 items-center justify-between gap-3">
        <h2 id={id} className="font-bold tracking-[-0.02em] tabular">{as} · {todos.length}</h2>
        <Button variant="ghost" size="lg" className="-mr-2 text-sm" onClick={clear}>Clear {id}</Button>
      </div>
      <TodoRows todos={todos} label={as} />
    </section>
  );
}
