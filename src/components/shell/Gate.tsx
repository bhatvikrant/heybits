import { useConvexAuth as useTokenAuth } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import { useAppState, useOffline } from "@/store/context";
import { Logo } from "./Logo";

export function FullPageLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center" aria-busy="true" aria-label="Loading HeyBits">
      <div className="motion-safe:animate-pulse"><Logo size={32} /></div>
    </div>
  );
}

/**
 * Two views of "signed in": the token stored on this device, and the server having accepted it.
 * With this account's days already on the device the stored token is enough, so the app opens at
 * once, connected or not. On a new device we wait for the server. A token that turns out to be
 * stale is cleared on the next refresh and the landing page shows. (UnSplit's rule, minus the wait.)
 */
export function useAuthDecision(): "loading" | "in" | "out" {
  const token = useTokenAuth();
  const server = useConvexAuth();
  const offline = useOffline();
  const { loaded, profile } = useAppState();
  if (server.isAuthenticated) return "in";
  if (!token.isLoading && !token.isAuthenticated) return "out";
  if (token.isAuthenticated && (offline || (loaded && profile))) return "in";
  return "loading";
}
