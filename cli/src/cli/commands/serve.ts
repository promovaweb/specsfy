/**
 * Local server and project servers (spec 0030).
 *
 * `serve` runs the panel, the `/api/v1` API and the events in the
 * foreground (`src/server/index.ts`); `serve status` and `serve stop` read
 * and stop what Specsfy opened. The `servers` group manages each server by
 * name: `list`, `start`, `stop`, `restart` and `logs`. The native
 * definitions of `list`, `start` and `stop` are shared with the MCP tools
 * `servers_status`, `servers_start` and `servers_stop`.
 */
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { error } from "../../app/errors.ts";
import { resolveProject } from "../../core/project.ts";
import { SERVER_NAMES, type ServerStatus } from "../../server/contract.ts";
import { assertServerName, serverLogs, serversStatus, startServer, stopAll, stopServer } from "../../server/processes.ts";
import { runServe } from "../../server/index.ts";
import { projectOption, toCommand, type NativeProjectCommandDef } from "../../engine/script-command.ts";
import type { Command } from "../registry.ts";

const bin = manifest.bin;

function line(server: ServerStatus): string {
  const port = server.port ? String(server.port) : "-";
  const pid = server.pid ? String(server.pid) : "-";
  return `${server.name.padEnd(10)} ${server.state.padEnd(9)} port ${port.padEnd(6)} pid ${pid.padEnd(8)} ${server.urls[0] ?? ""}${server.message ? `  ${server.message}` : ""}`;
}

function parsePort(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw error.usage(`Invalid port: ${String(value)}. Use a number from 1 to 65535.`);
  return port;
}

/** `servers list` / `serve status` / tool `servers_status`. */
export const serversListDef: NativeProjectCommandDef = {
  name: "list",
  tool: "servers_status",
  description: "List the project servers (panel, mockup, storybook, app) with port, PID, state and addresses.",
  longDescription: "States: running and starting (opened by Specsfy), stopped, error, external (the port is used by a process Specsfy did not open, or app.url points elsewhere).",
  effect: "read",
  exitCodes: [],
  params: [],
  examples: [`${bin} servers list`, `${bin} serve status --json`],
  async execute(project) {
    const data = await serversStatus(project);
    return { data: { ...data }, text: () => [`host ${data.host}`, ...data.servers.map(line)].join("\n") };
  },
};

/** `servers start` / tool `servers_start`. */
export const serversStartDef: NativeProjectCommandDef = {
  name: "start",
  tool: "servers_start",
  description: "Start a project server in the background on its preferred port or the next free one.",
  longDescription:
    "The command comes from servers.<name>.command in .specsfy/servers.json ({port} and {host} are replaced; PORT and HOST are set). " +
    "The app defaults to php artisan serve when the project has artisan; the panel runs this binary with serve --only panel. " +
    "Output goes to .specsfy/run/logs/<name>.log. Exits with code 11 when no port is free, the server has no command or it dies before opening the port.",
  effect: "execute",
  exitCodes: [ExitCode.SERVER_UNAVAILABLE],
  params: [
    { name: "name", kind: "positional", required: true, values: SERVER_NAMES, description: "Server: panel, mockup, storybook or app." },
    { name: "port", kind: "option", placeholder: "port", description: "Port to try first instead of the preferred one." },
  ],
  examples: [`${bin} servers start storybook`, `${bin} servers start app --port 8080 --json`],
  async execute(project, values) {
    const status = await startServer(project, values.name, { port: parsePort(values.port) });
    return { data: { ...status }, warning: status.message ?? undefined, text: line(status) };
  },
};

/** `servers stop` / `serve stop` / tool `servers_stop`. */
export const serversStopDef: NativeProjectCommandDef = {
  name: "stop",
  tool: "servers_stop",
  description: "Stop a server Specsfy opened, or every one when no name is given. Never stops a process Specsfy did not open.",
  effect: "execute",
  exitCodes: [],
  params: [{ name: "name", kind: "positional", values: SERVER_NAMES, description: "Server to stop; omit to stop every server Specsfy opened." }],
  examples: [`${bin} serve stop`, `${bin} servers stop mockup --json`],
  async execute(project, values) {
    const servers = values.name ? [await stopServer(project, values.name)] : await stopAll(project);
    return {
      data: { count: servers.filter((server) => server.stopped).length, servers },
      text: () => servers.map((server) => `${server.name.padEnd(10)} ${server.stopped ? "stopped" : server.message ?? server.state}`).join("\n"),
    };
  },
};

/** `servers restart`. */
export const serversRestartDef: NativeProjectCommandDef = {
  name: "restart",
  tool: "servers_restart",
  description: "Stop and start a server Specsfy manages.",
  effect: "execute",
  exitCodes: [ExitCode.SERVER_UNAVAILABLE],
  params: [{ name: "name", kind: "positional", required: true, values: SERVER_NAMES, description: "Server: panel, mockup, storybook or app." }],
  examples: [`${bin} servers restart storybook`],
  async execute(project, values) {
    const name = assertServerName(values.name);
    await stopServer(project, name);
    const status = await startServer(project, name);
    return { data: { ...status }, text: line(status) };
  },
};

/** `servers logs`. */
export const serversLogsDef: NativeProjectCommandDef = {
  name: "logs",
  tool: "servers_logs",
  description: "Print the last lines of the log of a server Specsfy started (.specsfy/run/logs/<name>.log).",
  effect: "read",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "name", kind: "positional", required: true, values: SERVER_NAMES, description: "Server: panel, mockup, storybook or app." },
    { name: "lines", kind: "option", placeholder: "n", description: "Number of lines (default 50)." },
  ],
  examples: [`${bin} servers logs storybook --lines 100`],
  async execute(project, values) {
    const lines = values.lines === undefined ? 50 : Number(values.lines);
    if (!Number.isInteger(lines) || lines < 1) throw error.usage(`--lines must be a positive integer; got "${String(values.lines)}".`);
    const data = await serverLogs(project, values.name, lines);
    return { data: { ...data }, text: data.lines.join("\n") };
  },
};

/** Definitions exposed as MCP tools (spec 0030 surface). */
export const serveToolDefs: readonly NativeProjectCommandDef[] = [serversListDef, serversStartDef, serversStopDef];

/** `servers` subcommands. */
export const serversCommands: Command[] = [serversListDef, serversStartDef, serversStopDef, serversRestartDef, serversLogsDef].map(toCommand);

/** `serve`: foreground panel, API and events, with `status` and `stop`. */
export const serveCommand: Command = {
  name: "serve",
  description: "Run the local panel, the /api/v1 API and live events of the project on 0.0.0.0, without authentication.",
  longDescription:
    "Listens on port 4310 or the next free one (servers.panel.port in .specsfy/servers.json) and prints the localhost, LAN and tailnet addresses. " +
    "There is no authentication: use it on your own machine, local network or tailnet only. " +
    "Without --only panel it also starts the mockup and Storybook when servers.json gives them a command. " +
    "The runtime state goes to .specsfy/run/servers.json, added to .gitignore. Ctrl+C stops the panel and the servers it opened.",
  options: [
    { name: "--host", argument: { name: "host" }, description: "Address to listen on. Default: setting serve.host, servers.json host, then 0.0.0.0." },
    { name: "--port", argument: { name: "port" }, description: "Port to try first instead of servers.panel.port." },
    { name: "--only", argument: { name: "what", values: ["panel", "all"] }, description: "panel starts only the panel; all (default) also starts the mockup and Storybook." },
    { name: "--open", description: "Open the panel in the browser. Default: setting serve.openBrowser." },
    { name: "--no-open", description: "Do not open the browser, even with serve.openBrowser true." },
    projectOption,
  ],
  subcommands: [
    toCommand({ ...serversListDef, name: "status", examples: [`${bin} serve status`, `${bin} serve status --json`] }),
    toCommand({ ...serversStopDef, examples: [`${bin} serve stop`, `${bin} serve stop storybook`] }),
  ],
  exitCodes: [ExitCode.SERVER_UNAVAILABLE],
  examples: [`${bin} serve`, `${bin} serve --only panel --port 4400`, `${bin} serve status`, `${bin} serve stop`],
  run: async (ctx) => {
    const only = ctx.options.only === undefined ? "all" : String(ctx.options.only);
    if (only !== "panel" && only !== "all") throw error.usage(`Invalid value for --only: "${only}". Accepted: panel, all.`);
    const open = ctx.options["no-open"] === true ? false : ctx.options.open === true ? true : undefined;
    await runServe(resolveProject(ctx.options.project), {
      host: typeof ctx.options.host === "string" ? ctx.options.host : undefined,
      port: parsePort(ctx.options.port),
      only,
      open,
      stdout: ctx.stdout,
      stderr: ctx.stderr,
      json: ctx.json,
    });
    return { data: null, text: "" };
  },
};
