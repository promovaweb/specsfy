/**
 * Server-phase routes (spec 0035): `GET /backend/contract`, `GET /compare`
 * and `POST /compare`. They call `domain/v2/backend.ts` and
 * `domain/v2/compare.ts`, the same modules behind `specsfy backend contract`
 * and `specsfy compare`. `POST /compare` asks the running application for
 * each route and writes `.specsfy/compare.json`; the watcher then emits
 * `files.changed`, which refreshes the `compare` query of the panel.
 * Errors keep their family: no `mockup/routes.json` or an unknown route is
 * 404, no application address is 503.
 */
import { backendContract } from "../../domain/v2/backend.ts";
import { compareRoutes, readCompareFile } from "../../domain/v2/compare.ts";
import type { BackendContractView, CompareLastView, CompareResultView, CompareStatus, RouteComparison } from "../contract.ts";
import { optionalString, readBody } from "../http.ts";
import type { Route } from "../router.ts";

/** Counts of a list of route results by status. */
function countOf(routes: RouteComparison[]): Record<CompareStatus, number> {
  const counts: Record<CompareStatus, number> = { match: 0, different: 0, skipped: 0, error: 0 };
  for (const item of routes) counts[item.status] += 1;
  return counts;
}

export const backendRoutes: Route[] = [
  {
    method: "GET",
    path: "/backend/contract",
    handler: async ({ root, query }): Promise<BackendContractView> => (await backendContract(root, query.get("spec") || null)) as BackendContractView,
  },
  {
    method: "GET",
    path: "/compare",
    handler: async ({ root }): Promise<CompareLastView> => {
      const routes = Object.values((await readCompareFile(root)).data.routes as Record<string, RouteComparison>).sort((a, b) => a.path.localeCompare(b.path));
      return { routes, counts: countOf(routes), updatedAt: routes.map((item) => item.at).sort().at(-1) ?? null };
    },
  },
  {
    method: "POST",
    path: "/compare",
    handler: async ({ root, request }): Promise<CompareResultView> => {
      const body = await readBody(request);
      const value = (key: string) => (body[key] === null ? undefined : optionalString(body, key));
      return (await compareRoutes(root, { route: value("route"), spec: value("spec"), url: value("url") })) as CompareResultView;
    },
  },
];
