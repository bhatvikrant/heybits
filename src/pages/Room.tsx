import { Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PER_FOCUS_MIN, PER_ITEM, PER_RATED_DAY, SHELVES, THINGS, purse, type Shelf } from "@shared/room";
import { RoomScene, ThingArt } from "@/components/art/Rooms";
import { Scene } from "@/components/room/Scene";
import { Page } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { roomOn } from "@/lib/room";
import { cn } from "@/lib/utils";
import { useActions, useAppState, useSettings } from "@/store/context";

const LABEL: Record<Shelf, string> = { clothes: "Clothes", room: "Room", decor: "Decor", pets: "Pets" };

/** Where the points go. A tap puts a thing in the room to see how it looks; it stays once it is paid for. */
export default function RoomPage() {
  const { data } = useAppState();
  const settings = useSettings();
  const act = useActions();
  const [shelf, setShelf] = useState<Shelf>("clothes");
  const [basket, setBasket] = useState<string[]>([]);
  const p = purse(data, settings);
  const own = new Set(settings?.room ?? []);
  const on = roomOn(settings);
  const cost = THINGS.reduce((n, t) => n + (basket.includes(t.key) ? t.price : 0), 0);
  const enough = cost <= p.left;
  const tap = (k: string) => {
    if (own.has(k)) { const off = settings?.roomOff ?? []; act.setSettings({ roomOff: off.includes(k) ? off.filter((x) => x !== k) : [...off, k] }); } else setBasket(basket.includes(k) ? basket.filter((x) => x !== k) : [...basket, k]);
  };
  const buy = () => { act.setSettings({ room: [...own, ...basket] }); toast(basket.length > 1 ? "All yours. It looks cosy" : "Yours. It looks good there"); setBasket([]); };
  return (
    <Page title="Living room" back={{ to: "/", label: "Back to Today" }}>
      <div className="grid gap-3">
        <Scene to="/focus" label="Desk" className="aspect-[1.02] bg-blue"><RoomScene on={new Set([...on, ...basket])} className="absolute inset-0 size-full" /></Scene>
        <div role="group" aria-label="Shelf" className="grid grid-cols-4 gap-1.5">
          {SHELVES.map((s) => <button key={s} type="button" aria-pressed={shelf === s} onClick={() => setShelf(s)} className={cn("h-11 rounded-pill text-sm font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50", shelf === s ? "bg-lime text-ink" : "bg-card")}>{LABEL[s]}</button>)}
        </div>
        {basket.length ? (
          <div className="appear poster flex items-center gap-3 rounded-3xl bg-blue py-3 pr-3 pl-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-cream tabular" aria-hidden>{basket.length}</span>
            <p className="min-w-0 flex-1 leading-snug" aria-live="polite"><b className="block font-bold tracking-[-0.02em] tabular">{cost.toLocaleString("en-GB")} pts</b><span className="block text-sm">{enough ? "You have enough" : `${(cost - p.left).toLocaleString("en-GB")} more to go`}</span></p>
            <Button variant="ghost" size="lg" className="px-3 text-sm" onClick={() => setBasket([])}>Clear</Button>
            <Button variant="lime" size="lg" className="text-sm" disabled={!enough} onClick={buy}>{basket.length > 1 ? "Get all" : "Get it"}</Button>
          </div>
        ) : null}
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {THINGS.filter((t) => t.shelf === shelf).map((t) => {
            const [mine, picked] = [own.has(t.key), basket.includes(t.key)];
            return (
              <li key={t.key}>
                <button type="button" aria-pressed={mine ? on.has(t.key) : picked} onClick={() => tap(t.key)} className={cn("relative flex w-full flex-col items-center rounded-2xl bg-card px-2 pt-3 pb-2.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50", picked && "shadow-[inset_0_0_0_2px_var(--foreground)]")}>
                  <span className={cn("flex h-16 w-full items-center justify-center rounded-xl dark:bg-[#cfc3b8]", mine && !on.has(t.key) && "opacity-45")}><ThingArt name={t.key} className="h-14 w-18" /></span>
                  <span className="mt-2 text-sm leading-tight font-bold tracking-[-0.015em]">{t.label}</span>
                  <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground tabular">{mine ? <><Check className="size-3.5" aria-hidden />{on.has(t.key) ? "In the room" : "Put away"}</> : `${t.price} pts`}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="text-sm text-pretty text-muted-foreground">{PER_ITEM} points for each thing done, {PER_FOCUS_MIN} for a minute of focus, {PER_RATED_DAY} for rating a day.</p>
      </div>
    </Page>
  );
}
