/**
 * Status changes of tasks and review tasks (specs 0027, 0028 and 0039).
 *
 * `setStatus` is the single implementation behind `tasks status`, the MCP
 * tool `tasks_status` and, later, the TUI and the web panel. It writes the
 * marker in `spec.md` and the status in `spec.json`, enforces one task
 * `in_progress` per spec and agent (unless `parallel`), requires a flag for
 * `error`, opens or closes the time entry when `time.autoTrack` is on, and
 * keeps the comment or mockup suggestion of a review task in step.
 */
import { readFile } from "node:fs/promises";
import { basename, dirname, relative } from "node:path";
import { error } from "../../app/errors.ts";
import { writeTextAtomic } from "../filesystem.ts";
import { effectiveStatus, parseReviewTasks, setTaskStatus, TASK_STATUSES, type TaskStatus } from "../progress.ts";
import { nowIso } from "./json-file.ts";
import { currentAgent } from "./agents-file.ts";
import { syncCommentFromTask, syncSuggestionFromTask } from "./comments.ts";
import { FLAG_MAX, findTask, readSpecFile, specFilePath, taskRecord, taskViews, writeSpecFile } from "./spec-file.ts";
import { buildTarget, describeEntry, startEntry, stopIfOpen, timeSettings } from "./time.ts";
import { pathExists } from "../filesystem.ts";

/** Options of `setStatus`. */
export interface StatusOptions {
  flag?: string;
  parallel?: boolean;
  noTime?: boolean;
  agent?: string;
  model?: string;
  /** Reason written as `(descartado: …)` when a review task is closed as dismissed. */
  dismiss?: string;
}

/** Changes the status of a task (`T001`) or review task (`R001`). */
export async function setStatus(root: string, specPath: string, task: string, status: string, options: StatusOptions = {}) {
  if (!(TASK_STATUSES as readonly string[]).includes(status)) {
    throw error.usage(`Invalid status: ${status}. Accepted: ${TASK_STATUSES.join(", ")}.`, { accepted: [...TASK_STATUSES] });
  }
  const next = status as TaskStatus;
  const agent = currentAgent(options.agent);
  const content = await readFile(specPath, "utf8");
  const entry = findTask(content, task);
  const loaded = await readSpecFile(specPath);
  const record = taskRecord(loaded.data, entry.id, true);
  const previous = effectiveStatus(entry.status, record.status);
  const flag = options.flag !== undefined ? options.flag.replace(/\s+/gu, " ").trim() : undefined;
  if (flag !== undefined && flag.length > FLAG_MAX) throw error.usage(`The flag has ${flag.length} characters; the limit is ${FLAG_MAX}.`, { length: flag.length, limit: FLAG_MAX });
  if (next === "error" && !(flag || record.flag)) throw error.usage(`Status error requires a flag: pass --flag with what went wrong.`);
  if (options.dismiss !== undefined && (entry.kind !== "review" || next !== "done")) throw error.usage("--dismiss applies only to a review task (R) closed as done.");
  if (next === "in_progress" && !options.parallel) {
    const busy = taskViews(content, loaded.data).filter((view) => view.id !== entry.id && view.status === "in_progress" && view.agent === agent).map((view) => view.id);
    if (busy.length) {
      throw error.usage(`${agent} already has ${busy.join(", ")} in progress in this spec. Close it first or pass --parallel.`, { in_progress: busy, agent });
    }
  }
  const review = entry.kind === "review";
  const dismissed = review ? (next === "done" ? (options.dismiss !== undefined ? options.dismiss.trim() || "sem motivo" : undefined) : null) : undefined;
  const edit = setTaskStatus(content, entry.id, next, dismissed);
  if (edit.changed) await writeTextAtomic(specPath, edit.content);
  record.status = next;
  if (flag !== undefined) record.flag = flag || null;
  if (next === "in_progress" || !record.agent) record.agent = agent;
  if (review) record.role ??= "review";
  record.updatedAt = nowIso();
  await writeSpecFile(loaded);

  const time: { started: unknown; stopped: unknown; closed: ReturnType<typeof describeEntry>[] } = { started: null, stopped: null, closed: [] };
  if (!options.noTime && timeSettings(root).autoTrack && (next !== previous || next === "done" || next === "error")) {
    const target = await buildTarget(root, { specPath, task: entry.id });
    if (next === "in_progress") {
      const started = await startEntry(root, target, { agent, model: options.model });
      time.started = started.entry;
      time.closed = started.closed;
    } else if (next === "done" || next === "error") {
      time.stopped = await stopIfOpen(root, target, agent);
    }
  }

  let linked: { type: "comment" | "suggestion"; id: string; status: string } | null = null;
  if (review) {
    const line = parseReviewTasks(edit.content).find((item) => item.id === entry.id);
    if (line?.ref?.type === "comment") {
      const synced = await syncCommentFromTask(specPath, line.ref.id, next, line.dismissed, entry.id);
      if (synced) linked = { type: "comment", ...synced };
    } else if (line?.ref?.type === "suggestion") {
      const synced = await syncSuggestionFromTask(specPath, line.ref.id, next, line.dismissed, entry.id);
      if (synced) linked = { type: "suggestion", ...synced };
    }
  }
  return {
    spec: basename(dirname(specPath)),
    path: relative(root, specPath),
    task: entry.id,
    kind: entry.kind,
    previous,
    status: next,
    flag: record.flag ?? null,
    agent,
    changed: edit.changed || previous !== next,
    line_number: edit.line_number,
    line: edit.line,
    time,
    linked,
  };
}

/**
 * Brings `spec.json` in step after `tasks check` changed a task line: `done`
 * when marked, `open` when unmarked, and closes the open entry on `done`.
 * Projects without `spec.json` are left untouched, as in v1.
 */
export async function afterTaskCheck(root: string, specPath: string, task: string, checked: boolean): Promise<void> {
  if (!(await pathExists(specFilePath(specPath)))) return;
  const loaded = await readSpecFile(specPath);
  const record = taskRecord(loaded.data, task, true);
  const status: TaskStatus = checked ? "done" : "open";
  if (record.status === status) return;
  const was = record.status;
  record.status = status;
  record.updatedAt = nowIso();
  await writeSpecFile(loaded);
  if (checked && was === "in_progress" && timeSettings(root).autoTrack) {
    await stopIfOpen(root, await buildTarget(root, { specPath, task }), currentAgent());
  }
}
