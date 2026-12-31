import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { QuoteKinds } from "./QuoteKinds";
import { useQuote } from "./useQuote";

/** One line to start with. Tapping it is how to get another, or a different kind. */
export function DailyQuote({ today }: { today: string }) {
  const [open, setOpen] = useState(false);
  const { quote, left, busy, offline, refresh } = useQuote(today, open);
  const another = async () => {
    // words still being typed are saved on leaving the field, and a tap on a phone does not leave it
    (document.activeElement as HTMLElement | null)?.blur();
    const problem = await refresh();
    if (problem) toast.error(problem);
  };
  return (
    <div className="min-h-19">
      {quote ? (
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
          className="on-card block min-h-19 w-full rounded-3xl bg-card p-4 text-left leading-snug font-medium text-pretty outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <span key={quote.text} className="appear"><span className="mb-1 block text-sm font-normal text-muted-foreground">Today’s quote<span className="sr-only">: </span></span>{quote.text}{quote.by ? <span className="mt-1 block text-sm font-normal text-muted-foreground">{quote.by}</span> : null}</span>
        </button>
      ) : null}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Today’s quote">
          <figure aria-live="polite">
            <blockquote key={quote?.text} className="appear text-xl leading-snug font-medium text-pretty">{quote?.text}</blockquote>
            <figcaption className="mt-2 text-sm text-muted-foreground">{quote?.by ? `${quote.by}${quote.book ? `, ${quote.book}` : ""}` : "Written by Claude"}</figcaption>
          </figure>
          <Button size="lg" variant="secondary" className="mt-4 w-full" disabled={busy || offline || left <= 0} onClick={() => void another()}><RefreshCw />{busy ? "Finding one…" : "Another one"}</Button>
          <p className="mt-2 text-center text-sm text-muted-foreground">{offline ? "You need to be online for another one." : left > 0 ? `${left} left today` : "That was the last one for today."}</p>
          <h3 id="sheet-kinds" className="mt-5 text-sm font-medium">Kinds you like</h3>
          <p className="mt-0.5 mb-2 text-sm text-muted-foreground">A change starts with the next quote.</p>
          <QuoteKinds labelledBy="sheet-kinds" />
        </DialogContent>
      </Dialog>
    </div>
  );
}
