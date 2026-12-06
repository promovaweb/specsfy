/**
 * Spec and task routes (spec 0030): list, detail with Markdown and
 * `spec.json` data, task status and flag, and the state transition. Writes
 * go through `setStatus`, `setTaskFlag` and `transitionSpec`, the functions
 * behind `specsfy tasks status|flag` and `specsfy specs transition`.
 */
import { resolveSpecPath } from "../../core/project.ts";
import { transitionSpec, type SpecFolder } from "../../domain/lifecycle.ts";
import { setTaskFlag } from "../../domain/v2/spec-file.ts";
import { setStatus } from "../../domain/v2/task-status.ts";
import { ApiFailure, optionalString, readBody } from "../http.ts";
import type { Route } from "../router.ts";
import { specDetail, specList, taskDetail } from "../views.ts";

export const specsRoutes: Route[] = [
  { method: "GET", path: "/specs", handler: ({ root }) => specList(root) },
  { method: "GET", path: "/specs/:id", handler: ({ root, params }) => specDetail(root, params.id!) },
  {
    method: "POST",
    path: "/specs/:id/tasks/:task/status",
    handler: async ({ root, params, request }) => {
      const body = await readBody(request);
      const status = optionalString(body, "status");
      if (!status) throw new ApiFailure(400, "invalid_input", "Missing field: status.", { field: "status" });
      const specPath = await resolveSpecPath(root, params.id!);
      await setStatus(root, specPath, params.task!, status, {
        flag: optionalString(body, "flag"),
        agent: optionalString(body, "agent"),
        noTime: body.noTime === true,
        parallel: body.parallel === true,
        dismiss: optionalString(body, "dismiss"),
      });
      return taskDetail(root, params.id!, params.task!);
    },
  },
  {
    method: "POST",
    path: "/specs/:id/tasks/:task/flag",
    handler: async ({ root, params, request }) => {
      const body = await readBody(request);
      if (body.text !== null && typeof body.text !== "string") throw new ApiFailure(400, "invalid_input", "text must be a string or null.", { field: "text" });
      const specPath = await resolveSpecPath(root, params.id!);
      await setTaskFlag(specPath, params.task!, typeof body.text === "string" && body.text.trim() ? body.text : null);
      return taskDetail(root, params.id!, params.task!);
    },
  },
  {
    method: "POST",
    path: "/specs/:id/transition",
    handler: async ({ root, params, request }) => {
      const body = await readBody(request);
      const to = optionalString(body, "to");
      if (!to) throw new ApiFailure(400, "invalid_input", "Missing field: to.", { field: "to" });
      await transitionSpec(root, params.id!, to as SpecFolder);
      const { specs } = await specList(root);
      const summary = specs.find((spec) => spec.id === params.id || spec.slug === params.id || spec.path.includes(`/${params.id}`));
      if (!summary) throw new ApiFailure(404, "not_found", `Spec not found after the transition: ${params.id}`);
      return summary;
    },
  },
];
