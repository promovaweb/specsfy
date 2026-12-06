/**
 * Projections of the domain data into the shapes of `contract.ts`
 * (spec 0030). Nothing here decides a business rule: it reads the same
 * functions used by the CLI and the MCP server (`core/overview.ts`,
 * `domain/progress.ts`, `domain/v2/*`) and renames or sums fields for the
 * panel. Writes always go through the domain modules in the routes.
 */
import { readdir, readFile, stat } from "node:fs/promises";
import { basename, dirname, join, relative, sep } from "node:path";
import { manifest } from "../app/manifest.ts";
import { error } from "../app/errors.ts";
import { listSpecs, type SpecSummary as DomainSpec } from "../core/overview.ts";
import { resolveSpecPath } from "../core/project.ts";
import { nextFolders } from "../domain/lifecycle.ts";
import { parseReviewTasks, parseTasks, scanSpecs, summarizeSpecs, type StatusTotals } from "../domain/progress.ts";
import { scanBacklogs } from "../domain/backlog.ts";
import { scanInboxCaptures } from "../domain/inbox.ts";
import { pathExists } from "../domain/filesystem.ts";
import { readSpecFile, specNumber, taskViews, type SpecFile, type TimeEntry as DomainEntry } from "../domain/v2/spec-file.ts";
import { projectDisplayName, readProjectFile, showProject } from "../domain/v2/project-file.ts";
import { collectEntries, localDay, isoWeek, timeSettings, assertTimezone } from "../domain/v2/time.ts";
import { listComments, type LocatedComment } from "../domain/v2/comments.ts";
import { launchCommand, readAgentsFile, ROLES, showAgents } from "../domain/v2/agents-file.ts";
import { nowIso } from "../domain/v2/json-file.ts";
import { etagOf } from "./files.ts";
import {
  SPEC_STATES,
  STAGES,
  type ActiveTask,
  type AgentsView,
  type BacklogItem,
  type Comment,
  type GateResult,
  type InboxCapture,
  type Milestone,
  type ProjectSummary,
  type Review,
  type ReviewTask,
  type SpecDetail,
  type SpecList,
  type SpecState,
  type SpecSummary,
  type Task,
  type TaskTotals,
  type TimeEntry,
} from "./contract.ts";

/** Project-relative path with forward slashes. */
export function rel(root: string, path: string): string {
  return relative(root, path).split(sep).join("/");
}

function totals(value: StatusTotals | undefined): TaskTotals {
  return { open: value?.open ?? 0, in_progress: value?.in_progress ?? 0, done: value?.done ?? 0, error: value?.error ?? 0, total: value?.total ?? 0 };
}

function gate(value: string): GateResult {
  const lower = value.toLowerCase();
  if (lower === "passed") return "Passed";
  if (lower === "failed") return "Failed";
  return "Pending";
}

function state(folder: string): SpecState {
  return (SPEC_STATES as readonly string[]).includes(folder) ? (folder as SpecState) : "draft";
}

/** Seconds of entries: closed ones in full, the open one up to `now`. */
export function secondsOf(entries: readonly DomainEntry[] | undefined, now = Date.now()): number {
  let total = 0;
  for (const entry of entries ?? []) {
    const start = Date.parse(entry.start);
    const end = entry.end ? Date.parse(entry.end) : now;
    if (Number.isFinite(start) && Number.isFinite(end) && end > start) total += Math.round((end - start) / 1000);
  }
  return total;
}

function entryView(entry: DomainEntry): TimeEntry {
  return {
    id: entry.id, start: entry.start, end: entry.end, agent: entry.agent, model: entry.model ?? null,
    role: (entry.role ?? null) as TimeEntry["role"], source: entry.source, note: entry.note ?? null,
  };
}

function fileSeconds(file: SpecFile): number {
  const tasks = Object.values(file.tasks).reduce((sum, record) => sum + secondsOf(record.time), 0);
  const stages = Object.values(file.stages).reduce((sum, stage) => sum + secondsOf(stage?.time), 0);
  return tasks + stages;
}

const FIELD = /^\|\s*([^|]+?)\s*\|\s*([^|]*?)\s*\|\s*$/u;

/** Milestone ids cited in the `Milestones` or `Milestone` field of a spec or backlog item. */
export function milestonesOf(content: string): string[] {
  for (const line of content.split(/\r?\n/u)) {
    const match = FIELD.exec(line) ?? /^\*\*([^*]+)\*\*:\s*(.+?)\s*$/u.exec(line);
    if (match && /^milestones?$/iu.test(match[1]!.trim())) {
      return [...new Set(match[2]!.split(/[;,]/u).map((item) => item.trim().toUpperCase()).filter((item) => /^M\d{2,}/u.test(item)))];
    }
  }
  return [];
}

async function summaryOf(root: string, spec: DomainSpec, content: string, file: SpecFile): Promise<SpecSummary> {
  const views = taskViews(content, file);
  const comments = Array.isArray(file.comments) ? (file.comments as Array<{ status?: string }>) : [];
  let updatedAt = nowIso();
  try {
    updatedAt = nowIso((await stat(spec.path)).mtime);
  } catch {
    // Spec moved mid-read.
  }
  return {
    id: specNumber(spec.path),
    slug: spec.slug,
    title: spec.title,
    state: state(spec.folder),
    path: spec.relativePath.split(sep).join("/"),
    milestones: milestonesOf(content),
    gates: { definition: gate(spec.definition_gate), plan: gate(spec.plan_gate), delivery: gate(spec.delivery_gate) },
    tasks: totals(spec.task_status),
    items: { done: spec.completed_items, total: spec.total_items },
    percent: spec.percent,
    seconds: fileSeconds(file),
    review: totals(spec.review),
    openComments: comments.filter((comment) => comment.status === "open" || comment.status === "planned").length,
    activeTask: views.find((view) => view.kind === "task" && view.status === "in_progress")?.id ?? null,
    flagged: views.filter((view) => view.flag).length,
    updatedAt,
  };
}

/** `GET /specs`. */
export async function specList(root: string): Promise<SpecList> {
  const raw = await scanSpecs(root);
  const contents = new Map(raw.map((spec) => [spec.path, spec.content]));
  const specs: SpecSummary[] = [];
  for (const spec of await listSpecs(root)) {
    specs.push(await summaryOf(root, spec, contents.get(spec.path) ?? "", (await readSpecFile(spec.path)).data));
  }
  const byState = Object.fromEntries(SPEC_STATES.map((name) => [name, 0])) as Record<SpecState, number>;
  for (const spec of specs) byState[spec.state] += 1;
  const sum = totals(summarizeSpecs(raw).task_status);
  return { specs, totals: { byState, tasks: sum, seconds: specs.reduce((total, spec) => total + spec.seconds, 0) } };
}

function taskOf(view: ReturnType<typeof taskViews>[number], file: SpecFile, items: Task["items"]): Task {
  const key = Object.keys(file.tasks).find((candidate) => candidate.toUpperCase() === view.id.toUpperCase());
  const record = key ? file.tasks[key] : undefined;
  return {
    id: view.id,
    text: view.text,
    status: view.status,
    flag: view.flag,
    role: view.role as Task["role"],
    agent: view.agent,
    updatedAt: record?.updatedAt ?? null,
    items,
    time: (record?.time ?? []).map(entryView),
    seconds: secondsOf(record?.time),
  };
}

/** `GET /specs/:id`. */
export async function specDetail(root: string, identifier: string): Promise<SpecDetail> {
  const path = await resolveSpecPath(root, identifier);
  const spec = (await listSpecs(root)).find((item) => item.path === path);
  if (!spec) throw error.notFound(`Spec not found: ${identifier}`);
  const content = await readFile(path, "utf8");
  const file = (await readSpecFile(path)).data;
  const summary = await summaryOf(root, spec, content, file);
  const views = taskViews(content, file);
  const entries = new Map(parseTasks(content).map((entry) => [entry.id, entry]));
  const reviewLines = new Map(parseReviewTasks(content).map((entry) => [entry.id, entry]));
  const comments = Array.isArray(file.comments) ? (file.comments as Array<{ id: string; status: string }>) : [];
  const taskList = views.filter((view) => view.kind === "task").map((view) => taskOf(view, file, (entries.get(view.id)?.items ?? []).map((item) => ({ text: item.text, checked: item.checked }))));
  const reviewTasks: ReviewTask[] = views.filter((view) => view.kind === "review").map((view) => {
    const line = reviewLines.get(view.id);
    const ref = line?.ref;
    const sourceStatus = ref?.type === "comment" ? (comments.find((comment) => comment.id === ref.id)?.status ?? null) : null;
    return {
      ...taskOf(view, file, []),
      source: ref?.type === "suggestion" ? { type: "feedback", id: ref.id, route: "" } : { type: "comment", id: ref?.id ?? "" },
      sourceStatus: (sourceStatus ?? (view.status === "done" ? (line?.dismissed ? "dismissed" : "applied") : view.status === "in_progress" ? "planned" : "open")) as ReviewTask["sourceStatus"],
      dismissedReason: line?.dismissed ?? null,
    };
  });
  const stages = Object.fromEntries(STAGES.map((stage) => {
    const time = file.stages[stage]?.time ?? [];
    return [stage, { time: time.map(entryView), seconds: secondsOf(time) }];
  })) as SpecDetail["stages"];
  return {
    ...summary,
    markdown: content,
    etag: etagOf(content),
    taskList,
    reviewTasks,
    stages,
    reviews: file.reviews as Review[],
    nextStates: spec.folder === "legacy" ? [] : nextFolders(spec.folder),
  };
}

/** Task view after a status or flag change (`POST /specs/:id/tasks/:task/*`). */
export async function taskDetail(root: string, identifier: string, task: string): Promise<Task> {
  const detail = await specDetail(root, identifier);
  const found = [...detail.taskList, ...detail.reviewTasks].find((item) => item.id.toUpperCase() === task.toUpperCase().replace(/^([TR])0*(\d+)$/u, (_, kind: string, n: string) => `${kind}${n.padStart(3, "0")}`))
    ?? [...detail.taskList, ...detail.reviewTasks].find((item) => Number(item.id.slice(1)) === Number(task.replace(/^[TtRr]/u, "")) && item.id[0]!.toUpperCase() === (task[0]?.toUpperCase() === "R" ? "R" : "T"));
  if (!found) throw error.notFound(`Task not found: ${task}`);
  return found;
}

/** `GET /project`. */
export async function projectSummary(root: string): Promise<ProjectSummary> {
  const project = await showProject(root);
  const list = await specList(root);
  const raw = await scanSpecs(root);
  const summary = summarizeSpecs(raw);
  const active: ActiveTask[] = [];
  for (const spec of raw) {
    const file = (await readSpecFile(spec.path)).data;
    for (const view of taskViews(spec.content, file).filter((item) => item.status === "in_progress")) {
      const key = Object.keys(file.tasks).find((candidate) => candidate.toUpperCase() === view.id.toUpperCase());
      const open = (key ? file.tasks[key]?.time ?? [] : []).find((entry) => entry.end === null);
      if (open) active.push({ spec: specNumber(spec.path), specTitle: spec.title, task: view.id, text: view.text, flag: view.flag, entry: entryView(open) });
    }
  }
  const zone = (() => {
    try {
      return assertTimezone(timeSettings(root).timezone);
    } catch {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    }
  })();
  const now = Date.now();
  const today = localDay(now, zone);
  const week = isoWeek(today);
  let todaySeconds = 0;
  let weekSeconds = 0;
  for (const { entry } of await collectEntries(root)) {
    const start = Date.parse(entry.start);
    const seconds = secondsOf([entry], now);
    const day = localDay(start, zone);
    if (day === today) todaySeconds += seconds;
    if (isoWeek(day) === week) weekSeconds += seconds;
  }
  let comments: LocatedComment[] = [];
  try {
    comments = await listComments(root);
  } catch {
    comments = [];
  }
  const feedback = await feedbackCounts(root);
  return {
    name: projectDisplayName(root, project.exists ? (await readProjectFile(root)).data : null),
    root,
    version: manifest.version,
    file: project.exists ? ((await readProjectFile(root)).data as unknown as ProjectSummary["file"]) : null,
    flow: project.flow,
    phase: project.phase,
    nextPhase: project.next.phase,
    requirements: project.next.conditions.map((condition) => ({ id: condition.id, label: condition.message, met: condition.ok, count: condition.count ?? null })),
    progress: { specs: list.totals.byState, tasks: totals(summary.task_status), percent: summary.percent },
    active,
    time: { todaySeconds, weekSeconds },
    feedback,
    comments: {
      open: comments.filter((comment) => comment.status === "open").length,
      planned: comments.filter((comment) => comment.status === "planned").length,
      detached: comments.filter((comment) => comment.detached).length,
    },
    review: totals(summary.review),
  };
}

async function feedbackFiles(root: string): Promise<string[]> {
  const files = [join(root, ".specsfy", "feedback.json")];
  for (const spec of await scanSpecs(root)) files.push(join(dirname(spec.path), "feedback.json"));
  return files;
}

/** Items of every `feedback.json` (spec 0033), read only; used by the counters and the event watcher. */
export async function feedbackItems(root: string): Promise<Array<{ id: string; status: string; route: string; kind: string }>> {
  const out: Array<{ id: string; status: string; route: string; kind: string }> = [];
  for (const path of await feedbackFiles(root)) {
    if (!(await pathExists(path))) continue;
    try {
      const data = JSON.parse(await readFile(path, "utf8")) as { items?: Array<Record<string, unknown>> };
      for (const item of data.items ?? []) out.push({ id: String(item.id ?? ""), status: String(item.status ?? "open"), route: String(item.route ?? ""), kind: String(item.kind ?? "other") });
    } catch {
      // Invalid feedback file: counted as empty.
    }
  }
  return out;
}

async function feedbackCounts(root: string): Promise<{ open: number; planned: number }> {
  const items = await feedbackItems(root);
  return { open: items.filter((item) => item.status === "open").length, planned: items.filter((item) => item.status === "planned").length };
}

/** `GET /backlog`. */
export async function backlogList(root: string): Promise<BacklogItem[]> {
  return (await scanBacklogs(root)).map((item) => ({
    identifier: item.identifier,
    slug: item.slug,
    title: item.title,
    status: item.status,
    path: rel(root, item.path),
    content: item.content,
    milestone: milestonesOf(item.content)[0] ?? null,
  }));
}

/** `GET /inbox`. */
export async function inboxList(root: string): Promise<InboxCapture[]> {
  const out: InboxCapture[] = [];
  for (const item of await scanInboxCaptures(root, { includeProcessed: true })) {
    let content = "";
    let capturedAt = nowIso();
    try {
      content = await readFile(item.path, "utf8");
      capturedAt = nowIso((await stat(item.path)).mtime);
    } catch {
      // Capture moved mid-read.
    }
    out.push({ name: item.name, path: rel(root, item.path), status: item.status, processed: item.processed, capturedAt, content });
  }
  return out;
}

/**
 * `GET /milestones`, read only: the files of `specs/milestones/` plus the ids
 * cited by specs and backlog items. Unlike `milestones sync`, nothing is
 * rewritten.
 */
export async function milestoneList(root: string): Promise<Milestone[]> {
  const directory = join(root, "specs", "milestones");
  const files = new Map<string, string>();
  try {
    for (const name of await readdir(directory)) if (name.endsWith(".md")) files.set(basename(name, ".md").toUpperCase(), join(directory, name));
  } catch {
    // No milestones folder.
  }
  const raw = await scanSpecs(root);
  const specs = (await listSpecs(root)).map((spec) => ({ spec, milestones: milestonesOf(raw.find((item) => item.path === spec.path)?.content ?? "") }));
  const backlog = (await scanBacklogs(root)).map((item) => milestonesOf(item.content));
  const ids = [...new Set([...files.keys(), ...specs.flatMap((item) => item.milestones), ...backlog.flat()])].sort();
  const out: Milestone[] = [];
  for (const id of ids) {
    const path = files.get(id);
    const content = path ? await readFile(path, "utf8") : "";
    const linked = specs.filter((item) => item.milestones.includes(id));
    const completed = linked.filter((item) => item.spec.folder === "completed").length;
    const due = /^\|\s*(?:Prazo|Due|Data alvo)\s*\|\s*(\d{4}-\d{2}-\d{2})/imu.exec(content)?.[1] ?? null;
    out.push({
      id,
      title: /^#\s+(.+?)\s*$/mu.exec(content)?.[1] ?? id,
      path: path ? rel(root, path) : `specs/milestones/${id}.md`,
      due,
      total_specs: linked.length,
      completed_specs: completed,
      backlog_items: backlog.filter((list) => list.includes(id)).length,
      percent: linked.length ? Math.round((completed * 100) / linked.length) : 0,
      specs: linked.map((item) => ({ id: specNumber(item.spec.path), title: item.spec.title, state: state(item.spec.folder) })),
    });
  }
  return out;
}

/** Comment in the contract shape. */
export function commentView(comment: LocatedComment): Comment {
  const { target, ...rest } = comment;
  return {
    id: rest.id,
    createdAt: rest.createdAt,
    author: rest.author,
    anchor: rest.anchor,
    text: rest.text,
    status: rest.status,
    detached: rest.detached,
    replies: rest.replies ?? [],
    resolution: rest.resolution ?? null,
    spec: target.kind === "spec" ? target.spec : null,
    file: target.kind === "file" ? target.file : null,
    reviewTask: rest.reviewTask ?? null,
  };
}

/** `GET /agents`. */
export async function agentsView(root: string): Promise<AgentsView> {
  const loaded = await readAgentsFile(root);
  const shown = await showAgents(root);
  const commands = Object.fromEntries(shown.roles.map((role) => [role.role, launchCommand(role)])) as AgentsView["commands"];
  for (const role of ROLES) commands[role] ??= "";
  return { file: loaded.data as unknown as AgentsView["file"], exists: loaded.exists, commands };
}
