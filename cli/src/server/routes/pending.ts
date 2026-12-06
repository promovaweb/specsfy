/**
 * Routes whose domain modules belong to other specs and are not wired yet
 * (today only spec 0042, Hermes agents and findings). Each answers `501` with `{ error: "not_implemented", spec }`
 * inside the failure envelope, so the panel can show the state and the
 * orchestrator can replace the entry with the real handler later:
 *
 * - spec 0042: Hermes agents and findings.
 *
 * To wire one, move its line to a route module and register that module in
 * `../api.ts`; the real route then wins because `pendingRoutes` comes last.
 */
import type { Route } from "../router.ts";

/** One pending route: method, path and the spec that owns it. */
export const PENDING: ReadonlyArray<{ method: Route["method"]; path: string; spec: string }> = [
  { method: "GET", path: "/findings", spec: "0042" },
  { method: "PATCH", path: "/findings/:id", spec: "0042" },
  { method: "GET", path: "/hermes", spec: "0042" },
];

/** Body of a pending route. */
export function notImplemented(spec: string, method: string, path: string): Response {
  return new Response(
    JSON.stringify({ ok: false, error: { code: "not_implemented", message: `${method} ${path} belongs to spec ${spec} and is not available yet.`, details: { spec } }, spec }),
    { status: 501, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } },
  );
}

/** Pending routes, answered with 501. */
export const pendingRoutes: Route[] = PENDING.map((item) => ({
  method: item.method,
  path: item.path,
  handler: () => notImplemented(item.spec, item.method, item.path),
}));
