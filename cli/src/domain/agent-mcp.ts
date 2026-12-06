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
 * untouched (listed in `skipped`), never overwritten. The command is the bare
 * `specsfy`, found on the PATH of each agent, so the files can be committed.
 */
import { mkdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { writeTextAtomic } from "./filesystem.ts";

/** Name of the server entry in every agent file. */
export const SPECSFY_MCP_SERVER = "specsfy";
/** Command and arguments that start the Specsfy MCP server. */
export const SPECSFY_MCP_COMMAND = { command: "specsfy", args: ["mcp"] } as const;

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
function mcpServersJson(text: string | null): string | null {
  const data = parseObject(text);
  if (!data) return null;
  const servers = child(data, "mcpServers");
  const previous = servers[SPECSFY_MCP_SERVER];
  const extra = previous && typeof previous === "object" && !Array.isArray(previous) ? previous as Record<string, unknown> : {};
  servers[SPECSFY_MCP_SERVER] = { ...extra, command: SPECSFY_MCP_COMMAND.command, args: [...SPECSFY_MCP_COMMAND.args] };
  return `${JSON.stringify(data, null, 2)}\n`;
}

/** `opencode.json`: `mcp.specsfy` as a local server. */
function opencodeJson(text: string | null): string | null {
  const data = parseObject(text);
  if (!data) return null;
  if (text === null || !text.trim()) data.$schema = "https://opencode.ai/config.json";
  const servers = child(data, "mcp");
  const previous = servers[SPECSFY_MCP_SERVER];
  const extra = previous && typeof previous === "object" && !Array.isArray(previous) ? previous as Record<string, unknown> : {};
  servers[SPECSFY_MCP_SERVER] = { ...extra, type: "local", command: [SPECSFY_MCP_COMMAND.command, ...SPECSFY_MCP_COMMAND.args], enabled: extra.enabled ?? true };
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
export function codexToml(text: string | null): string {
  const block = [`[${CODEX_TABLE}]`, `command = "${SPECSFY_MCP_COMMAND.command}"`, `args = [${SPECSFY_MCP_COMMAND.args.map((arg) => `"${arg}"`).join(", ")}]`];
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

function render(file: AgentMcpFile, text: string | null): string | null {
  if (file.path.endsWith("config.toml")) return codexToml(text);
  if (file.path === "opencode.json") return opencodeJson(text);
  if (file.path.endsWith("plugin.json")) return agyManifest(text);
  return mcpServersJson(text);
}

/**
 * Plans (`write = false`) or writes the Specsfy entry in the four agent
 * files. Returns the files that differ from the expected content.
 */
export async function syncAgentMcp(project: string, write = true): Promise<AgentMcpResult> {
  const result: AgentMcpResult = { changed: [], skipped: [] };
  for (const file of AGENT_MCP_FILES) {
    const path = join(project, file.path);
    const current = await readOptional(path);
    const next = render(file, current);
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
