import { createBrowserRouter, Link, Navigate, useLocation, useRouteError } from "react-router";
import AppShell from "@/components/shell/AppShell";
import { FullPageLoader, useAuthDecision } from "@/components/shell/Gate";
import { Page } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import DayPage from "@/pages/DayPage";
import FocusPage from "@/pages/Focus";
import GoalPage from "@/pages/Goal";
import Landing from "@/pages/Landing";
import MorePage from "@/pages/More";
import Privacy from "@/pages/Privacy";
import PlanPage from "@/pages/Plan";
import RememberPage from "@/pages/Remember";
import ReviewPage from "@/pages/Review";
import RitualsPage from "@/pages/Rituals";
import StudioPage from "@/pages/Studio";
import StylePage from "@/pages/Style";
import TodayPage from "@/pages/Today";
import TodosPage from "@/pages/Todos";
import YearReviewPage from "@/pages/YearReview";

/** Signed out, "/" is the landing page and everything else leads to it. Signed in, the app. */
function Root() {
  const state = useAuthDecision();
  const { pathname } = useLocation();
  if (state === "loading") return <FullPageLoader />;
  if (state === "out") return pathname === "/" ? <Landing /> : <Navigate to="/" replace />;
  return <AppShell />;
}
const NotFound = () => <Page title="Nothing here" sub="There is no page at this address."><Button asChild size="lg"><Link to="/">Go to Today</Link></Button></Page>;
function RouteError() {
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">This screen could not be shown</h1>
      <p className="mt-1 mb-4 text-muted-foreground">What you entered is still on this device.</p>
      <Button size="lg" onClick={() => window.location.assign("/")}>Go to Today</Button>
    </div>
  );
}

export const router = createBrowserRouter([
  { path: "/privacy", element: <Privacy />, errorElement: <RouteError /> },
  {
    element: <Root />,
    errorElement: <RouteError />,
    children: [{
      errorElement: <RouteError />, // a screen that throws shows this inside the shell
      children: [
        { path: "/", element: <TodayPage /> },
        { path: "/day/:date", element: <DayPage /> },
        { path: "/plan", element: <PlanPage /> },
        { path: "/plan/studio", element: <StudioPage /> },
        { path: "/goals/:key", element: <GoalPage /> },
        { path: "/focus", element: <FocusPage /> },
        { path: "/todos", element: <TodosPage /> },
        { path: "/rituals", element: <RitualsPage /> },
        { path: "/review", element: <ReviewPage /> },
        { path: "/year/:year", element: <YearReviewPage /> },
        { path: "/more", element: <MorePage /> },
        { path: "/more/remember", element: <RememberPage /> },
        { path: "/more/style", element: <StylePage /> },
        { path: "*", element: <NotFound /> },
      ],
    }],
  },
]);
