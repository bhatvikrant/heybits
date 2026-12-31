/** The focus session going on. It lives on the device, so it runs on while another screen, or nothing at all, is open. */
import { useEffect, useState, useSyncExternalStore } from "react";

export type Session = { began: number; mins: number; what?: string; key?: string; /** Seconds gone when it was last started or paused. */ gone: number; /** Running since; null while paused. */ since: number | null };
const KEY = "heybits:focus";
const listeners = new Set<() => void>();
let raw: string | null = null;
let now: Session | null = null;
const get = (): Session | null => {
  let text: string | null = null;
  try { text = localStorage.getItem(KEY); } catch { return now; }
  if (text !== raw) { raw = text; try { now = text ? (JSON.parse(text) as Session) : null; } catch { now = null; } }
  return now;
};
export function setSession(s: Session | null): void {
  now = s;
  raw = s ? JSON.stringify(s) : null;
  try { if (raw) localStorage.setItem(KEY, raw); else localStorage.removeItem(KEY); } catch { /* private mode: it lasts while the page does */ }
  for (const l of listeners) l();
}
const subscribe = (l: () => void) => { listeners.add(l); window.addEventListener("storage", l); return () => { listeners.delete(l); window.removeEventListener("storage", l); }; };

export const goneOf = (s: Session, at = Date.now()) => Math.max(0, s.gone + (s.since === null ? 0 : (at - s.since) / 1000));
/** The session and the seconds left of it, counted by the clock and not by ticks, so a sleeping phone does not slow it. */
export function useSession(): { session: Session | null; left: number } {
  const session = useSyncExternalStore(subscribe, get);
  const [, tick] = useState(0);
  const running = !!session && session.since !== null;
  useEffect(() => {
    if (!running) return;
    const beat = () => tick((n) => n + 1);
    const t = setInterval(beat, 500);
    document.addEventListener("visibilitychange", beat);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", beat); };
  }, [running]);
  return { session, left: session ? Math.max(0, session.mins * 60 - goneOf(session)) : 0 };
}
