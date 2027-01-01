import { Page } from "@/components/shell/Page";
import { AddTodo, DoneTodos, TodoRows, useTodos } from "@/components/todo/Todos";

/** The to-do list, which belongs to no day: nothing on it expires or moves. */
export default function TodosPage() {
  const { open, done, left, keep } = useTodos();
  return (
    <Page title="To-do list" back={{ to: "/", label: "Back to Today" }} sub={<span aria-live="polite" className="tabular">{left ? `${left} to do` : done.length || open.length ? "All done" : "Nothing on it yet"}</span>}>
      <AddTodo />
      {open.length ? <div className="mt-3"><TodoRows todos={open} label="To do" onTick={keep} /></div>
        : <p className="mt-3 text-sm text-pretty text-muted-foreground">{done.length ? "All done. Add the next thing whenever it comes up." : "For things with no date. They stay here until you tick them off."}</p>}
      {done.length ? <DoneTodos todos={done} /> : null}
    </Page>
  );
}
