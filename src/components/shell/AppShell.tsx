import { CalendarDays, ChartNoAxesColumn, CircleUserRound, House, Plus } from "lucide-react";
import { useEffect } from "react";
import { NavLink, Outlet, ScrollRestoration, useLocation } from "react-router";
import { applyLook, applyTheme } from "@/lib/theme";
import { openAdd } from "@/lib/add";
import { cn } from "@/lib/utils";
import { AddSheet } from "@/components/day/AddSheet";
import { ReminderZone } from "@/components/more/Reminder";
import { useAppState, useSettings } from "@/store/context";
import { FullPageLoader } from "./Gate";
import { Avatar } from "./Avatar";
import { Logo } from "./Logo";

const tabs = [
  { to: "/", icon: House, label: "Today" },
  { to: "/plan", icon: CalendarDays, label: "Plan" },
  { to: "/review", icon: ChartNoAxesColumn, label: "Review" },
  { to: "/more", icon: CircleUserRound, label: "Profile" },
];
/** The tab a screen is reached from: a past day and the year in review belong to Review, a goal, the food log, the to-do list and the room to Today. */
const isActive = (pathname: string, to: string) =>
  (to === "/" ? pathname === "/" || /^\/(goals|focus|room|food|todos)/.test(pathname) : pathname.startsWith(to) || (to === "/review" && /^\/(day|year)\//.test(pathname)));

export default function AppShell() {
  const { pathname } = useLocation();
  const { loaded } = useAppState();
  const settings = useSettings();
  const theme = settings?.theme;
  const { accent, tint, pattern, corners, trueBlack } = settings ?? {};
  useEffect(() => { if (theme) applyTheme(theme); }, [theme]);
  // once the account is here its own look applies, the usual one included, not what someone before left on this device
  useEffect(() => { if (loaded) applyLook({ accent, tint, pattern, corners, trueBlack }); }, [loaded, accent, tint, pattern, corners, trueBlack]);
  if (!loaded) return <FullPageLoader />;
  return (
    <div className="page-pattern flex min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:ring-2 focus:ring-ring">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh w-52 shrink-0 flex-col self-start border-r px-3 py-6 md:flex">
        <div className="px-3 pb-5"><Logo /></div>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {tabs.map((t) => {
            const active = isActive(pathname, t.to);
            return (
              <NavLink key={t.to} to={t.to} aria-current={active ? "page" : undefined}
                className={cn("flex min-h-11 items-center gap-3 rounded-pill px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50", active ? "bg-secondary" : "text-muted-foreground hover:bg-secondary/60")}>
                {t.to === "/more" ? <Avatar className="-mx-0.5 size-5.5 text-[0.6875rem]" /> : <t.icon className="size-4.5" aria-hidden />}{t.label}
              </NavLink>
            );
          })}
          <button type="button" onClick={() => openAdd()} className="mt-3 flex min-h-11 items-center gap-3 rounded-pill bg-lime px-4 text-sm font-bold text-ink outline-none focus-visible:ring-3 focus-visible:ring-ring/60"><Plus className="size-4.5" strokeWidth={2.6} aria-hidden />Add</button>
        </nav>
      </aside>
      {/* room below the last card for the tab bar on a phone */}
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 pb-[var(--tabbar-h)] outline-none md:pb-0"><Outlet /></main>
      <nav aria-label="Main" className="tab-bar pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] md:hidden">
        <div className="pointer-events-auto mx-auto grid h-17 max-w-md grid-cols-5 rounded-pill border bg-background/90 p-1 shadow-[0_6px_24px_-8px_rgb(0_0_0/0.25)] backdrop-blur-md">
          {tabs.slice(0, 2).map((t) => <Tab key={t.to} tab={t} active={isActive(pathname, t.to)} />)}
          <button type="button" onClick={() => openAdd()} className="flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-pill text-[0.6875rem] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/60">
            <span className="flex size-7 items-center justify-center rounded-full bg-lime text-ink"><Plus className="size-4.5" strokeWidth={2.6} aria-hidden /></span>Add
          </button>
          {tabs.slice(2).map((t) => <Tab key={t.to} tab={t} active={isActive(pathname, t.to)} />)}
        </div>
      </nav>
      <AddSheet />
      <ReminderZone />
      <ScrollRestoration />
    </div>
  );
}

function Tab({ tab: t, active }: { tab: (typeof tabs)[number]; active: boolean }) {
  return (
    <NavLink to={t.to} aria-current={active ? "page" : undefined}
      className={cn("flex min-w-0 flex-col items-center justify-center gap-1 rounded-pill text-[0.6875rem] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/60", active && "bg-card")}>
      {t.to === "/more" ? <Avatar className={cn("size-5.5 text-xs", active && "outline-2 outline-foreground")} /> : <t.icon className={cn("size-5.5", active && t.to === "/" && "fill-current [&>path:first-child]:stroke-background")} strokeWidth={active ? 2.4 : 1.9} aria-hidden />}{t.label}
    </NavLink>
  );
}
