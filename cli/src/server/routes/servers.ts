/**
 * Server routes (spec 0030): `GET /servers`, `POST /servers/:name/start`,
 * `POST /servers/:name/stop`. They call the supervisor of `../processes.ts`,
 * the same one behind `specsfy servers list|start|stop`. Stopping the panel
 * from the panel itself is refused: it would cut the request in half.
 */
import { ApiFailure } from "../http.ts";
import { serversStatus, startServer, stopServer, assertServerName } from "../processes.ts";
import type { Route } from "../router.ts";

export const serversRoutes: Route[] = [
  { method: "GET", path: "/servers", handler: ({ root }) => serversStatus(root) },
  {
    method: "POST",
    path: "/servers/:name/start",
    handler: ({ root, params }) => startServer(root, params.name),
  },
  {
    method: "POST",
    path: "/servers/:name/stop",
    handler: async ({ root, params }) => {
      const name = assertServerName(params.name);
      if (name === "panel") throw new ApiFailure(400, "invalid_input", "The panel cannot stop itself; use specsfy serve stop panel or Ctrl+C in its terminal.");
      const { stopped: _stopped, ...status } = await stopServer(root, name);
      return status;
    },
  },
];
