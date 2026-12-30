import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { toast } from "sonner";
import { registerSW } from "virtual:pwa-register";
import { ConfirmProvider } from "@/components/ConfirmDialog";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Toaster } from "@/components/ui/sonner";
import { applyLook, applyTheme, storedLook, storedTheme } from "@/lib/theme";
import { StoreProvider } from "@/store/context";
import { IdbLocal } from "@/store/local";
import { ConvexRemote } from "@/store/remote";
import { Store } from "@/store/store";
import { router } from "./App";
import "./index.css";
// catches the browser's install event before React mounts
import "@/lib/install";

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);
const remote = new ConvexRemote(convex, (import.meta.env.VITE_CONVEX_SITE_URL as string | undefined) ?? (import.meta.env.VITE_CONVEX_URL as string).replace(/\.cloud$/, ".site"));
const store = new Store(new IdbLocal(), remote);

/* ---- new versions: offered, never forced ---- */
const offerUpdate = () => toast("A new version is ready", { id: "sw-update", duration: Infinity, action: { label: "Update", onClick: () => void updateSW(true) } });
let registration: ServiceWorkerRegistration | undefined;
let checkedAt = 0;
// The browser looks for a new version only on a full page load, which an installed app rarely does.
const checkForUpdate = () => {
  if (!registration || !navigator.onLine || Date.now() - checkedAt < 60_000) return;
  checkedAt = Date.now();
  if (registration.waiting) offerUpdate();
  void registration.update().catch(() => {});
};
const updateSW = registerSW({ immediate: true, onNeedRefresh: offerUpdate, onRegisteredSW(_url, r) { registration = r; } });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkForUpdate(); });

applyTheme(storedTheme());
applyLook(storedLook());
// iOS Safari applies :active only once a touchstart listener exists somewhere on the page.
document.addEventListener("touchstart", () => {}, { passive: true });
// Asks the browser not to clear what is waiting to be sent when it runs short of space.
void navigator.storage?.persist?.().catch(() => {});

// the device's own copy first, so the first thing drawn is the day itself
void store.boot().then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <ErrorBoundary>
        <ConvexAuthProvider client={convex}>
          <StoreProvider store={store} remote={remote}>
            <ConfirmProvider>
              <RouterProvider router={router} />
              <Toaster position="bottom-center" offset={{ bottom: "var(--toast-bottom)" }} mobileOffset={{ bottom: "var(--toast-bottom)" }} />
            </ConfirmProvider>
          </StoreProvider>
        </ConvexAuthProvider>
      </ErrorBoundary>
    </StrictMode>,
  );
});
