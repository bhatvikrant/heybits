import { Page } from "@/components/shell/Page";
import { AddTodo, SettledTodos, TodoRows, useTodos } from "@/components/todo/Todos";

/** The to-do list, which belongs to no day: nothing on it expires or moves. */
export default function TodosPage() {
  const { open, done, missed, left, keep } = useTodos();
  return (
    <Page title="To-do list" back={{ to: "/", label: "Back to Today" }} sub={<span aria-live="polite" className="tabular">{left ? `${left} to do` : done.length || missed.length || open.length ? "Nothing left to do" : "Nothing on it yet"}</span>}>
      <AddTodo />
      {open.length ? <div className="mt-3"><TodoRows todos={open} label="To do" onTick={keep} /></div>
        : <p className="mt-3 text-sm text-pretty text-muted-foreground">{done.length || missed.length ? "Add the next thing whenever it comes up." : "For things with no date. They stay here until you tick them off or cross them out."}</p>}
      {missed.length ? <SettledTodos todos={missed} as="Missed" /> : null}
      {done.length ? <SettledTodos todos={done} as="Done" /> : null}
    </Page>
  );
}
