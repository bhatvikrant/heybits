import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const SAVE_AFTER_MS = 800;

/**
 * Text that saves itself: a moment after typing stops, on leaving the field, and when the app is put
 * away. A change from another device shows here only while nobody is typing.
 */
export function AutoText({ value, onSave, className, ...props }: { value: string; onSave: (text: string) => void } & Omit<React.ComponentProps<"textarea">, "value" | "onChange" | "onBlur">) {
  const [draft, setDraft] = useState<string | null>(null);
  const latest = useRef({ draft, value, onSave });
  useEffect(() => { latest.current = { draft, value, onSave }; });

  const save = (leaving: boolean) => {
    const { draft: d, value: v, onSave: f } = latest.current;
    if (d === null) return;
    const text = d.trim();
    // emptying a field counts only on leaving it: mid-edit it is usually about to be retyped
    if (text !== v && (text || leaving)) f(text);
  };
  useEffect(() => {
    if (draft === null) return;
    const t = setTimeout(() => save(false), SAVE_AFTER_MS);
    return () => clearTimeout(t);
  }, [draft]);
  useEffect(() => {
    const away = () => { if (document.visibilityState === "hidden") save(true); };
    const gone = () => save(true);
    document.addEventListener("visibilitychange", away);
    window.addEventListener("pagehide", gone);
    return () => { document.removeEventListener("visibilitychange", away); window.removeEventListener("pagehide", gone); save(true); };
  }, []);

  return (
    <textarea rows={1} value={draft ?? value} onChange={(e) => setDraft(e.target.value)} onBlur={() => { save(true); setDraft(null); }}
      className={cn("block min-h-11 w-full resize-none rounded-lg border border-input bg-transparent px-3 py-2.5 text-base leading-snug outline-none [field-sizing:content] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 pointer-fine:text-sm pointer-fine:leading-normal", className)}
      {...props} />
  );
}
