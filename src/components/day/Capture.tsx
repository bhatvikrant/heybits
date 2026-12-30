import { Camera, CloudOff, RefreshCw, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { MAX_LEARNINGS, type Day } from "@shared/model";
import { Card, CardTitle } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { usePhoto } from "@/lib/usePhoto";
import { optimisePhoto } from "@/lib/image";
import { useActions, useStore } from "@/store/context";
import { AutoText } from "./AutoText";
import { StarButton } from "./Star";

const PROMPTS = ["Something you learned", "Something else you learned", "One more"];

/** One photo, up to three learnings and a note, all optional. */
export function Capture({ date, day, isToday }: { date: string; day: Day | undefined; isToday: boolean }) {
  const act = useActions();
  const learnings = day?.learnings ?? [];
  const setLearning = (i: number, text: string) => {
    const next = [...learnings];
    if (!text) next.splice(i, 1);
    else next[i] = { ...next[i], text };
    act.setDay(date, { learnings: next.length ? next : null });
  };
  return (
    <Card aria-labelledby="capture">
      <CardTitle id="capture">{isToday ? "Capture today" : "Capture the day"}</CardTitle>
      <Photo date={date} day={day} />
      <div className="mt-4 space-y-2">
        {Array.from({ length: Math.min(MAX_LEARNINGS, learnings.length + 1) }, (_, i) => (
          <div key={i} className="flex items-start gap-1">
            <AutoText aria-label={PROMPTS[i]} placeholder={PROMPTS[i]} maxLength={500} value={learnings[i]?.text ?? ""} onSave={(t) => setLearning(i, t)} />
            {learnings[i] ? (
              <StarButton on={!!learnings[i].star} what="this learning" onChange={(star) => act.setDay(date, { learnings: learnings.map((l, j) => (j === i ? { text: l.text, ...(star ? { star } : {}) } : l)) })} />
            ) : null}
          </div>
        ))}
        <div className="flex items-start gap-1">
          <AutoText aria-label="Note" placeholder="Anything else about the day" maxLength={10_000} className="min-h-20" value={day?.note ?? ""} onSave={(t) => act.setDay(date, t ? { note: t } : { note: null, noteStar: null })} />
          {day?.note ? <StarButton on={!!day.noteStar} what="this note" onChange={(on) => act.setDay(date, { noteStar: on || null })} /> : null}
        </div>
      </div>
    </Card>
  );
}

function Photo({ date, day }: { date: string; day: Day | undefined }) {
  const store = useStore();
  const act = useActions();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { url } = usePhoto(day?.photo);

  const add = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      act.setDay(date, { photo: await store.addPhoto(await optimisePhoto(file)) });
    } catch (e) {
      toast.error(e instanceof Error && e.message.startsWith("That") ? e.message : "This device could not keep that photo. Its storage may be full");
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    const key = day?.photo;
    if (!key) return;
    const star = day.photoStar;
    const blob = await store.photo(key); // held for Undo: one not sent yet is dropped as soon as no day shows it
    act.setDay(date, { photo: null, photoStar: null });
    toast("Photo removed", { duration: 6000, action: { label: "Undo", onClick: () => void (async () => {
      if (blob) await store.keepPhoto(key, blob).catch(() => {});
      act.setDay(date, { photo: key, photoStar: star ?? null });
    })() } });
  };

  return (
    <div className="mt-3">
      <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" data-testid="photo-input"
        onChange={(e) => { void add(e.target.files?.[0]); e.target.value = ""; }} />
      {day?.photo ? (
        <figure>
          <PhotoFrame url={url} />
          <figcaption className="mt-1 -ml-2 flex items-center">
            <StarButton on={!!day.photoStar} what="this photo" onChange={(on) => act.setDay(date, { photoStar: on || null })} />
            <Button variant="ghost" size="lg" className="px-3 text-sm" disabled={busy} onClick={() => input.current?.click()}><RefreshCw />{busy ? "Adding…" : "Replace"}</Button>
            <Button variant="ghost" size="lg" className="px-3 text-sm" onClick={() => void remove()}><Trash2 />Remove</Button>
          </figcaption>
        </figure>
      ) : (
        <Button variant="secondary" size="lg" className="w-full" disabled={busy} onClick={() => input.current?.click()}><Camera />{busy ? "Adding…" : "Add a photo"}</Button>
      )}
    </div>
  );
}

/** Holds its space while the photo is fetched, so nothing below it jumps. */
export function PhotoFrame({ url, className = "aspect-4/3 rounded-xl", alt = "Your photo of the day", small = false }: { url: string | null | undefined; className?: string; alt?: string; /** Too small for words. */ small?: boolean }) {
  return url
    ? <img src={url} alt={alt} className={`photo appear w-full object-cover ${className}`} />
    : <div className={`flex w-full items-center justify-center bg-secondary px-6 text-center text-sm text-muted-foreground ${className}`}>{url !== null ? null : small ? <CloudOff className="size-5" aria-label="Not on this device yet" /> : "This photo will show when you’re back online"}</div>;
}
