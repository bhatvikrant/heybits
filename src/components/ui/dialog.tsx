import { Dialog as Primitive } from "radix-ui";
import { XIcon } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export const Dialog = Primitive.Root;
/** The dialog's button, always in reach however long the form above it is. */
export const DialogFooter = ({ children }: { children: ReactNode }) => (
  <div className="sticky -bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] -mx-5 -mb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] border-t bg-popover px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:-bottom-5 sm:-mb-5 sm:pb-5">{children}</div>
);

/** A sheet from the bottom on a phone, a small window on anything wider (index.css, .sheet). */
export function DialogContent({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  const opener = useRef<Element | null>(null);
  return (
    <Primitive.Portal>
      <Primitive.Overlay className="sheet-overlay fixed inset-0 z-50 bg-[oklch(0.3_0.02_75/28%)] dark:bg-black/55" />
      <div className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
        <Primitive.Content aria-describedby={undefined}
          // a phone would open its keyboard over the sheet
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            opener.current = document.activeElement;
            const box = e.currentTarget as HTMLElement;
            (window.matchMedia("(pointer: coarse)").matches ? box : (box.querySelector("input") ?? box)).focus();
          }}
          // back to what opened it; without a Trigger of its own Radix leaves focus nowhere
          onCloseAutoFocus={(e) => {
            const el = opener.current;
            if (!(el instanceof HTMLElement) || !el.isConnected || el === document.body) return;
            e.preventDefault();
            el.focus({ preventScroll: true });
          }}
          className={cn("sheet pointer-events-auto max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-t-[1.75rem] bg-popover p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] text-popover-foreground shadow-pop outline-none sm:max-w-md sm:rounded-2xl sm:pb-5", className)}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <Primitive.Title className="text-2xl leading-tight font-bold tracking-[-0.035em]">{title}</Primitive.Title>
            <Primitive.Close asChild><Button variant="secondary" size="icon-lg" aria-label="Close" className="self-start"><XIcon /></Button></Primitive.Close>
          </div>
          {children}
        </Primitive.Content>
      </div>
    </Primitive.Portal>
  );
}
