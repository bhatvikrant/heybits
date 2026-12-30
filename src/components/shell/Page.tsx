import { CloudOff, RefreshCw } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useAppState, useOffline } from "@/store/context";

/** Name the screen in the browser tab. */
export function useTitle(title: string) {
  useEffect(() => { document.title = title === "Today" ? "HeyBits" : `${title} · HeyBits`; }, [title]);
}

export function Page({ title, sub, right, wide, className, children }: { title: string; sub?: ReactNode; right?: ReactNode; wide?: boolean; className?: string; children: ReactNode }) {
  useTitle(title);
  return (
    <div className={cn("appear mx-auto w-full max-w-xl min-w-0 px-4 pt-[calc(1.25rem+env(safe-area-inset-top,0px))] pb-6 md:pt-8", wide && "lg:max-w-5xl", className)}>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em]">{title}</h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">{sub}<SyncNote /></div>
        </div>
        {right}
      </header>
      {children}
    </div>
  );
}

export function Card({ children, className, ...props }: React.ComponentProps<"section">) {
  return <section className={cn("min-w-0 rounded-2xl bg-card p-4 shadow-card", className)} {...props}>{children}</section>;
}
export const CardTitle = ({ children, id, className }: { children: ReactNode; id?: string; className?: string }) => <h2 id={id} className={cn("text-base font-semibold", className)}>{children}</h2>;

/** What is happening to the user's changes, in words, only when there is something to say. */
export function SyncNote() {
  const offline = useOffline();
  const { pending, memoryOnly } = useAppState();
  const [slow, setSlow] = useState(false);
  const waiting = pending > 0;
  useEffect(() => {
    if (!waiting) { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), 3000);
    return () => clearTimeout(t);
  }, [waiting]);
  const text = offline
    ? memoryOnly ? "Offline. Keep this page open until you’re back online" : waiting ? "Offline. Saved on this device" : "Offline"
    : waiting && slow ? "Syncing" : null;
  return (
    <span role="status" className="inline-flex items-center gap-1.5">
      {text ? <>{offline ? <CloudOff className="size-3.5 shrink-0" aria-hidden /> : <RefreshCw className="size-3.5 shrink-0" aria-hidden />}{text}</> : null}
    </span>
  );
}
