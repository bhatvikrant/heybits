import { ChevronLeft, CloudOff, RefreshCw } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAppState, useOffline } from "@/store/context";

/** Name the screen in the browser tab. */
export function useTitle(title: string) {
  useEffect(() => { document.title = title === "Today" ? "HeyBits" : `${title} · HeyBits`; }, [title]);
}

/** `name` is what the screen is called where that is not what it says at the top. `back` is the way out of one that is not a tab. */
export function Page({ title, name, sub, right, back, wide, className, children }: { title: string; name?: string; sub?: ReactNode; right?: ReactNode; back?: { to: string; label: string }; wide?: boolean; className?: string; children: ReactNode }) {
  useTitle(name ?? title);
  return (
    <div className={cn("appear mx-auto w-full max-w-xl min-w-0 px-4 pt-[calc(1.25rem+env(safe-area-inset-top,0px))] pb-6 md:pt-8", wide && "lg:max-w-5xl", className)}>
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {back ? <Button asChild variant="secondary" size="icon-lg"><Link to={back.to} aria-label={back.label}><ChevronLeft className="size-5" /></Link></Button> : null}
          <div className="flex min-w-0 flex-col-reverse">
            <h1 className="text-[1.75rem] leading-[1.1] font-bold tracking-[-0.045em]">{title}</h1>
            <div className="mb-0.5 flex flex-wrap items-center gap-x-2 text-[0.8125rem] text-muted-foreground">{sub}<SyncNote /></div>
          </div>
        </div>
        {right}
      </header>
      {children}
    </div>
  );
}

export function Card({ children, className, ...props }: React.ComponentProps<"section">) {
  return <section className={cn("on-card min-w-0 rounded-2xl bg-card p-4", className)} {...props}>{children}</section>;
}
export const CardTitle = ({ children, id, className }: { children: ReactNode; id?: string; className?: string }) => <h2 id={id} className={cn("text-[1.0625rem] leading-snug font-bold tracking-[-0.02em]", className)}>{children}</h2>;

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
