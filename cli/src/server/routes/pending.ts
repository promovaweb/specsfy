/**
 * Routes of the contract whose domain modules belong to other specs and are
 * not wired yet. Each answers `501` with `{ error: "not_implemented", spec }`
 * inside the failure envelope, so the panel can show the state and the
 * orchestrator can replace the entry with the real handler later:
 *
 * - spec 0033: mockup feedback and routes (`feedback.json`, `mockup/routes.json`);
 * - spec 0034: Storybook approvals;
 * - spec 0040: changelog and releases;
 * - spec 0041: timeline and trace map;
 * - spec 0042: Hermes agents and findings.
 *
 * To wire one, move its line to a route module and register that module in
 * `../api.ts`; the real route then wins because `pendingRoutes` comes last.
 */
import type { Route } from "../router.ts";

/** One pending route: method, path and the spec that owns it. */
export const PENDING: ReadonlyArray<{ method: Route["method"]; path: string; spec: string }> = [
  { method: "GET", path: "/feedback", spec: "0033" },
  { method: "POST", path: "/feedback", spec: "0033" },
  { method: "PATCH", path: "/feedback/:id", spec: "0033" },
  { method: "GET", path: "/mockup/routes", spec: "0033" },
  { method: "GET", path: "/storybook", spec: "0034" },
  { method: "POST", path: "/storybook/approve", spec: "0034" },
  { method: "GET", path: "/changelog", spec: "0040" },
  { method: "GET", path: "/releases", spec: "0040" },
  { method: "GET", path: "/releases/:version", spec: "0040" },
  { method: "POST", path: "/releases/cut", spec: "0040" },
  { method: "GET", path: "/timeline", spec: "0041" },
  { method: "GET", path: "/trace", spec: "0041" },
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
