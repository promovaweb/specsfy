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

/** Outcome of one gate run, ready to show. */
export interface GateRun {
  ok: boolean;
  exitCode: number;
  /** Script output (structured result or stdout) followed by stderr. */
  output: string;
}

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
  const installer = await SkillInstaller.create(project, false, { ...frameworkSettings(), ref: releaseRef() });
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

/** Real services, backed by the shared modules. */
export function defaultServices(): TuiServices {
  return {
    overview: projectOverview,
    readText: (path) => readFile(path, "utf8"),
    installedSkills: async (project) => new Set(Object.keys((await readSkillsLock(project)).skills)),
    installedSpecialists: installedSpecSpecialists,
    fingerprint: async (project) => {
      const [specs, backlog, lock, inbox] = await Promise.all([
        specsFingerprint(project),
        backlogsFingerprint(project),
        skillsLockFingerprint(project),
        scanInboxCaptures(project).then((items) => items.map((item) => `${item.name}:${item.status}:${item.processed}`).join("|")).catch(() => ""),
      ]);
      return [specs, backlog, lock, inbox].join("\n");
    },
    gates: () => gateDefinitions,
    runGate,
    runTests: (project, emit, signal) => runProjectTests(project, emit, signal),
    loadCatalog: () => Catalog.fetch(),
    installSkills,
    removeSkills: async (project, names) => (await SkillInstaller.create(project)).remove(names),
    updateSkills: async (project) => (await SkillInstaller.create(project, false, { ...frameworkSettings(), ref: releaseRef() })).updateAll(),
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
  };
}

/** Absolute path of a project-relative file. */
export function projectFile(project: string, relativePath: string): string {
  return join(project, relativePath);
}
