import { QUOTE_KINDS, MAX_QUOTE_OWN, type QuoteKind } from "@shared/model";
import { cleanOwn } from "@shared/quoteAi";
import { AutoText } from "@/components/day/AutoText";
import { cn } from "@/lib/utils";
import { useActions, useSettings } from "@/store/context";

const LABEL: Record<QuoteKind, string> = { motivating: "Motivating", calm: "Calm", funny: "Funny", stoic: "Stoic", discipline: "Discipline", gratitude: "Gratitude", creativity: "Creativity" };

/** What the daily quote should be like. Saves as it is changed. */
export function QuoteKinds({ labelledBy }: { labelledBy: string }) {
  const act = useActions();
  const settings = useSettings();
  const kinds = settings?.quoteKinds ?? [];
  return (
    <div>
      <div role="group" aria-labelledby={labelledBy} className="flex flex-wrap gap-1.5">
        {QUOTE_KINDS.map((k) => {
          const on = kinds.includes(k);
          return (
            <button key={k} type="button" aria-pressed={on} onClick={() => { const next = on ? kinds.filter((x) => x !== k) : [...kinds, k]; act.setSettings({ quoteKinds: next.length ? next : null }); }}
              className={cn("h-11 rounded-pill px-3.5 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50", on ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>
              {LABEL[k]}
            </button>
          );
        })}
      </div>
      <label className="mt-4 block text-sm font-medium">Or in your own words
        <AutoText className="mt-1.5 font-normal" placeholder="An author, a theme, a mood" maxLength={MAX_QUOTE_OWN} enterKeyHint="done" value={settings?.quoteOwn ?? ""}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); } }}
          onSave={(t) => act.setSettings({ quoteOwn: cleanOwn(t) || null })} />
      </label>
    </div>
  );
}
