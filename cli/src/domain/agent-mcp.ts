/**
 * MCP configuration of the Specsfy server for the four agents (spec 0026,
 * "Compatibilidade com os agentes").
 *
 * `install` and `update` register `specsfy mcp` in the project, in the
 * format each agent reads:
 *
 * | Agent | File | Entry |
 * | --- | --- | --- |
 * | Claude Code | `.mcp.json` | `mcpServers.specsfy` |
 * | Codex | `.codex/config.toml` | `[mcp_servers.specsfy]` |
 * | OpenCode | `opencode.json` | `mcp.specsfy` |
 * | Antigravity CLI (`agy`) | `.agents/plugins/specsfy/mcp_config.json` (+ `plugin.json`) | `mcpServers.specsfy` |
 *
 * Only the `specsfy` entry is written: every other server, key and table the
 * person had stays as it was. A file that cannot be parsed is left
 * untouched (listed in `skipped`), never overwritten. The command is a bare
 * name found on the PATH of each agent, so the files can be committed:
 * the project key `mcp.command` when set, else the command already in the
 * file (a name the person adjusted stays), else the name the binary was
 * called with (`specsfy2` for a copy installed under that name).
 */
import { mkdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import { writeTextAtomic } from "./filesystem.ts";
import { manifest } from "../app/manifest.ts";
import { settingFor } from "../config/project-settings.ts";

/** Name of the server entry in every agent file. */
export const SPECSFY_MCP_SERVER = "specsfy";
/** Command and arguments that start the Specsfy MCP server. */
export const SPECSFY_MCP_COMMAND = { command: "specsfy", args: ["mcp"] } as const;

/**
 * Name the binary was called with: the launcher name, the compiled
 * executable name (`specsfy2`) or, from the sources and the npm wrapper,
 * the manifest name.
 */
export function invokedCommandName(): string {
  const launcher = process.env.SPECSFY_LAUNCHER?.trim();
  if (launcher) return basename(launcher).replace(/\.(c?js|exe)$/iu, "") || manifest.bin;
  if (process.env.SPECSFY_NPM_WRAPPER) return manifest.bin;
  if (process.argv[1] && /\.(ts|js|mjs)$/u.test(process.argv[1])) return manifest.bin;
  const name = basename(process.execPath).replace(/\.exe$/iu, "");
  return !name || name === "bun" || name === "node" ? manifest.bin : name;
}

/** Command of the project key `mcp.command` (project file, then user file), or `null`. */
export function configuredMcpCommand(project: string): string | null {
  const value = settingFor("mcp.command", project);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/**
 * Command the MCP entry of a project uses when nothing is written yet:
 * `mcp.command`, else the command already in `.mcp.json`, else the name the
 * binary was called with. `doctor` and the `agy` advice use it too.
 */
export async function mcpCommandFor(project: string): Promise<string> {
  const configured = configuredMcpCommand(project);
  if (configured) return configured;
  for (const file of AGENT_MCP_FILES.filter((item) => !item.path.endsWith("plugin.json") && !item.path.endsWith(".toml"))) {
    const existing = existingCommand(file, await readOptional(join(project, file.path)).catch(() => null));
    if (existing) return existing;
  }
  return invokedCommandName();
}

/** Command of the `specsfy` entry already in an agent file, or `null`. */
export function existingCommand(file: AgentMcpFile, text: string | null): string | null {
  if (text === null) return null;
  if (file.path.endsWith("config.toml")) {
    let inside = false;
    for (const line of text.split(/\r?\n/u)) {
      const header = /^\s*\[\s*([^\]]+?)\s*\]\s*(?:#.*)?$/u.exec(line)?.[1]?.replace(/["']/gu, "");
      if (header !== undefined) inside = header === CODEX_TABLE;
      else if (inside) {
        const match = /^\s*command\s*=\s*["']([^"']+)["']/u.exec(line);
        if (match) return match[1]!.trim() || null;
      }
    }
    return null;
  }
  if (file.path.endsWith("plugin.json")) return null;
  const data = parseObject(text);
  if (!data) return null;
  const servers = data[file.path === "opencode.json" ? "mcp" : "mcpServers"];
  if (!servers || typeof servers !== "object" || Array.isArray(servers)) return null;
  const entry = (servers as Record<string, unknown>)[SPECSFY_MCP_SERVER] as { command?: unknown } | undefined;
  const command = Array.isArray(entry?.command) ? entry.command[0] : entry?.command;
  return typeof command === "string" && command.trim() ? command.trim() : null;
}

/** One agent configuration file. */
export interface AgentMcpFile {
  agent: "claude-code" | "codex" | "opencode" | "antigravity-cli";
  /** Path relative to the project root. */
  path: string;
}

/** The agent files `install` and `update` keep, in a fixed order. */
export const AGENT_MCP_FILES: readonly AgentMcpFile[] = [
  { agent: "claude-code", path: ".mcp.json" },
  { agent: "codex", path: ".codex/config.toml" },
  { agent: "opencode", path: "opencode.json" },
  { agent: "antigravity-cli", path: ".agents/plugins/specsfy/mcp_config.json" },
  { agent: "antigravity-cli", path: ".agents/plugins/specsfy/plugin.json" },
];

/** Result of planning or writing the agent files. */
export interface AgentMcpResult {
  /** Absolute paths that changed (or would change, when planning). */
  changed: string[];
  /** Files left untouched because they could not be parsed. */
  skipped: Array<{ path: string; reason: string }>;
}

async function readOptional(path: string): Promise<string | null> {
  try {
    return await readFile(path, "utf8");
  } catch (e) {
    if ((e as { code?: string }).code === "ENOENT") return null;
    throw e;
  }
}

function parseObject(text: string | null): Record<string, unknown> | null {
  if (text === null || !text.trim()) return {};
  try {
    const value = JSON.parse(text) as unknown;
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

function child(parent: Record<string, unknown>, key: string): Record<string, unknown> {
  const value = parent[key];
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  const fresh: Record<string, unknown> = {};
  parent[key] = fresh;
  return fresh;
}

/** `.mcp.json` (Claude Code) and the `agy` plugin share the `mcpServers` shape. */
function mcpServersJson(text: string | null, command: string): string | null {
  const data = parseObject(text);
  if (!data) return null;
  const servers = child(data, "mcpServers");
  const previous = servers[SPECSFY_MCP_SERVER];
  const extra = previous && typeof previous === "object" && !Array.isArray(previous) ? previous as Record<string, unknown> : {};
  servers[SPECSFY_MCP_SERVER] = { ...extra, command, args: [...SPECSFY_MCP_COMMAND.args] };
  return `${JSON.stringify(data, null, 2)}\n`;
}

/** `opencode.json`: `mcp.specsfy` as a local server. */
function opencodeJson(text: string | null, command: string): string | null {
  const data = parseObject(text);
  if (!data) return null;
  if (text === null || !text.trim()) data.$schema = "https://opencode.ai/config.json";
  const servers = child(data, "mcp");
  const previous = servers[SPECSFY_MCP_SERVER];
  const extra = previous && typeof previous === "object" && !Array.isArray(previous) ? previous as Record<string, unknown> : {};
  servers[SPECSFY_MCP_SERVER] = { ...extra, type: "local", command: [command, ...SPECSFY_MCP_COMMAND.args], enabled: extra.enabled ?? true };
  return `${JSON.stringify(data, null, 2)}\n`;
}

/** `plugin.json` of the `agy` plugin: only `name` is required. */
function agyManifest(text: string | null): string | null {
  const data = parseObject(text);
  if (!data) return null;
  data.name = SPECSFY_MCP_SERVER;
  return `${JSON.stringify(data, null, 2)}\n`;
}

const CODEX_TABLE = `mcp_servers.${SPECSFY_MCP_SERVER}`;

/**
 * `.codex/config.toml`: replaces only the `[mcp_servers.specsfy]` table
 * (and its `[mcp_servers.specsfy.*]` sub-tables) or appends it at the end.
 */
export function codexToml(text: string | null, command: string = SPECSFY_MCP_COMMAND.command): string {
  const block = [`[${CODEX_TABLE}]`, `command = "${command}"`, `args = [${SPECSFY_MCP_COMMAND.args.map((arg) => `"${arg}"`).join(", ")}]`];
  const lines = (text ?? "").replace(/\r\n/gu, "\n").split("\n");
  if (lines.at(-1) === "") lines.pop();
  const header = (line: string) => /^\s*\[\[?\s*([^\]]+?)\s*\]\]?\s*(?:#.*)?$/u.exec(line)?.[1]?.replace(/["']/gu, "") ?? null;
  const ours = (name: string) => name === CODEX_TABLE || name.startsWith(`${CODEX_TABLE}.`);
  const kept: string[] = [];
  let skipping = false;
  let insertAt = -1;
  for (const line of lines) {
    const name = header(line);
    if (name !== null) {
      if (ours(name)) {
        if (insertAt < 0) insertAt = kept.length;
        skipping = true;
        continue;
      }
      skipping = false;
    }
    if (!skipping) kept.push(line);
  }
  if (insertAt < 0) {
    while (kept.length && !kept.at(-1)!.trim()) kept.pop();
    const out = kept.length ? [...kept, "", ...block] : block;
    return `${out.join("\n")}\n`;
  }
  const after = kept.slice(insertAt);
  const out = [...kept.slice(0, insertAt), ...block, ...(after.length && after[0]!.trim() ? [""] : []), ...after];
  return `${out.join("\n")}\n`;
}

function render(file: AgentMcpFile, text: string | null, command: string): string | null {
  if (file.path.endsWith("config.toml")) return codexToml(text, command);
  if (file.path === "opencode.json") return opencodeJson(text, command);
  if (file.path.endsWith("plugin.json")) return agyManifest(text);
  return mcpServersJson(text, command);
}

/**
 * Plans (`write = false`) or writes the Specsfy entry in the four agent
 * files. Returns the files that differ from the expected content. The
 * command of each file is `mcp.command` when set, else the one the file
 * already has, else the name the binary was called with.
 */
export async function syncAgentMcp(project: string, write = true): Promise<AgentMcpResult> {
  const result: AgentMcpResult = { changed: [], skipped: [] };
  const configured = configuredMcpCommand(project);
  const fallback = await mcpCommandFor(project);
  for (const file of AGENT_MCP_FILES) {
    const path = join(project, file.path);
    const current = await readOptional(path);
    const command = configured ?? existingCommand(file, current) ?? fallback;
    const next = render(file, current, command);
    if (next === null) {
      result.skipped.push({ path, reason: `${file.path} is not a JSON object; the specsfy entry was not written` });
      continue;
    }
    if (next === current) continue;
    result.changed.push(path);
    if (write) {
      await mkdir(dirname(path), { recursive: true });
      await writeTextAtomic(path, next);
    }
  }
  return result;
}

/** Absolute paths of every agent file, for rollback snapshots. */
export function agentMcpPaths(project: string): string[] {
  return AGENT_MCP_FILES.map((file) => join(project, file.path));
}

/**
 * Variable that points to the global MCP file of the Antigravity CLI. Tests
 * set it to a temporary file; without it the path is
 * `~/.gemini/config/mcp_config.json`.
 */
export const AGY_MCP_CONFIG_VARIABLE = "SPECSFY_AGY_MCP_CONFIG";

/** Global MCP file the current `agy` reads (only read here, never written). */
export function agyGlobalMcpConfigPath(): string {
  const override = process.env[AGY_MCP_CONFIG_VARIABLE]?.trim();
  if (override) return override;
  return join(homedir(), ".gemini", "config", "mcp_config.json");
}

/** Advice about the `agy` MCP entry, shown by `install`, `update` and `doctor --project`. */
export interface AgyMcpNotice {
  /** Plugin folder of the project, relative to the project root. */
  project_plugin: string;
  /** Global file of the user that the current `agy` reads. */
  global_config: string;
  /**
   * `configured`: the global file already has an equal `specsfy` entry;
   * `missing`: no entry; `collision`: another `specsfy` server is there and
   * the snippet uses a different name.
   */
  status: "configured" | "missing" | "collision";
  /** Server name to use in the global file. */
  server: string;
  /** JSON ready to merge into `mcpServers` of the global file. */
  snippet: string;
  /** One paragraph for people, in English like every message of the binary. */
  message: string;
}

/**
 * Builds the `agy` advice for a project (spec 0026, v2 closing batch). The
 * Antigravity CLI 1.5.25 does not discover project plugins and reads only
 * the global file, so the person may need to paste the entry there. This
 * function only reads that file to detect a `specsfy` server already in
 * use; it never writes it.
 */
export async function agyMcpNotice(project: string): Promise<AgyMcpNotice> {
  const global = agyGlobalMcpConfigPath();
  const plugin = ".agents/plugins/specsfy/";
  let existing: unknown;
  try {
    const data = parseObject(await readOptional(global));
    const servers = data?.mcpServers;
    if (servers && typeof servers === "object" && !Array.isArray(servers)) existing = (servers as Record<string, unknown>)[SPECSFY_MCP_SERVER];
  } catch {
    existing = undefined;
  }
  const command = await mcpCommandFor(project);
  const same = (value: unknown) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const entry = value as { command?: unknown; args?: unknown };
    return entry.command === command && JSON.stringify(entry.args) === JSON.stringify(SPECSFY_MCP_COMMAND.args);
  };
  const status: AgyMcpNotice["status"] = existing === undefined ? "missing" : same(existing) ? "configured" : "collision";
  const slug = basename(project).toLowerCase().replace(/[^a-z0-9]+/gu, "-").replace(/^-+|-+$/gu, "") || "project";
  const server = status === "collision" ? `${SPECSFY_MCP_SERVER}-${slug}` : SPECSFY_MCP_SERVER;
  const snippet = JSON.stringify({ mcpServers: { [server]: { command, args: [...SPECSFY_MCP_COMMAND.args] } } }, null, 2);
  const base = `The Specsfy MCP for agy is in the project plugin ${plugin}; the current agy may only read the global file ${global}.`;
  const message = status === "configured"
    ? `${base} It already has the "${SPECSFY_MCP_SERVER}" server.`
    : status === "collision"
      ? `${base} It already has another "${SPECSFY_MCP_SERVER}" server, so use a different name: add "${server}" under mcpServers:\n${snippet}`
      : `${base} If agy does not list the specsfy tools, add this entry under mcpServers (rename it if you already have a "${SPECSFY_MCP_SERVER}" server):\n${snippet}`;
  return { project_plugin: plugin, global_config: global, status, server, snippet, message };
}
