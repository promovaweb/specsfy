/**
 * Suggestions collected by the floating bar of the mockup (spec 0033).
 *
 * A suggestion of a route owned by a spec lives in the `feedback.json` of
 * the spec folder (`specs/<state>/<NNNN>-<slug>/feedback.json`) and moves
 * with the folder; a suggestion of a route without spec lives in
 * `.specsfy/feedback.json`. Both files are
 * `{ "schema": "specsfy.feedback/1", "items": [] }`.
 *
 * States: `open`, `planned`, `applied` (with the task that solved it) and
 * `dismissed` (with the reason). A suggestion of a spec gets the review
 * task `R<n>` in `15. Comentários e revisão` the moment it is born
 * (`suggestionReviewTask`, spec 0039), and every state change brings the
 * task marker in step.
 */
import { dirname, join, relative } from "node:path";
import { error } from "../../app/errors.ts";
import { resolveSpecPath, scanSpecPaths } from "../spec-paths.ts";
import { pathExists } from "../filesystem.ts";
import { cliAuthor, COMMENT_STATUSES, FEEDBACK_SCHEMA, suggestionReviewTask, type CommentStatus, type Suggestion } from "./comments.ts";
import { nowIso, readJsonFile, stampId, writeJsonFile, type LoadedJson } from "./json-file.ts";
import { specNumber } from "./spec-file.ts";

/** Suggestion states (the same four of the comments). */
export const FEEDBACK_STATUSES = COMMENT_STATUSES;
/** Kinds of suggestion offered by the bar. */
export const FEEDBACK_KINDS = ["color", "layout", "component", "style", "typography", "spacing", "text", "other"] as const;
/** Frame resolutions of the mockup (spec 0033). */
export const VIEWPORTS = [
  { name: "full-hd", label: "Full HD", width: 1920, height: 1080 },
  { name: "notebook", label: "Notebook", width: 1366, height: 768 },
  { name: "tablet", label: "Tablet", width: 820, height: 1180 },
  { name: "foldable-open", label: "Foldable open", width: 717, height: 512 },
  { name: "foldable-closed", label: "Foldable closed", width: 344, height: 882 },
  { name: "phone", label: "Phone", width: 390, height: 844 },
] as const;

/** Element of the page a suggestion points to. */
export interface FeedbackTarget {
  component: string | null;
  file: string | null;
  selector: string | null;
  rect: { x: number; y: number; width: number; height: number } | null;
  [key: string]: unknown;
}

/** One item of `feedback.json`. */
export interface FeedbackItem extends Suggestion {
  createdAt: string;
  author?: string;
  source: string;
  route: string | null;
  variant: string | null;
  viewport: { name?: string; width?: number; height?: number } | null;
  kind: string;
  text: string;
  target: FeedbackTarget | null;
  status: CommentStatus;
  spec: string | null;
  task: string | null;
  resolution: string | null;
}

interface FeedbackFile {
  schema: string;
  items: FeedbackItem[];
  [key: string]: unknown;
}

/** A suggestion with the file that holds it, as listed. */
export interface LocatedFeedback extends FeedbackItem {
  file: string;
}

/** Path of the `feedback.json` of a spec. */
export function specFeedbackPath(specPath: string): string {
  return join(dirname(specPath), "feedback.json");
}

/** Path of `.specsfy/feedback.json`, the suggestions of routes without spec. */
export function projectFeedbackPath(root: string): string {
  return join(root, ".specsfy", "feedback.json");
}

function load(path: string): Promise<LoadedJson<FeedbackFile>> {
  return readJsonFile<FeedbackFile>(path, FEEDBACK_SCHEMA, () => ({ schema: FEEDBACK_SCHEMA, items: [] })).then((loaded) => {
    if (!Array.isArray(loaded.data.items)) loaded.data.items = [];
    return loaded;
  });
}

/** Every `feedback.json` of the project: one per spec folder that has it, plus `.specsfy/feedback.json`. */
async function feedbackFiles(root: string): Promise<Array<{ path: string; specPath: string | null }>> {
  const out: Array<{ path: string; specPath: string | null }> = [];
  for (const specPath of await scanSpecPaths(root)) {
    const path = specFeedbackPath(specPath);
    if (await pathExists(path)) out.push({ path, specPath });
  }
  if (await pathExists(projectFeedbackPath(root))) out.push({ path: projectFeedbackPath(root), specPath: null });
  return out;
}

/** Filter of `listFeedback`. */
export interface FeedbackFilter {
  spec?: string;
  status?: string;
  route?: string;
}

/** Suggestions of the project, optionally of one spec, state or route, oldest first. */
export async function listFeedback(root: string, filter: FeedbackFilter = {}): Promise<LocatedFeedback[]> {
  if (filter.status && !(FEEDBACK_STATUSES as readonly string[]).includes(filter.status)) {
    throw error.usage(`Invalid status: ${filter.status}. Accepted: ${FEEDBACK_STATUSES.join(", ")}.`, { accepted: [...FEEDBACK_STATUSES] });
  }
  const only = filter.spec ? specNumber(await resolveSpecPath(root, filter.spec)) : null;
  const out: LocatedFeedback[] = [];
  for (const { path, specPath } of await feedbackFiles(root)) {
    if (only && (!specPath || specNumber(specPath) !== only)) continue;
    for (const item of (await load(path)).data.items) {
      if (filter.status && item.status !== filter.status) continue;
      if (filter.route && item.route !== filter.route) continue;
      out.push({ ...item, file: relative(root, path).split("\\").join("/") });
    }
  }
  return out.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

/** Suggestions still `open` or `planned`: they hold the mockup approval and the move to `backend`. */
export async function openFeedback(root: string): Promise<LocatedFeedback[]> {
  return (await listFeedback(root)).filter((item) => item.status === "open" || item.status === "planned");
}

/** One suggestion; NOT_FOUND when absent. */
export async function showFeedback(root: string, id: string): Promise<LocatedFeedback> {
  const found = (await listFeedback(root)).find((item) => item.id === id);
  if (!found) throw error.notFound(`Suggestion not found: ${id}`);
  return found;
}

/** Input of `addFeedback`, as sent by the bar or the CLI. */
export interface FeedbackInput {
  route: string;
  text: string;
  kind?: string;
  spec?: string | null;
  variant?: string | null;
  viewport?: { name?: string; width?: number; height?: number } | null;
  target?: Partial<FeedbackTarget> | null;
  url?: string | null;
  author?: string;
  source?: string;
}

/**
 * Records a suggestion. The spec comes from the input or from the route in
 * `mockup/routes.json`; with a spec the item goes to its `feedback.json`
 * and the review task `R<n>` is created, otherwise to
 * `.specsfy/feedback.json`.
 */
export async function addFeedback(root: string, input: FeedbackInput, routeSpec?: (route: string) => Promise<string | null>): Promise<LocatedFeedback & { review_task: string | null }> {
  const text = String(input.text ?? "").trim();
  if (!text) throw error.usage("Missing required option: --text");
  const route = String(input.route ?? "").trim();
  if (!route.startsWith("/")) throw error.usage(`--route must be a path starting with /: ${route || "(empty)"}`);
  const kind = input.kind ?? "other";
  if (!(FEEDBACK_KINDS as readonly string[]).includes(kind)) throw error.usage(`Invalid kind: ${kind}. Accepted: ${FEEDBACK_KINDS.join(", ")}.`, { accepted: [...FEEDBACK_KINDS] });
  const specSelector = input.spec || (routeSpec ? await routeSpec(route) : null);
  const specPath = specSelector ? await resolveSpecPath(root, String(specSelector)) : null;
  const loaded = await load(specPath ? specFeedbackPath(specPath) : projectFeedbackPath(root));
  const createdAt = nowIso();
  const taken = new Set((await listFeedback(root)).map((item) => item.id));
  const target = input.target
    ? { component: input.target.component ?? null, file: input.target.file ?? null, selector: input.target.selector ?? null, rect: input.target.rect ?? null, ...input.target }
    : null;
  const item: FeedbackItem = {
    id: stampId("f", createdAt, taken),
    createdAt,
    author: input.author?.trim() || cliAuthor(),
    source: input.source ?? "mockup",
    route,
    ...(input.url ? { url: input.url } : {}),
    variant: input.variant ?? null,
    viewport: input.viewport ?? null,
    kind,
    text,
    target,
    status: "open",
    spec: specPath ? specNumber(specPath) : null,
    task: null,
    resolution: null,
  };
  loaded.data.items.push(item);
  await writeJsonFile(loaded);
  let reviewTask: string | null = null;
  if (specPath) reviewTask = (await suggestionReviewTask(specPath, item.id)).task;
  return { ...(await showFeedback(root, item.id)), review_task: reviewTask };
}

/** Input of `setFeedback`. */
export interface FeedbackChange {
  status?: string;
  resolution?: string;
  task?: string;
}

/**
 * Changes the state of a suggestion. `applied` and `dismissed` require a
 * resolution (summary of the change or the reason); `task` records the task
 * that solved it. The review task follows the new state.
 */
export async function setFeedback(root: string, id: string, change: FeedbackChange): Promise<LocatedFeedback> {
  const found = await showFeedback(root, id);
  if (change.status === undefined && change.resolution === undefined && change.task === undefined) throw error.usage("Nothing to change: give --status, --resolution or --task.");
  if (change.status !== undefined && !(FEEDBACK_STATUSES as readonly string[]).includes(change.status)) {
    throw error.usage(`Invalid status: ${change.status}. Accepted: ${FEEDBACK_STATUSES.join(", ")}.`, { accepted: [...FEEDBACK_STATUSES] });
  }
  const path = join(root, found.file);
  const loaded = await load(path);
  const item = loaded.data.items.find((candidate) => candidate.id === id)!;
  const status = (change.status ?? item.status) as CommentStatus;
  const resolution = change.resolution !== undefined ? change.resolution.trim() || null : item.resolution;
  if ((status === "applied" || status === "dismissed") && !resolution) {
    throw error.usage(`Status ${status} requires --resolution with ${status === "applied" ? "the summary of the change" : "the reason"}.`);
  }
  item.status = status;
  item.resolution = resolution;
  if (change.task !== undefined) item.task = change.task.trim() || null;
  item.updatedAt = nowIso();
  await writeJsonFile(loaded);
  if (path !== projectFeedbackPath(root)) {
    const specPath = join(dirname(path), "spec.md");
    if (await pathExists(specPath)) await suggestionReviewTask(specPath, id);
  }
  return showFeedback(root, id);
}

