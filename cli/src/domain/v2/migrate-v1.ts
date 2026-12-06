/**
 * Migrator of a v1 project to v2 (spec 0043).
 *
 * `planMigration` reads the project and lists, file by file, what the v2
 * needs: `.specsfy/project.json`, `.specsfy/agents.json`, one `spec.json`
 * per existing spec (task statuses and roles, completed stages, links,
 * review tasks, version and, with `timeFromGit`, suggested time), the
 * changelog import, the Specsfy MCP entry of the four agents and the
 * skills missing in the agent folders. Each item carries `action`
 * (`create`, `update`, `current`, `skip`) and `reason`.
 *
 * `applyMigration` writes the plan inside the same rollback the installer
 * uses: a failure restores every file the run touched. Nothing is deleted.
 * The `spec.md` stays byte for byte, except for the phases block of open
 * specs in the `mockup-first` flow. Every value is derived from the files
 * and the Git history, so a second run over a migrated project plans only
 * `current` items and writes nothing.
 *
 * The rules of reading a spec are not written again: tasks come from
 * `progress.ts`, roles from `agents-file.ts`, links from `trace-map.ts`,
 * the phases block from `mvp-import.ts`, the changelog from `changelog.ts`
 * and the MCP files from `agent-mcp.ts`.
 */
import { existsSync, readFileSync, rmSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { basename, dirname, join, relative, sep } from "node:path";
import { error } from "../../app/errors.ts";
import { manifest } from "../../app/manifest.ts";
import { writeTextAtomic } from "../filesystem.ts";
import { agentMcpPaths, AGENT_MCP_FILES, syncAgentMcp } from "../agent-mcp.ts";
import { BASE_SKILLS, withInstallationRollback } from "../installer.ts";
import { parseReviewTasks, parseTasks, scanSpecs, taskKey, type SpecProgress, type TaskStatus } from "../progress.ts";
import { agentFromProcessName, agentsFilePath, currentAgent, deduceRole, initAgents } from "./agents-file.ts";
import { changelogJsonPath, changelogMarkdownPath, compareSemver, importChangelog, parseChangelogMarkdown, parseSemver } from "./changelog.ts";
import { MVP_ID } from "./mvp-items.ts";
import { insertAfterHeading, phasesBlock, type MvpScreen } from "./mvp-import.ts";
import { FLOWS, PROJECT_SCHEMA, projectFilePath, readProjectFile, type Flow, type Phase, type ProjectFile } from "./project-file.ts";
import { releaseSettings } from "./releases.ts";
import { specFilePath, SPEC_SCHEMA, specNumber, type SpecFile, type SpecTaskRecord, type TimeEntry } from "./spec-file.ts";
import { projectBackend } from "./stacks.ts";
import { timeSettings } from "./time.ts";
import { collectSources } from "./trace-map.ts";
import { nowIso } from "./json-file.ts";

/** What the migrator does with one file. */
export type MigrationAction = "create" | "update" | "current" | "skip";

/** One file of the plan. */
export interface MigrationItem {
  /** Path relative to the project root, with forward slashes. */
  path: string;
  action: MigrationAction;
  reason: string;
}

/** Plan of one spec. */
export interface SpecMigration extends MigrationItem {
  spec: string;
  folder: string;
  tasks: { total: number; open: number; in_progress: number; done: number; error: number };
  reviews: number;
  stages: string[];
  milestones: string[];
  backlog: string[];
  mvp: string[];
  release: string | null;
  /** Suggested time entries created by `timeFromGit`. */
  time: number;
  /** `true` when the phases block is added to `spec.md` (mockup-first only). */
  phases: boolean;
  /** Markers that disagree with `spec.json`; the `spec.md` wins. */
  divergences: Array<{ task: string; markdown: TaskStatus; json: string }>;
}

/** Version link of a completed spec, from the Git tags. */
export interface ReleaseLink {
  spec: string;
  version: string | null;
  tag: string | null;
  action: MigrationAction;
  reason: string;
}

/** Skills of the framework missing in one agent folder. */
export interface MissingSkills {
  folder: string;
  missing: string[];
  command: string;
}

/** Options of `planMigration`. */
export interface MigrationOptions {
  flow?: unknown;
  timeFromGit?: boolean;
  /** Identity written in the phase history; defaults to the running agent. */
  by?: unknown;
}

/** Full migration plan. */
export interface MigrationPlan {
  root: string;
  flow: Flow;
  /** `true` when at least one file would be created or updated. */
  needed: boolean;
  /**
   * `true` only for a v1 project: no `.specsfy/project.json` and at least
   * one spec without `spec.json`. The panel, the TUI and `doctor` say
   * "version 1" only then; a native v2 project with something to complete
   * has `needed` without `v1`.
   */
  v1: boolean;
  project: MigrationItem & { phase: Phase | null };
  agents: MigrationItem;
  specs: SpecMigration[];
  changelog: MigrationItem & { releases: number; items: number };
  releases: ReleaseLink[];
  mcp: MigrationItem[];
  skills: MissingSkills[];
  warnings: string[];
  totals: Record<MigrationAction, number>;
  /** File contents to write, keyed by absolute path; never part of the JSON output. */
  writes: Array<{ path: string; content: string }>;
}

/** Result of `applyMigration`. */
export interface MigrationResult {
  applied: boolean;
  written: string[];
}

const COMPLETED = "completed";
const FOLDER_ORDER = ["draft", "defined", "planned", "in-progress", "review", "completed"];
const PHASES_HEADING = "#### Fases do fluxo mockup-first";
/** Phase headings of the v2 template; a spec with one of them already has the phases. */
const TEMPLATE_PHASE_HEADING = /^#{3,4}\s+Fase de (?:interface|servidor)\b/mu;
const TASKS_HEADING = "### 14. Tarefas";

function portable(root: string, path: string): string {
  return relative(root, path).split(sep).join("/");
}

function json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function readText(path: string): string | null {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
}

function git(root: string, args: string[]): string | null {
  try {
    const run = Bun.spawnSync(["git", "-C", root, ...args], { stdout: "pipe", stderr: "ignore" });
    return run.exitCode === 0 ? run.stdout.toString() : null;
  } catch {
    return null;
  }
}

function passed(gate: string): boolean {
  return gate.trim().toLowerCase() === "passed";
}

function folderRank(folder: string): number {
  return FOLDER_ORDER.indexOf(folder);
}

/**
 * Stages of the spec already done, from the state folder and the gates the
 * spec records: `specify` once it left `draft`, `validate` with the
 * Definition Gate, `tasks` with the Plan Gate and `implement` once it
 * reached `review` or `completed`.
 */
export function completedStages(folder: string, spec: Pick<SpecProgress, "definition_gate" | "plan_gate" | "delivery_gate">): string[] {
  const rank = folderRank(folder);
  const stages: string[] = [];
  if (rank >= folderRank("defined") || passed(spec.definition_gate)) stages.push("specify");
  if (rank >= folderRank("defined") || passed(spec.definition_gate)) stages.push("validate");
  if (rank >= folderRank("planned") || passed(spec.plan_gate)) stages.push("tasks");
  if (rank >= folderRank("review") || passed(spec.delivery_gate)) stages.push("implement");
  return stages;
}

/** Agent of a commit author: a known agent name in the author, else `human`. */
export function agentOfAuthor(author: string): string {
  for (const word of author.toLowerCase().split(/[^a-z0-9-]+/u)) {
    const agent = agentFromProcessName(word);
    if (agent) return agent;
  }
  return "human";
}

/** Pathspecs of every folder a spec may have lived in (state folders and legacy layouts). */
function specPathspecs(slug: string): string[] {
  return [`:(glob)specs/*/${slug}/**`, `:(glob)specs/${slug}/**`, `:(glob)specs/specs/${slug}/**`];
}

interface Commit { at: string; author: string }

function commits(root: string, args: string[]): Commit[] {
  const out = git(root, ["log", "--format=%cI%x09%an <%ae>", ...args]);
  if (!out) return [];
  return out.split("\n").filter(Boolean).map((line) => {
    const [at = "", author = ""] = line.split("\t");
    return { at: nowIso(new Date(at)), author };
  }).filter((commit) => commit.at && !commit.at.startsWith("Invalid"));
}

/** Spec folder (`NNNN-slug`) of a path under `specs/`, or `null`. */
function specFolderOf(path: string): string | null {
  return /^specs\/(?:[a-z-]+\/)*?(\d{4}-[^/]+)\//u.exec(path)?.[1] ?? null;
}

/**
 * Commits that touched the folder of the spec and no other spec folder. A
 * commit that changed several specs at once (an import, a bulk move) says
 * nothing about the work on this one and stays out of the window.
 */
function specCommits(root: string, slug: string): Commit[] {
  const out = git(root, ["log", "--full-diff", "--name-only", "--format=%x1e%cI%x09%an <%ae>", "--", ...specPathspecs(slug)]);
  if (!out) return [];
  const found: Commit[] = [];
  for (const block of out.split("\x1e").filter((item) => item.trim())) {
    const [head = "", ...files] = block.split("\n").filter(Boolean);
    const folders = new Set(files.map(specFolderOf).filter((folder): folder is string => Boolean(folder)));
    if (folders.size > 1) continue;
    const [at = "", author = ""] = head.split("\t");
    const iso = nowIso(new Date(at));
    if (iso && !iso.startsWith("Invalid")) found.push({ at: iso, author });
  }
  return found;
}

interface Window { start: number; end: number; author: string }

/** First to last commit, capped at `maxEntryHours`; `null` without two distinct instants. */
function windowOf(list: Commit[], maxEntryHours: number): Window | null {
  if (list.length < 2) return null;
  const sorted = [...list].sort((a, b) => a.at.localeCompare(b.at));
  const start = Date.parse(sorted[0]!.at);
  const end = Math.min(Date.parse(sorted.at(-1)!.at), start + maxEntryHours * 3600_000);
  return end > start ? { start, end, author: sorted.at(-1)!.author } : null;
}

/** Longest part of `window` outside every busy interval, or `null`. */
function freeStretch(window: Window, busy: Array<{ start: number; end: number }>): Window | null {
  let best: Window | null = null;
  let cursor = window.start;
  const edges = [...busy, { start: window.end, end: window.end }].sort((a, b) => a.start - b.start);
  for (const item of edges) {
    const end = Math.min(item.start, window.end);
    if (end > cursor && (!best || end - cursor > best.end - best.start)) best = { start: cursor, end, author: window.author };
    cursor = Math.max(cursor, item.end);
    if (cursor >= window.end) break;
  }
  return best;
}

function entryOf(task: string, start: number, end: number, author: string, note: string): TimeEntry {
  const at = nowIso(new Date(start));
  const compact = at.replace(/[-:]/gu, "").replace("T", "-").replace(/Z$/u, "").slice(0, 15);
  return {
    id: `t-${compact}-m${task.slice(1).padStart(3, "0")}`,
    start: at,
    end: nowIso(new Date(end)),
    agent: agentOfAuthor(author),
    model: null,
    role: null,
    source: "suggested",
    note,
  };
}

/**
 * Suggested time entries of the completed tasks of a spec, one per task at
 * most. A task cited with the spec in two or more commits
 * (`0006 ... T003`) gets the window of those commits. The other tasks
 * share the window of the commits that touched only this spec: the longest
 * stretch of it that no task window covers, split in equal consecutive
 * parts in task id order, so the entries never overlap. Every window is
 * capped at `maxEntryHours`; a task without a window gets no entry.
 */
export function suggestedEntries(root: string, spec: string, slug: string, tasks: readonly string[], maxEntryHours: number): Map<string, TimeEntry> {
  const out = new Map<string, TimeEntry>();
  const shared: string[] = [];
  for (const task of tasks) {
    const own = windowOf(commits(root, ["-E", `--grep=\\b${spec}\\b`, "--all-match", `--grep=\\b${task}\\b`]), maxEntryHours);
    if (own) out.set(task, entryOf(task, own.start, own.end, own.author, `migrate v2: commits citing spec ${spec} and ${task}`));
    else shared.push(task);
  }
  shared.sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  const whole = shared.length ? windowOf(specCommits(root, slug), maxEntryHours) : null;
  const window = whole ? freeStretch(whole, [...out.values()].map((entry) => ({ start: Date.parse(entry.start), end: Date.parse(entry.end!) }))) : null;
  if (window) {
    const step = Math.floor((window.end - window.start) / shared.length);
    shared.forEach((task, index) => {
      const start = window.start + step * index;
      const end = index === shared.length - 1 ? window.end : start + step;
      if (end > start) out.set(task, entryOf(task, start, end, window.author, `migrate v2: commits of spec ${spec}, split among ${shared.length} task(s)`));
    });
  }
  return out;
}

/**
 * Version of a completed spec: the lowest SemVer tag with `prefix` that
 * contains the commit that moved the spec to `specs/completed/`.
 */
export function releaseOfSpec(root: string, slug: string, prefix: string): { version: string; tag: string } | null {
  const added = git(root, ["log", "--format=%H", "--diff-filter=A", "--", `specs/${COMPLETED}/${slug}/spec.md`]);
  const sha = added?.split("\n").find(Boolean);
  if (!sha) return null;
  const tags = git(root, ["tag", "--contains", sha]);
  const versions = (tags ?? "").split("\n").map((tag) => tag.trim()).filter((tag) => tag.startsWith(prefix))
    .map((tag) => ({ tag, version: tag.slice(prefix.length) })).filter((item) => parseSemver(item.version));
  versions.sort((a, b) => compareSemver(a.version, b.version));
  return versions[0] ?? null;
}

async function milestoneMentions(root: string): Promise<Array<{ id: string; content: string }>> {
  const folder = join(root, "specs", "milestones");
  try {
    const names = (await readdir(folder)).filter((name) => name.endsWith(".md"));
    return Promise.all(names.map(async (name) => ({ id: basename(name, ".md").toUpperCase(), content: await readFile(join(folder, name), "utf8") })));
  } catch {
    return [];
  }
}

function sortedUnique(values: Iterable<string>): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
}

function flowOf(value: unknown): Flow | null {
  if (value === undefined || value === null || value === "") return null;
  if (!(FLOWS as readonly string[]).includes(String(value))) throw error.usage(`Invalid flow: ${String(value)}. Accepted: ${FLOWS.join(", ")}.`, { accepted: [...FLOWS] });
  return value as Flow;
}

/**
 * Phase of a project migrated to `mockup-first`: `delivered` when every
 * spec is complete, `backend` when the mockup is approved, `mockup` when a
 * spec passed the Definition Gate, otherwise `specification`.
 */
export function migratedPhase(specs: ReadonlyArray<{ folder: string; definition_gate: string }>, mockupApproved: boolean): Phase {
  if (specs.length && specs.every((spec) => spec.folder === COMPLETED)) return "delivered";
  if (mockupApproved) return "backend";
  if (specs.some((spec) => passed(spec.definition_gate))) return "mockup";
  return "specification";
}

/**
 * Number of specs without `spec.json` when the project is on v1, else `0`.
 * The single criterion of "version 1" shared by `migrate v2`, the
 * `/migration` route, the panel, the TUI and `doctor`: a project with
 * `.specsfy/project.json` is never v1, nor one whose specs all have
 * `spec.json`.
 */
export function v1SpecsWithoutJson(root: string, specPaths: readonly string[]): number {
  if (existsSync(projectFilePath(root))) return 0;
  return specPaths.filter((path) => !existsSync(specFilePath(path))).length;
}

/** Short line of the facts of a v1 project that has to be migrated, or `null`. */
export async function migrationNotice(root: string): Promise<{ specs: number; message: string } | null> {
  let specs: SpecProgress[] = [];
  try {
    specs = await scanSpecs(root);
  } catch {
    return null;
  }
  const missing = v1SpecsWithoutJson(root, specs.map((spec) => spec.path));
  if (!missing) return null;
  return { specs: missing, message: `${missing} spec(s) without spec.json and no .specsfy/project.json: this project is on v1. Review the migration with "${manifest.bin} migrate v2 --check".` };
}

/**
 * `true` when the `spec.json` of a native v2 spec says the same as
 * `spec.md` about task statuses: an absent task record (or an absent file)
 * leaves the marker of `spec.md` in charge, which is how every reader
 * counts it, and an `in_progress` or `error` record over an open marker is
 * the v2 reading of `[ ]`. Only a record that contradicts the marker differs. Roles, stages, links and version are derived
 * from `spec.md` and the Git history, so their absence is not a difference.
 */
export function equivalentSpecJson(currentJson: string | null, tasks: ReadonlyArray<{ id: string; status: TaskStatus }>): boolean {
  let records: Record<string, SpecTaskRecord> = {};
  if (currentJson !== null) {
    try {
      const parsed = JSON.parse(currentJson) as Partial<SpecFile>;
      if (parsed.tasks && typeof parsed.tasks === "object" && !Array.isArray(parsed.tasks)) records = parsed.tasks;
    } catch {
      return false;
    }
  }
  for (const task of tasks) {
    const key = Object.keys(records).find((candidate) => taskKey(candidate) === taskKey(task.id));
    const status = key ? records[key]?.status : undefined;
    if (status === undefined || status === task.status) continue;
    if (task.status === "open" && (status === "in_progress" || status === "error")) continue;
    return false;
  }
  return true;
}

/** Builds the migration plan without writing anything. */
export async function planMigration(root: string, options: MigrationOptions = {}): Promise<MigrationPlan> {
  if (!existsSync(join(root, "specs")) && !existsSync(join(root, ".specsfy"))) {
    throw error.notFound(`${root} is not a Specsfy project: no specs/ or .specsfy/.`, { root });
  }
  const requested = flowOf(options.flow);
  const loadedProject = await readProjectFile(root);
  if (loadedProject.exists && requested && requested !== loadedProject.data.flow) {
    throw error.usage(`The project already runs the ${loadedProject.data.flow} flow; migrate v2 does not change it. Use "${manifest.bin} project phase" to move between phases of an existing flow.`, { flow: loadedProject.data.flow, requested });
  }
  const flow: Flow = loadedProject.exists ? loadedProject.data.flow : requested ?? "classic";
  // Native v2 project: project.json already there. Its spec.json files are
  // kept by the v2 commands, so only what is missing is completed and the
  // fields derived from spec.md (roles, stages, links, version) count as equal.
  const native = loadedProject.exists;
  const by = currentAgent(options.by);
  const writes: MigrationPlan["writes"] = [];
  const warnings: string[] = [];
  const item = (path: string, current: string | null, next: string | null, reasons: { create: string; update: string; current: string }): MigrationItem => {
    const rel = portable(root, path);
    if (next === null || current === next) return { path: rel, action: "current", reason: reasons.current };
    writes.push({ path, content: next });
    return { path: rel, action: current === null ? "create" : "update", reason: current === null ? reasons.create : reasons.update };
  };

  const scanned = await scanSpecs(root);
  const sources = await collectSources(root);
  const milestones = await milestoneMentions(root);
  const settings = timeSettings(root);
  const release = releaseSettings();
  const facts = new Map(sources.specs.map((spec) => [spec.absolutePath, spec]));

  // ------------------------------------------------------------ project.json
  let phase: Phase | null = loadedProject.data.phase;
  let project: MigrationPlan["project"];
  if (loadedProject.exists) {
    project = { path: portable(root, loadedProject.path), action: "current", reason: `already present (${loadedProject.data.flow} flow); the flow is kept`, phase };
  } else {
    const data: ProjectFile = {
      schema: PROJECT_SCHEMA,
      flow,
      phase: null,
      origin: "existing",
      stack: { backend: projectBackend(root), frontend: null, styling: null, kits: [] },
      mvp: { mode: existsSync(join(root, "MVP.md")) ? "code" : "skipped", file: "MVP.md", completedAt: null },
      mockup: { approvedAt: null, approvedBy: null, note: null },
      history: [],
    };
    if (flow === "mockup-first") {
      data.stack.backend ??= "laravel-php";
      data.stack.frontend = "inertia-react";
      data.stack.styling = "tailwind";
      data.stack.kits = ["shadcn", "reui", "kokonut-ui"];
      const states = scanned.map((spec) => ({ folder: facts.get(spec.path)?.folder ?? "draft", definition_gate: spec.definition_gate }));
      phase = migratedPhase(states, false);
      data.phase = phase;
      data.history.push({ at: nowIso(), from: null, to: phase, by, forced: false, reason: "migrate v2" });
    }
    writes.push({ path: loadedProject.path, content: json(data) });
    project = {
      path: portable(root, loadedProject.path),
      action: "create",
      reason: `${flow} flow, origin existing, backend ${data.stack.backend ?? "not detected"}${phase ? `, phase ${phase}` : ""}${flow === "mockup-first" ? `, MVP ${data.mvp.mode}` : ""}`,
      phase,
    };
  }

  // ------------------------------------------------------------ agents.json
  const agentsPath = agentsFilePath(root);
  const agents: MigrationItem = existsSync(agentsPath)
    ? { path: portable(root, agentsPath), action: "current", reason: "already present" }
    : { path: portable(root, agentsPath), action: "create", reason: `every role with ${by}, as agents init` };

  // ------------------------------------------------------------ specs
  const specs: SpecMigration[] = [];
  const releases: ReleaseLink[] = [];
  for (const spec of scanned) {
    const fact = facts.get(spec.path);
    const folder = fact?.folder ?? "draft";
    const slug = basename(dirname(spec.path));
    const number = specNumber(spec.path);
    const jsonPath = specFilePath(spec.path);
    const currentJson = readText(jsonPath);
    let file: SpecFile;
    try {
      file = currentJson === null ? { schema: SPEC_SCHEMA, spec: number, tasks: {}, stages: {}, reviews: [] } : JSON.parse(currentJson) as SpecFile;
    } catch {
      throw error.usage(`${portable(root, jsonPath)} does not contain valid JSON.`, { path: jsonPath });
    }
    file = JSON.parse(JSON.stringify(file)) as SpecFile;
    file.schema ??= SPEC_SCHEMA;
    file.spec ??= number;
    if (!file.tasks || typeof file.tasks !== "object" || Array.isArray(file.tasks)) file.tasks = {};
    if (!file.stages || typeof file.stages !== "object" || Array.isArray(file.stages)) file.stages = {};
    if (!Array.isArray(file.reviews)) file.reviews = [];

    const divergences: SpecMigration["divergences"] = [];
    const counts = { total: 0, open: 0, in_progress: 0, done: 0, error: 0 };
    let timeEntries = 0;
    const record = (id: string): SpecTaskRecord => {
      const key = Object.keys(file.tasks).find((candidate) => taskKey(candidate) === taskKey(id)) ?? taskKey(id);
      return (file.tasks[key] ??= {});
    };
    const tasks = parseTasks(spec.content);
    const untimed: string[] = [];
    for (const task of tasks) {
      const entry = record(task.id);
      const json = entry.status;
      const keepsJson = task.status === "open" && (json === "in_progress" || json === "error");
      if (json !== undefined && json !== task.status && !keepsJson) {
        divergences.push({ task: task.id, markdown: task.status, json: String(json) });
        warnings.push(`spec ${number} ${task.id}: spec.json says ${String(json)}, spec.md says ${task.status}; spec.md wins.`);
      }
      if (!keepsJson) entry.status = task.status;
      entry.role ??= deduceRole(spec.content, task.id);
      const status = entry.status ?? task.status;
      counts.total += 1;
      counts[status] += 1;
      if (options.timeFromGit && status === "done" && !(Array.isArray(entry.time) && entry.time.length)) untimed.push(task.id);
    }
    if (untimed.length) {
      const suggestions = suggestedEntries(root, number, slug, untimed, settings.maxEntryHours);
      for (const [id, suggestion] of suggestions) {
        record(id).time = [suggestion];
        timeEntries += 1;
      }
    }
    const reviews = parseReviewTasks(spec.content);
    for (const task of reviews) {
      const entry = record(task.id);
      if (entry.status === undefined || (entry.status !== task.status && !(task.status === "open" && (entry.status === "in_progress" || entry.status === "error")))) entry.status = task.status;
      entry.role ??= "review";
    }

    const stages = completedStages(folder, spec);
    for (const stage of stages) {
      const current = file.stages[stage];
      file.stages[stage] = { time: Array.isArray(current?.time) ? current.time : [], ...(current ?? {}), done: true };
    }

    const cited = milestones.filter((milestone) => milestone.content.includes(slug)).map((milestone) => milestone.id);
    const specMilestones = sortedUnique([...(fact?.milestones ?? []), ...cited]);
    const mvpInSpec = [...spec.content.matchAll(new RegExp(MVP_ID.source, "gu"))].map((match) => match[0]);
    const mvp = sortedUnique([...(Array.isArray(file.mvp) ? file.mvp.map(String) : []), ...(fact?.mvp ?? []), ...mvpInSpec]);
    const backlog = sortedUnique(fact?.backlog ?? []);
    if (mvp.length) file.mvp = mvp;
    const links = (file.links && typeof file.links === "object" && !Array.isArray(file.links) ? file.links : {}) as { milestones?: string[]; backlog?: string[]; [key: string]: unknown };
    if (specMilestones.length) links.milestones = sortedUnique([...(Array.isArray(links.milestones) ? links.milestones : []), ...specMilestones]);
    if (backlog.length) links.backlog = sortedUnique([...(Array.isArray(links.backlog) ? links.backlog : []), ...backlog]);
    if (Object.keys(links).length) file.links = links;

    let version: string | null = typeof file.release === "string" ? file.release : null;
    if (folder === COMPLETED) {
      if (version) {
        releases.push({ spec: number, version, tag: null, action: "current", reason: "spec.json already names the version" });
      } else {
        const found = releaseOfSpec(root, slug, release.tagPrefix);
        if (found) {
          version = found.version;
          file.release = found.version;
          releases.push({ spec: number, version: found.version, tag: found.tag, action: "create", reason: `tag ${found.tag} contains the commit that moved the spec to specs/completed/` });
        } else {
          releases.push({ spec: number, version: null, tag: null, action: "skip", reason: `no tag with prefix "${release.tagPrefix}" contains the move to specs/completed/` });
        }
      }
    }

    let phases = false;
    if (flow === "mockup-first" && folder !== COMPLETED && !spec.content.includes(PHASES_HEADING) && !TEMPLATE_PHASE_HEADING.test(spec.content)) {
      const screens = (Array.isArray(file.screens) ? file.screens : []) as MvpScreen[];
      const next = insertAfterHeading(spec.content, TASKS_HEADING, phasesBlock(screens));
      if (next !== spec.content) {
        writes.push({ path: spec.path, content: next });
        phases = true;
        file.phases ??= {
          interface: { phase: "mockup", routes: screens.map((screen) => screen.route).filter(Boolean) },
          backend: { phase: "backend", requires: "mockup.approvedAt" },
        };
      } else {
        warnings.push(`spec ${number}: no "${TASKS_HEADING}" heading; the phases block was not added.`);
      }
    }

    const next = json(file);
    const unchanged = currentJson !== null && JSON.stringify(JSON.parse(currentJson)) === JSON.stringify(file);
    const equivalent = native && !phases && equivalentSpecJson(currentJson, [...tasks, ...reviews]);
    const base = item(jsonPath, currentJson, unchanged || equivalent ? null : next, {
      create: `${counts.total} tasks${reviews.length ? `, ${reviews.length} review tasks` : ""}, stages ${stages.join(", ") || "none"}`,
      update: "spec.json incomplete: tasks, stages, links or version added",
      current: equivalent && !unchanged
        ? currentJson === null ? "no spec.json needed yet: spec.md is in charge and the v2 commands create it on the first change" : "spec.json kept by the v2 commands; roles, stages, links and version are read from spec.md"
        : "spec.json complete",
    });
    specs.push({
      ...base,
      spec: number,
      folder,
      tasks: counts,
      reviews: reviews.length,
      stages,
      milestones: specMilestones,
      backlog,
      mvp,
      release: version,
      time: timeEntries,
      phases,
      divergences,
    });
  }

  specs.sort((a, b) => a.spec.localeCompare(b.spec, "en", { numeric: true }));
  releases.sort((a, b) => a.spec.localeCompare(b.spec, "en", { numeric: true }));

  // ------------------------------------------------------------ changelog
  const changelogMd = readText(changelogMarkdownPath(root));
  let changelog: MigrationPlan["changelog"];
  if (existsSync(changelogJsonPath(root))) {
    changelog = { path: ".specsfy/changelog.json", action: "current", reason: "already present", releases: 0, items: 0 };
  } else if (changelogMd === null) {
    changelog = { path: ".specsfy/changelog.json", action: "skip", reason: "no CHANGELOG.md at the root", releases: 0, items: 0 };
  } else {
    const parsed = parseChangelogMarkdown(changelogMd);
    const released = parsed.filter((entry) => entry.status === "released").length;
    const items = parsed.reduce((sum, entry) => sum + entry.items.length, 0);
    changelog = { path: ".specsfy/changelog.json", action: "create", reason: `changelog import of CHANGELOG.md: ${released} versions, ${items} items`, releases: released, items };
  }

  // ------------------------------------------------------------ MCP and skills
  const sync = await syncAgentMcp(root, false);
  const mcp: MigrationItem[] = AGENT_MCP_FILES.map((entry) => {
    const path = join(root, entry.path);
    const skipped = sync.skipped.find((candidate) => candidate.path === path);
    if (skipped) return { path: entry.path, action: "skip", reason: skipped.reason };
    if (!sync.changed.includes(path)) return { path: entry.path, action: "current", reason: "specsfy MCP entry present" };
    return { path: entry.path, action: existsSync(path) ? "update" : "create", reason: "specsfy MCP entry" };
  });
  const skills: MissingSkills[] = [".agents/skills", ".claude/skills"].map((folder) => ({
    folder,
    missing: BASE_SKILLS.filter((name) => !existsSync(join(root, folder, name, "SKILL.md"))),
    command: `${manifest.bin} update`,
  })).filter((entry) => entry.missing.length);
  if (!scanned.length) warnings.push("The project has no spec: only the project and the agents are migrated.");

  const all: MigrationItem[] = [project, agents, ...specs, changelog, ...mcp, ...releases.map((link) => ({ path: `spec ${link.spec}`, action: link.action, reason: link.reason }))];
  const totals: Record<MigrationAction, number> = { create: 0, update: 0, current: 0, skip: 0 };
  for (const entry of [project, agents, ...specs, changelog, ...mcp]) totals[entry.action] += 1;
  return {
    root,
    flow,
    needed: all.some((entry) => entry.action === "create" || entry.action === "update"),
    v1: v1SpecsWithoutJson(root, scanned.map((spec) => spec.path)) > 0,
    project,
    agents,
    specs,
    changelog,
    releases,
    mcp,
    skills,
    warnings,
    totals,
    writes,
  };
}

/** Plan without the file contents, as commands, tools and routes return it. */
export function publicPlan(plan: MigrationPlan): Omit<MigrationPlan, "writes"> {
  const { writes: _writes, ...rest } = plan;
  return rest;
}

/** Options of `applyMigration`; `afterWrite` exists for the rollback tests. */
export interface ApplyOptions {
  by?: unknown;
  afterWrite?: (path: string) => void | Promise<void>;
}

/**
 * Writes the plan. Every file the run may touch is saved first and
 * restored when any step fails, as the installer does.
 */
export async function applyMigration(plan: MigrationPlan, options: ApplyOptions = {}): Promise<MigrationResult> {
  if (!plan.needed) return { applied: false, written: [] };
  const root = plan.root;
  const targets = [
    projectFilePath(root),
    agentsFilePath(root),
    changelogJsonPath(root),
    changelogMarkdownPath(root),
    ...agentMcpPaths(root),
    join(root, ".agents", "plugins", "specsfy"),
    ...plan.writes.map((entry) => entry.path),
  ];
  const written: string[] = [];
  const done = async (path: string) => {
    written.push(portable(root, path));
    await options.afterWrite?.(path);
  };
  // Folders the run may create; on failure they go away with the files.
  const created = new Set<string>();
  for (const target of targets) {
    let folder = dirname(target);
    let missing: string | null = null;
    while (folder.startsWith(root) && folder !== root && !existsSync(folder)) {
      missing = folder;
      folder = dirname(folder);
    }
    if (missing) created.add(missing);
  }
  try {
    await withInstallationRollback(targets, () => writePlan(plan, options, done));
  } catch (failure) {
    for (const folder of created) rmSync(folder, { recursive: true, force: true });
    throw failure;
  }
  return { applied: true, written };
}

/** Writes the files of the plan, then agents, changelog and MCP through their own modules. */
async function writePlan(plan: MigrationPlan, options: ApplyOptions, done: (path: string) => Promise<void>): Promise<void> {
  const root = plan.root;
  for (const entry of plan.writes) {
    await writeTextAtomic(entry.path, entry.content);
    await done(entry.path);
  }
  if (plan.agents.action === "create") {
    await initAgents(root, { agent: currentAgent(options.by) });
    await done(agentsFilePath(root));
  }
  if (plan.changelog.action === "create") {
    await importChangelog(root);
    await done(changelogJsonPath(root));
    await done(changelogMarkdownPath(root));
  }
  if (plan.mcp.some((entry) => entry.action === "create" || entry.action === "update")) {
    for (const path of (await syncAgentMcp(root)).changed) await done(path);
  }
}
