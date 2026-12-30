import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Card, CardTitle } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import type { Exported } from "@/lib/export";
import { useAppState, useOffline, useStore, useToday } from "@/store/context";

export function ExportCard() {
  const { data } = useAppState();
  const store = useStore();
  const today = useToday();
  const offline = useOffline();
  const [progress, setProgress] = useState<{ done: number; of: number } | null>(null);
  const [made, setMade] = useState<(Exported & { url: string }) | null>(null);
  useEffect(() => () => { if (made) URL.revokeObjectURL(made.url); }, [made]);

  const make = async () => {
    setMade(null);
    setProgress({ done: 0, of: 0 });
    try {
      const { exportAll } = await import("@/lib/export");
      const out = await exportAll(data, today, store.photoOnly, (done, of) => setProgress({ done, of }));
      const url = URL.createObjectURL(out.blob);
      setMade({ ...out, url });
      const a = Object.assign(document.createElement("a"), { href: url, download: out.name });
      a.click();
    } catch {
      toast.error("The file could not be made. Try again in a moment");
    } finally {
      setProgress(null);
    }
  };
  const missing = made?.missing.length ?? 0;
  return (
    <Card aria-labelledby="export">
      <CardTitle id="export">Export</CardTitle>
      <p className="mt-0.5 text-sm text-pretty text-muted-foreground">Everything you’ve entered in one .zip file: your photos, tables that open in a spreadsheet, and a full copy as JSON.</p>
      <Button size="lg" variant="secondary" className="mt-3 w-full text-sm" disabled={!!progress} onClick={() => void make()}><Download />{progress ? (progress.of ? `Photo ${progress.done} of ${progress.of}` : "Getting it ready…") : made ? "Export again" : "Export everything"}</Button>
      <div role="status" className="text-sm text-pretty text-muted-foreground">
        {made ? <p className="mt-3">{missing ? `${missing} ${missing === 1 ? "photo is" : "photos are"} missing from it${offline ? " because you’re offline" : ""}. ` : ""}If it wasn’t saved, <a href={made.url} download={made.name} className="relative text-foreground underline underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-3">save the file</a>.</p>
          : offline ? <p className="mt-3">You’re offline, so photos not on this device would be left out.</p> : null}
      </div>
    </Card>
  );
}
