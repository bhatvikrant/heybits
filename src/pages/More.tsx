import { useAuthActions } from "@convex-dev/auth/react";
import { useConvex } from "convex/react";
import { applyLook } from "@/lib/theme";
import { ChevronRight } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { api } from "@convex/_generated/api";
import { DAY_START } from "@shared/dates";
import type { Habit } from "@shared/model";
import { isStopped, reschedule, scheduleOn, streak } from "@shared/rules";
import { useConfirm } from "@/components/ConfirmDialog";
import { daysText } from "@/components/day/DayPicker";
import { EditHabit } from "@/components/day/EditDialogs";
import { AREA_LABEL } from "@/components/day/Fields";
import { ExportCard } from "@/components/more/Export";
import { Reminder } from "@/components/more/Reminder";
import { QuoteKinds } from "@/components/quote/QuoteKinds";
import { Avatar } from "@/components/shell/Avatar";
import { Card, CardTitle, Page } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { habitIcon } from "@/lib/icons";
import { useInstall } from "@/lib/install";
import { leavePush } from "@/lib/push";
import { runText, when } from "@/lib/when";
import { EVERY_DAY } from "@/store/actions";
import { RememberRow } from "./Remember";
import { useActions, useAppState, useOffline, useSettings, useStore, useToday } from "@/store/context";

const hour = (h: number) => (h === 0 ? "Midnight" : `0${h}:00`);

function Row({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 py-2">
      <div className="min-w-0"><div>{label}</div>{hint ? <div className="text-sm text-pretty text-muted-foreground">{hint}</div> : null}</div>
      {children}
    </div>
  );
}

function Me() {
  const { profile } = useAppState();
  const name = profile?.name ?? profile?.email;
  if (!name) return null;
  return (
    <div className="mb-1 flex items-center gap-3.5">
      <Avatar className="size-16 text-2xl" />
      <div className="min-w-0 leading-snug"><p className="text-xl font-bold tracking-[-0.035em] wrap-anywhere">{name}</p>{profile?.name && profile.email ? <p className="text-sm text-muted-foreground wrap-anywhere">{profile.email}</p> : null}</div>
    </div>
  );
}

export default function MorePage() {
  return (
    <Page title="Profile">
      <div className="grid gap-3">
        <Me />
        <RememberRow />
        <Habits />
        <Preferences />
        <Reminder />
        <QuoteCard />
        <ExportCard />
        <Account />
        <p className="px-1 text-sm text-muted-foreground"><Link to="/privacy" className="inline-flex min-h-11 items-center underline decoration-from-font underline-offset-4 hover:text-foreground">Privacy</Link><span className="ml-3">Version {import.meta.env.VITE_APP_VERSION}</span></p>
      </div>
    </Page>
  );
}

function Habits() {
  const { data } = useAppState();
  const today = useToday();
  const act = useActions();
  const [editing, setEditing] = useState<Habit | null>(null);
  const { active, stopped } = useMemo(() => {
    const all = [...data.habits.values()].sort((a, b) => a.order - b.order);
    // one stopped before it was ever done has nothing to look back on
    const done = new Set([...data.ticks.values()].filter((t) => t.state === "done").map((t) => t.habit));
    return { active: all.filter((h) => !isStopped(h, today)), stopped: all.filter((h) => isStopped(h, today) && done.has(h.key)) };
  }, [data.habits, data.ticks, today]);
  const name = (h: Habit, hint: string, cue?: string) => {
    const Icon = habitIcon(h.icon);
    return (
      <span className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <span className="min-w-0"><span className="block wrap-anywhere">{h.name}</span>{cue ? <span className="block text-sm wrap-anywhere">{cue}</span> : null}<span className="block text-sm text-muted-foreground">{hint}</span></span>
      </span>
    );
  };
  return (
    <Card aria-labelledby="habits">
      <CardTitle id="habits">Habits</CardTitle>
      {active.length ? (
        <ul className="mt-1 divide-y">
          {active.map((h) => {
            const { longest, unit } = streak(h, data.ticks, today);
            return (
              <li key={h.key} className="flex items-center gap-2 py-2">
                {name(h, [daysText(scheduleOn(h, today) ?? { days: [] }), h.area ? AREA_LABEL[h.area] : null, longest > 1 ? `best run ${runText(longest, unit)}` : null].filter(Boolean).join(", "), when(h.time, h.cue))}
                <Button variant="ghost" size="lg" className="px-3 text-sm" aria-label={`Edit ${h.name}`} onClick={() => setEditing(h)}>Edit</Button>
                <Button variant="ghost" size="lg" className="-mr-3 px-3 text-sm text-muted-foreground" aria-label={`Stop ${h.name}`}
                  onClick={() => { act.stopHabit(h, today); toast(`${h.name} stopped`, { duration: 6000, action: { label: "Undo", onClick: () => act.setSchedules(h, h.schedules) } }); }}>Stop</Button>
              </li>
            );
          })}
        </ul>
      ) : <p className="mt-1 text-sm text-pretty text-muted-foreground">None yet. Type one on Today and pick how often it comes back.</p>}
      {stopped.length ? (
        <>
          <h3 className="mt-4 text-sm font-medium text-muted-foreground">Stopped</h3>
          <ul className="mt-1 divide-y">
            {stopped.map((h) => {
              const last = h.schedules.filter((s) => s.days.length).at(-1) ?? { days: EVERY_DAY, times: undefined };
              return (
                <li key={h.key} className="flex items-center gap-2 py-2">
                  {name(h, "Its past days are kept")}
                  <Button variant="ghost" size="lg" className="-mr-3 px-3 text-sm" aria-label={`Start ${h.name} again`} onClick={() => act.setSchedules(h, reschedule(h.schedules, today, last.days, last.times))}>Start again</Button>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
      <EditHabit habit={editing} today={today} onClose={() => setEditing(null)} />
    </Card>
  );
}

function Preferences() {
  const act = useActions();
  const settings = useSettings();
  const install = useInstall();
  return (
    <Card aria-labelledby="prefs">
      <CardTitle id="prefs">Preferences</CardTitle>
      <div className="mt-1 divide-y">
        <Row label={<label htmlFor="day-start">A day ends at</label>} hint="Until then, what you tick counts for the evening before.">
          <select id="day-start" value={settings?.dayStart ?? DAY_START} onChange={(e) => act.setSettings({ dayStart: Number(e.target.value) })}
            className="h-11 shrink-0 rounded-lg border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 pointer-fine:text-sm">
            {[0, 1, 2, 3, 4, 5, 6].map((h) => <option key={h} value={h}>{hour(h)}</option>)}
          </select>
        </Row>
        <Link to="/more/style" className="-mx-2 flex min-h-14 items-center justify-between gap-4 rounded-xl px-2 py-2 outline-none hover:bg-secondary/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary">
          <span className="min-w-0"><span className="block">Style</span><span className="block text-sm text-pretty text-muted-foreground">Theme, colours, pattern and corners</span></span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </Link>
        {install.canPrompt ? <Row label="Install HeyBits" hint="Opens from your home screen, full screen."><Button size="lg" variant="secondary" className="text-sm" onClick={() => void install.install()}>Install</Button></Row> : null}
        {install.manual ? <Row label="Add to your home screen" hint="In Safari, tap Share, then Add to Home Screen." /> : null}
      </div>
    </Card>
  );
}

function QuoteCard() {
  return (
    <Card aria-labelledby="quote-kinds">
      <CardTitle id="quote-kinds">Daily quote</CardTitle>
      <p className="mt-0.5 mb-3 text-sm text-pretty text-muted-foreground">Pick any mix, or none for a bit of everything.</p>
      <QuoteKinds labelledBy="quote-kinds" />
    </Card>
  );
}

function Account() {
  const { profile, pending } = useAppState();
  const store = useStore();
  const convex = useConvex();
  const offline = useOffline();
  const confirm = useConfirm();
  const { signOut } = useAuthActions();
  const [busy, setBusy] = useState(false);

  const leave = async () => {
    if (pending && !(await confirm({ title: "Sign out and lose unsaved changes?", description: "Some of what you entered has not been sent yet. Signing out clears this device, and it would be gone.", action: "Sign out anyway" }))) return;
    setBusy(true);
    // whoever uses this browser next should not get your reminder
    const was = await leavePush().catch(() => null);
    if (was) await Promise.race([convex.mutation(api.reminder.removeDevice, { endpoint: was }).catch(() => {}), new Promise((r) => setTimeout(r, 2000))]);
    await signOut();
    await store.forget();
    applyLook({});
  };
  const remove = async () => {
    if (!(await confirm({ title: "Delete your account?", description: "Every day, habit and photo is deleted for good. This cannot be undone.", action: "Delete everything" }))) return;
    setBusy(true);
    try {
      await convex.mutation(api.account.remove, { confirm: "DELETE" });
    } catch {
      toast.error("Your account could not be deleted. Try again in a moment");
      setBusy(false);
      return;
    }
    await leavePush().catch(() => null);
    await signOut().catch(() => {});
    await store.forget();
  };
  return (
    <Card aria-labelledby="account">
      <CardTitle id="account">Account</CardTitle>
      <div className="mt-1 divide-y">
        <Row label={<span className="wrap-anywhere">{profile?.name ?? profile?.email ?? "Signed in"}</span>} hint={profile?.name ? <span className="wrap-anywhere">{profile.email}</span> : undefined}>
          <Button size="lg" variant="secondary" className="text-sm" disabled={busy} onClick={() => void leave()}>Sign out</Button>
        </Row>
        <Row label="Delete account" hint={offline ? "You need to be online for this." : "Removes everything you have entered."}>
          <Button size="lg" variant="destructive" className="text-sm" disabled={busy || offline} onClick={() => void remove()}>Delete</Button>
        </Row>
      </div>
    </Card>
  );
}
