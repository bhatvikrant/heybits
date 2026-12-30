import { ConvexError } from "convex/values";
import { useConvex, useConvexAuth } from "convex/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@convex/_generated/api";
import { addDays } from "@shared/dates";
import { SETTINGS_KEY, type Settings } from "@shared/model";
import { REFRESHES, cleanOwn, prefsKey } from "@shared/quoteAi";
import { BOOKS, checkedLike, pickChecked } from "@shared/quotes";
import { useAppState, useOffline, useStore } from "@/store/context";

/** How long the space stays empty for the first quote ever before one from the list fills it. */
const WAIT_MS = 6000;
const wants = (s: Settings | undefined) => ({ kinds: s?.quoteKinds ?? [], own: cleanOwn(s?.quoteOwn ?? "") });

export type ShownQuote = { text: string; by: string | null; book: string | null };

/**
 * Today's quote. It is normally on the device already, fetched the day before. `quiet` holds off asking
 * for more while the kinds are being changed.
 */
export function useQuote(today: string, quiet: boolean) {
  const { data } = useAppState();
  const store = useStore();
  const convex = useConvex();
  const { isAuthenticated } = useConvexAuth();
  const offline = useOffline();
  const { kinds, own } = wants(data.settings.get(SETTINGS_KEY));
  const prefs = prefsKey(kinds, own);
  const quote = data.quotes.get(today);
  const short = !quote || data.quotes.get(addDays(today, 1))?.prefs !== prefs;

  const [gaveUp, setGaveUp] = useState(false);
  const [busy, setBusy] = useState(false);
  const asked = useRef("");
  useEffect(() => {
    const key = `${today} ${prefs}`;
    if (!short || quiet || offline || !isAuthenticated || asked.current === key) return;
    asked.current = key;
    convex.action(api.quotes.next, { date: today, ...wants(store.getState().data.settings.get(SETTINGS_KEY)), refresh: false }).catch(() => setGaveUp(true));
  }, [short, quiet, offline, isAuthenticated, today, prefs, convex, store]);
  useEffect(() => {
    if (quote) return;
    const t = setTimeout(() => setGaveUp(true), WAIT_MS);
    return () => clearTimeout(t);
  }, [quote]);

  /** Another one for today. Returns what to tell the person when there is none. */
  const refresh = useCallback(async (): Promise<string | null> => {
    setBusy(true);
    try {
      await convex.action(api.quotes.next, { date: today, ...wants(store.getState().data.settings.get(SETTINGS_KEY)), refresh: true });
      return null;
    } catch (e) {
      return e instanceof ConvexError && typeof e.data === "string" ? e.data : "No new quote just now. Try again in a moment";
    } finally {
      setBusy(false);
    }
  }, [convex, store, today]);

  const line = quote ?? (offline || gaveUp ? pickChecked(kinds, today) : null);
  const source = line?.by ? checkedLike(line.text)?.source : undefined;
  const shown: ShownQuote | null = line ? { text: line.text, by: line.by ?? null, book: source ? BOOKS[source].book : null } : null;
  return { quote: shown, left: REFRESHES - (quote?.used ?? 0), busy, offline, refresh };
}
