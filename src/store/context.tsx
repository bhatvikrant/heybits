import { useAuthActions, useAuthToken } from "@convex-dev/auth/react";
import { useConvex, useConvexAuth, useQuery } from "convex/react";
import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { toast } from "sonner";
import { api } from "@convex/_generated/api";
import { DAY_START, dayOf } from "@shared/dates";
import { SETTINGS_KEY } from "@shared/model";
import { actions, type Actions } from "./actions";
import type { ConvexRemote } from "./remote";
import type { State, Store } from "./store";

const Ctx = createContext<{ store: Store; act: Actions } | null>(null);
const useCtx = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("Used outside <StoreProvider>");
  return c;
};
export const useStore = (): Store => useCtx().store;
export const useActions = (): Actions => useCtx().act;
export function useAppState(): State {
  const { store } = useCtx();
  return useSyncExternalStore(store.subscribe, store.getState);
}
export const useSettings = () => useAppState().data.settings.get(SETTINGS_KEY);

/** The day it is, moving on by itself at the hour the user's day ends. */
export function useToday(): string {
  const dayStart = useSettings()?.dayStart ?? DAY_START;
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const t = setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, []);
  return dayOf(now, dayStart);
}

const onNetwork = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => { window.removeEventListener("online", cb); window.removeEventListener("offline", cb); };
};
/** No network, or no server for a few seconds; a blink while it reconnects is not worth a word. */
export function useOffline(): boolean {
  const client = useConvex();
  const connected = useSyncExternalStore((cb) => client.subscribeToConnectionState(cb), () => client.connectionState().isWebSocketConnected);
  // known at once, where the socket can take a while to notice
  const network = useSyncExternalStore(onNetwork, () => navigator.onLine);
  const [lost, setLost] = useState(false);
  useEffect(() => {
    if (connected) return;
    const t = setTimeout(() => setLost(true), 4000);
    return () => { clearTimeout(t); setLost(false); };
  }, [connected]);
  return !network || lost;
}

export function StoreProvider({ store, remote, children }: { store: Store; remote: ConvexRemote; children: ReactNode }) {
  const client = useConvex();
  const { isAuthenticated } = useConvexAuth();
  const token = useAuthToken();
  const { signOut } = useAuthActions();
  const me = useQuery(api.sync.me, isAuthenticated ? {} : "skip");

  useEffect(() => { remote.token = token; }, [remote, token]);
  useEffect(() => {
    // a valid token with nobody behind it: the account was deleted, here or on another device
    if (isAuthenticated && me === null) { void store.forget().then(() => signOut()); return; }
    void store.signedIn(isAuthenticated && me ? me : null);
  }, [store, isAuthenticated, me, signOut]);
  useEffect(() => {
    let was = false;
    return client.subscribeToConnectionState((s) => {
      if (s.isWebSocketConnected && !was) void store.send();
      was = s.isWebSocketConnected;
    });
  }, [client, store]);
  useEffect(() => {
    const onFront = () => { if (document.visibilityState === "visible") void store.send(); };
    document.addEventListener("visibilitychange", onFront);
    return () => document.removeEventListener("visibilitychange", onFront);
  }, [store]);
  useEffect(() => { store.onRefused = (e) => toast.error(e); }, [store]);

  const value = useMemo(() => ({ store, act: actions(store) }), [store]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
