/**
 * Agent routes (spec 0029 through spec 0030): `GET /agents` and
 * `PUT /agents`. The write replaces roles and overrides through `setRole`,
 * `unsetRole` and `setOverride`, so the validation of `specsfy agents set`
 * and `specsfy agents override` applies to the panel too.
 */
import { readAgentsFile, ROLES, setOverride, setRole, unsetRole } from "../../domain/v2/agents-file.ts";
import { ApiFailure, readBody } from "../http.ts";
import type { Route } from "../router.ts";
import { agentsView } from "../views.ts";

export const agentsRoutes: Route[] = [
  { method: "GET", path: "/agents", handler: ({ root }) => agentsView(root) },
  {
    method: "PUT",
    path: "/agents",
    handler: async ({ root, request }) => {
      const body = await readBody(request);
      const roles = body.roles ?? {};
      const overrides = body.overrides ?? [];
      if (typeof roles !== "object" || Array.isArray(roles)) throw new ApiFailure(400, "invalid_input", "roles must be an object keyed by role.", { field: "roles" });
      if (!Array.isArray(overrides)) throw new ApiFailure(400, "invalid_input", "overrides must be an array.", { field: "overrides" });
      for (const role of Object.keys(roles)) {
        if (!(ROLES as readonly string[]).includes(role)) throw new ApiFailure(400, "invalid_input", `Unknown role: ${role}.`, { accepted: [...ROLES] });
      }
      for (const role of ROLES) {
        const assignment = (roles as Record<string, Record<string, unknown> | null | undefined>)[role];
        if (assignment) await setRole(root, role, assignment);
        else await unsetRole(root, role);
      }
      const existing = (await readAgentsFile(root)).data.overrides;
      for (const item of existing) await setOverride(root, { spec: item.spec, task: item.task ?? null, remove: true });
      for (const item of overrides as Array<Record<string, unknown>>) {
        if (typeof item?.spec !== "string") throw new ApiFailure(400, "invalid_input", "Each override needs spec.", { field: "overrides" });
        await setOverride(root, { ...item, spec: item.spec, task: typeof item.task === "string" ? item.task : null });
      }
      return agentsView(root);
    },
  },
];
