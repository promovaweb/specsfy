/**
 * Comments on specs and project documents (spec 0039).
 *
 * A spec keeps its comments under `comments` in `spec.json`; any other
 * document (backlog, inbox, `MVP.md`, `PROJECT.md`) keeps them in
 * `.specsfy/comments/<path-with-dashes>.json`. An anchor never stores a line
 * number: a selection is found again by its quote, prefix and suffix inside
 * the section of its heading. When the anchored text changes or disappears
 * the comment stays, marked `detached`, with the original quote.
 *
 * Every spec comment becomes a review task `R<n>` in `Comentários e
 * revisão`, created when the comment is born and kept in step with it:
 * `open` is `[ ]`, `planned` is `[~]`, `applied` is `[x]` and `dismissed` is
 * `[x]` with `(descartado: motivo)`. A mockup suggestion (spec 0033,
 * `feedback.json`) gets the same kind of task through `suggestionReviewTask`.
 */
import { userInfo } from "node:os";
import { readFile, readdir } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { error } from "../../app/errors.ts";
import { getPath, readSettings } from "../../config/settings.ts";
import { isInside, scanSpecPaths } from "../spec-paths.ts";
import { pathExists, writeTextAtomic } from "../filesystem.ts";
import { appendReviewTask, parseReviewTasks, parseTasks, setTaskStatus, type TaskStatus } from "../progress.ts";
import { nowIso, readJsonFile, stampId, writeJsonFile, type LoadedJson } from "./json-file.ts";
import { currentAgent } from "./agents-file.ts";
import { readSpecFile, specNumber, taskRecord, writeSpecFile, type SpecFile } from "./spec-file.ts";

/** Schema of `.specsfy/comments/*.json`. */
export const COMMENTS_SCHEMA = "specsfy.comments/1";
/** Comment states. */
export const COMMENT_STATUSES = ["open", "planned", "applied", "dismissed"] as const;
export type CommentStatus = (typeof COMMENT_STATUSES)[number];
/** Anchor kinds. */
export const ANCHOR_TYPES = ["document", "section", "task", "selection"] as const;

/** Where a comment points. */
export interface CommentAnchor {
  type: (typeof ANCHOR_TYPES)[number];
  heading: string | null;
  task: string | null;
  quote: string | null;
  prefix: string | null;
  suffix: string | null;
}

/** One reply of the conversation. */
export interface CommentReply {
  at: string;
  author: string;
  text: string;
}

/** One comment. */
export interface Comment {
  id: string;
  createdAt: string;
  author: string;
  anchor: CommentAnchor;
  text: string;
  status: CommentStatus;
  detached: boolean;
  replies: CommentReply[];
  resolution: string | null;
  /** Review task created for a spec comment (`R001`). */
  reviewTask?: string | null;
  [key: string]: unknown;
}

/** Where comments are stored. */
export type CommentTarget = { kind: "spec"; specPath: string; spec: string } | { kind: "file"; file: string };

/** A comment with its target, as listed. */
export interface LocatedComment extends Comment {
  target: { kind: "spec"; spec: string; path: string } | { kind: "file"; file: string };
}

interface CommentsFile {
  schema: string;
  file: string;
  comments: Comment[];
  [key: string]: unknown;
}

/** Author of a comment born in the panel: `comments.author` or the system user. */
export function panelAuthor(): string {
  const value = String(getPath(readSettings(), "comments.author") ?? "").trim();
  if (value) return value;
  try {
    return userInfo().username || "human";
  } catch {
    return "human";
  }
}

/** Author of a comment born in the CLI or MCP: the agent, or the panel author for a person. */
export function cliAuthor(explicit?: unknown): string {
  if (typeof explicit === "string" && explicit.trim()) return explicit.trim();
  const agent = currentAgent();
  return agent === "human" ? panelAuthor() : agent;
}

/** File of the comments of a document outside the specs. */
export function commentsFilePath(root: string, file: string): string {
  return join(root, ".specsfy", "comments", `${file.replace(/[\\/]+/gu, "-")}.json`);
}

/** Resolves a document path inside the project for a file comment. */
export async function fileTarget(root: string, file: string): Promise<CommentTarget> {
  const absolute = resolve(root, file);
  if (!isInside(root, absolute)) throw error.usage(`--file must point inside the project: ${file}`);
  if (!(await pathExists(absolute))) throw error.notFound(`File not found: ${file}`);
  const relativePath = relative(root, absolute).split("\\").join("/");
  if (/(^|\/)spec\.md$/u.test(relativePath)) throw error.usage("Comment a spec with <spec>, not with --file.");
  return { kind: "file", file: relativePath };
}

/** Target of a spec. */
export function specTarget(specPath: string): CommentTarget {
  return { kind: "spec", specPath, spec: specNumber(specPath) };
}

async function documentOf(root: string, target: CommentTarget): Promise<string> {
  return readFile(target.kind === "spec" ? target.specPath : join(root, target.file), "utf8");
}

/** Loads the comments of a target with a writer. */
async function loadComments(root: string, target: CommentTarget): Promise<{ comments: Comment[]; save: () => Promise<void>; spec?: LoadedJson<SpecFile> }> {
  if (target.kind === "spec") {
    const loaded = await readSpecFile(target.specPath);
    if (!Array.isArray(loaded.data.comments)) loaded.data.comments = [];
    return { comments: loaded.data.comments as Comment[], save: () => writeSpecFile(loaded), spec: loaded };
  }
  const loaded = await readJsonFile<CommentsFile>(commentsFilePath(root, target.file), COMMENTS_SCHEMA, () => ({ schema: COMMENTS_SCHEMA, file: target.file, comments: [] }));
  if (!Array.isArray(loaded.data.comments)) loaded.data.comments = [];
  return { comments: loaded.data.comments, save: () => writeJsonFile(loaded) };
}

// --- Anchors -----------------------------------------------------------------

interface Section {
  heading: string;
  level: number;
  start: number;
  end: number;
}

function normalizeHeading(value: string): string {
  return value.replace(/^#+\s*/u, "").trim().toLowerCase();
}

function withoutNumber(value: string): string {
  return normalizeHeading(value).replace(/^\d+(\.\d+)*\.?\s+/u, "");
}

/** Sections of a Markdown document, outside fenced blocks. */
function sections(content: string): Section[] {
  const out: Section[] = [];
  let offset = 0;
  let fence = false;
  for (const line of content.split("\n")) {
    if (/^\s{0,3}(`{3,}|~{3,})/u.test(line)) fence = !fence;
    const heading = !fence ? /^(#{1,6})\s+(.+?)\s*$/u.exec(line) : null;
    if (heading) {
      for (const open of out) if (open.end === -1 && open.level >= heading[1]!.length) open.end = offset;
      out.push({ heading: heading[2]!, level: heading[1]!.length, start: offset, end: -1 });
    }
    offset += line.length + 1;
  }
  for (const open of out) if (open.end === -1) open.end = content.length;
  return out;
}

function findSection(content: string, heading: string): Section | undefined {
  const all = sections(content);
  return all.find((section) => normalizeHeading(section.heading) === normalizeHeading(heading))
    ?? all.find((section) => withoutNumber(section.heading) === withoutNumber(heading));
}

function occurrences(text: string, quote: string, from: number, to: number): number[] {
  const out: number[] = [];
  let index = text.indexOf(quote, from);
  while (index >= 0 && index + quote.length <= to) {
    out.push(index);
    index = text.indexOf(quote, index + 1);
  }
  return out;
}

/** Position of a selection: by quote with prefix and suffix inside the heading section, then anywhere. */
function locateSelection(content: string, anchor: Pick<CommentAnchor, "heading" | "quote" | "prefix" | "suffix">): number | null {
  if (!anchor.quote) return null;
  const section = anchor.heading ? findSection(content, anchor.heading) : undefined;
  const ranges: Array<[number, number]> = section ? [[section.start, section.end], [0, content.length]] : [[0, content.length]];
  for (const [from, to] of ranges) {
    const found = occurrences(content, anchor.quote, from, to);
    if (!found.length) continue;
    const scored = found.map((index) => {
      let score = 0;
      if (anchor.prefix && content.slice(Math.max(0, index - anchor.prefix.length), index) === anchor.prefix) score += 2;
      if (anchor.suffix && content.slice(index + anchor.quote!.length, index + anchor.quote!.length + anchor.suffix.length) === anchor.suffix) score += 2;
      return { index, score };
    }).sort((a, b) => b.score - a.score || a.index - b.index);
    return scored[0]!.index;
  }
  return null;
}

/** Whether the anchor of a comment is still found in the document. */
export function isAttached(content: string, anchor: CommentAnchor): boolean {
  switch (anchor.type) {
    case "document":
      return true;
    case "section":
      return Boolean(anchor.heading && findSection(content, anchor.heading));
    case "task": {
      const number = Number(/\d+/u.exec(anchor.task ?? "")?.[0]);
      const list = /^r/iu.test(anchor.task ?? "") ? parseReviewTasks(content) : parseTasks(content);
      return list.some((task) => Number(task.id.slice(1)) === number);
    }
    case "selection":
      return locateSelection(content, anchor) !== null;
  }
}

/** Anchor input of `addComment`. */
export interface AnchorInput {
  heading?: string | null;
  task?: string | null;
  quote?: string | null;
  prefix?: string | null;
  suffix?: string | null;
}

/** Builds and checks an anchor against the document; USAGE when it is not found. */
export function buildAnchor(content: string, input: AnchorInput): CommentAnchor {
  const clean = (value: string | null | undefined) => (typeof value === "string" && value.length ? value : null);
  const heading = clean(input.heading);
  const task = clean(input.task);
  const quote = clean(input.quote);
  if (quote) {
    const anchor: CommentAnchor = { type: "selection", heading, task: null, quote, prefix: clean(input.prefix), suffix: clean(input.suffix) };
    const index = locateSelection(content, anchor);
    if (index === null) throw error.usage(`Quote not found in the document${heading ? ` (section "${heading}")` : ""}: "${quote}".`);
    if (!heading) {
      const section = sections(content).filter((item) => item.start <= index && index < item.end).at(-1);
      anchor.heading = section?.heading ?? null;
    }
    if (!anchor.prefix) anchor.prefix = content.slice(Math.max(0, index - 32), index).split("\n").at(-1) || null;
    if (!anchor.suffix) anchor.suffix = content.slice(index + quote.length, index + quote.length + 32).split("\n")[0] || null;
    return anchor;
  }
  if (task) {
    const number = Number(/\d+/u.exec(task)?.[0]);
    const review = /^r/iu.test(task);
    const found = (review ? parseReviewTasks(content) : parseTasks(content)).find((item) => Number(item.id.slice(1)) === number);
    if (!found) throw error.notFound(`Task not found: ${task}`);
    return { type: "task", heading, task: found.id, quote: null, prefix: null, suffix: null };
  }
  if (heading) {
    const section = findSection(content, heading);
    if (!section) throw error.usage(`Section not found: "${heading}".`, { sections: sections(content).map((item) => item.heading) });
    return { type: "section", heading: section.heading, task: null, quote: null, prefix: null, suffix: null };
  }
  return { type: "document", heading: null, task: null, quote: null, prefix: null, suffix: null };
}

/** Recomputes `detached` for every comment of a document; returns how many changed. */
function reanchor(content: string, comments: Comment[]): number {
  let changed = 0;
  for (const comment of comments) {
    const detached = !isAttached(content, comment.anchor);
    if (comment.detached !== detached) {
      comment.detached = detached;
      changed += 1;
    }
  }
  return changed;
}

// --- Review tasks ------------------------------------------------------------

/** Task status of a comment status. */
export function taskStatusOfComment(status: CommentStatus): TaskStatus {
  return status === "open" ? "open" : status === "planned" ? "in_progress" : "done";
}

function summaryLine(text: string): string {
  const line = text.replace(/\s+/gu, " ").trim();
  return line.length > 100 ? `${line.slice(0, 99)}…` : line;
}

/** Writes the marker (and dismissal reason) of a review task in spec.md and spec.json. */
async function syncReviewLine(specPath: string, spec: SpecFile, task: string, status: TaskStatus, dismissed: string | null): Promise<void> {
  const content = await readFile(specPath, "utf8");
  if (!parseReviewTasks(content).some((item) => Number(item.id.slice(1)) === Number(task.slice(1)))) return;
  const edit = setTaskStatus(content, task, status, dismissed);
  if (edit.changed) await writeTextAtomic(specPath, edit.content);
  const record = taskRecord(spec, task, true);
  record.status = status;
  record.role ??= "review";
  record.updatedAt = nowIso();
  // A closed review task leaves no open time entry behind (feedback set and
  // comments set close it here, as tasks status does).
  if (status === "done" || status === "error") {
    for (const entry of Array.isArray(record.time) ? record.time : []) {
      if (entry.end === null) entry.end = record.updatedAt < entry.start ? entry.start : record.updatedAt;
    }
  }
}

// --- Operations --------------------------------------------------------------

/** Every comment of the project, or of one target, with live `detached` and an optional status filter. */
export async function listComments(root: string, filter: { target?: CommentTarget; status?: string } = {}): Promise<LocatedComment[]> {
  if (filter.status && !(COMMENT_STATUSES as readonly string[]).includes(filter.status)) {
    throw error.usage(`Invalid status: ${filter.status}. Accepted: ${COMMENT_STATUSES.join(", ")}.`, { accepted: [...COMMENT_STATUSES] });
  }
  const targets: CommentTarget[] = [];
  if (filter.target) targets.push(filter.target);
  else {
    for (const specPath of await scanSpecPaths(root)) targets.push(specTarget(specPath));
    try {
      for (const name of await readdir(join(root, ".specsfy", "comments"))) {
        if (!name.endsWith(".json")) continue;
        const loaded = await readJsonFile<CommentsFile>(join(root, ".specsfy", "comments", name), COMMENTS_SCHEMA, () => ({ schema: COMMENTS_SCHEMA, file: "", comments: [] }));
        if (loaded.data.file) targets.push({ kind: "file", file: loaded.data.file });
      }
    } catch {
      // No .specsfy/comments/: only spec comments.
    }
  }
  const out: LocatedComment[] = [];
  for (const target of targets) {
    const { comments } = await loadComments(root, target);
    if (!comments.length) continue;
    let content = "";
    try {
      content = await documentOf(root, target);
    } catch {
      content = "";
    }
    for (const comment of comments) {
      const detached = !isAttached(content, comment.anchor);
      if (filter.status && comment.status !== filter.status) continue;
      out.push({
        ...comment,
        detached,
        target: target.kind === "spec" ? { kind: "spec", spec: target.spec, path: relative(root, target.specPath) } : { kind: "file", file: target.file },
      });
    }
  }
  return out.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

async function locate(root: string, id: string): Promise<{ target: CommentTarget; comment: Comment; store: Awaited<ReturnType<typeof loadComments>> }> {
  const found = (await listComments(root)).find((comment) => comment.id === id);
  if (!found) throw error.notFound(`Comment not found: ${id}`);
  const target: CommentTarget = found.target.kind === "spec"
    ? specTarget(join(root, found.target.path))
    : { kind: "file", file: found.target.file };
  const store = await loadComments(root, target);
  const comment = store.comments.find((item) => item.id === id)!;
  return { target, comment, store };
}

/** One comment with its target. */
export async function showComment(root: string, id: string): Promise<LocatedComment> {
  const found = (await listComments(root)).find((comment) => comment.id === id);
  if (!found) throw error.notFound(`Comment not found: ${id}`);
  return found;
}

/** Input of `addComment`. */
export interface CommentInput extends AnchorInput {
  text: string;
  author?: string;
}

/**
 * Creates a comment. A spec comment also creates its review task `R<n>` in
 * `Comentários e revisão` and records it in `spec.json`.
 */
export async function addComment(root: string, target: CommentTarget, input: CommentInput): Promise<LocatedComment & { review_task: string | null }> {
  if (!input.text?.trim()) throw error.usage("Missing required option: --text");
  const content = await documentOf(root, target);
  const anchor = buildAnchor(content, input);
  const store = await loadComments(root, target);
  const createdAt = nowIso();
  const taken = new Set((await listComments(root)).map((comment) => comment.id));
  const comment: Comment = {
    id: stampId("c", createdAt, taken),
    createdAt,
    author: input.author?.trim() || cliAuthor(),
    anchor,
    text: input.text.trim(),
    status: "open",
    detached: false,
    replies: [],
    resolution: null,
  };
  let reviewTask: string | null = null;
  if (target.kind === "spec") {
    const appended = appendReviewTask(content, `comentário ${comment.id}`, summaryLine(comment.text));
    await writeTextAtomic(target.specPath, appended.content);
    reviewTask = appended.task;
    comment.reviewTask = reviewTask;
    const record = taskRecord(store.spec!.data, reviewTask, true);
    record.status = "open";
    record.role = "review";
    record.updatedAt = createdAt;
  }
  reanchor(content, store.comments);
  store.comments.push(comment);
  await store.save();
  return { ...(await showComment(root, comment.id)), review_task: reviewTask };
}

/** Adds a reply to the conversation of a comment. */
export async function replyComment(root: string, id: string, input: { text: string; author?: string }): Promise<LocatedComment> {
  if (!input.text?.trim()) throw error.usage("Missing required option: --text");
  const { target, comment, store } = await locate(root, id);
  comment.replies = Array.isArray(comment.replies) ? comment.replies : [];
  comment.replies.push({ at: nowIso(), author: input.author?.trim() || cliAuthor(), text: input.text.trim() });
  reanchor(await documentOf(root, target), store.comments);
  await store.save();
  return showComment(root, id);
}

/** Input of `setComment`. */
export interface CommentChange {
  status?: string;
  text?: string;
  resolution?: string;
}

/**
 * Changes the state, text or resolution of a comment. `applied` and
 * `dismissed` require a resolution (the summary of the change or the
 * reason). The review task follows the new state.
 */
export async function setComment(root: string, id: string, change: CommentChange): Promise<LocatedComment> {
  const { target, comment, store } = await locate(root, id);
  if (change.status !== undefined && !(COMMENT_STATUSES as readonly string[]).includes(change.status)) {
    throw error.usage(`Invalid status: ${change.status}. Accepted: ${COMMENT_STATUSES.join(", ")}.`, { accepted: [...COMMENT_STATUSES] });
  }
  if (change.status === undefined && change.text === undefined && change.resolution === undefined) throw error.usage("Nothing to change: give --status, --text or --resolution.");
  const status = (change.status ?? comment.status) as CommentStatus;
  const resolution = change.resolution !== undefined ? change.resolution.trim() || null : comment.resolution;
  if ((status === "applied" || status === "dismissed") && !resolution) {
    throw error.usage(`Status ${status} requires --resolution with ${status === "applied" ? "the summary of the change" : "the reason"}.`);
  }
  if (change.text !== undefined) {
    if (!change.text.trim()) throw error.usage("The comment text is empty.");
    comment.text = change.text.trim();
  }
  comment.status = status;
  comment.resolution = status === "open" && change.resolution === undefined ? comment.resolution : resolution;
  if (target.kind === "spec" && comment.reviewTask) {
    await syncReviewLine(target.specPath, store.spec!.data, comment.reviewTask, taskStatusOfComment(status), status === "dismissed" ? resolution : null);
  }
  reanchor(await documentOf(root, target), store.comments);
  await store.save();
  return showComment(root, id);
}

/**
 * Applies a review task status to its comment: `open` reopens, `in_progress`
 * plans, `done` applies (or dismisses when the line carries a dismissal).
 * `error` keeps the comment state. Called by `tasks status` on an `R` task.
 */
export async function syncCommentFromTask(specPath: string, commentId: string, status: TaskStatus, dismissed: string | null, task: string): Promise<{ id: string; status: CommentStatus } | null> {
  const loaded = await readSpecFile(specPath);
  const comments = (Array.isArray(loaded.data.comments) ? loaded.data.comments : []) as Comment[];
  const comment = comments.find((item) => item.id === commentId);
  if (!comment || status === "error") return comment ? { id: comment.id, status: comment.status } : null;
  const next: CommentStatus = status === "open" ? "open" : status === "in_progress" ? "planned" : dismissed ? "dismissed" : "applied";
  if (next !== comment.status) {
    comment.status = next;
    if (next === "dismissed") comment.resolution = dismissed;
    else if (next === "applied" && !comment.resolution) comment.resolution = `Closed through review task ${task}.`;
    await writeSpecFile(loaded);
  }
  return { id: comment.id, status: comment.status };
}

/** Comments of a spec that block the Definition Gate (`open` or `planned`). */
export async function blockingComments(specPath: string): Promise<Comment[]> {
  const loaded = await readSpecFile(specPath);
  return ((Array.isArray(loaded.data.comments) ? loaded.data.comments : []) as Comment[]).filter((comment) => comment.status === "open" || comment.status === "planned");
}

// --- Mockup suggestions (spec 0033) ------------------------------------------

/** Schema of `feedback.json`. */
export const FEEDBACK_SCHEMA = "specsfy.feedback/1";

/** One suggestion of `feedback.json`. */
export interface Suggestion {
  id: string;
  status: CommentStatus;
  text: string;
  route?: string | null;
  variant?: string | null;
  viewport?: { name?: string; width?: number; height?: number } | null;
  reviewTask?: string | null;
  resolution?: string | null;
  [key: string]: unknown;
}

interface FeedbackFile {
  schema: string;
  items: Suggestion[];
  [key: string]: unknown;
}

function feedbackPath(specPath: string): string {
  return join(dirname(specPath), "feedback.json");
}

/**
 * Creates (or brings in step) the review task of a mockup suggestion of the
 * spec: `- [ ] R004 [sugestão f-…] <text> — rota <route>, <viewport> <w>x<h>`.
 * The task marker follows the suggestion state, and the suggestion records
 * the task ID in `reviewTask`. NOT_FOUND when the suggestion does not exist.
 */
export async function suggestionReviewTask(specPath: string, suggestionId: string): Promise<{ suggestion: string; task: string; created: boolean; status: TaskStatus }> {
  const feedback = await readJsonFile<FeedbackFile>(feedbackPath(specPath), FEEDBACK_SCHEMA, () => ({ schema: FEEDBACK_SCHEMA, items: [] }));
  const items = Array.isArray(feedback.data.items) ? feedback.data.items : [];
  const item = items.find((candidate) => candidate.id === suggestionId);
  if (!item) throw error.notFound(`Suggestion not found in ${relative(dirname(dirname(specPath)), feedbackPath(specPath))}: ${suggestionId}`);
  let content = await readFile(specPath, "utf8");
  const spec = await readSpecFile(specPath);
  const existing = parseReviewTasks(content).find((task) => task.ref?.type === "suggestion" && task.ref.id === item.id);
  let task = existing?.id ?? null;
  let created = false;
  if (!task) {
    const viewport = item.viewport ? [item.viewport.name, item.viewport.width && item.viewport.height ? `${item.viewport.width}x${item.viewport.height}` : null].filter(Boolean).join(" ") : "";
    const details = [item.route ? `rota ${item.route}` : null, viewport || null].filter(Boolean).join(", ");
    const appended = appendReviewTask(content, `sugestão ${item.id}`, `${summaryLine(item.text ?? "")}${details ? ` — ${details}` : ""}`);
    content = appended.content;
    await writeTextAtomic(specPath, content);
    task = appended.task;
    created = true;
  }
  const status = taskStatusOfComment((COMMENT_STATUSES as readonly string[]).includes(item.status) ? item.status : "open");
  await syncReviewLine(specPath, spec.data, task, status, item.status === "dismissed" ? item.resolution ?? "sem motivo" : null);
  taskRecord(spec.data, task, true).role = "review";
  await writeSpecFile(spec);
  if (item.reviewTask !== task) {
    item.reviewTask = task;
    await writeJsonFile(feedback);
  }
  return { suggestion: item.id, task, created, status };
}

/** Applies a review task status to its suggestion in `feedback.json`. */
export async function syncSuggestionFromTask(specPath: string, suggestionId: string, status: TaskStatus, dismissed: string | null, task: string): Promise<{ id: string; status: CommentStatus } | null> {
  const feedback = await readJsonFile<FeedbackFile>(feedbackPath(specPath), FEEDBACK_SCHEMA, () => ({ schema: FEEDBACK_SCHEMA, items: [] }));
  const item = (Array.isArray(feedback.data.items) ? feedback.data.items : []).find((candidate) => candidate.id === suggestionId);
  if (!item || status === "error") return item ? { id: item.id, status: item.status } : null;
  const next: CommentStatus = status === "open" ? "open" : status === "in_progress" ? "planned" : dismissed ? "dismissed" : "applied";
  if (next !== item.status) {
    item.status = next;
    if (next === "dismissed") item.resolution = dismissed;
    else if (next === "applied" && !item.resolution) item.resolution = `Closed through review task ${task}.`;
    item.reviewTask ??= task;
    await writeJsonFile(feedback);
  }
  return { id: item.id, status: item.status };
}
