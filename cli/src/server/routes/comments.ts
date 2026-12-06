/**
 * Comment routes (spec 0039, added to spec 0030): `GET /comments`,
 * `POST /comments`, `POST /comments/:id/replies` and `PATCH /comments/:id`.
 * They call `domain/v2/comments.ts`, the same module behind
 * `specsfy comments list|add|reply|set`. A comment born in the panel signs
 * with `panelAuthor()` (setting `comments.author` or the system user).
 */
import { resolveSpecPath } from "../../core/project.ts";
import { addComment, fileTarget, listComments, panelAuthor, replyComment, setComment, specTarget, type CommentTarget } from "../../domain/v2/comments.ts";
import { ApiFailure, optionalString, readBody, requiredString } from "../http.ts";
import type { Route } from "../router.ts";
import { commentView } from "../views.ts";
import { resolveEditablePath } from "../files.ts";

async function targetOf(root: string, spec: string | undefined, file: string | undefined): Promise<CommentTarget | undefined> {
  if (spec && file) throw new ApiFailure(400, "invalid_input", "Give spec or file, never both.");
  if (spec) return specTarget(await resolveSpecPath(root, spec));
  if (file) {
    await resolveEditablePath(root, file);
    return fileTarget(root, file);
  }
  return undefined;
}

export const commentsRoutes: Route[] = [
  {
    method: "GET",
    path: "/comments",
    handler: async ({ root, query }) => {
      const status = query.get("status") ?? undefined;
      const target = await targetOf(root, query.get("spec") ?? undefined, query.get("file") ?? undefined);
      const list = await listComments(root, { target, status: status === "detached" ? undefined : status });
      return list.filter((comment) => status !== "detached" || comment.detached).map(commentView);
    },
  },
  {
    method: "POST",
    path: "/comments",
    handler: async ({ root, request }) => {
      const body = await readBody(request);
      const target = await targetOf(root, optionalString(body, "spec"), optionalString(body, "file"));
      if (!target) throw new ApiFailure(400, "invalid_input", "Missing field: spec or file.");
      const anchor = (body.anchor && typeof body.anchor === "object" ? body.anchor : {}) as Record<string, unknown>;
      const str = (value: unknown) => (typeof value === "string" && value.trim() ? value : undefined);
      const created = await addComment(root, target, {
        text: requiredString(body, "text"),
        author: optionalString(body, "author") || panelAuthor(),
        heading: str(anchor.heading),
        task: str(anchor.task),
        quote: str(anchor.quote),
        prefix: str(anchor.prefix),
        suffix: str(anchor.suffix),
      });
      return commentView(created);
    },
  },
  {
    method: "POST",
    path: "/comments/:id/replies",
    handler: async ({ root, params, request }) => {
      const body = await readBody(request);
      return commentView(await replyComment(root, params.id!, { text: requiredString(body, "text"), author: optionalString(body, "author") || panelAuthor() }));
    },
  },
  {
    method: "PATCH",
    path: "/comments/:id",
    handler: async ({ root, params, request }) => {
      const body = await readBody(request);
      const resolution = body.resolution === null ? "" : optionalString(body, "resolution");
      return commentView(await setComment(root, params.id!, { status: optionalString(body, "status"), text: optionalString(body, "text"), resolution }));
    },
  },
];
