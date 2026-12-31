import { useAuthActions } from "@convex-dev/auth/react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { RunArt } from "@/components/art/Bit";
import { ItemRow } from "@/components/day/ItemRow";
import { MoodPicker } from "@/components/day/Mood";
import { Logo } from "@/components/shell/Logo";
import { Card, CardTitle } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import type { Mood } from "@shared/model";

declare global {
  interface Window {
    /** Test-only sign-in hook, set in dev and VITE_E2E_AUTH builds. */
    __e2eSignIn?: (params: Record<string, string>) => Promise<void>;
  }
}

function useGoogle() {
  const { signIn } = useAuthActions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  // The e2e suite cannot drive Google's sign-in, so it calls this; it reaches the Password provider in
  // convex/auth.ts, which exists only on a local deployment. Production builds compile it out.
  useEffect(() => {
    if (!import.meta.env.DEV && !import.meta.env.VITE_E2E_AUTH) return;
    window.__e2eSignIn = (params) => signIn("password", params).then(() => undefined);
  }, [signIn]);
  // coming back with the browser's Back button must not leave the button stuck
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false); };
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);
  const go = () => {
    setBusy(true);
    setError(false);
    signIn("google", { redirectTo: "/" }).catch(() => { setError(true); setBusy(false); });
  };
  return { go, busy, error };
}

export default function Landing() {
  const { go, busy, error } = useGoogle();
  useEffect(() => { document.title = "HeyBits: keep track of your days"; }, []);
  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 pt-[env(safe-area-inset-top,0px)]">
      <header className="flex h-18 items-center"><Logo /></header>
      <main className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-16">
        <div>
          <RunArt className="mb-4 h-36 lg:h-48" />
          <h1 className="text-[2.5rem] leading-[1.08] font-bold tracking-[-0.05em] sm:text-[3.25rem]">Two minutes a day, and you’ll remember the year.</h1>
          <p className="mt-4 max-w-md text-lg leading-normal text-pretty text-muted-foreground">Plan the week by the hour, tick off what you did, and see how far along your goals you are. Keep a photo and something you learned.</p>
          <Button size="lg" className="mt-7 h-12 px-6" onClick={go} disabled={busy}>{busy ? "Opening Google…" : "Continue with Google"}</Button>
          {error ? <p role="alert" className="mt-3 text-sm text-destructive">Google sign-in did not open. Check your connection and try again.</p> : null}
          <p className="mt-4 text-sm text-pretty text-muted-foreground">Free. Works with no signal once you’ve signed in.</p>
        </div>
        <Demo />
      </main>
      <footer className="pb-[calc(1rem+env(safe-area-inset-bottom,0px))] text-sm text-muted-foreground"><Link to="/privacy" className="inline-flex min-h-11 items-center underline decoration-from-font underline-offset-4 hover:text-foreground">Privacy</Link></footer>
    </div>
  );
}

const SAMPLE = [{ name: "Exercise", fill: "bg-lime", streak: 6 }, { name: "Read ten pages", fill: "bg-peach", streak: 3 }, { name: "Drink water", fill: "bg-blue", streak: 0 }, { name: "Call the bank", fill: "bg-yellow", streak: 0 }];

/** The real list, to try before signing in. Nothing here is kept. */
function Demo() {
  const [done, setDone] = useState([true, false, false, false]);
  const [mood, setMood] = useState<Mood | null>("good");
  const n = done.filter(Boolean).length;
  return (
    <section aria-label="Try it" className="grid min-w-0 gap-3">
      <Card><CardTitle id="demo-mood">How are you today?</CardTitle><MoodPicker labelledBy="demo-mood" value={mood ?? undefined} onChange={setMood} /></Card>
      <div>
        <div className="flex items-baseline justify-between"><CardTitle>To do</CardTitle><p className="text-sm tabular text-muted-foreground">{n === 4 ? <span className="font-medium text-done">All 4 done</span> : `${n} of 4`}</p></div>
        <div aria-hidden="true" className="mt-2.5 mb-2 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="bar-fill h-full rounded-full bg-done" style={{ transform: `translateX(${n * 25 - 100}%)` }} /></div>
        <ul className="grid gap-2">
          {SAMPLE.map((s, i) => {
            return <ItemRow key={s.name} name={s.name} fill={s.fill} streak={s.streak ? { count: s.streak + (done[i] && i ? 1 : 0), unit: "day" } : undefined} state={done[i] ? "done" : "none"} onToggle={() => setDone(done.map((d, j) => (j === i ? !d : d)))} />;
          })}
        </ul>
      </div>
    </section>
  );
}
