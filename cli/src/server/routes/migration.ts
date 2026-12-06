/**
 * Migration route (spec 0043): `GET /migration` returns the plan of
 * `specsfy migrate v2 --check`, through `migrationView`. The panel shows
 * the notice on the Overview and never applies the migration: that stays
 * with the command or the `migrate_v2` tool.
 */
import { migrationView } from "../projections.ts";
import type { Route } from "../router.ts";

export const migrationRoutes: Route[] = [
  { method: "GET", path: "/migration", handler: ({ root }) => migrationView(root) },
];
