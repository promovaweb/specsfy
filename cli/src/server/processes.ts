/**
 * Supervisor of the project servers (spec 0030): panel, mockup, Storybook
 * and application.
 *
 * Preferences live in `.specsfy/servers.json` (versioned, `specsfy.servers/1`);
 * the runtime state lives in `.specsfy/run/servers.json` (not versioned,
 * `specsfy.servers-run/1`), with the port in use, PID, start, state, command
 * and log of each server Specsfy opened. `.specsfy/run/` is added to the
 * project `.gitignore` the first time the state is written.
 *
 * Rules: a busy preferred port moves to the next free one and the state
 * records the port in use; Specsfy only stops a PID recorded as `managed`
 * that is still alive, and never kills a process it did not open. Children
 * run detached in their own process group, with stdout and stderr in
 * `.specsfy/run/logs/<name>.log`.
 */
import { spawn } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { appendFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import { AppError, error } from "../app/errors.ts";
import { ExitCode } from "../app/exit-codes.ts";
import { hostname } from "node:os";
import { listSetting, settingFor } from "../config/project-settings.ts";
import { readJsonFile, writeJsonFile, nowIso } from "../domain/v2/json-file.ts";
import { mockupServerCommand, storybookServerCommand, writeMockupKit } from "../domain/v2/mockup.ts";
import { readProjectFile } from "../domain/v2/project-file.ts";
import { projectBackend, stackInfo } from "../domain/v2/stacks.ts";
import { SERVER_NAMES, type ServerName, type ServerState, type ServerStatus, type ServersView } from "./contract.ts";
import { findFreePort, isPortFree, serverUrls } from "./ports.ts";

/** Schema of `.specsfy/servers.json`. */
export const SERVERS_SCHEMA = "specsfy.servers/1";
/** Schema of `.specsfy/run/servers.json`. */
export const SERVERS_RUN_SCHEMA = "specsfy.servers-run/1";
/** Default preferred ports. */
export const DEFAULT_PORTS: Record<ServerName, number> = { panel: 4310, mockup: 4311, storybook: 4312, app: 8000 };

/** One server in `.specsfy/servers.json`. */
export interface ServerPreference {
  port: number;
  /** Shell command; `{port}` and `{host}` are replaced, `PORT` and `HOST` are set. */
  command?: string | null;
  /** Address of an application served elsewhere (`app` only). */
  url?: string | null;
  [key: string]: unknown;
}

/** Content of `.specsfy/servers.json`. */
export interface ServersFile {
  schema: string;
  host: string;
  servers: Partial<Record<ServerName, ServerPreference>>;
  [key: string]: unknown;
}

/** One server in `.specsfy/run/servers.json`. */
export interface RunEntry {
  port: number | null;
  pid: number | null;
  startedAt: string | null;
  state: ServerState;
  command: string | null;
  managed: boolean;
  message: string | null;
  log: string | null;
  [key: string]: unknown;
}

/** Content of `.specsfy/run/servers.json`. */
export interface RunFile {
  schema: string;
  servers: Partial<Record<ServerName, RunEntry>>;
  [key: string]: unknown;
}

/** Path of the preferences file. */
export function serversFilePath(root: string): string {
  return join(root, ".specsfy", "servers.json");
}

/** Path of the runtime state file. */
export function runFilePath(root: string): string {
  return join(root, ".specsfy", "run", "servers.json");
}

/** Log file of a server. */
export function logPath(root: string, name: ServerName): string {
  return join(root, ".specsfy", "run", "logs", `${name}.log`);
}

/** Asserts a server name. */
export function assertServerName(value: unknown): ServerName {
  if (typeof value === "string" && (SERVER_NAMES as readonly string[]).includes(value)) return value as ServerName;
  throw error.usage(`Unknown server: ${String(value)}. Accepted: ${SERVER_NAMES.join(", ")}.`, { accepted: [...SERVER_NAMES] });
}

/** Reads `.specsfy/servers.json` with the defaults of every server. */
export async function readServersFile(root: string) {
  const loaded = await readJsonFile<ServersFile>(serversFilePath(root), SERVERS_SCHEMA, () => ({ schema: SERVERS_SCHEMA, host: "0.0.0.0", servers: {} }));
  if (!loaded.data.servers || typeof loaded.data.servers !== "object") loaded.data.servers = {};
  return loaded;
}

/** Preference of one server, with the default port. */
export function preference(file: ServersFile, name: ServerName): ServerPreference {
  const found: Partial<ServerPreference> = file.servers[name] ?? {};
  const port = Number(found.port);
  return { ...found, port: Number.isInteger(port) && port > 0 ? port : DEFAULT_PORTS[name] };
}

/**
 * Host of the servers: option, setting `serve.host` (the project one first
 * when `root` is given), `servers.json` `host`, then `0.0.0.0`.
 */
export function serveHost(file: ServersFile, option?: unknown, root?: string): string {
  if (typeof option === "string" && option.trim()) return option.trim();
  const setting = settingFor("serve.host", root);
  if (typeof setting === "string" && setting.trim()) return setting.trim();
  return typeof file.host === "string" && file.host.trim() ? file.host.trim() : "0.0.0.0";
}

async function readRunFile(root: string) {
  const loaded = await readJsonFile<RunFile>(runFilePath(root), SERVERS_RUN_SCHEMA, () => ({ schema: SERVERS_RUN_SCHEMA, servers: {} }));
  if (!loaded.data.servers || typeof loaded.data.servers !== "object") loaded.data.servers = {};
  return loaded;
}

/** Adds `.specsfy/run/` to the project `.gitignore` once. */
export async function ensureGitignore(root: string): Promise<boolean> {
  const path = join(root, ".gitignore");
  let current = "";
  try {
    current = await readFile(path, "utf8");
  } catch {
    current = "";
  }
  if (current.split(/\r?\n/u).some((line) => [".specsfy/run/", ".specsfy/run", "/.specsfy/run/", "/.specsfy/run"].includes(line.trim()))) return false;
  await appendFile(path, `${current && !current.endsWith("\n") ? "\n" : ""}# specsfy serve runtime state\n.specsfy/run/\n`);
  return true;
}

/** Records the runtime state of one server (merging with the stored entry). */
export async function recordServer(root: string, name: ServerName, entry: Partial<RunEntry>): Promise<RunEntry> {
  await ensureGitignore(root);
  const loaded = await readRunFile(root);
  const previous = loaded.data.servers[name];
  const next: RunEntry = {
    port: null, pid: null, startedAt: null, state: "stopped", command: null, managed: false, message: null, log: null,
    ...previous,
    ...entry,
  };
  loaded.data.servers[name] = next;
  await writeJsonFile(loaded);
  return next;
}

/** `true` when a process with `pid` exists. */
export function isAlive(pid: number | null | undefined): boolean {
  if (!pid || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as { code?: string }).code === "EPERM";
  }
}

/**
 * Default command of a server when `servers.json` has none: the Vite of the
 * mockup kit when `mockup/routes.json` exists, `storybook dev` when
 * `.storybook/` exists (both from `domain/v2/mockup.ts`) and, for the
 * application, the server command of the project's stack (`laravel-php`,
 * `laravel-go` or `laravel-rust`) from the `v2` field of the specialist
 * catalog (spec 0035).
 */
export function defaultCommand(root: string, name: ServerName): string | null {
  if (name === "mockup" && existsSync(join(root, "mockup", "routes.json"))) return mockupServerCommand("{port}", "{host}").join(" ");
  if (name === "storybook" && existsSync(join(root, ".storybook"))) return storybookServerCommand("{port}", "{host}").join(" ");
  if (name === "app") {
    const backend = projectBackend(root);
    return backend ? stackInfo(backend)?.command ?? null : null;
  }
  return null;
}

/**
 * Path of this executable for `SPECSFY_BIN` (the mockup bar spawns it
 * without a shell, so it must be one file): the compiled binary, or `null`
 * when running from the sources, where the kit falls back to `specsfy`.
 */
export function selfCommand(): string | null {
  const fromSources = Boolean(process.argv[1] && /\.(ts|js|mjs)$/u.test(process.argv[1]));
  return fromSources ? null : process.execPath;
}

/** Command that starts the panel in the background: this same binary with `serve --only panel`. */
export function panelCommand(root: string, port: number, host: string): string[] {
  const script = process.argv[1] && /\.(ts|js|mjs)$/u.test(process.argv[1]) ? [process.argv[1]] : [];
  return [process.execPath, ...script, "serve", "--only", "panel", "--port", String(port), "--host", host, "--project", root, "--no-open"];
}

/** Status of one server, combining preference, runtime state and liveness. */
async function statusOf(root: string, file: ServersFile, run: RunFile, name: ServerName, host: string, probe = true): Promise<ServerStatus> {
  const pref = preference(file, name);
  const entry = run.servers[name];
  const alive = entry?.pid ? isAlive(entry.pid) : false;
  const command = entry?.command ?? pref.command ?? defaultCommand(root, name);
  if (entry && alive && (entry.state === "running" || entry.state === "starting")) {
    return {
      name, preferredPort: pref.port, port: entry.port, pid: entry.pid, state: entry.state, startedAt: entry.startedAt,
      urls: entry.port ? serverUrls(entry.port, host) : [], command: entry.command, managed: entry.managed, message: entry.message,
    };
  }
  if (name === "app" && typeof pref.url === "string" && pref.url.trim()) {
    return { name, preferredPort: pref.port, port: null, pid: null, state: "external", startedAt: null, urls: [pref.url.trim()], command: command ?? null, managed: false, message: "Application served outside Specsfy (servers.json app.url)." };
  }
  const busy = probe && !(await isPortFree(pref.port, host === "::" ? "::" : "0.0.0.0"));
  const crashed = entry?.pid && !alive && (entry.state === "running" || entry.state === "starting");
  return {
    name, preferredPort: pref.port, port: busy ? pref.port : null, pid: null,
    state: busy ? "external" : entry?.state === "error" || crashed ? "error" : "stopped",
    startedAt: null, urls: busy ? serverUrls(pref.port, host) : [], command: command ?? null, managed: false,
    message: busy ? `Port ${pref.port} is used by a process Specsfy did not open.` : crashed ? "The process Specsfy opened is no longer running." : entry?.state === "error" ? entry.message : null,
  };
}

/** Options of `serversStatus`. */
export interface ServersStatusOptions {
  /**
   * `false` skips the probe of the preferred ports, so a port taken by
   * another process of the machine never reads as `external`. The
   * showcase uses it to draw the same frames on any machine.
   */
  probe?: boolean;
}

/** `GET /servers` and `servers list`: every server with port, PID, state and addresses. */
export async function serversStatus(root: string, hostOption?: unknown, options: ServersStatusOptions = {}): Promise<ServersView> {
  const file = (await readServersFile(root)).data;
  const run = (await readRunFile(root)).data;
  const host = serveHost(file, hostOption, root);
  const servers: ServerStatus[] = [];
  for (const name of SERVER_NAMES) servers.push(await statusOf(root, file, run, name, host, options.probe !== false));
  return { host, servers };
}

/** Status of one server. */
export async function serverStatus(root: string, name: ServerName, hostOption?: unknown): Promise<ServerStatus> {
  return (await serversStatus(root, hostOption)).servers.find((item) => item.name === name)!;
}

/**
 * Host names the mockup and Storybook dev servers accept (Vite
 * `allowedHosts`), passed to them in `SPECSFY_ALLOWED_HOSTS`: the machine
 * name (short and full) plus `serve.allowedHosts`. With a wildcard host
 * (`0.0.0.0`, `::`) the kit accepts every name, so a tailnet address never
 * gets 403.
 */
export function allowedHosts(root: string): string[] {
  const name = hostname();
  return [...new Set([name, name.split(".")[0]!, ...listSetting(settingFor("serve.allowedHosts", root))].filter(Boolean))];
}

function substitute(command: string, port: number, host: string): string {
  return command.replaceAll("{port}", String(port)).replaceAll("{host}", host);
}

async function waitFor(check: () => Promise<boolean> | boolean, ms: number, step = 100): Promise<boolean> {
  const until = Date.now() + ms;
  for (;;) {
    if (await check()) return true;
    if (Date.now() >= until) return false;
    await Bun.sleep(step);
  }
}

/** Options of `startServer`. */
export interface StartOptions {
  host?: string;
  port?: number;
  /** Milliseconds to wait for the port to accept connections (default 8000). */
  waitMs?: number;
}

/**
 * Starts a server as a detached child of its own process group. An already
 * running managed server is returned as is. A server without a command
 * exits with SERVER_UNAVAILABLE; so does a child that dies before its port
 * opens (the state records `error` with the log path).
 */
export async function startServer(root: string, nameValue: unknown, options: StartOptions = {}): Promise<ServerStatus> {
  const name = assertServerName(nameValue);
  const file = (await readServersFile(root)).data;
  const host = serveHost(file, options.host, root);
  const current = await serverStatus(root, name, host);
  if (current.managed && (current.state === "running" || current.state === "starting")) return current;
  const pref = preference(file, name);
  const port = await findFreePort(options.port ?? pref.port, host);
  let argv: string[];
  let label: string;
  if (name === "panel") {
    argv = panelCommand(root, port, host);
    label = argv.join(" ");
  } else {
    const template = pref.command ?? defaultCommand(root, name);
    if (!template) {
      throw new AppError(ExitCode.SERVER_UNAVAILABLE, `The ${name} server has no command. Set servers.${name}.command in .specsfy/servers.json.`, { name, file: ".specsfy/servers.json" });
    }
    // The mockup kit follows the binary version: rewrite it before every start.
    if (name === "mockup" && existsSync(join(root, "mockup", "routes.json"))) await writeMockupKit(root);
    label = substitute(template, port, host);
    argv = process.platform === "win32" ? ["cmd", "/c", label] : ["sh", "-c", label];
  }
  const log = logPath(root, name);
  mkdirSync(join(root, ".specsfy", "run", "logs"), { recursive: true });
  const fd = openSync(log, "a");
  const bin = process.env.SPECSFY_BIN || selfCommand();
  const child = spawn(argv[0]!, argv.slice(1), {
    cwd: root,
    detached: true,
    stdio: ["ignore", fd, fd],
    env: { ...process.env, PORT: String(port), HOST: host, SPECSFY_SERVER: name, SPECSFY_ALLOWED_HOSTS: allowedHosts(root).join(","), ...(bin ? { SPECSFY_BIN: bin } : {}) },
  });
  closeSync(fd);
  let exited = false;
  child.once("exit", () => { exited = true; });
  child.once("error", () => { exited = true; });
  child.unref();
  const pid = child.pid ?? null;
  await recordServer(root, name, { port, pid, startedAt: nowIso(), state: "starting", command: label, managed: true, message: port !== pref.port ? `Port ${pref.port} was busy; using ${port}.` : null, log: ".specsfy/run/logs/" + name + ".log" });
  const opened = await waitFor(async () => exited || !(await isPortFree(port, host === "::" ? "::" : "0.0.0.0")), options.waitMs ?? 8000);
  if (exited || !pid || !isAlive(pid)) {
    await recordServer(root, name, { state: "error", pid: null, message: `The ${name} server exited before opening port ${port}; see .specsfy/run/logs/${name}.log.` });
    throw new AppError(ExitCode.SERVER_UNAVAILABLE, `The ${name} server exited before opening port ${port}. See .specsfy/run/logs/${name}.log.`, { name, port, log: `.specsfy/run/logs/${name}.log` });
  }
  await recordServer(root, name, { state: opened ? "running" : "starting" });
  return serverStatus(root, name, host);
}

function signal(pid: number, sig: NodeJS.Signals): void {
  try {
    process.kill(-pid, sig);
  } catch {
    try {
      process.kill(pid, sig);
    } catch {
      // Already gone.
    }
  }
}

/**
 * Stops a server Specsfy opened: SIGTERM to its process group, SIGKILL after
 * three seconds. A server not opened by Specsfy is left alone and reported
 * with a message; `stopped` stays the state.
 */
export async function stopServer(root: string, nameValue: unknown): Promise<ServerStatus & { stopped: boolean }> {
  const name = assertServerName(nameValue);
  const run = (await readRunFile(root)).data;
  const entry = run.servers[name];
  if (!entry?.managed || !entry.pid || !isAlive(entry.pid)) {
    if (entry && entry.state !== "stopped") await recordServer(root, name, { state: "stopped", pid: null, port: null, managed: false });
    const status = await serverStatus(root, name);
    return { ...status, stopped: false, message: status.state === "external" ? `Not stopped: ${status.message}` : `The ${name} server is not running under Specsfy.` };
  }
  const pid = entry.pid;
  if (pid === process.pid) {
    await recordServer(root, name, { state: "stopped", pid: null, port: null, managed: false, message: null });
    return { ...(await serverStatus(root, name)), stopped: true };
  }
  signal(pid, "SIGTERM");
  if (!(await waitFor(() => !isAlive(pid), 3000))) signal(pid, "SIGKILL");
  await waitFor(() => !isAlive(pid), 1000);
  await recordServer(root, name, { state: "stopped", pid: null, port: null, managed: false, message: null });
  return { ...(await serverStatus(root, name)), stopped: true };
}

/** Stops every server Specsfy opened, except the current process. */
export async function stopAll(root: string): Promise<Array<ServerStatus & { stopped: boolean }>> {
  const out: Array<ServerStatus & { stopped: boolean }> = [];
  for (const name of SERVER_NAMES) out.push(await stopServer(root, name));
  return out;
}

/** Last `lines` lines of a server log; NOT_FOUND when the server never wrote one. */
export async function serverLogs(root: string, nameValue: unknown, lines = 50): Promise<{ name: ServerName; path: string; lines: string[] }> {
  const name = assertServerName(nameValue);
  let content: string;
  try {
    content = await readFile(logPath(root, name), "utf8");
  } catch {
    throw error.notFound(`No log for the ${name} server yet (.specsfy/run/logs/${name}.log).`);
  }
  const all = content.replace(/\n$/u, "").split("\n");
  return { name, path: `.specsfy/run/logs/${name}.log`, lines: all.slice(Math.max(0, all.length - Math.max(1, lines))) };
}

/**
 * Servers `serve` starts besides the panel: mockup and Storybook, when they are active (`mockup/routes.json`, `.storybook/`) or `servers.json` gives a command.
 * Spec 0035: in the `backend` and `delivered` phases of the `mockup-first` flow the application joins them, unless `servers.app.url` says it is served elsewhere.
 */
export async function autoStartNames(root: string): Promise<ServerName[]> {
  const file = (await readServersFile(root)).data;
  const names: ServerName[] = (["mockup", "storybook"] as const).filter((name) => Boolean(preference(file, name).command ?? defaultCommand(root, name)));
  const app = preference(file, "app");
  if (!(typeof app.url === "string" && app.url.trim()) && (app.command ?? defaultCommand(root, "app"))) {
    const project = await readProjectFile(root).catch(() => null);
    if (project?.data.flow === "mockup-first" && (project.data.phase === "backend" || project.data.phase === "delivered")) names.push("app");
  }
  return names;
}

/**
 * Synchronous cleanup for the `exit` event of `serve`: sends SIGTERM to the
 * process group of each `names` server still managed and alive, and marks
 * them and the panel `stopped` in `.specsfy/run/servers.json`, keeping
 * unknown keys. Only synchronous calls are allowed while the process exits.
 */
export function shutdownSync(root: string, names: readonly ServerName[]): void {
  const path = runFilePath(root);
  let data: RunFile;
  try {
    data = JSON.parse(readFileSync(path, "utf8")) as RunFile;
  } catch {
    return;
  }
  for (const name of names) {
    const entry = data.servers?.[name];
    if (entry?.managed && entry.pid && entry.pid !== process.pid && isAlive(entry.pid)) signal(entry.pid, "SIGTERM");
  }
  for (const name of ["panel", ...names] as ServerName[]) {
    const entry = data.servers?.[name];
    if (!entry || (name === "panel" && entry.pid !== process.pid)) continue;
    Object.assign(entry, { state: "stopped", pid: null, port: null, managed: false, message: null });
  }
  try {
    writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
  } catch {
    // Read-only project: the next status check sees the dead PID.
  }
}
