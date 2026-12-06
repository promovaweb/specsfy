/**
 * Minimal router of `/api/v1` (spec 0030). A route is a method, a path
 * pattern with `:name` segments and a handler that returns the `data` of the
 * success envelope (or a full `Response`). Thrown `ApiFailure` and
 * `AppError` become the failure envelope.
 */
import { API_BASE } from "./contract.ts";
import { fail, failureResponse, ok } from "./http.ts";
import type { EventHub } from "./events.ts";

/** What a handler receives. */
export interface RouteContext {
  root: string;
  request: Request;
  params: Record<string, string>;
  query: URLSearchParams;
  hub: EventHub;
}

/** One route. */
export interface Route {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Path after `/api/v1`, such as `/specs/:id`. */
  path: string;
  handler: (ctx: RouteContext) => Promise<unknown> | unknown;
}

function match(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split("/").filter(Boolean);
  const b = path.split("/").filter(Boolean);
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i += 1) {
    if (a[i]!.startsWith(":")) params[a[i]!.slice(1)] = decodeURIComponent(b[i]!);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

/** Builds the API handler; returns `null` for paths outside `/api/v1`. */
export function createRouter(routes: readonly Route[], root: string, hub: EventHub) {
  return async (request: Request): Promise<Response | null> => {
    const url = new URL(request.url);
    if (url.pathname !== API_BASE && !url.pathname.startsWith(`${API_BASE}/`)) return null;
    const path = url.pathname.slice(API_BASE.length) || "/";
    let allowed = false;
    for (const route of routes) {
      const params = match(route.path, path);
      if (!params) continue;
      allowed = true;
      if (route.method !== request.method) continue;
      try {
        const result = await route.handler({ root, request, params, query: url.searchParams, hub });
        return result instanceof Response ? result : ok(result);
      } catch (e) {
        return failureResponse(e);
      }
    }
    return allowed ? fail(405, "invalid_input", `Method ${request.method} not allowed on ${path}.`) : fail(404, "not_found", `No route for ${request.method} ${path}.`);
  };
}
