/**
 * `spec.json`, the structured companion of a spec (spec 0027).
 *
 * It lives next to `spec.md`, so it moves with the folder in every state
 * transition. It keeps the task statuses, flags, roles and time entries, the
 * stage time entries, the reviews and the comments (spec 0039). A spec
 * without `spec.json` reads as before; the file is born on the first write.
 * The Markdown marker wins for `open` and `done`; the JSON distinguishes
 * `in_progress` and `error`. `repairSpec` aligns both.
 */
import { readFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { error } from "../../app/errors.ts";
import { writeTextAtomic } from "../filesystem.ts";
import { effectiveStatus, parseReviewTasks, parseTasks, setTaskStatus, taskKey, type TaskStatus } from "../progress.ts";
import { nowIso, readJsonFile, writeJsonFile, type LoadedJson } from "./json-file.ts";

/** Schema name and version written by this binary. */
export const SPEC_SCHEMA = "specsfy.spec/1";
/** Accepted review kinds. */
export const REVIEW_KINDS = ["spec", "code", "interface", "mockup", "storybook"] as const;
/** Accepted review results. */
export const REVIEW_RESULTS = ["approved", "changes", "rejected"] as const;
/** Maximum length of a task flag. */
export const FLAG_MAX = 160;

/** One time entry (spec 0028). */
export interface TimeEntry {
  id: string;
  start: string;
  end: string | null;
  agent: string;
  model: string | null;
  role: string | null;
  source: "recorded" | "suggested" | "manual";
  note: string | null;
  /** Only in `.specsfy/time.json`: `mvp`, `setup`, `mockup` or `project`. */
  scope?: string;
  [key: string]: unknown;
}

/** Record of one task (`T003`) or review task (`R001`). */
export interface SpecTaskRecord {
  status?: TaskStatus;
  flag?: string | null;
  role?: string | null;
  agent?: string | null;
  updatedAt?: string;
  time?: TimeEntry[];
  [key: string]: unknown;
}

/** One recorded review. */
export interface SpecReview {
  at: string;
  by: string;
  kind: (typeof REVIEW_KINDS)[number];
  result: (typeof REVIEW_RESULTS)[number];
  summary: string;
  task: string | null;
  [key: string]: unknown;
}

/** One state transition of the spec (spec 0041). */
export interface SpecHistoryEntry {
  at: string;
  from: string | null;
  to: string;
  by: string;
  [key: string]: unknown;
}

/** Content of `spec.json`. */
export interface SpecFile {
  schema: string;
  spec: string;
  tasks: Record<string, SpecTaskRecord>;
  stages: Record<string, { time: TimeEntry[]; [key: string]: unknown }>;
  reviews: SpecReview[];
  /** Version in which the spec shipped (spec 0040). */
  release?: string | null;
  /** MVP items the spec serves, such as `MVP-012` (specs 0040 and 0041). */
  mvp?: string[];
  /** State transitions, oldest first (spec 0041). */
  history?: SpecHistoryEntry[];
  [key: string]: unknown;
}

/** Path of the `spec.json` next to a `spec.md`. */
export function specFilePath(specPath: string): string {
  return join(dirname(specPath), "spec.json");
}

/** Number of a spec folder (`0007-orders` → `0007`), or the folder name. */
export function specNumber(specPath: string): string {
  const folder = basename(dirname(specPath));
  return /^(\d+)/u.exec(folder)?.[1] ?? folder;
}

/** Reads `spec.json`; a missing file yields an empty document. */
export async function readSpecFile(specPath: string): Promise<LoadedJson<SpecFile>> {
  const loaded = await readJsonFile<SpecFile>(specFilePath(specPath), SPEC_SCHEMA, () => ({
    schema: SPEC_SCHEMA,
    spec: specNumber(specPath),
    tasks: {},
    stages: {},
    reviews: [],
  }));
  const data = loaded.data;
  if (!data.tasks || typeof data.tasks !== "object" || Array.isArray(data.tasks)) data.tasks = {};
  if (!data.stages || typeof data.stages !== "object" || Array.isArray(data.stages)) data.stages = {};
  if (!Array.isArray(data.reviews)) data.reviews = [];
  return loaded;
}

/** Writes `spec.json` atomically. */
export function writeSpecFile(loaded: LoadedJson<SpecFile>): Promise<void> {
  return writeJsonFile(loaded);
}

/** The task record of `id`, matching `T3`, `T003` and `t003`; created when `create` is true. */
export function taskRecord(file: SpecFile, id: string, create: true): SpecTaskRecord;
export function taskRecord(file: SpecFile, id: string, create?: false): SpecTaskRecord | undefined;
export function taskRecord(file: SpecFile, id: string, create = false): SpecTaskRecord | undefined {
  const key = taskKey(id);
  const found = Object.keys(file.tasks).find((candidate) => taskKey(candidate) === key);
  if (found) return file.tasks[found];
  if (!create) return undefined;
  file.tasks[key] = {};
  return file.tasks[key];
}

/** Task view returned by `specs show` and the status commands. */
export interface TaskView {
  id: string;
  kind: "task" | "review";
  status: TaskStatus;
  checked: boolean;
  flag: string | null;
  role: string | null;
  agent: string | null;
  text: string;
  line_number: number;
}

/** Tasks and review tasks of a spec with the statuses and flags of `spec.json`. */
export function taskViews(content: string, file: SpecFile): TaskView[] {
  const view = (kind: "task" | "review", entry: { id: string; status: TaskStatus; text: string; line_number: number }): TaskView => {
    const record = taskRecord(file, entry.id);
    const status = effectiveStatus(entry.status, record?.status);
    return {
      id: entry.id,
      kind,
      status,
      checked: status === "done",
      flag: record?.flag ?? null,
      role: record?.role ?? null,
      agent: record?.agent ?? null,
      text: entry.text,
      line_number: entry.line_number,
    };
  };
  return [
    ...parseTasks(content).map((entry) => view("task", entry)),
    ...parseReviewTasks(content).map((entry) => view("review", entry)),
  ];
}

/** Finds the task (`T`) or review task (`R`) line of `id`; NOT_FOUND otherwise. */
export function findTask(content: string, id: string): { id: string; kind: "task" | "review"; status: TaskStatus; text: string } {
  const match = /^([TtRr])?(\d+)$/u.exec(id.trim());
  if (!match) throw error.usage(`Invalid task identifier: ${id}. Use the task ID, such as T001 or R001.`);
  const review = match[1]?.toUpperCase() === "R";
  const entries = review ? parseReviewTasks(content) : parseTasks(content);
  const entry = entries.find((candidate) => Number(candidate.id.slice(1)) === Number(match[2]));
  if (!entry) throw error.notFound(`Task not found: ${id}`, { tasks: entries.map((candidate) => candidate.id) });
  return { id: entry.id, kind: review ? "review" : "task", status: entry.status, text: entry.text };
}

/** Records the flag of a task; `null` clears it. Error status requires a flag. */
export async function setTaskFlag(specPath: string, task: string, flag: string | null): Promise<{ task: string; flag: string | null; status: TaskStatus }> {
  const content = await readFile(specPath, "utf8");
  const entry = findTask(content, task);
  const text = flag === null ? null : flag.replace(/\s+/gu, " ").trim();
  if (text !== null && !text) throw error.usage("The flag text is empty. Use --clear to remove the flag.");
  if (text !== null && text.length > FLAG_MAX) throw error.usage(`The flag has ${text.length} characters; the limit is ${FLAG_MAX}.`, { length: text.length, limit: FLAG_MAX });
  const loaded = await readSpecFile(specPath);
  const record = taskRecord(loaded.data, entry.id, true);
  const status = effectiveStatus(entry.status, record.status);
  if (text === null && status === "error") throw error.usage(`${entry.id} is in error; an error status requires a flag. Change the status before clearing it.`);
  record.flag = text;
  record.updatedAt = nowIso();
  await writeSpecFile(loaded);
  return { task: entry.id, flag: text, status };
}

/** One change made by `repairSpec`. */
export interface RepairChange {
  task: string;
  markdown: TaskStatus;
  json: TaskStatus | null;
  status: TaskStatus;
}

/**
 * Aligns the task markers of `spec.md` and the statuses of `spec.json`. The
 * effective status of each task (see `effectiveStatus`) is written to both;
 * records of tasks that no longer exist are kept untouched.
 */
export async function repairSpec(specPath: string): Promise<{ changes: RepairChange[]; markdownChanged: boolean; jsonChanged: boolean }> {
  let content = await readFile(specPath, "utf8");
  const loaded = await readSpecFile(specPath);
  const changes: RepairChange[] = [];
  let markdownChanged = false;
  let jsonChanged = false;
  const entries = [...parseTasks(content), ...parseReviewTasks(content)];
  for (const entry of entries) {
    const record = taskRecord(loaded.data, entry.id);
    const json = (record?.status as TaskStatus | undefined) ?? null;
    const status = effectiveStatus(entry.status, json);
    if (status === entry.status && (json === null || json === status)) continue;
    if (status !== entry.status) {
      content = setTaskStatus(content, entry.id, status).content;
      markdownChanged = true;
    }
    if (json !== status) {
      const target = taskRecord(loaded.data, entry.id, true);
      target.status = status;
      target.updatedAt = nowIso();
      jsonChanged = true;
    }
    changes.push({ task: entry.id, markdown: entry.status, json, status });
  }
  if (markdownChanged) await writeTextAtomic(specPath, content);
  if (jsonChanged) await writeSpecFile(loaded);
  return { changes, markdownChanged, jsonChanged };
}

/** Input of `addReview`. */
export interface ReviewInput {
  by: string;
  kind: string;
  result: string;
  summary: string;
  task?: string | null;
}

/** Appends a review to `spec.json`. Kind and result must be known values. */
export async function addReview(specPath: string, input: ReviewInput): Promise<SpecReview> {
  if (!(REVIEW_KINDS as readonly string[]).includes(input.kind)) throw error.usage(`Invalid review kind: ${input.kind}. Accepted: ${REVIEW_KINDS.join(", ")}.`, { accepted: [...REVIEW_KINDS] });
  if (!(REVIEW_RESULTS as readonly string[]).includes(input.result)) throw error.usage(`Invalid review result: ${input.result}. Accepted: ${REVIEW_RESULTS.join(", ")}.`, { accepted: [...REVIEW_RESULTS] });
  if (!input.summary?.trim()) throw error.usage("Missing required option: --summary");
  let task: string | null = null;
  if (input.task) task = findTask(await readFile(specPath, "utf8"), input.task).id;
  const loaded = await readSpecFile(specPath);
  const review: SpecReview = {
    at: nowIso(),
    by: input.by,
    kind: input.kind as SpecReview["kind"],
    result: input.result as SpecReview["result"],
    summary: input.summary.trim(),
    task,
  };
  loaded.data.reviews.push(review);
  await writeSpecFile(loaded);
  return review;
}

/** Reviews recorded in `spec.json`, oldest first. */
export async function listReviews(specPath: string): Promise<SpecReview[]> {
  return (await readSpecFile(specPath)).data.reviews;
}

/**
 * Appends a state transition to `spec.json` (spec 0041). Called by the
 * lifecycle after the folder moved; `specPath` is the new location.
 */
export async function recordSpecHistory(specPath: string, entry: { from: string | null; to: string; by: string; at?: string }): Promise<SpecHistoryEntry> {
  const loaded = await readSpecFile(specPath);
  if (!Array.isArray(loaded.data.history)) loaded.data.history = [];
  const record: SpecHistoryEntry = { at: entry.at ?? nowIso(), from: entry.from, to: entry.to, by: entry.by };
  loaded.data.history.push(record);
  await writeSpecFile(loaded);
  return record;
}
