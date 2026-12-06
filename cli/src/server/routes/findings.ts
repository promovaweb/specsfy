/**
 * Hermes routes (spec 0042): `GET /findings`, `PATCH /findings/:id` and
 * `GET /hermes`. They call `domain/v2/findings.ts` and `domain/v2/hermes.ts`,
 * the same modules behind `specsfy findings` and `specsfy hermes status`.
 * Approving a finding in the panel creates the inbox capture or the spec
 * comment; the watcher then emits `finding.created`, `comment.created` and
 * `files.changed` as for any other change.
 */
import { listFindings, setFinding } from "../../domain/v2/findings.ts";
import { hermesStatus } from "../../domain/v2/hermes.ts";
import type { Finding, FindingsView, HermesView } from "../contract.ts";
import { optionalString, readBody, requiredString } from "../http.ts";
import type { Route } from "../router.ts";

export const findingsRoutes: Route[] = [
  {
    method: "GET",
    path: "/findings",
    handler: async ({ root, query }): Promise<FindingsView> => {
      const data = await listFindings(root, { status: query.get("status") || undefined, agent: query.get("agent") || undefined, severity: query.get("severity") || undefined });
      return data as FindingsView;
    },
  },
  {
    method: "PATCH",
    path: "/findings/:id",
    handler: async ({ root, params, request }): Promise<Finding> => {
      const body = await readBody(request);
      const resolution = body.resolution === null ? undefined : optionalString(body, "resolution");
      const spec = body.spec === null ? undefined : optionalString(body, "spec");
      return (await setFinding(root, params.id!, { status: requiredString(body, "status"), resolution, ...(spec ? { spec } : {}) })) as Finding;
    },
  },
  {
    method: "GET",
    path: "/hermes",
    handler: async ({ root }): Promise<HermesView> => (await hermesStatus(root)) as HermesView,
  },
];
