/**
 * Route table of `/api/v1` (spec 0030). The order matters only for the
 * pending routes, which come last so a real route registered earlier for the
 * same path wins. `GET /events` is the Server-Sent Events stream.
 */
import { agentsRoutes } from "./routes/agents.ts";
import { backendRoutes } from "./routes/backend.ts";
import { commentsRoutes } from "./routes/comments.ts";
import { filesRoutes } from "./routes/files.ts";
import { findingsRoutes } from "./routes/findings.ts";
import { listsRoutes } from "./routes/lists.ts";
import { migrationRoutes } from "./routes/migration.ts";
import { mockupRoutes } from "./routes/mockup.ts";
import { pendingRoutes } from "./routes/pending.ts";
import { projectRoutes } from "./routes/project.ts";
import { releasesRoutes } from "./routes/releases.ts";
import { serversRoutes } from "./routes/servers.ts";
import { specsRoutes } from "./routes/specs.ts";
import { timeRoutes } from "./routes/time.ts";
import type { Route } from "./router.ts";

const eventsRoute: Route = { method: "GET", path: "/events", handler: ({ hub, request }) => hub.stream(request.signal) };

/** Every route of the API, real ones first. */
export const apiRoutes: readonly Route[] = [
  ...projectRoutes,
  ...specsRoutes,
  ...listsRoutes,
  ...filesRoutes,
  ...timeRoutes,
  ...agentsRoutes,
  ...commentsRoutes,
  ...serversRoutes,
  ...releasesRoutes,
  ...mockupRoutes,
  ...backendRoutes,
  ...findingsRoutes,
  ...migrationRoutes,
  eventsRoute,
  ...pendingRoutes,
];
