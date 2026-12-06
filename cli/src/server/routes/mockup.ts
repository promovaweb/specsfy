/**
 * Mockup and Storybook routes (specs 0033 and 0034, added to spec 0030):
 * `GET /feedback`, `POST /feedback`, `PATCH /feedback/:id`,
 * `GET /mockup/routes`, `GET /storybook` and `POST /storybook/approve`
 * (with `revoke: true` it removes the approval). They call
 * `domain/v2/feedback.ts`, `mockup.ts` and `storybook.ts`, the modules
 * behind `specsfy feedback|mockup|storybook`. A suggestion made in the
 * panel signs with `panelAuthor()`.
 */
import { panelAuthor } from "../../domain/v2/comments.ts";
import { addFeedback, listFeedback, setFeedback } from "../../domain/v2/feedback.ts";
import { specOfRoute } from "../../domain/v2/mockup.ts";
import { approveComponent, revokeComponent } from "../../domain/v2/storybook.ts";
import { ApiFailure, optionalString, readBody, requiredString } from "../http.ts";
import { feedbackView, mockupRoutesView, storybookComponentView, storybookView } from "../projections.ts";
import type { Route } from "../router.ts";

function objectField(body: Record<string, unknown>, key: string): Record<string, unknown> | null {
  const value = body[key];
  if (value === undefined || value === null) return null;
  if (typeof value !== "object" || Array.isArray(value)) throw new ApiFailure(400, "invalid_input", `${key} must be an object.`, { field: key });
  return value as Record<string, unknown>;
}

export const mockupRoutes: Route[] = [
  {
    method: "GET",
    path: "/feedback",
    handler: async ({ root, query }) =>
      (await listFeedback(root, { status: query.get("status") || undefined, route: query.get("route") || undefined, spec: query.get("spec") || undefined })).map(feedbackView),
  },
  {
    method: "POST",
    path: "/feedback",
    handler: async ({ root, request }) => {
      const body = await readBody(request);
      const viewport = objectField(body, "viewport");
      const target = objectField(body, "target");
      const created = await addFeedback(
        root,
        {
          route: requiredString(body, "route"),
          text: requiredString(body, "text"),
          kind: optionalString(body, "kind"),
          spec: optionalString(body, "spec") ?? null,
          variant: optionalString(body, "variant") ?? null,
          viewport: viewport as { name?: string; width?: number; height?: number } | null,
          target: target as Record<string, never> | null,
          source: optionalString(body, "source") ?? "mockup",
          author: optionalString(body, "author") || panelAuthor(),
        },
        (route) => specOfRoute(root, route),
      );
      return feedbackView(created);
    },
  },
  {
    method: "PATCH",
    path: "/feedback/:id",
    handler: async ({ root, params, request }) => {
      const body = await readBody(request);
      const resolution = body.resolution === null ? "" : optionalString(body, "resolution");
      const task = body.task === null ? "" : optionalString(body, "task");
      return feedbackView(await setFeedback(root, params.id!, { status: optionalString(body, "status"), resolution, task }));
    },
  },
  { method: "GET", path: "/mockup/routes", handler: ({ root }) => mockupRoutesView(root) },
  { method: "GET", path: "/storybook", handler: ({ root }) => storybookView(root) },
  {
    method: "POST",
    path: "/storybook/approve",
    handler: async ({ root, request }) => {
      const body = await readBody(request);
      const file = requiredString(body, "file");
      const view = body.revoke === true ? await revokeComponent(root, file, { by: optionalString(body, "by") || panelAuthor() }) : await approveComponent(root, file, { by: optionalString(body, "by") || panelAuthor() });
      return storybookComponentView(root, view);
    },
  },
];
