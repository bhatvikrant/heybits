/** This browser's own part in the evening reminder: asking to notify, and the address it is notified at. */
import { isIOS, isStandalone } from "./install";

/** `install`: an iPhone or iPad only notifies for apps on the home screen. */
export type PushSupport = "yes" | "install" | "no";
export function pushSupport(): PushSupport {
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return "yes";
  return isIOS() && !isStandalone() ? "install" : "no";
}

const ready = () => Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, no) => setTimeout(() => no(new Error("No service worker")), 5000))]);

/** The address this browser already gets notifications at, if it does. */
export async function pushAddress(): Promise<string | null> {
  if (pushSupport() !== "yes" || Notification.permission !== "granted") return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription())?.endpoint ?? null;
}

const bytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
export type PushDevice = { endpoint: string; p256dh: string; auth: string };

/** Asks, straight from a tap. "denied" when the person or the browser says no. */
export async function joinPush(key: string): Promise<PushDevice | "denied"> {
  if ((await Notification.requestPermission()) !== "granted") return "denied";
  const { pushManager } = await ready();
  const wanted = bytes(key);
  const had = await pushManager.getSubscription();
  // one made with another key cannot be used with this one
  const same = had?.options.applicationServerKey && new Uint8Array(had.options.applicationServerKey).join() === wanted.join();
  if (had && !same) await had.unsubscribe();
  const sub = had && same ? had : await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: wanted });
  const { endpoint, keys } = sub.toJSON();
  if (!endpoint || !keys) throw new Error("No address");
  return { endpoint, p256dh: keys.p256dh, auth: keys.auth };
}

/** Stops it in this browser; the address it had, for the server to forget. */
export async function leavePush(): Promise<string | null> {
  if (pushSupport() !== "yes") return null;
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  await sub?.unsubscribe().catch(() => {});
  return sub?.endpoint ?? null;
}
