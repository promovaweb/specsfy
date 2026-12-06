/**
 * Version routes (specs 0040 and 0041, added to spec 0030): `GET /changelog`,
 * `GET /releases`, `GET /releases/:version`, `POST /releases/cut`,
 * `GET /timeline` and `GET /trace`. They call `domain/v2/changelog.ts`,
 * `releases.ts`, `timeline.ts` and `trace-map.ts`, the modules behind
 * `specsfy changelog|release|timeline|trace`, through the projections of
 * `../projections.ts`. The cut never pushes; the vigil emits
 * `release.changed` when `changelog.json` changes.
 */
import { cutRelease, showRelease } from "../../domain/v2/releases.ts";
import { ApiFailure, optionalString, readBody } from "../http.ts";
import { changelogView, releasesView, releaseView, timelineView, traceView } from "../projections.ts";
import type { Route } from "../router.ts";

export const releasesRoutes: Route[] = [
  { method: "GET", path: "/changelog", handler: ({ root }) => changelogView(root) },
  { method: "GET", path: "/releases", handler: ({ root }) => releasesView(root) },
  { method: "GET", path: "/releases/:version", handler: async ({ root, params }) => releaseView(await showRelease(root, params.version!)) },
  {
    method: "POST",
    path: "/releases/cut",
    handler: async ({ root, request }) => {
      const body = await readBody(request);
      if (body.tag !== undefined && typeof body.tag !== "boolean") throw new ApiFailure(400, "invalid_input", "tag must be a boolean.", { field: "tag" });
      const result = await cutRelease(root, { version: optionalString(body, "version") || undefined, summary: optionalString(body, "summary"), date: optionalString(body, "date") || undefined, tag: body.tag === true });
      return releaseView(result.release);
    },
  },
  {
    method: "GET",
    path: "/timeline",
    handler: ({ root, query }) =>
      timelineView(root, { zone: query.get("zone"), milestone: query.get("milestone"), release: query.get("release"), spec: query.get("spec"), type: query.get("type") }),
  },
  { method: "GET", path: "/trace", handler: ({ root }) => traceView(root) },
];
