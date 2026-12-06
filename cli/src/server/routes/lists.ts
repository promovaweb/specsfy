/**
 * v1 list routes (spec 0030): `GET /backlog`, `GET /inbox`, `POST /inbox`
 * and `GET /milestones`. The capture runs the same embedded script as
 * `specsfy inbox capture`.
 */
import { inboxCaptureDef } from "../../cli/commands/lifecycle.ts";
import { executeScriptCommand } from "../../engine/script-command.ts";
import { ApiFailure, readBody, requiredString } from "../http.ts";
import type { Route } from "../router.ts";
import { backlogList, inboxList, milestoneList } from "../views.ts";

export const listsRoutes: Route[] = [
  { method: "GET", path: "/backlog", handler: ({ root }) => backlogList(root) },
  { method: "GET", path: "/inbox", handler: ({ root }) => inboxList(root) },
  {
    method: "POST",
    path: "/inbox",
    handler: async ({ root, request }) => {
      const body = await readBody(request);
      const title = requiredString(body, "title");
      const text = requiredString(body, "text");
      const before = new Set((await inboxList(root)).map((item) => item.path));
      const { data } = await executeScriptCommand(inboxCaptureDef, { title, input: text }, root);
      if (!data.ok) throw new ApiFailure(400, "invalid_input", data.stderr || "The capture script failed.", { result: data.result as never });
      const created = (await inboxList(root)).find((item) => !before.has(item.path));
      if (!created) throw new ApiFailure(500, "internal", "The capture was recorded but its file was not found.");
      return created;
    },
  },
  { method: "GET", path: "/milestones", handler: ({ root }) => milestoneList(root) },
];
