import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@convex/_generated/api";
import { isTime } from "@shared/dates";
import { REMIND_AT } from "@shared/remind";
import { field } from "@/components/day/Fields";
import { Card, CardTitle } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { joinPush, leavePush, pushAddress, pushSupport } from "@/lib/push";
import { cn } from "@/lib/utils";
import { useOffline } from "@/store/context";

const zoneHere = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const useReminder = () => useQuery(api.reminder.mine, useConvexAuth().isAuthenticated ? {} : "skip");

/** Someone who travels is reminded by the clock where they last opened the app. Once per opening: two devices left open in
    different zones would otherwise keep changing it back. Nothing to see. */
export function ReminderZone() {
  const r = useReminder();
  const set = useMutation(api.reminder.set);
  const looked = useRef(false);
  useEffect(() => {
    if (!r || looked.current) return;
    looked.current = true;
    const zone = zoneHere();
    if (r.on && r.time && r.zone !== zone) void set({ on: true, time: r.time, zone }).catch(() => {});
  }, [r, set]);
  return null;
}

export function Reminder() {
  const r = useReminder();
  const offline = useOffline();
  const set = useMutation(api.reminder.set);
  const addDevice = useMutation(api.reminder.addDevice);
  const removeDevice = useMutation(api.reminder.removeDevice);
  const [here, setHere] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  useEffect(() => { void pushAddress().then(setHere, () => setHere(null)); }, []);
  // not set up on the server
  if (r && !r.key) return null;

  const support = pushSupport();
  const time = draft ?? r?.time ?? REMIND_AT;
  const on = !!r?.on;
  const thisDevice = !!here && !!r?.devices.includes(here);
  const act = async (f: () => Promise<void>) => {
    setBusy(true);
    try { await f(); } catch { toast.error("That did not go through. Try again in a moment"); } finally { setBusy(false); }
  };
  const join = async () => {
    const d = await joinPush(r!.key!);
    if (d === "denied") { setDenied(true); return false; }
    setDenied(false);
    await addDevice(d);
    setHere(d.endpoint);
    return true;
  };
  const turnOn = () => act(async () => { if (await join()) await set({ on: true, time, zone: zoneHere() }); });
  const turnOff = () => act(async () => {
    await set({ on: false, time, zone: zoneHere() });
    const was = await leavePush();
    if (was) await removeDevice({ endpoint: was });
    setHere(null);
  });
  const saveTime = () => {
    if (draft === null) return;
    if (on && isTime(draft) && draft !== r?.time) void act(async () => { await set({ on: true, time: draft, zone: zoneHere() }); setDraft(null); });
  };

  const blocked = denied || (support === "yes" && Notification.permission === "denied");
  const note = offline ? "You need to be online to change this."
    : support === "install" ? "On an iPhone or iPad this works once HeyBits is on your home screen. In Safari, tap Share, then Add to Home Screen, and turn it on from there."
    : support === "no" ? "This browser can’t show notifications."
    : blocked ? "Notifications for HeyBits are blocked in this browser. Allow them in its settings, then turn this on."
    : null;
  return (
    <Card aria-labelledby="reminder">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <CardTitle id="reminder">Evening reminder</CardTitle>
        <button type="button" role="switch" aria-checked={on} aria-labelledby="reminder" aria-describedby="reminder-about" disabled={!r || busy || offline || (!on && support !== "yes")} onClick={() => void (on ? turnOff() : turnOn())}
          className="group flex h-11 w-14 shrink-0 items-center justify-end rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50">
          <span className="flex h-7 w-12 items-center rounded-full bg-bar p-0.5 transition-colors duration-150 group-aria-checked:bg-done"><span className="switch-knob size-6 rounded-full bg-white shadow-sm group-aria-checked:translate-x-5" /></span>
        </button>
      </div>
      <p id="reminder-about" className="text-sm text-pretty text-muted-foreground">One notification a day, unless you’ve already rated it.</p>
      {note ? <p role="status" className="mt-3 rounded-xl bg-secondary p-3 text-sm text-pretty">{note}</p> : null}
      {on || support === "yes" ? (
        <label className="mt-3 flex items-center justify-between gap-4">Time
          <input type="time" value={time} disabled={!r || offline} onChange={(e) => { if (isTime(e.target.value)) setDraft(e.target.value); }} onBlur={saveTime} className={cn(field, "w-36 text-left")} />
        </label>
      ) : null}
      {on && here !== undefined && !thisDevice && support === "yes" && !blocked ? (
        <div className="mt-3 flex items-center justify-between gap-4 border-t pt-3">
          <p className="text-sm text-pretty text-muted-foreground">It isn’t sent to this device yet.</p>
          <Button size="lg" variant="secondary" className="shrink-0 text-sm" disabled={busy || offline} onClick={() => void act(async () => { await join(); })}>Add this device</Button>
        </div>
      ) : null}
    </Card>
  );
}
