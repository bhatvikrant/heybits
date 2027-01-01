import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { PeekArt } from "@/components/art/Bit";
import { Page } from "@/components/shell/Page";
import { cn } from "@/lib/utils";

/** Nothing here is ticked or counted: it is only for reading again. */
const PARTS: { name: string; fill: string; lines: string[] }[] = [
  { name: "Body", fill: "bg-lime", lines: [
    "Wake up in Brahma Muhurat", "Warm water before caffeine", "Oil before a bath", "Haldi doodh in the evening",
    "A light, sattvic dinner, early", "Yoga daily", "Walk after every meal", "Strength training 3 times a week",
  ] },
  { name: "Mind", fill: "bg-blue", lines: [
    "Dhyan daily, to calm the mind", "Journal before a big decision", "One screen-free hour daily", "Have hard conversations early",
    "Write 3 gratitudes nightly", "No phone in bed", "Say no without guilt",
  ] },
  { name: "Glow", fill: "bg-peach", lines: [
    "Massage for glowing skin", "Oil hair every week", "Face mask once a week", "SPF every morning",
    "Weekly head-to-toe grooming", "Lay out tomorrow’s outfit tonight", "Less makeup, more skincare", "Trim nails every Sunday",
  ] },
  { name: "Growth", fill: "bg-teal", lines: [
    "Read 10 pages daily", "2 hours a week on a new skill", "Listen to one podcast weekly", "Teach what you learn",
    "Review your goals monthly", "One new experience monthly", "Learn from women ahead of you", "Write ideas down immediately",
  ] },
  { name: "Life", fill: "bg-yellow", lines: [
    "Plan your week every Sunday", "Save first on payday", "Finish one avoided task daily", "Declutter one corner weekly",
    "Protect your morning", "Automate bills and savings", "Phone on DND in a focus block", "No notifications in the first hour",
  ] },
];

export default function RememberPage() {
  return (
    <Page title="Remember" back={{ to: "/more", label: "Back to Profile" }} wide>
      <div className="relative gap-4 lg:columns-2">
        <PeekArt className="absolute right-3 bottom-full h-12 lg:right-auto lg:left-[calc(50%-6.5rem)]" />
        {PARTS.map((p) => (
          <section key={p.name} aria-labelledby={`part-${p.name}`} className={cn("poster mb-3 break-inside-avoid rounded-3xl px-5 pt-4 pb-2 lg:mb-4", p.fill)}>
            <h2 id={`part-${p.name}`} className="text-[2rem] leading-none font-bold tracking-[-0.05em]">{p.name}</h2>
            <ul className="mt-3 divide-y border-t">
              {p.lines.map((l) => <li key={l} className="py-2.5 leading-snug font-medium text-pretty">{l}</li>)}
            </ul>
          </section>
        ))}
      </div>
    </Page>
  );
}

/** The way there from Profile. */
export function RememberRow() {
  return (
    <Link to="/more/remember" className="flex min-h-17 items-center gap-3 rounded-2xl bg-card p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-[color-mix(in_oklch,var(--card),var(--foreground)_6%)]">
      <span className="min-w-0 flex-1 leading-snug"><span className="block font-bold tracking-[-0.02em]">Always remember</span><span className="block text-sm text-muted-foreground">{PARTS.map((p) => p.name).join(", ")}</span></span>
      <span aria-hidden="true" className="flex h-9 shrink-0 gap-0.5">{PARTS.map((p) => <i key={p.name} className={cn("w-2 rounded-full", p.fill)} />)}</span>
      <ChevronRight className="size-4.5 shrink-0" aria-hidden />
    </Link>
  );
}
