/**
 * Path rule, etag and the editable tree of `specsfy serve` (spec 0030).
 *
 * The API writes only inside `specs/`, `.specsfy/`, `docs/` and the root
 * Markdown files listed in `WRITABLE_ROOT_FILES`. A path that is absolute,
 * carries `..` or reaches outside the project through a symbolic link is
 * refused with `forbidden_path`. Every read returns an `etag` (SHA-256 of the
 * bytes); a write must send the etag it read, and a file that changed on disk
 * since then answers `conflict` without being overwritten.
 */
import { createHash } from "node:crypto";
import { lstat, readdir, readFile, realpath, stat } from "node:fs/promises";
import { dirname, extname, join, relative, sep } from "node:path";
import { writeTextAtomic } from "../domain/filesystem.ts";
import { isWritablePath, WRITABLE_ROOT_FILES, WRITABLE_ROOTS, type FileContent, type FileKind, type TreeNode } from "./contract.ts";
import { ApiFailure } from "./http.ts";

/** Folders skipped by the tree and refused by the path rule even inside a writable root. */
const SKIPPED = new Set(["node_modules", ".git", "run"]);

/** Etag of a text content: SHA-256 hex, quoted the HTTP way is left to the transport. */
export function etagOf(content: string | Uint8Array): string {
  return createHash("sha256").update(content).digest("hex");
}

/** Kind of an editable file from its extension, or `null` when the API does not serve it. */
export function fileKind(path: string): FileKind | null {
  const ext = extname(path).toLowerCase();
  if (ext === ".md") return "markdown";
  if (ext === ".json") return "json";
  return null;
}

/**
 * Resolves a project-relative path under the path rule. Throws
 * `forbidden_path` for anything outside the writable list, with `..`, or
 * whose real path (after following symbolic links of the file or of any
 * existing parent) leaves the project.
 */
export async function resolveEditablePath(root: string, path: string | null | undefined): Promise<string> {
  const value = (path ?? "").trim();
  if (!isWritablePath(value)) {
    throw new ApiFailure(403, "forbidden_path", `Path not allowed: "${value}". Allowed: ${[...WRITABLE_ROOTS, ...WRITABLE_ROOT_FILES].join(", ")}.`, { path: value });
  }
  if (value === ".specsfy/run" || value.startsWith(".specsfy/run/") || value.split("/").some((part) => part === ".git" || part === "node_modules")) {
    throw new ApiFailure(403, "forbidden_path", `Path not allowed: "${value}" is runtime state.`, { path: value });
  }
  const absolute = join(root, value);
  const realRoot = await realpath(root);
  // Walk up to the deepest existing ancestor and check where it really lives.
  let probe = absolute;
  for (;;) {
    try {
      const real = await realpath(probe);
      if (real !== realRoot && !real.startsWith(realRoot + sep)) {
        throw new ApiFailure(403, "forbidden_path", `Path not allowed: "${value}" leaves the project through a symbolic link.`, { path: value });
      }
      break;
    } catch (e) {
      if (e instanceof ApiFailure) throw e;
      const parent = dirname(probe);
      if (parent === probe) break;
      probe = parent;
    }
  }
  return absolute;
}

/** Reads an editable file with its etag. `not_found` when it does not exist. */
export async function readEditable(root: string, path: string | null | undefined): Promise<FileContent> {
  const absolute = await resolveEditablePath(root, path);
  const kind = fileKind(absolute);
  if (!kind) throw new ApiFailure(400, "invalid_input", `Only Markdown and JSON files are served: ${path}`, { path });
  let content: string;
  try {
    content = await readFile(absolute, "utf8");
  } catch (e) {
    if ((e as { code?: string }).code === "ENOENT") throw new ApiFailure(404, "not_found", `File not found: ${path}`, { path });
    throw e;
  }
  const info = await stat(absolute);
  return { path: String(path), kind, content, etag: etagOf(content), modifiedAt: info.mtime.toISOString().replace(/\.\d{3}Z$/u, "Z") };
}

/**
 * Writes an editable file when `etag` matches the content on disk. A new
 * file is created when `etag` is empty and nothing exists yet. A mismatch is
 * `conflict` with the current content in `details`; nothing is written.
 */
export async function writeEditable(root: string, path: string | null | undefined, body: { content?: unknown; etag?: unknown }): Promise<FileContent> {
  if (typeof body.content !== "string") throw new ApiFailure(400, "invalid_input", "Body must carry content as a string.");
  const etag = typeof body.etag === "string" ? body.etag : "";
  const absolute = await resolveEditablePath(root, path);
  const kind = fileKind(absolute);
  if (!kind) throw new ApiFailure(400, "invalid_input", `Only Markdown and JSON files are written: ${path}`, { path });
  if (kind === "json") {
    try {
      JSON.parse(body.content);
    } catch {
      throw new ApiFailure(400, "invalid_input", `${path} must contain valid JSON.`, { path });
    }
  }
  let current: FileContent | null = null;
  try {
    current = await readEditable(root, path);
  } catch (e) {
    if (!(e instanceof ApiFailure && e.code === "not_found")) throw e;
  }
  if (current ? current.etag !== etag : etag !== "") {
    throw new ApiFailure(409, "conflict", `${path} changed on disk since it was read; nothing was written.`, current
      ? { path: current.path, etag: current.etag, content: current.content, modifiedAt: current.modifiedAt }
      : { path, etag: "", content: "", modifiedAt: null });
  }
  await writeTextAtomic(absolute, body.content);
  return readEditable(root, path);
}

async function walk(root: string, directory: string): Promise<TreeNode[]> {
  let names: string[];
  try {
    names = await readdir(directory);
  } catch {
    return [];
  }
  const nodes: TreeNode[] = [];
  for (const name of names.sort()) {
    if (SKIPPED.has(name)) continue;
    const absolute = join(directory, name);
    const info = await lstat(absolute);
    if (info.isSymbolicLink()) continue;
    const path = relative(root, absolute).split(sep).join("/");
    if (info.isDirectory()) {
      const children = await walk(root, absolute);
      if (children.length) nodes.push({ name, path, type: "dir", children });
    } else {
      const kind = fileKind(name);
      if (kind) nodes.push({ name, path, type: "file", kind });
    }
  }
  return nodes;
}

/** Tree of the editable Markdown and JSON files, roots first, then folders. */
export async function editableTree(root: string): Promise<TreeNode[]> {
  const nodes: TreeNode[] = [];
  for (const name of WRITABLE_ROOT_FILES) {
    try {
      if ((await lstat(join(root, name))).isFile()) nodes.push({ name, path: name, type: "file", kind: "markdown" });
    } catch {
      // Root file absent.
    }
  }
  for (const folder of WRITABLE_ROOTS) {
    const name = folder.replace(/\/$/u, "");
    const children = await walk(root, join(root, name));
    if (children.length) nodes.push({ name, path: name, type: "dir", children });
  }
  return nodes;
}
