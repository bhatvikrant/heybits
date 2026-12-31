import { Check, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Page } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { HABIT_ICONS, guessIcon, habitIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { useActions } from "@/store/context";

const COMMON = [
  { name: "Exercise", icon: "dumbbell" }, { name: "Read", icon: "book" }, { name: "Drink water", icon: "water" }, { name: "Walk", icon: "footprints" },
  { name: "Meditate", icon: "brain" }, { name: "Sleep on time", icon: "bed" }, { name: "Journal", icon: "pen" }, { name: "No sugar", icon: "nosugar" },
  { name: "Less scrolling", icon: "phoneoff" }, { name: "Vitamins", icon: "pill" }, { name: "Call family", icon: "call" }, { name: "Practise music", icon: "music" },
] satisfies { name: string; icon: keyof typeof HABIT_ICONS }[];

/** The first open: tap what you want to keep up, or skip. */
export default function Onboarding({ today }: { today: string }) {
  const act = useActions();
  const [own, setOwn] = useState<{ name: string; icon: string }[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [text, setText] = useState("");
  const all = [...COMMON, ...own];

  const add = (e: FormEvent) => {
    e.preventDefault();
    const name = text.trim();
    if (!name) return;
    const known = all.find((h) => h.name.toLowerCase() === name.toLowerCase())?.name ?? name;
    if (known === name && !all.some((h) => h.name === name)) setOwn([...own, { name, icon: guessIcon(name) }]);
    if (!chosen.includes(known)) setChosen([...chosen, known]);
    setText("");
  };
  const finish = (names: string[]) => {
    if (names.length) act.addHabits(names.map((n) => all.find((h) => h.name === n)!), today);
    act.setSettings({ onboarded: true });
    window.scrollTo(0, 0);
  };

  return (
    <Page title="What do you want to keep up?" sub="Tap a few. They come back every day, and you can change that later.">
      <ul className="grid grid-cols-2 gap-2">
        {all.map((h) => {
          const Icon = habitIcon(h.icon);
          const on = chosen.includes(h.name);
          return (
            <li key={h.name} className="min-w-0">
              <button type="button" aria-pressed={on} onClick={() => setChosen(on ? chosen.filter((n) => n !== h.name) : [...chosen, h.name])}
                className={cn("flex h-full min-h-14 w-full items-center gap-2.5 rounded-xl bg-card px-3 py-2 text-left text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50", on ? "shadow-[inset_0_0_0_2px_var(--done)]" : "shadow-card active:bg-secondary")}>
                <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1 wrap-anywhere">{h.name}</span>
                {on ? <Check className="size-4.5 shrink-0 text-done" strokeWidth={3} aria-hidden /> : null}
              </button>
            </li>
          );
        })}
      </ul>
      <form onSubmit={add} className="mt-3 flex gap-2">
        <input type="text" aria-label="Your own habit" placeholder="Your own" value={text} maxLength={80} autoComplete="off" enterKeyHint="done" onChange={(e) => setText(e.target.value)}
          className="h-11 min-w-0 flex-1 rounded-pill border border-input bg-card px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 pointer-fine:text-sm" />
        <Button type="submit" variant="outline" size="lg" className="bg-card" disabled={!text.trim()}><Plus />Add</Button>
      </form>
      <div className="mt-5 grid gap-2">
        <Button size="lg" className="w-full" disabled={!chosen.length} onClick={() => finish(chosen)}>{chosen.length ? `Start with ${chosen.length}` : "Start"}</Button>
        <Button variant="ghost" size="lg" className="w-full" onClick={() => finish([])}>Skip for now</Button>
      </div>
    </Page>
  );
}
