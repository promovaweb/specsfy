/**
 * Agents by kind of work (spec 0029).
 *
 * `.specsfy/agents.json` maps each role (orchestration, specification, code,
 * interface, documentation, tests, review) to an agent, a model and an
 * effort, with exceptions per spec or task. Without the file every role
 * resolves to the agent that is running. The binary never starts agents: it
 * returns the launch command, without permission flags, and the skill or the
 * person launches it.
 *
 * `currentAgent()` is also the identity written in time entries, replies and
 * phase history: `--agent`, then `SPECSFY_AGENT`, then the parent process
 * (`claude`, `codex`, `agy`, `opencode`), otherwise `human`.
 */
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { error } from "../../app/errors.ts";
import { parseTasks } from "../progress.ts";
import { readJsonFile, writeJsonFile, type LoadedJson } from "./json-file.ts";
import { readSpecFile, specNumber, taskRecord } from "./spec-file.ts";

/** Schema name and version written by this binary. */
export const AGENTS_SCHEMA = "specsfy.agents/1";
/** Accepted roles, in display order. */
export const ROLES = ["orchestrator", "specification", "code", "interface", "documentation", "tests", "review"] as const;
export type Role = (typeof ROLES)[number];
/** Agents with a known launch command. */
export const KNOWN_AGENTS = ["claude-code", "codex", "antigravity-cli", "opencode"] as const;

/** Assignment of one role. */
export interface RoleAssignment {
  agent: string;
  model: string | null;
  effort: string | null;
  /** Launch command for an agent outside `KNOWN_AGENTS`. */
  command?: string | null;
  [key: string]: unknown;
}

/** Exception for a spec or a task. */
export interface AgentOverride {
  spec: string;
  task?: string | null;
  role: Role;
  agent: string;
  model?: string | null;
  effort?: string | null;
  command?: string | null;
  [key: string]: unknown;
}

/** Content of `.specsfy/agents.json`. */
export interface AgentsFile {
  schema: string;
  roles: Partial<Record<Role, RoleAssignment>>;
  overrides: AgentOverride[];
  [key: string]: unknown;
}

const PROCESS_AGENTS: Record<string, string> = { claude: "claude-code", codex: "codex", agy: "antigravity-cli", opencode: "opencode" };
let detected: string | null | undefined;

/**
 * Agent of a process name or command path: `claude` → `claude-code`,
 * `codex` → `codex`, `agy` → `antigravity-cli`, `opencode` → `opencode`.
 * Returns `null` for any other process.
 */
export function agentFromProcessName(name: string): string | null {
  const base = basename(name.trim().split(/\s+/u)[0] ?? "").toLowerCase().replace(/\.(exe|cmd|js|mjs)$/u, "");
  return PROCESS_AGENTS[base] ?? null;
}

/** Name of a parent process that is a known agent, walking up to eight levels. */
function detectFromProcess(): string | null {
  if (detected !== undefined) return detected;
  detected = null;
  let pid = process.ppid;
  for (let depth = 0; depth < 8 && pid > 1; depth += 1) {
    const info = processInfo(pid);
    if (!info) break;
    for (const name of [info.comm, info.command]) {
      const agent = agentFromProcessName(name);
      if (agent) return (detected = agent);
    }
    pid = info.ppid;
  }
  return detected;
}

function processInfo(pid: number): { comm: string; command: string; ppid: number } | null {
  try {
    if (process.platform === "linux") {
      const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
      const close = stat.lastIndexOf(")");
      const comm = stat.slice(stat.indexOf("(") + 1, close);
      const ppid = Number(stat.slice(close + 2).split(" ")[1]);
      const command = readFileSync(`/proc/${pid}/cmdline`, "utf8").split("\0").join(" ");
      return { comm, command, ppid };
    }
    const run = Bun.spawnSync(["ps", "-o", "ppid=,comm=", "-p", String(pid)], { stdout: "pipe", stderr: "ignore" });
    const line = run.stdout.toString().trim();
    const match = /^(\d+)\s+(.+)$/u.exec(line);
    return match ? { ppid: Number(match[1]), comm: basename(match[2]!), command: match[2]! } : null;
  } catch {
    return null;
  }
}

/** Agent running the binary: explicit value, `SPECSFY_AGENT`, parent process or `human`. */
export function currentAgent(explicit?: unknown): string {
  if (typeof explicit === "string" && explicit.trim()) return explicit.trim();
  const env = process.env.SPECSFY_AGENT?.trim();
  if (env) return env;
  return detectFromProcess() ?? "human";
}

/** Model of the running agent: explicit value or `SPECSFY_MODEL`, otherwise `null`. */
export function currentModel(explicit?: unknown): string | null {
  if (typeof explicit === "string" && explicit.trim()) return explicit.trim();
  return process.env.SPECSFY_MODEL?.trim() || null;
}

/** Path of `.specsfy/agents.json`. */
export function agentsFilePath(root: string): string {
  return join(root, ".specsfy", "agents.json");
}

/** Reads `.specsfy/agents.json`; a missing file yields no roles. */
export async function readAgentsFile(root: string): Promise<LoadedJson<AgentsFile>> {
  const loaded = await readJsonFile<AgentsFile>(agentsFilePath(root), AGENTS_SCHEMA, () => ({ schema: AGENTS_SCHEMA, roles: {}, overrides: [] }));
  if (!loaded.data.roles || typeof loaded.data.roles !== "object") loaded.data.roles = {};
  if (!Array.isArray(loaded.data.overrides)) loaded.data.overrides = [];
  return loaded;
}

/** Throws USAGE listing the accepted roles when `value` is not one. */
export function assertRole(value: unknown): Role {
  if (typeof value === "string" && (ROLES as readonly string[]).includes(value)) return value as Role;
  throw error.usage(`Unknown role: ${String(value)}. Accepted: ${ROLES.join(", ")}.`, { accepted: [...ROLES] });
}

function assertAgent(agent: unknown, command: unknown): string {
  if (typeof agent !== "string" || !agent.trim()) throw error.usage("Missing required option: --agent");
  const name = agent.trim();
  if (!(KNOWN_AGENTS as readonly string[]).includes(name) && !(typeof command === "string" && command.trim())) {
    throw error.usage(`Unknown agent: ${name}. Known agents: ${KNOWN_AGENTS.join(", ")}; any other agent needs --command.`, { known: [...KNOWN_AGENTS] });
  }
  return name;
}

/**
 * Launch command of an assignment, without permission flags. Known agents use
 * their template; any other agent uses its explicit `command`.
 */
export function launchCommand(assignment: { agent: string; model?: string | null; effort?: string | null; command?: string | null }): string {
  if (assignment.command?.trim()) return assignment.command.trim();
  const { model, effort } = assignment;
  switch (assignment.agent) {
    case "claude-code":
      return ["claude", model ? `--model ${model}` : "", effort ? `--effort ${effort}` : ""].filter(Boolean).join(" ");
    case "codex":
      return ["codex", model ? `-m ${model}` : "", effort ? `-c model_reasoning_effort=${effort}` : ""].filter(Boolean).join(" ");
    case "antigravity-cli":
      return ["agy", model ? `--model ${model}` : ""].filter(Boolean).join(" ");
    case "opencode":
      return "opencode";
    default:
      return assignment.agent;
  }
}

/** One role as listed by `agents show`. */
export interface RoleView extends RoleAssignment {
  role: Role;
  command: string;
  /** `file` when set in agents.json, `current` when it falls back to the running agent. */
  source: "file" | "current";
}

/** Every role with its assignment and launch command. */
export async function showAgents(root: string): Promise<{ file: string; exists: boolean; roles: RoleView[]; overrides: AgentOverride[] }> {
  const loaded = await readAgentsFile(root);
  const roles = ROLES.map((role): RoleView => {
    const assigned = loaded.data.roles[role];
    if (assigned?.agent) {
      return { ...assigned, role, model: assigned.model ?? null, effort: assigned.effort ?? null, command: launchCommand(assigned), source: "file" };
    }
    const agent = currentAgent();
    return { role, agent, model: currentModel(), effort: null, command: launchCommand({ agent, model: currentModel() }), source: "current" };
  });
  return { file: loaded.path, exists: loaded.exists, roles, overrides: loaded.data.overrides };
}

/** Writes the assignment of a role. */
export async function setRole(root: string, role: unknown, input: { agent?: unknown; model?: unknown; effort?: unknown; command?: unknown }): Promise<RoleView> {
  const name = assertRole(role);
  const agent = assertAgent(input.agent, input.command);
  const loaded = await readAgentsFile(root);
  const previous = loaded.data.roles[name] ?? {};
  const assignment: RoleAssignment = {
    ...previous,
    agent,
    model: typeof input.model === "string" && input.model.trim() ? input.model.trim() : null,
    effort: typeof input.effort === "string" && input.effort.trim() ? input.effort.trim() : null,
  };
  if (typeof input.command === "string" && input.command.trim()) assignment.command = input.command.trim();
  else delete assignment.command;
  loaded.data.roles[name] = assignment;
  await writeJsonFile(loaded);
  return { ...assignment, role: name, command: launchCommand(assignment), source: "file" };
}

/** Removes the assignment of a role, which then resolves to the running agent. */
export async function unsetRole(root: string, role: unknown): Promise<{ role: Role; removed: boolean }> {
  const name = assertRole(role);
  const loaded = await readAgentsFile(root);
  const removed = Boolean(loaded.data.roles[name]);
  delete loaded.data.roles[name];
  if (removed) await writeJsonFile(loaded);
  return { role: name, removed };
}

/** Writes every role with one agent, keeping roles already set unless `force`. */
export async function initAgents(root: string, input: { agent?: unknown; model?: unknown; effort?: unknown; force?: boolean }): Promise<{ file: string; created: boolean; roles: Role[] }> {
  const agent = assertAgent(typeof input.agent === "string" && input.agent ? input.agent : currentAgent(), undefined);
  const loaded = await readAgentsFile(root);
  const written: Role[] = [];
  for (const role of ROLES) {
    if (loaded.data.roles[role] && !input.force) continue;
    loaded.data.roles[role] = {
      agent,
      model: typeof input.model === "string" && input.model ? input.model : null,
      effort: typeof input.effort === "string" && input.effort ? input.effort : null,
    };
    written.push(role);
  }
  const created = !loaded.exists;
  if (written.length || created) await writeJsonFile(loaded);
  return { file: loaded.path, created, roles: written };
}

/** Normalizes `0007-orders`, `7` or a path to the four-digit spec number. */
function normalizeSpec(value: string): string {
  const match = /(?:^|\/)(\d+)(?:-[^/]*)?(?:\/spec\.md)?$/u.exec(value.trim());
  return match ? match[1]!.padStart(4, "0") : value.trim();
}

function normalizeTask(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = /^[Tt]?(\d+)$/u.exec(value.trim());
  return match ? `T${match[1]!.padStart(3, "0")}` : value.trim().toUpperCase();
}

/** Adds, replaces or (with `remove`) deletes the exception of a spec or task. */
export async function setOverride(root: string, input: { spec: string; task?: string | null; role?: unknown; agent?: unknown; model?: unknown; effort?: unknown; command?: unknown; remove?: boolean }) {
  const spec = normalizeSpec(input.spec);
  const task = normalizeTask(input.task);
  const loaded = await readAgentsFile(root);
  const same = (item: AgentOverride) => normalizeSpec(item.spec) === spec && normalizeTask(item.task) === task;
  if (input.remove) {
    const before = loaded.data.overrides.length;
    loaded.data.overrides = loaded.data.overrides.filter((item) => !same(item));
    const removed = before - loaded.data.overrides.length;
    if (removed) await writeJsonFile(loaded);
    return { spec, task, removed: removed > 0, override: null };
  }
  const role = assertRole(input.role);
  const agent = assertAgent(input.agent, input.command);
  const override: AgentOverride = { spec, ...(task ? { task } : {}), role, agent };
  if (typeof input.model === "string" && input.model.trim()) override.model = input.model.trim();
  if (typeof input.effort === "string" && input.effort.trim()) override.effort = input.effort.trim();
  if (typeof input.command === "string" && input.command.trim()) override.command = input.command.trim();
  loaded.data.overrides = [...loaded.data.overrides.filter((item) => !same(item)), override];
  await writeJsonFile(loaded);
  return { spec, task, removed: false, override };
}

/**
 * Role of a task when `spec.json` does not set one: a task inside the
 * `Fase de interface` subsection or tagged `[UI]` resolves `interface`, a
 * task tagged `[TEST]` resolves `tests`, a `[DOC]` task `documentation`,
 * the others `code`. Review tasks (`R`) resolve `review`.
 */
export function deduceRole(content: string, task: string): Role {
  if (/^r/iu.test(task.trim())) return "review";
  const number = Number(/\d+/u.exec(task)?.[0]);
  const entry = parseTasks(content).find((candidate) => Number(candidate.id.slice(1)) === number);
  if (!entry) return "code";
  const lines = content.split("\n").slice(0, entry.line_number - 1);
  let heading = "";
  for (const line of lines) if (/^#{1,6}\s/u.test(line)) heading = line;
  if (/fase de interface|interface phase/iu.test(heading) || /\[(UI|INTERFACE)\]/u.test(entry.text)) return "interface";
  if (/\[TEST\]/u.test(entry.text)) return "tests";
  if (/\[DOC\]/u.test(entry.text)) return "documentation";
  return "code";
}

/** Result of `resolveAgent`. */
export interface Resolution {
  spec: string | null;
  task: string | null;
  role: Role;
  agent: string;
  model: string | null;
  effort: string | null;
  command: string;
  /** Which rule decided: task exception, spec exception, role in the file or the running agent. */
  source: "override-task" | "override-spec" | "role" | "current";
}

/**
 * Who should execute a piece of work. A task exception wins over a spec
 * exception, which wins over the role. `role` forces the role; otherwise it
 * comes from `spec.json` (`tasks.<id>.role`) or `deduceRole`.
 */
export async function resolveAgent(root: string, input: { specPath?: string; task?: string | null; role?: unknown }): Promise<Resolution> {
  const loaded = await readAgentsFile(root);
  const spec = input.specPath ? specNumber(input.specPath) : null;
  const task = input.task ? normalizeTask(input.task) : null;
  let role: Role;
  if (input.role !== undefined && input.role !== null && input.role !== "") role = assertRole(input.role);
  else if (input.specPath && input.task) {
    const recorded = taskRecord((await readSpecFile(input.specPath)).data, input.task)?.role;
    role = recorded && (ROLES as readonly string[]).includes(recorded) ? (recorded as Role) : deduceRole(await readFile(input.specPath, "utf8"), input.task);
  } else role = input.specPath ? "specification" : "orchestrator";
  const matches = loaded.data.overrides.filter((item) => spec && normalizeSpec(item.spec) === normalizeSpec(spec));
  const byTask = task ? matches.find((item) => normalizeTask(item.task) === task) : undefined;
  const bySpec = matches.find((item) => !item.task && item.role === role);
  const pick = (assignment: { agent: string; model?: string | null; effort?: string | null; command?: string | null }, source: Resolution["source"], forcedRole: Role = role): Resolution => ({
    spec,
    task,
    role: forcedRole,
    agent: assignment.agent,
    model: assignment.model ?? null,
    effort: assignment.effort ?? null,
    command: launchCommand(assignment),
    source,
  });
  if (byTask) return pick(byTask, "override-task", byTask.role);
  if (bySpec) return pick(bySpec, "override-spec");
  const assigned = loaded.data.roles[role];
  if (assigned?.agent) return pick(assigned, "role");
  return pick({ agent: currentAgent(), model: currentModel() }, "current");
}
