import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const KEY = "heybits:folds";
const stored = (): string[] => { try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };

/** A part of Today that is put away until it is wanted. What is open stays open on this device. */
export function Fold({ name, title, hint, children }: { name: string; title: string; hint: string; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(() => stored().includes(name));
  const toggle = () => {
    setOpen(!open);
    try { localStorage.setItem(KEY, JSON.stringify([...stored().filter((x) => x !== name), ...(open ? [] : [name])])); } catch { /* private mode: it is put away again next time */ }
  };
  return (
    <div className="min-w-0">
      <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={toggle}
        className="flex min-h-15 w-full items-center gap-3 rounded-3xl bg-card px-4 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-[color-mix(in_oklch,var(--card),var(--foreground)_6%)]">
        <span className="min-w-0 flex-1 leading-snug"><span className="block font-bold tracking-[-0.02em]">{title}</span><span className="block text-sm text-muted-foreground">{hint}</span></span>
        <ChevronDown className={cn("size-4.5 shrink-0 transition-transform duration-200 ease-out motion-reduce:transition-none", open && "rotate-180")} aria-hidden />
      </button>
      {open ? <div id={id} className="appear mt-2.5 grid min-w-0 gap-2.5">{children}</div> : null}
    </div>
  );
}
