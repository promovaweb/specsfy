/**
 * Project routes (spec 0030): `GET /project`, `POST /project/phase`.
 * The phase change goes through `changePhase` of `domain/v2/project-file.ts`,
 * the same rule as `specsfy project phase`.
 */
import { changePhase } from "../../domain/v2/project-file.ts";
import { readBody } from "../http.ts";
import type { Route } from "../router.ts";
import { projectSummary } from "../views.ts";

export const projectRoutes: Route[] = [
  { method: "GET", path: "/project", handler: ({ root }) => projectSummary(root) },
  {
    method: "POST",
    path: "/project/phase",
    handler: async ({ root, request }) => {
      const body = await readBody(request);
      await changePhase(root, body.phase, { force: body.force === true, reason: body.reason, by: body.by });
      return projectSummary(root);
    },
  },
];
