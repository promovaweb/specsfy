/**
 * Reading and writing settings.json.
 *
 * The file keeps preferences in plain text. Nested keys use dot notation
 * (`output.format`). The schema below lists the keys the skeleton knows;
 * derived projects extend `SETTINGS_SCHEMA` and get validation, defaults and
 * automatic documentation in the `config` command help.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { paths, exists, ensureBaseDir } from "./paths.ts";
import { classifyFsError, error } from "../app/errors.ts";
import { ExitCode } from "../app/exit-codes.ts";

/** Type accepted by a settings key. */
export type SettingType = "string" | "number" | "boolean" | "enum";

/** Description of a known key. */
export interface SettingDefinition {
  key: string;
  type: SettingType;
  default: string | number | boolean;
  description: string;
  /** Accepted values when `type` is `enum`. */
  values?: readonly string[];
}

/** Schema of the keys the skeleton recognizes. */
export const SETTINGS_SCHEMA: readonly SettingDefinition[] = Object.freeze([
  {
    key: "output.format",
    type: "enum",
    default: "text",
    values: ["text", "json"],
    description: "Default CLI output format when --json is not given.",
  },
  {
    key: "output.colors",
    type: "boolean",
    default: true,
    description: "Use ANSI colors in text output. NO_COLOR=1 always disables them.",
  },
  {
    key: "tui.initialTab",
    type: "enum",
    default: "overview",
    values: ["overview", "specs", "backlog", "milestones", "context", "gates", "tests", "skills", "about", "time", "agents", "servers", "home"],
    description: "Tab opened when the TUI starts.",
  },
  {
    key: "tui.theme",
    type: "enum",
    default: "terminal",
    values: ["terminal", "night", "day"],
    description: "TUI palette. `terminal` (default) inherits the terminal theme colors; `night` and `day` are the fixed Specsfy brand palettes.",
  },
  {
    key: "tui.watchInterval",
    type: "number",
    default: 0.75,
    description: "Seconds between checks for changed spec files in the TUI and in progress --watch.",
  },
  {
    key: "catalog.repository",
    type: "string",
    default: "https://github.com/promovaweb/specsfy",
    description: "Git repository the framework skills are installed from.",
  },
  {
    key: "skills.agents",
    type: "string",
    default: "claude-code,codex,antigravity-cli,opencode",
    description: "Comma-separated agent targets passed to npx skills add; universal is always added (claude-code, codex, antigravity-cli, opencode).",
  },
  {
    key: "update.check",
    type: "boolean",
    default: true,
    description: "Check once a day for a newer Specsfy release and mention it in the TUI and in doctor.",
  },
  {
    key: "gate.timeoutSeconds",
    type: "number",
    default: 300,
    description: "Time limit for each check run by verify.",
  },
  {
    key: "time.timezone",
    type: "string",
    default: "",
    description: "IANA timezone used to split the timesheet into days (spec 0028). Empty uses the timezone of the machine. A value in the project (config set --project) wins over the user one.",
  },
  {
    key: "time.maxEntryHours",
    type: "number",
    default: 8,
    description: "Upper limit, in hours after the start, of the end suggested by time gaps for an open entry.",
  },
  {
    key: "time.autoTrack",
    type: "boolean",
    default: true,
    description: "tasks status opens a time entry on in_progress and closes it on done or error, unless --no-time is given.",
  },
  {
    key: "comments.author",
    type: "string",
    default: "",
    description: "Author name of comments made by a person (spec 0039). Empty uses the system user; agents sign with their own name.",
  },
  {
    key: "release.versionFile",
    type: "string",
    default: "",
    description: "Version file written by release cut (spec 0040), relative to the project. Empty detects composer.json, package.json, Cargo.toml or VERSION; versionFile in .specsfy/changelog.json wins.",
  },
  {
    key: "release.tagPrefix",
    type: "string",
    default: "v",
    description: "Prefix of the local Git tag created by release cut --tag (spec 0040).",
  },
  {
    key: "serve.host",
    type: "string",
    default: "",
    description: "Address specsfy serve listens on (spec 0030). Empty uses servers.json host, then 0.0.0.0 (local network and tailnet, no authentication).",
  },
  {
    key: "serve.allowedHosts",
    type: "string",
    default: "",
    description: "Comma-separated extra host names the mockup and Storybook dev servers accept (Vite allowedHosts), e.g. .ts.net. The machine host name is always accepted; a host of 0.0.0.0 accepts every name.",
  },
  {
    key: "mcp.command",
    type: "string",
    default: "",
    description: "Command written in the Specsfy MCP entry of the four agents. Empty keeps the command already in each file, else the name the binary was called with (e.g. specsfy2).",
  },
  {
    key: "serve.openBrowser",
    type: "boolean",
    default: false,
    description: "specsfy serve opens the panel in the browser after starting.",
  },
  {
    key: "telemetry.enabled",
    type: "boolean",
    default: false,
    description: "Reserved for derived projects. The skeleton sends nothing.",
  },
]);

export type Settings = Record<string, unknown>;

/** Returns an object with every default value, already nested. */
export function defaultSettings(): Settings {
  const result: Settings = {};
  for (const def of SETTINGS_SCHEMA) setPath(result, def.key, def.default);
  return result;
}

/** Reads settings.json. A missing file yields the defaults. */
export function readSettings(): Settings {
  const path = paths.settings();
  if (!exists(path)) return defaultSettings();
  let raw: string;
  try {
    raw = readFileSync(path, "utf8");
  } catch (e) {
    throw classifyFsError(e, ExitCode.CONFIG, `Failed to read ${path}`);
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw error.config(`${path} does not contain valid JSON.`, { path });
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw error.config(`${path} must contain a JSON object.`, { path });
  }
  return merge(defaultSettings(), data as Settings);
}

/** Writes settings.json with two-space indentation. */
export function writeSettings(settings: Settings): string {
  ensureBaseDir();
  const path = paths.settings();
  try {
    writeFileSync(path, `${JSON.stringify(settings, null, 2)}\n`, { mode: 0o600 });
  } catch (e) {
    throw classifyFsError(e, ExitCode.CONFIG, `Failed to write ${path}`);
  }
  return path;
}

/** Reads a value by dot path. Returns `undefined` when absent. */
export function getPath(object: Settings, key: string): unknown {
  return key.split(".").reduce<unknown>((current, part) => {
    if (current && typeof current === "object") return (current as Record<string, unknown>)[part];
    return undefined;
  }, object);
}

/** Sets a value by dot path, creating intermediate levels. */
export function setPath(object: Settings, key: string, value: unknown): void {
  const parts = key.split(".");
  let current: Record<string, unknown> = object;
  for (const part of parts.slice(0, -1)) {
    if (!current[part] || typeof current[part] !== "object") current[part] = {};
    current = current[part] as Record<string, unknown>;
  }
  current[parts[parts.length - 1] as string] = value;
}

/** Removes a value by dot path. Returns `true` when something was removed. */
export function removePath(object: Settings, key: string): boolean {
  const parts = key.split(".");
  let current: Record<string, unknown> = object;
  for (const part of parts.slice(0, -1)) {
    const next = current[part];
    if (!next || typeof next !== "object") return false;
    current = next as Record<string, unknown>;
  }
  const last = parts[parts.length - 1] as string;
  if (!(last in current)) return false;
  delete current[last];
  return true;
}

/** Finds the schema definition of a key. */
export function definitionOf(key: string): SettingDefinition | undefined {
  return SETTINGS_SCHEMA.find((def) => def.key === key);
}

/**
 * Converts the text typed in the terminal to the type declared in the
 * schema. Keys outside the schema are accepted as strings, leaving room for
 * derived-project extensions; `--help` marks them as free keys.
 */
export function convertValue(key: string, text: string): unknown {
  const def = definitionOf(key);
  if (!def) return text;
  switch (def.type) {
    case "boolean": {
      const lower = text.toLowerCase();
      if (["true", "1", "yes", "on"].includes(lower)) return true;
      if (["false", "0", "no", "off"].includes(lower)) return false;
      throw error.config(`"${key}" expects true or false; got "${text}".`, { key, value: text });
    }
    case "number": {
      const number = Number(text);
      if (!Number.isFinite(number)) {
        throw error.config(`"${key}" expects a number; got "${text}".`, { key, value: text });
      }
      return number;
    }
    case "enum": {
      if (!def.values?.includes(text)) {
        throw error.config(`"${key}" accepts only: ${def.values?.join(", ")}; got "${text}".`, {
          key,
          value: text,
          accepted: def.values,
        });
      }
      return text;
    }
    default:
      return text;
  }
}

/** Flattens a nested object into `dot.key = value` pairs. */
export function flatten(object: Settings, prefix = ""): Array<[string, unknown]> {
  const pairs: Array<[string, unknown]> = [];
  for (const [k, v] of Object.entries(object)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) pairs.push(...flatten(v as Settings, key));
    else pairs.push([key, v]);
  }
  return pairs.sort((a, b) => a[0].localeCompare(b[0]));
}

function merge(base: Settings, extra: Settings): Settings {
  const out: Settings = { ...base };
  for (const [k, v] of Object.entries(extra)) {
    const current = out[k];
    if (v && typeof v === "object" && !Array.isArray(v) && current && typeof current === "object") {
      out[k] = merge(current as Settings, v as Settings);
    } else {
      out[k] = v;
    }
  }
  return out;
}
