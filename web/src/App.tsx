/**
 * Route table and providers. Screens are lazy loaded so the first paint only
 * ships the shell and the overview.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { lazy, Suspense, useState, type ReactNode } from "react";
import { Outlet, type RouteObject } from "react-router";
import { EventsProvider } from "./api/events";
import { AppShell } from "./components/layout/app-shell";
import { LoadingState } from "./components/states";
import { ThemeProvider } from "./components/theme";
import { TooltipProvider } from "./components/ui/tooltip";
import { Page } from "./components/page";
import { OverviewScreen } from "./screens/overview";

const SpecsScreen = lazy(() => import("./screens/specs"));
const SpecScreen = lazy(() => import("./screens/spec"));
const BacklogScreen = lazy(() => import("./screens/backlog"));
const MilestonesScreen = lazy(() => import("./screens/milestones"));
const TimelineScreen = lazy(() => import("./screens/timeline"));
const ReleasesScreen = lazy(() => import("./screens/releases"));
const FilesScreen = lazy(() => import("./screens/files"));
const TimesheetScreen = lazy(() => import("./screens/timesheet"));
const AgentsScreen = lazy(() => import("./screens/agents"));
const FindingsScreen = lazy(() => import("./screens/findings"));
const MockupScreen = lazy(() => import("./screens/mockup"));
const StorybookScreen = lazy(() => import("./screens/storybook"));
const ServersScreen = lazy(() => import("./screens/servers"));
const NotFoundScreen = lazy(() => import("./screens/not-found"));

export function createQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: 1, refetchOnWindowFocus: false } } });
}

/** Providers shared by the app and the tests. */
export function Providers({ children, client }: { children: ReactNode; client?: QueryClient }) {
  const [queryClient] = useState(() => client ?? createQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <TooltipProvider>
            <EventsProvider>{children}</EventsProvider>
          </TooltipProvider>
        </MotionConfig>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

function Root() {
  return (
    <Providers>
      <AppShell>
        <Suspense fallback={<Page><LoadingState /></Page>}>
          <Outlet />
        </Suspense>
      </AppShell>
    </Providers>
  );
}

export const screenRoutes: RouteObject[] = [
  { index: true, element: <OverviewScreen /> },
  { path: "specs", element: <SpecsScreen /> },
  { path: "specs/:id", element: <SpecScreen /> },
  { path: "backlog", element: <BacklogScreen /> },
  { path: "milestones", element: <MilestonesScreen /> },
  { path: "timeline", element: <TimelineScreen /> },
  { path: "releases", element: <ReleasesScreen /> },
  { path: "files", element: <FilesScreen /> },
  { path: "timesheet", element: <TimesheetScreen /> },
  { path: "agents", element: <AgentsScreen /> },
  { path: "findings", element: <FindingsScreen /> },
  { path: "mockup", element: <MockupScreen /> },
  { path: "storybook", element: <StorybookScreen /> },
  { path: "servers", element: <ServersScreen /> },
  { path: "*", element: <NotFoundScreen /> },
];

export const routes: RouteObject[] = [{ path: "/", element: <Root />, children: screenRoutes }];
