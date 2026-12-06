/**
 * File routes (spec 0030): `GET /files?path=`, `PUT /files?path=` with the
 * etag check, and `GET /tree` of the editable files. The path rule lives in
 * `../files.ts`.
 */
import { editableTree, readEditable, writeEditable } from "../files.ts";
import { readBody } from "../http.ts";
import type { Route } from "../router.ts";

export const filesRoutes: Route[] = [
  { method: "GET", path: "/files", handler: ({ root, query }) => readEditable(root, query.get("path")) },
  {
    method: "PUT",
    path: "/files",
    handler: async ({ root, query, request }) => writeEditable(root, query.get("path"), await readBody(request)),
  },
  { method: "GET", path: "/tree", handler: ({ root }) => editableTree(root) },
];
