import { CalendarDays, ChartNoAxesColumn, CircleCheck, Settings2 } from "lucide-react";
import { useEffect } from "react";
import { NavLink, Outlet, ScrollRestoration, useLocation } from "react-router";
import { applyLook, applyTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { ReminderZone } from "@/components/more/Reminder";
import { useAppState, useSettings } from "@/store/context";
import { FullPageLoader } from "./Gate";
import { Logo } from "./Logo";

const tabs = [
  { to: "/", icon: CircleCheck, label: "Today" },
  { to: "/plan", icon: CalendarDays, label: "Plan" },
  { to: "/review", icon: ChartNoAxesColumn, label: "Review" },
  { to: "/more", icon: Settings2, label: "More" },
];
/** The tab a screen is reached from: a past day and the year in review belong to Review. */
const isActive = (pathname: string, to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to) || (to === "/review" && /^\/(day|year)\//.test(pathname)));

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
                className={cn("flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50", active ? "bg-secondary" : "text-muted-foreground hover:bg-secondary/60")}>
                <t.icon className="size-4.5" aria-hidden />{t.label}
              </NavLink>
            );
          })}
        </nav>
      </aside>
      {/* room below the last card for the tab bar on a phone */}
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 pb-[var(--tabbar-h)] outline-none md:pb-0"><Outlet /></main>
      <nav aria-label="Main" className="tab-bar fixed inset-x-0 bottom-0 z-40 border-t bg-background pb-[env(safe-area-inset-bottom,0px)] md:hidden">
        <div className="mx-auto grid h-14 max-w-xl grid-cols-4">
          {tabs.map((t) => {
            const active = isActive(pathname, t.to);
            return (
              <NavLink key={t.to} to={t.to} aria-current={active ? "page" : undefined}
                className={cn("flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset", active ? "text-foreground" : "text-muted-foreground")}>
                <t.icon className="size-5.5" strokeWidth={active ? 2.3 : 1.8} aria-hidden />{t.label}
              </NavLink>
            );
          })}
        </div>
      </nav>
      <ReminderZone />
      <ScrollRestoration />
    </div>
  );
}
