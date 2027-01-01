import { useEffect } from "react";
import { Link } from "react-router";
import { Logo } from "@/components/shell/Logo";

const sections: { title: string; body: string[] }[] = [
  { title: "What HeyBits keeps", body: [
    "Your name, email address and profile picture, which Google sends when you sign in.",
    "What you enter: habits, tasks, your to-do list, the hours you mark as taken, what waits in your inbox, food, focus sessions, moods, energy, ratings, learnings, notes, photos, goals and your weekly and monthly reflections.",
    "Your settings, including the kinds of quote you like, and the quotes you’ve been shown.",
  ] },
  { title: "Who else handles it", body: [
    "Convex stores it and runs the server. Vercel serves the app. Google signs you in.",
    "Claude, made by Anthropic, picks or writes your daily quote. It gets the kinds you chose, anything you typed about quotes, and the quotes you had lately. It never gets your name, days, habits or photos.",
    "If you turn on the evening reminder, HeyBits also keeps its time, your time zone and an address for each browser it goes to. The notification travels through that browser’s own service, run by Google, Apple, Mozilla or Microsoft. It says nothing about your day.",
    "Nobody else is sent anything. There are no ads and no visitor tracking.",
    "Other people using HeyBits cannot open your days or photos. The person who runs it has access to the database, as with any hosted app.",
  ] },
  { title: "Photos", body: [
    "Photos are made smaller on your device before they are sent. The original never leaves it. A camera photo also loses its hidden details, such as where it was taken.",
    "A photo has no public link. It opens only for the account that added it.",
  ] },
  { title: "On your device", body: [
    "A copy of your days stays in this browser so the app opens with no signal. Signing out clears it.",
    "A focus session that is running, and the stickers on your timetable, stay in this browser and are not sent.",
  ] },
  { title: "Taking it with you, or deleting it", body: [
    "Profile has an Export button that saves everything you’ve entered, photos included.",
    "Profile also has a Delete account button. It removes everything listed here from HeyBits.",
  ] },
];

export default function Privacy() {
  useEffect(() => { document.title = "Privacy · HeyBits"; }, []);
  return (
    <div className="mx-auto min-h-dvh max-w-2xl px-5 pt-[env(safe-area-inset-top,0px)]">
      <header className="flex h-18 items-center"><Link to="/" aria-label="HeyBits home" className="flex min-h-11 items-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"><Logo /></Link></header>
      <main className="pt-4 pb-16">
        <h1 className="text-3xl font-bold tracking-[-0.045em]">Privacy</h1>
        {sections.map((s) => (
          <section key={s.title} className="mt-8">
            <h2 className="text-lg font-semibold">{s.title}</h2>
            <div className="mt-2 max-w-[65ch] space-y-2 leading-normal text-pretty text-muted-foreground">{s.body.map((b) => <p key={b}>{b}</p>)}</div>
          </section>
        ))}
      </main>
    </div>
  );
}
