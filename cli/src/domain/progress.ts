/**
 * Progress projection of the Markdown specs.
 *
 * Also owns the checkbox edit used by `tasks check`: it walks the spec with
 * the same task and checklist expressions used to count progress, so a task
 * the counters see is exactly a task the command can mark.
 *
 * Spec 0027: the task line accepts four markers, `[ ]` open, `[~]` in
 * progress, `[x]` done and `[!]` error; checklist items keep `[ ]` and
 * `[x]`. When a `spec.json` sits next to the spec, an open marker whose JSON
 * status is `in_progress` or `error` counts with the JSON status. Spec 0039:
 * review tasks (`R<n>`) live in `Comentários e revisão` and count in a
 * separate `review` total, outside the checklist and the delivery percentage.
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { basename, dirname, join, relative } from "node:path";
import { error } from "../app/errors.ts";
import { resolvePath } from "./filesystem.ts";
import { scanSpecPaths } from "./spec-paths.ts";

const FIELD = /^\*\*([^*]+)\*\*:\s*(.+?)\s*$/;
const TABLE_FIELD = /^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*$/;
const CHECKLIST_ITEM = /^\s*[-*+]\s*\[([ xX])\]\s+(.+?)\s*$/;
/** A checklist line with any of the four task markers; `~` and `!` only count on task lines. */
const TASK_LINE = /^\s*[-*+]\s*\[([ xX~!])\]\s+(.+?)\s*$/;
const REVIEW_ID = /^(?:\*\*|`)?R(\d+)\b/i;
/** Heading of the review section (spec 0039), with or without the number. */
/**
 * Title of a spec for display: the H1 without the template prefix
 * `Especificação integrada: ` (and the legacy `Spec:`), so lists, board,
 * timeline, comments and headers show only the name. The file keeps its H1.
 */
export function shortSpecTitle(heading: string): string {
  return heading.trim().replace(/^(?:Especifica[cç][aã]o integrada|Spec)\s*:\s*/iu, "").trim();
}

export const REVIEW_SECTION = /^(#{1,6})[ \t]+(?:\d+\.[ \t]+)?Coment[aá]rios e revis[aã]o[ \t]*$/u;
const TASK_ID = /^(?:\*\*|`)?T\d+\b/i;
const CYCLE_ITEM = /^\*\*(PREP|EXECUTE|VERIFY|VISUAL|EVIDENCE|IMPROVE)\*\*:/;
const GATE_NAMES = ["definition gate", "plan gate", "delivery gate"] as const;

/** Status of a task line (spec 0027). */
export type TaskStatus = "open" | "in_progress" | "done" | "error";
/** Accepted task statuses, in display order. */
export const TASK_STATUSES = ["open", "in_progress", "done", "error"] as const;
const STATUS_BY_MARK: Record<string, TaskStatus> = { " ": "open", x: "done", X: "done", "~": "in_progress", "!": "error" };
const MARK_BY_STATUS: Record<TaskStatus, string> = { open: " ", done: "x", in_progress: "~", error: "!" };

/** Status of a marker character. */
export function statusOfMark(mark: string): TaskStatus {
  return STATUS_BY_MARK[mark] ?? "open";
}

/** Marker character of a status. */
export function markOfStatus(status: TaskStatus): string {
  return MARK_BY_STATUS[status];
}

/**
 * Effective status of a task: the Markdown wins for `open` and `done`, the
 * JSON distinguishes `in_progress` and `error` when the Markdown says open.
 */
export function effectiveStatus(markdown: TaskStatus, json: unknown): TaskStatus {
  if (markdown === "open" && (json === "in_progress" || json === "error")) return json;
  return markdown;
}

/** Four-way counter of task statuses. */
export interface StatusTotals {
  total: number;
  open: number;
  in_progress: number;
  done: number;
  error: number;
}

function emptyTotals(): StatusTotals {
  return { total: 0, open: 0, in_progress: 0, done: 0, error: 0 };
}

/** Task statuses recorded in the `spec.json` next to a spec, or an empty map. */
function jsonStatuses(specPath: string): Record<string, unknown> {
  try {
    const data = JSON.parse(readFileSync(join(dirname(specPath), "spec.json"), "utf8")) as { tasks?: Record<string, { status?: unknown }> };
    return Object.fromEntries(Object.entries(data.tasks ?? {}).map(([id, task]) => [id.toUpperCase(), task?.status]));
  } catch {
    return {};
  }
}

/** Metrics and content of a spec. */
export interface SpecProgress {
  slug: string;
  title: string;
  path: string;
  content: string;
  status: string;
  effort: number | null;
  execution_profile: "light" | "standard" | "high" | "maximum" | "unknown";
  definition_gate: string;
  plan_gate: string;
  delivery_gate: string;
  passed_gates: number;
  total_gates: number;
  completed_tasks: number;
  pending_tasks: number;
  total_tasks: number;
  completed_items: number;
  pending_items: number;
  total_items: number;
  completed_task_items: number;
  pending_task_items: number;
  total_task_items: number;
  completed_other_items: number;
  pending_other_items: number;
  total_other_items: number;
  orphan_checklist_lines: number[];
  percent: number;
  /** Totals of the `T` tasks by status (spec 0027). */
  task_status: StatusTotals;
  /** Totals of the `R` review tasks by status (spec 0039). */
  review: StatusTotals;
}

/** Consolidated totals of a collection of specs. */
export interface ProgressSummary {
  total_specs: number;
  completed_specs: number;
  completed_tasks: number;
  pending_tasks: number;
  total_tasks: number;
  completed_items: number;
  pending_items: number;
  total_items: number;
  completed_task_items: number;
  pending_task_items: number;
  total_task_items: number;
  completed_other_items: number;
  pending_other_items: number;
  total_other_items: number;
  orphan_checklist_items: number;
  passed_gates: number;
  total_gates: number;
  percent: number;
  task_status: StatusTotals;
  review: StatusTotals;
}

/** Reads specs in the canonical and the legacy layout. */
export async function scanSpecs(project: string): Promise<SpecProgress[]> {
  const root = resolvePath(project);
  return Promise.all((await scanSpecPaths(root)).map(parseSpec));
}

/** Consolidates the metrics of the given specs. */
export function summarizeSpecs(specs: SpecProgress[]): ProgressSummary {
  const completedItems = sum(specs, "completed_items");
  const totalItems = sum(specs, "total_items");
  const completedTaskItems = sum(specs, "completed_task_items");
  const totalTaskItems = sum(specs, "total_task_items");
  const completedTasks = sum(specs, "completed_tasks");
  const totalTasks = sum(specs, "total_tasks");
  const passedGates = sum(specs, "passed_gates");
  const totalGates = sum(specs, "total_gates");
  return {
    total_specs: specs.length,
    completed_specs: specs.filter((spec) => spec.status.toLowerCase() === "complete")
      .length,
    completed_tasks: completedTasks,
    pending_tasks: totalTasks - completedTasks,
    total_tasks: totalTasks,
    completed_items: completedItems,
    pending_items: totalItems - completedItems,
    total_items: totalItems,
    completed_task_items: completedTaskItems,
    pending_task_items: totalTaskItems - completedTaskItems,
    total_task_items: totalTaskItems,
    completed_other_items: completedItems - completedTaskItems,
    pending_other_items: totalItems - totalTaskItems - completedItems + completedTaskItems,
    total_other_items: totalItems - totalTaskItems,
    orphan_checklist_items: specs.reduce((total, spec) => total + spec.orphan_checklist_lines.length, 0),
    passed_gates: passedGates,
    total_gates: totalGates,
    percent: ratio(
      totalTaskItems ? completedTaskItems : passedGates,
      totalTaskItems ? totalTaskItems : totalGates,
    ),
    task_status: addTotals(specs.map((spec) => spec.task_status)),
    review: addTotals(specs.map((spec) => spec.review)),
  };
}

function addTotals(list: StatusTotals[]): StatusTotals {
  const out = emptyTotals();
  for (const item of list) for (const key of Object.keys(out) as (keyof StatusTotals)[]) out[key] += item?.[key] ?? 0;
  return out;
}

/** Fingerprint of the spec paths and contents. */
export async function specsFingerprint(project: string): Promise<string> {
  const root = resolvePath(project);
  const digest = createHash("sha256");
  for (const path of await scanSpecPaths(root)) {
    digest.update(relative(root, path));
    digest.update("\0");
    try {
      digest.update(await readFile(path));
    } catch {
      continue;
    }
    try {
      digest.update(await readFile(join(dirname(path), "spec.json")));
    } catch {
      // No spec.json: only the Markdown counts.
    }
    digest.update("\0");
  }
  return digest.digest("hex");
}

/** Drops the raw content before serializing the public response. */
export function serializeSpec(spec: SpecProgress): Omit<SpecProgress, "content"> {
  const { content: _content, ...serialized } = spec;
  return serialized;
}

async function parseSpec(path: string): Promise<SpecProgress> {
  const content = await readFile(path, "utf8");
  const slug = basename(dirname(path));
  let title = slug;
  let completedTasks = 0;
  let totalTasks = 0;
  let completedItems = 0;
  let totalItems = 0;
  let completedTaskItems = 0;
  let totalTaskItems = 0;
  let activeIndent: number | null = null;
  const orphanChecklistLines: number[] = [];
  const statuses = jsonStatuses(path);
  const taskStatus = emptyTotals();
  const review = emptyTotals();
  let inReview = false;
  const hasTaskSection = /^#{1,6}\s+14\.\s+Tarefas\s*$/mu.test(content);
  let inTasks = !hasTaskSection;
  let fence: { marker: string; length: number } | null = null;
  const fields = new Map<string, string>();
  for (const [index, line] of content.split(/\r?\n/u).entries()) {
    const delimiter = /^\s{0,3}(`{3,}|~{3,})/u.exec(line)?.[1];
    if (delimiter) {
      if (!fence) fence = { marker: delimiter[0]!, length: delimiter.length };
      else if (delimiter[0] === fence.marker && delimiter.length >= fence.length && line.trim() === delimiter) fence = null;
      continue;
    }
    if (fence) continue;
    if (/^#{1,6}\s/u.test(line)) {
      activeIndent = null;
      if (hasTaskSection && /^#{1,6}\s+\d+\./u.test(line)) inTasks = /^#{1,6}\s+14\.\s+Tarefas\s*$/u.test(line);
      if (REVIEW_SECTION.test(line.trimEnd())) {
        inReview = true;
        inTasks = false;
      } else if (/^#{1,6}\s+\d+\./u.test(line)) inReview = false;
    }
    if (line.startsWith("# ") && title === slug) title = shortSpecTitle(line.slice(2)) || slug;
    const field = FIELD.exec(line) ?? TABLE_FIELD.exec(line);
    if (field?.[1] && field[2]) {
      fields.set(field[1].trim().toLowerCase(), field[2].trim());
    }
    const marked = TASK_LINE.exec(line);
    if (!marked) continue;
    if (inReview && REVIEW_ID.test(marked[2] ?? "")) {
      const id = `R${Number(REVIEW_ID.exec(marked[2]!)![1])}`;
      const status = effectiveStatus(statusOfMark(marked[1]!), statusFor(statuses, id));
      review.total += 1;
      review[status] += 1;
      continue;
    }
    const isTaskLine = inTasks && TASK_ID.test(marked[2] ?? "");
    if (!isTaskLine && (marked[1] === "~" || marked[1] === "!")) continue;
    const item = marked;
    if (isTaskLine) {
      const id = `T${Number(/T(\d+)/iu.exec(marked[2]!)![1])}`;
      const status = effectiveStatus(statusOfMark(marked[1]!), statusFor(statuses, id));
      taskStatus.total += 1;
      taskStatus[status] += 1;
    }
    const done = item[1]?.toLowerCase() === "x";
    totalItems += 1;
    completedItems += Number(done);
    const indent = line.length - line.trimStart().length;
    const task = inTasks && TASK_ID.test(item[2] ?? "");
    const cycleItem = CYCLE_ITEM.test(item[2] ?? "");
    if (task) {
      totalTasks += 1;
      completedTasks += Number(done);
      activeIndent = indent;
    }
    // Only the task and its canonical items feed the delivery percentage.
    const belongsToTask = task || (inTasks && cycleItem && activeIndent !== null && indent > activeIndent);
    if (belongsToTask) {
      totalTaskItems += 1;
      completedTaskItems += Number(done);
    } else if (cycleItem) orphanChecklistLines.push(index + 1);
    if (!task && activeIndent !== null && indent <= activeIndent) activeIndent = null;
  }
  const passedGates = GATE_NAMES.filter(
    (name) => fields.get(name)?.toLowerCase() === "passed",
  ).length;
  const totalGates = GATE_NAMES.length;
  return {
    slug,
    title,
    path,
    content,
    status: fields.get("status") ?? "Unknown",
    effort: parsedEffort(fields.get("effort")),
    execution_profile: effortProfile(parsedEffort(fields.get("effort"))),
    definition_gate: fields.get("definition gate") ?? "Unknown",
    plan_gate: fields.get("plan gate") ?? "Unknown",
    delivery_gate: fields.get("delivery gate") ?? "Unknown",
    passed_gates: passedGates,
    total_gates: totalGates,
    completed_tasks: completedTasks,
    pending_tasks: totalTasks - completedTasks,
    total_tasks: totalTasks,
    completed_items: completedItems,
    pending_items: totalItems - completedItems,
    total_items: totalItems,
    completed_task_items: completedTaskItems,
    pending_task_items: totalTaskItems - completedTaskItems,
    total_task_items: totalTaskItems,
    completed_other_items: completedItems - completedTaskItems,
    pending_other_items: totalItems - totalTaskItems - completedItems + completedTaskItems,
    total_other_items: totalItems - totalTaskItems,
    orphan_checklist_lines: orphanChecklistLines,
    percent: ratio(
      totalTaskItems ? completedTaskItems : passedGates,
      totalTaskItems ? totalTaskItems : totalGates,
    ),
    task_status: taskStatus,
    review,
  };
}

/** JSON status of a task, matching `T3`, `T003` and `t003`. */
function statusFor(statuses: Record<string, unknown>, id: string): unknown {
  const number = Number(id.slice(1));
  for (const [key, value] of Object.entries(statuses)) {
    const match = /^([TR])(\d+)$/u.exec(key);
    if (match && match[1] === id[0] && Number(match[2]) === number) return value;
  }
  return undefined;
}

/** Normalized task key (`T003`, `R001`) used in `spec.json`. */
export function taskKey(id: string): string {
  const match = /^([TR])(\d+)$/iu.exec(id.trim());
  return match ? `${match[1]!.toUpperCase()}${match[2]!.padStart(3, "0")}` : id;
}

function parsedEffort(value: string | undefined): number | null {
  if (!value || !/^\d+$/u.test(value)) return null;
  const effort = Number(value);
  return effort >= 1 && effort <= 10 ? effort : null;
}

function effortProfile(
  effort: number | null,
): "light" | "standard" | "high" | "maximum" | "unknown" {
  if (effort === null) return "unknown";
  if (effort <= 2) return "light";
  if (effort <= 6) return "standard";
  if (effort <= 8) return "high";
  return "maximum";
}

function sum(
  specs: SpecProgress[],
  key:
    | "completed_items"
    | "total_items"
    | "completed_task_items"
    | "total_task_items"
    | "completed_tasks"
    | "total_tasks"
    | "passed_gates"
    | "total_gates",
): number {
  return specs.reduce((total, spec) => total + spec[key], 0);
}

function ratio(completed: number, total: number): number {
  if (!total) return 0;
  const value = (completed * 100) / total;
  const floor = Math.floor(value);
  const fraction = value - floor;
  if (fraction !== 0.5) return Math.round(value);
  return floor % 2 === 0 ? floor : floor + 1;
}

/** One checklist item nested under a task. */
export interface TaskChecklistItem {
  /** Canonical key (`PREP`, `EXECUTE`...) or `null` for a free item. */
  key: string | null;
  checked: boolean;
  text: string;
  line_number: number;
}

/** A task line of section 14 and its nested checklist. */
export interface TaskEntry {
  id: string;
  /** `status === "done"`, kept for v1 consumers. */
  checked: boolean;
  /** Status read from the task marker (spec 0027). */
  status: TaskStatus;
  text: string;
  line_number: number;
  items: TaskChecklistItem[];
}

/** Result of `setTaskCheck`. */
export interface TaskCheckResult {
  /** Updated Markdown (equal to the input when nothing changed). */
  content: string;
  task: string;
  /** Item key or position when an item was targeted, `null` for the task line. */
  item: string | null;
  checked: boolean;
  changed: boolean;
  line_number: number;
  line: string;
  /** State of the task after the change. */
  task_entry: TaskEntry;
}

const TASK_CAPTURE = /^(?:\*\*|`)?T(\d+)\b/i;

/**
 * Lists the tasks of a spec as the progress counters see them: checklist
 * lines starting with `T<number>` inside `14. Tarefas` (or anywhere when the
 * section is absent), outside fenced blocks, with the checklist items
 * indented below each one.
 */
export function parseTasks(content: string, sectionOnly = false): TaskEntry[] {
  const tasks: TaskEntry[] = [];
  const section = sectionOnly ? /^(#{1,6})[ \t]+(?:14\.[ \t]+)?Tarefas[ \t]*$/u : /^(#{1,6})\s+14\.\s+Tarefas\s*$/u;
  const hasTaskSection = sectionOnly || content.split(/\r?\n/u).some((line) => section.test(line));
  let inTasks = !hasTaskSection;
  let sectionLevel = 0;
  let fence: { marker: string; length: number } | null = null;
  let active: { entry: TaskEntry; indent: number } | null = null;
  for (const [index, line] of content.split("\n").entries()) {
    const delimiter = /^\s{0,3}(`{3,}|~{3,})/u.exec(line)?.[1];
    if (delimiter) {
      if (!fence) fence = { marker: delimiter[0]!, length: delimiter.length };
      else if (delimiter[0] === fence.marker && delimiter.length >= fence.length && line.trim() === delimiter) fence = null;
      continue;
    }
    if (fence) continue;
    const heading = /^(#{1,6})[ \t]/u.exec(line);
    if (heading) {
      active = null;
      const opening = section.exec(line.trimEnd());
      if (opening) {
        inTasks = true;
        sectionLevel = opening[1]!.length;
      } else if (hasTaskSection && (sectionOnly ? heading[1]!.length <= sectionLevel : /^#{1,6}\s+\d+\./u.test(line))) {
        inTasks = false;
      }
      continue;
    }
    if (!inTasks) continue;
    const marked = TASK_LINE.exec(line);
    if (!marked) continue;
    const text = marked[2] ?? "";
    const indent = line.length - line.trimStart().length;
    const task = TASK_CAPTURE.exec(text);
    if (task && (!active || indent <= active.indent)) {
      const status = statusOfMark(marked[1]!);
      active = { entry: { id: `T${task[1]}`, checked: status === "done", status, text, line_number: index + 1, items: [] }, indent };
      tasks.push(active.entry);
      continue;
    }
    const item = CHECKLIST_ITEM.exec(line);
    if (!item) continue;
    const checked = item[1]?.toLowerCase() === "x";
    if (active && indent > active.indent) {
      const key = CYCLE_ITEM.exec(text)?.[1] ?? null;
      active.entry.items.push({ key, checked, text, line_number: index + 1 });
    } else active = null;
  }
  return tasks;
}

/** `T001`, `t1`, `001` or `1` → task number. */
function taskNumber(value: string): number | undefined {
  const match = /^t?(\d+)$/iu.exec(value.trim());
  return match ? Number(match[1]) : undefined;
}

/**
 * Marks (`checked = true`) or unmarks the checkbox of a task, or of one of
 * its checklist items, in the spec Markdown. `item` is a canonical key
 * (`PREP`, `EXECUTE`, `VERIFY`, `VISUAL`, `EVIDENCE`, `IMPROVE`, any case) or
 * the 1-based position of the item under the task. Throws NOT_FOUND when the
 * task or the item does not exist.
 */
export function setTaskCheck(content: string, task: string, item: string | undefined, checked: boolean): TaskCheckResult {
  const wanted = taskNumber(task);
  if (wanted === undefined) throw error.usage(`Invalid task identifier: ${task}. Use the task ID, such as T001.`);
  const tasks = parseTasks(content);
  const entry = tasks.find((candidate) => Number(candidate.id.slice(1)) === wanted);
  if (!entry) {
    throw error.notFound(`Task not found: ${task}`, { tasks: tasks.map((candidate) => candidate.id) });
  }
  let lineNumber = entry.line_number;
  let itemLabel: string | null = null;
  if (item !== undefined && item.trim() !== "") {
    const value = item.trim();
    const position = /^\d+$/u.test(value) ? Number(value) : undefined;
    const target = position !== undefined
      ? entry.items[position - 1]
      : entry.items.find((candidate) => candidate.key?.toUpperCase() === value.toUpperCase());
    if (!target) {
      throw error.notFound(`Checklist item not found in ${entry.id}: ${value}`, {
        items: entry.items.map((candidate, index) => candidate.key ?? String(index + 1)),
      });
    }
    lineNumber = target.line_number;
    itemLabel = target.key ?? String(position);
  }
  const lines = content.split("\n");
  const current = lines[lineNumber - 1]!;
  const next = current.replace(/\[([ xX~!])\]/u, checked ? "[x]" : "[ ]");
  lines[lineNumber - 1] = next;
  const updated = lines.join("\n");
  const after = parseTasks(updated).find((candidate) => candidate.line_number === entry.line_number)!;
  return {
    content: updated,
    task: entry.id,
    item: itemLabel,
    checked,
    changed: next !== current,
    line_number: lineNumber,
    line: next.trim(),
    task_entry: after,
  };
}

/** Origin of a review task line (spec 0039). */
export interface ReviewTaskRef {
  type: "comment" | "suggestion";
  id: string;
}

/** A review task of the `Comentários e revisão` section (any number; `19.` in new specs, `15.` in older ones). */
export interface ReviewTaskEntry {
  id: string;
  checked: boolean;
  status: TaskStatus;
  text: string;
  line_number: number;
  ref: ReviewTaskRef | null;
  /** Reason recorded as `(descartado: …)` at the end of the line. */
  dismissed: string | null;
}

const REVIEW_REF = /\[(comentário|comentario|sugestão|sugestao) ([cf]-[\w-]+)\]/u;
const DISMISSED = /\(descartado: (.*)\)\s*$/u;

/** Lists the review tasks (`R<n>`) of the review section, outside fenced blocks. */
export function parseReviewTasks(content: string): ReviewTaskEntry[] {
  const tasks: ReviewTaskEntry[] = [];
  let inReview = false;
  let level = 0;
  let fence: { marker: string; length: number } | null = null;
  for (const [index, line] of content.split("\n").entries()) {
    const delimiter = /^\s{0,3}(`{3,}|~{3,})/u.exec(line)?.[1];
    if (delimiter) {
      if (!fence) fence = { marker: delimiter[0]!, length: delimiter.length };
      else if (delimiter[0] === fence.marker && delimiter.length >= fence.length && line.trim() === delimiter) fence = null;
      continue;
    }
    if (fence) continue;
    const heading = /^(#{1,6})[ \t]/u.exec(line);
    if (heading) {
      const opening = REVIEW_SECTION.exec(line.trimEnd());
      if (opening) {
        inReview = true;
        level = opening[1]!.length;
      } else if (inReview && heading[1]!.length <= level) inReview = false;
      continue;
    }
    if (!inReview) continue;
    const marked = TASK_LINE.exec(line);
    const id = marked ? REVIEW_ID.exec(marked[2] ?? "") : null;
    if (!marked || !id || line.length - line.trimStart().length > 1) continue;
    const status = statusOfMark(marked[1]!);
    const ref = REVIEW_REF.exec(marked[2]!);
    tasks.push({
      id: `R${id[1]}`,
      checked: status === "done",
      status,
      text: marked[2]!,
      line_number: index + 1,
      ref: ref ? { type: ref[1]!.startsWith("c") ? "comment" : "suggestion", id: ref[2]! } : null,
      dismissed: DISMISSED.exec(marked[2]!)?.[1] ?? null,
    });
  }
  return tasks;
}

/** Result of `setTaskStatus`. */
export interface TaskStatusEdit {
  content: string;
  task: string;
  kind: "task" | "review";
  previous: TaskStatus;
  status: TaskStatus;
  changed: boolean;
  line_number: number;
  line: string;
}

/**
 * Sets the marker of a task (`T001`) or review task (`R001`) line. A review
 * line may carry a dismissal reason: `dismissed` adds or replaces
 * `(descartado: …)`, `null` removes it, `undefined` keeps the line text.
 * Throws NOT_FOUND when the line does not exist and USAGE on a bad ID.
 */
export function setTaskStatus(content: string, task: string, status: TaskStatus, dismissed?: string | null): TaskStatusEdit {
  const match = /^([TtRr])?(\d+)$/u.exec(task.trim());
  if (!match) throw error.usage(`Invalid task identifier: ${task}. Use the task ID, such as T001 or R001.`);
  const review = match[1]?.toUpperCase() === "R";
  const wanted = Number(match[2]);
  const entries = review ? parseReviewTasks(content) : parseTasks(content);
  const entry = entries.find((candidate) => Number(candidate.id.slice(1)) === wanted);
  if (!entry) throw error.notFound(`Task not found: ${task}`, { tasks: entries.map((candidate) => candidate.id) });
  const lines = content.split("\n");
  const current = lines[entry.line_number - 1]!;
  let next = current.replace(/\[([ xX~!])\]/u, `[${markOfStatus(status)}]`);
  if (review && dismissed !== undefined) {
    next = next.replace(/\s*\(descartado: .*\)\s*$/u, "");
    if (dismissed) next = `${next} (descartado: ${dismissed.replace(/\s+/gu, " ").trim()})`;
  }
  lines[entry.line_number - 1] = next;
  return {
    content: lines.join("\n"),
    task: entry.id,
    kind: review ? "review" : "task",
    previous: entry.status,
    status,
    changed: next !== current,
    line_number: entry.line_number,
    line: next.trim(),
  };
}

/**
 * Number of a new review section: the next free number after the highest
 * numbered heading of `level` outside fenced blocks. The template ends at
 * `18. Definition of Done`, so a new section is `19. Comentários e revisão`,
 * appended at the end where it keeps the order (`15. Ordem de execução`
 * stays the only 15). Older specs with `15. Comentários e revisão` are read
 * as before: the reader accepts any number.
 */
export function reviewSectionNumber(content: string, level: string): number {
  let max = 0;
  let fence = false;
  for (const line of content.split("\n")) {
    if (/^\s{0,3}(`{3,}|~{3,})/u.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    const match = /^(#{1,6})[ \t]+(\d+)\./u.exec(line);
    if (match && match[1] === level) max = Math.max(max, Number(match[2]));
  }
  return max + 1;
}

/**
 * Appends a review task line to the `Comentários e revisão` section,
 * creating it at the end of the spec when it is missing, numbered with
 * `reviewSectionNumber`. Returns the new content and the task ID (`R001`,
 * `R002`...).
 */
export function appendReviewTask(content: string, label: string, text: string): { content: string; task: string; line: string } {
  const existing = parseReviewTasks(content);
  const number = existing.reduce((max, task) => Math.max(max, Number(task.id.slice(1))), 0) + 1;
  const id = `R${String(number).padStart(3, "0")}`;
  const line = `- [ ] ${id} [${label}] ${text.replace(/\s+/gu, " ").trim()}`;
  const lines = content.replace(/\s+$/u, "").split("\n");
  const sectionIndex = lines.findIndex((candidate) => REVIEW_SECTION.test(candidate.trimEnd()));
  if (sectionIndex < 0) {
    const level = /^(#{1,6})\s+14\.\s+Tarefas/mu.exec(content)?.[1] ?? "##";
    return { content: `${lines.join("\n")}\n\n${level} ${reviewSectionNumber(content, level)}. Comentários e revisão\n\n${line}\n`, task: id, line };
  }
  const level = REVIEW_SECTION.exec(lines[sectionIndex]!.trimEnd())![1]!.length;
  let end = lines.length;
  for (let index = sectionIndex + 1; index < lines.length; index += 1) {
    const heading = /^(#{1,6})[ \t]/u.exec(lines[index]!);
    if (heading && heading[1]!.length <= level) { end = index; break; }
  }
  let insert = end;
  while (insert > sectionIndex + 1 && lines[insert - 1]!.trim() === "") insert -= 1;
  const before = lines.slice(0, insert);
  if (insert === sectionIndex + 1) before.push("");
  const after = lines.slice(insert);
  const tail = after.length ? ["", ...after.filter((_, index) => index > 0 || after[0]!.trim() !== "")] : [];
  return { content: `${[...before, line, ...tail].join("\n")}\n`, task: id, line };
}
