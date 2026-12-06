/**
 * Services the TUI screens call: project reads, gates, tests and skills.
 *
 * Every function here delegates to the same modules the CLI and the MCP
 * server use (`src/core/overview.ts`, `src/engine/script-command.ts`,
 * `src/domain/*`), so the three surfaces never tell different stories. The
 * screens receive a `TuiServices` object instead of importing the modules
 * directly, which lets tests replace the slow or remote parts (catalog
 * download, `php artisan test`, `npx skills`) with fakes.
 *
 * Reads never write files: the installed skills come from
 * `readSkillsLock`, not from `ensureSkillsLock`, so opening the TUI on a
 * read-only project leaves it untouched. Only the confirmed skill actions
 * write, through `SkillInstaller`.
 *
 * The v2 operations (spec 0037) follow the same rule: task status and flag,
 * time entries, agent roles and the servers go through `src/domain/v2/` and
 * `src/server/processes.ts`, the modules behind `tasks status`, `time fix`,
 * `agents set` and `servers start`.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { projectOverview, type ProjectOverview } from "../core/overview.ts";
import { gateDefinitions } from "../cli/commands/gates.ts";
import { executeScriptCommand, type ScriptCommandDef } from "../engine/script-command.ts";
import { backlogStartDef, inboxCaptureDef, lifecycleActions, specCreateDef, taskNextDef } from "../cli/commands/lifecycle.ts";
import { renderVerifyWarnings, runVerify } from "../cli/commands/gates.ts";
import { runProjectTests, type TestRun } from "../domain/project-testing.ts";
import { Catalog } from "../domain/catalog.ts";
import { FRAMEWORK_SKILLS, releaseRef, SkillInstaller } from "../domain/installer.ts";
import { frameworkSettings } from "../cli/commands/framework.ts";
import { readSkillsLock, skillsLockFingerprint } from "../domain/skill-lock.ts";
import { installedSpecSpecialists } from "../domain/spec-specialists.ts";
import { specsFingerprint } from "../domain/progress.ts";
import { backlogsFingerprint } from "../domain/backlog.ts";
import { scanInboxCaptures } from "../domain/inbox.ts";
import { spawn } from "node:child_process";
import { readSpecFile, setTaskFlag, taskViews, type TaskView, type TimeEntry } from "../domain/v2/spec-file.ts";
import { setStatus } from "../domain/v2/task-status.ts";
import { buildTarget, fixEntry, timeGaps, timesheet, type GapSuggestion } from "../domain/v2/time.ts";
import { setRole, showAgents, unsetRole } from "../domain/v2/agents-file.ts";
import { resolveSpecPath } from "../domain/spec-paths.ts";
import { serversStatus, startServer, stopServer } from "../server/processes.ts";
import type { ServerName, ServerStatus } from "../server/contract.ts";
import { loadV2, v2Fingerprint, type V2Snapshot } from "./v2.ts";

/** Outcome of one gate run, ready to show. */
export interface GateRun {
  ok: boolean;
  exitCode: number;
  /** Script output (structured result or stdout) followed by stderr. */
  output: string;
}

/** One task of a spec with its status, flag and open time entry (spec 0037). */
export interface TaskRow extends TaskView {
  /** Start of the open time entry, or `null`. */
  since: string | null;
  /** Seconds recorded on the task (closed entries plus the open one up to now). */
  seconds: number;
}

/** Timesheet and gaps shown by the Time screen. */
export interface TimeData {
  sheet: Awaited<ReturnType<typeof timesheet>>;
  gaps: GapSuggestion[];
}

/** Agents file as the Agents screen shows it. */
export type AgentsData = Awaited<ReturnType<typeof showAgents>>;

/** Operations used by the screens. */
export interface TuiServices {
  /** Project read model (specs, states, backlog, inbox). */
  overview(project: string): Promise<ProjectOverview>;
  /** Raw text of a project file (spec, backlog item, inbox capture). */
  readText(path: string): Promise<string>;
  /** Names registered in `skills-lock.json`, without creating it. */
  installedSkills(project: string): Promise<Set<string>>;
  /** Specialist skills with a readable installation path under .agents/skills. */
  installedSpecialists(project: string): Promise<Set<string>>;
  /** Cheap combined fingerprint of specs, backlog, inbox and the lock. */
  fingerprint(project: string): Promise<string>;
  /** Gate definitions, in the order the Gates tab shows them. */
  gates(): readonly ScriptCommandDef[];
  /** Runs one gate against a spec (absolute path of `spec.md`). */
  runGate(def: ScriptCommandDef, specPath: string, project: string): Promise<GateRun>;
  /** Runs the project test suite, with the test database protection. */
  runTests(project: string, emit: (line: string) => void, signal: AbortSignal): Promise<TestRun>;
  /** Specialist catalog (remote, or `SPECSFY_SPECIALISTS_CATALOG`). */
  loadCatalog(): Promise<Catalog>;
  /** Installs skills (framework or specialists with their requirements). */
  installSkills(project: string, names: string[], catalog?: Catalog): Promise<string[]>;
  /** Removes Specsfy skills. */
  removeSkills(project: string, names: string[]): Promise<string[]>;
  /** Updates every installed Specsfy skill. */
  updateSkills(project: string): Promise<string[]>;
  /** Moves a spec to an adjacent state, as `specs transition`. */
  transitionSpec(project: string, spec: string, to: string): Promise<{ from: string; to: string }>;
  /** Marks the next checklist item of the first ready task, as `tasks next` + `tasks check`. */
  checkNextItem(project: string, spec: string): Promise<{ task: string; item?: string }>;
  /** Creates a spec in specs/draft/, as `specs new`; returns the script output. */
  createSpec(project: string, title: string): Promise<string>;
  /** Records a capture in specs/inbox/, as `inbox capture`; returns the script output. */
  captureInbox(project: string, title: string, text: string): Promise<string>;
  /** Unmarks a task or checklist item, as `tasks check --undo`. */
  uncheckItem(project: string, spec: string, task: string, item?: string): Promise<void>;
  /** Records the effort (1 to 10) of a spec with its rationale, as `specs effort`. */
  setEffort(project: string, spec: string, effort: number, reason: string): Promise<void>;
  /** Moves an inbox capture out of the queue, as `inbox process --spec`. */
  processCapture(project: string, capture: string, specs: string[]): Promise<void>;
  /** Creates a backlog item from a title and the idea, as `backlog start`. */
  startBacklog(project: string, title: string, idea: string): Promise<string>;
  /** Runs the whole project policy, as `specsfy verify`. */
  verify(project: string): Promise<GateRun>;
  /** v2 data of the project (phase, tasks in progress, time, agents, servers); optional for older service objects. */
  v2?(project: string): Promise<V2Snapshot>;
  /** Tasks of a spec with status, flag and clock, as `specs show`. */
  specTasks(project: string, specPath: string): Promise<TaskRow[]>;
  /** Changes the status of a task, as `tasks status`; `flag` is required for `error`. */
  setTaskStatus(project: string, specPath: string, task: string, status: string, flag?: string): Promise<{ previous: string; status: string }>;
  /** Records or clears (`null`) the flag of a task, as `tasks flag`. */
  setTaskFlag(project: string, specPath: string, task: string, flag: string | null): Promise<void>;
  /** Timesheet by day and the open entries with their suggested end, as `time timesheet` and `time gaps`. */
  timeData(project: string): Promise<TimeData>;
  /** Closes an open entry, as `time fix`; `key` is the entry key (`0007/T003`, `0007/stage:specify`, `scope:mvp`). */
  fixTimeEntry(project: string, key: string, entry: string, end: string, source: "suggested" | "manual"): Promise<void>;
  /** Roles and exceptions of `.specsfy/agents.json`, as `agents show`. */
  agents(project: string): Promise<AgentsData>;
  /** Writes the assignment of a role, as `agents set`. */
  setRole(project: string, role: string, input: { agent: string; model?: string; effort?: string }): Promise<void>;
  /** Removes the assignment of a role, as `agents unset`. */
  unsetRole(project: string, role: string): Promise<void>;
  /** Servers with state, port and addresses, as `servers list`. */
  servers(project: string): Promise<ServerStatus[]>;
  /** Starts a server with the supervisor of `serve`, as `servers start`. */
  startServer(project: string, name: ServerName): Promise<ServerStatus>;
  /** Stops a server Specsfy opened, as `servers stop`. */
  stopServer(project: string, name: ServerName): Promise<ServerStatus & { stopped: boolean }>;
  /** Opens an address in the default browser. */
  openUrl(url: string): Promise<void>;
}

/** Runs a write script and fails with its output when it does not succeed. */
async function runWrite(def: ScriptCommandDef, values: Record<string, unknown>, project: string): Promise<string> {
  const { data } = await executeScriptCommand(def, values, project);
  const output = formatScriptOutput(data.result, data.stderr);
  if (!data.ok) throw new Error(output);
  return output;
}

/** First ready task of a spec and its next checklist item, then marks it. */
async function checkNextItem(project: string, spec: string): Promise<{ task: string; item?: string }> {
  const { data } = await executeScriptCommand(taskNextDef, { spec, json: true }, project);
  const result = data.result as { ready?: Array<{ id: string; next_item?: { key?: string } }> } | string;
  const ready = typeof result === "object" ? result.ready?.[0] : undefined;
  if (!ready) throw new Error("No ready task: every task is done or waiting on a dependency.");
  const item = ready.next_item?.key;
  await lifecycleActions.check(project, spec, ready.id, item, false);
  return { task: ready.id, item };
}

/** Formats the result of a script run as readable text. */
export function formatScriptOutput(result: unknown, stderr: string): string {
  const body = typeof result === "string" ? result : result === undefined || result === null ? "" : JSON.stringify(result, null, 2);
  return [body.trimEnd(), stderr.trimEnd()].filter(Boolean).join("\n") || "(no output)";
}

/**
 * Runs a gate with the spec as its only value. The definition's `spec`
 * parameter receives the path; definitions that need other required values
 * cannot run from the TUI and report that instead of guessing.
 */
async function runGate(def: ScriptCommandDef, specPath: string, project: string): Promise<GateRun> {
  const values: Record<string, unknown> = {};
  for (const param of def.params) {
    if (param.kind === "spec") values[param.name] = specPath;
    else if (param.required) {
      return { ok: false, exitCode: -1, output: `This gate needs "${param.name}"; run it with the CLI.` };
    }
  }
  const { data } = await executeScriptCommand(def, values, project);
  return { ok: data.ok, exitCode: data.exitCode, output: formatScriptOutput(data.result, data.stderr) };
}

/** Installs a mix of framework and specialist skills. */
async function installSkills(project: string, names: string[], catalog?: Catalog): Promise<string[]> {
  const framework = new Set<string>(FRAMEWORK_SKILLS);
  const base = names.filter((name) => framework.has(name));
  const specialists = names.filter((name) => name.startsWith("specsfy-specialist-"));
  const installer = await SkillInstaller.create(project, false, { ...frameworkSettings(project), ref: releaseRef() });
  const changed: string[] = [];
  if (base.length) changed.push(...(await installer.installBaseSelection(base)));
  if (specialists.length) {
    const source = catalog ?? (await Catalog.fetch());
    const installed = (await readSkillsLock(project)).skills;
    const resolved = source.resolve(specialists).map((entry) => entry.name).filter((name) => !(name in installed) || specialists.includes(name));
    changed.push(...(await installer.installSpecialists(resolved)));
  }
  return changed;
}

/** Tasks of a spec with the statuses and flags of `spec.json` and the open entry. */
async function specTasks(_project: string, specPath: string): Promise<TaskRow[]> {
  const content = await readFile(specPath, "utf8");
  const file = (await readSpecFile(specPath)).data;
  const now = Date.now();
  return taskViews(content, file).map((view) => {
    const key = Object.keys(file.tasks).find((candidate) => candidate.toUpperCase() === view.id.toUpperCase());
    const entries: TimeEntry[] = key && Array.isArray(file.tasks[key]?.time) ? file.tasks[key]!.time! : [];
    const open = entries.find((entry) => entry.end === null);
    const seconds = entries.reduce((sum, entry) => {
      const start = Date.parse(entry.start);
      const end = entry.end ? Date.parse(entry.end) : now;
      return Number.isFinite(start) && Number.isFinite(end) && end > start ? sum + Math.round((end - start) / 1000) : sum;
    }, 0);
    return { ...view, since: open?.start ?? null, seconds };
  });
}

/** Target of an entry key, as `time fix` builds it. */
async function targetOfKey(project: string, key: string) {
  const scope = /^scope:(.+)$/u.exec(key);
  if (scope) return buildTarget(project, { scope: scope[1] });
  const [spec, rest] = key.split("/");
  const specPath = await resolveSpecPath(project, spec ?? "");
  const stage = /^stage:(.+)$/u.exec(rest ?? "");
  return buildTarget(project, stage ? { specPath, stage: stage[1] } : { specPath, task: rest });
}

/** Opens a URL with the platform opener, detached; fails when the opener cannot start. */
function openUrl(url: string): Promise<void> {
  const argv = process.platform === "darwin" ? ["open", url] : process.platform === "win32" ? ["cmd", "/c", "start", "", url] : ["xdg-open", url];
  return new Promise((resolve, reject) => {
    const child = spawn(argv[0]!, argv.slice(1), { detached: true, stdio: "ignore" });
    child.once("error", reject);
    child.once("spawn", () => { child.unref(); resolve(); });
  });
}

/** Real services, backed by the shared modules. */
export function defaultServices(): TuiServices {
  return {
    overview: projectOverview,
    readText: (path) => readFile(path, "utf8"),
    installedSkills: async (project) => new Set(Object.keys((await readSkillsLock(project)).skills)),
    installedSpecialists: installedSpecSpecialists,
    fingerprint: async (project) => {
      const [specs, backlog, lock, inbox, v2] = await Promise.all([
        specsFingerprint(project),
        backlogsFingerprint(project),
        skillsLockFingerprint(project),
        scanInboxCaptures(project).then((items) => items.map((item) => `${item.name}:${item.status}:${item.processed}`).join("|")).catch(() => ""),
        v2Fingerprint(project).catch(() => ""),
      ]);
      return [specs, backlog, lock, inbox, v2].join("\n");
    },
    gates: () => gateDefinitions,
    runGate,
    runTests: (project, emit, signal) => runProjectTests(project, emit, signal),
    loadCatalog: () => Catalog.fetch(),
    installSkills,
    removeSkills: async (project, names) => (await SkillInstaller.create(project)).remove(names),
    updateSkills: async (project) => (await SkillInstaller.create(project, false, { ...frameworkSettings(project), ref: releaseRef() })).updateAll(),
    transitionSpec: (project, spec, to) => lifecycleActions.transition(project, spec, to),
    checkNextItem,
    createSpec: (project, title) => runWrite(specCreateDef, { title }, project),
    captureInbox: (project, title, text) => runWrite(inboxCaptureDef, { title, input: text }, project),
    uncheckItem: async (project, spec, task, item) => { await lifecycleActions.check(project, spec, task, item, true); },
    setEffort: async (project, spec, effort, reason) => { await lifecycleActions.effort(project, spec, effort, reason); },
    processCapture: async (project, capture, specs) => { await lifecycleActions.process(project, capture, specs); },
    // The remaining required fields are filled for later refinement in the
    // backlog skill; the TUI only asks for what a person can type quickly.
    startBacklog: (project, title, idea) => runWrite(backlogStartDef, { title, idea, problem: "A esclarecer", person: "A esclarecer", result: "A esclarecer", context: "Criado pela TUI" }, project),
    verify: async (project) => {
      const { data } = await runVerify({ project });
      return { ok: data.ok, exitCode: data.exitCode, output: formatScriptOutput(data.result, [data.stderr, renderVerifyWarnings(data)].filter(Boolean).join("\n")) };
    },
    v2: (project) => loadV2(project),
    specTasks,
    setTaskStatus: async (project, specPath, task, status, flag) => {
      const result = await setStatus(project, specPath, task, status, flag ? { flag } : {});
      return { previous: result.previous, status: result.status };
    },
    setTaskFlag: async (_project, specPath, task, flag) => { await setTaskFlag(specPath, task, flag); },
    timeData: async (project) => ({ sheet: await timesheet(project, { group: "day" }), gaps: await timeGaps(project) }),
    fixTimeEntry: async (project, key, entry, end, source) => { await fixEntry(project, await targetOfKey(project, key), entry, end, source); },
    agents: (project) => showAgents(project),
    setRole: async (project, role, input) => { await setRole(project, role, input); },
    unsetRole: async (project, role) => { await unsetRole(project, role); },
    servers: async (project) => (await serversStatus(project)).servers,
    startServer: (project, name) => startServer(project, name),
    stopServer: (project, name) => stopServer(project, name),
    openUrl,
  };
}

/**
 * Services that read the servers without probing the ports of the machine:
 * a port taken by another process never turns a stopped server into
 * `external`. The showcase and the frame tests use it, so the frames are
 * the same on any machine.
 */
export function withoutPortProbe(services: TuiServices): TuiServices {
  return {
    ...services,
    v2: (project) => loadV2(project, Date.now(), { probePorts: false }),
    servers: async (project) => (await serversStatus(project, undefined, { probe: false })).servers,
  };
}

/** Absolute path of a project-relative file. */
export function projectFile(project: string, relativePath: string): string {
  return join(project, relativePath);
}
