/**
 * Project settings: `.specsfy/settings.json` of a consumer project.
 *
 * Same keys and dot notation as the user `settings.json`. A key written in
 * the project wins over the user file for commands that run on that
 * project (`time.timezone`, `mcp.command`, `serve.allowedHosts`, ...).
 * `config set --project <dir>` writes here; the file is meant to be
 * committed with the project, so secrets never go in it.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { error } from "../app/errors.ts";
import { getPath, readSettings, type Settings } from "./settings.ts";

/** Path of the project settings file. */
export function projectSettingsPath(root: string): string {
  return join(root, ".specsfy", "settings.json");
}

/** Reads the project settings; a missing file yields an empty object. */
export function readProjectSettings(root: string): Settings {
  const path = projectSettingsPath(root);
  if (!existsSync(path)) return {};
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    throw error.config(`${path} does not contain valid JSON.`, { path });
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw error.config(`${path} must contain a JSON object.`, { path });
  return data as Settings;
}

/** Writes the project settings with two-space indentation. */
export function writeProjectSettings(root: string, settings: Settings): string {
  const path = projectSettingsPath(root);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(settings, null, 2)}\n`);
  return path;
}

/**
 * Effective value of a key for a project: the project file first, then the
 * user file (with its defaults). Without `root`, only the user file.
 * Unreadable project files are ignored here, so a broken file never stops a
 * read-only command; `config` reports it.
 */
export function settingFor(key: string, root?: string | null): unknown {
  if (root) {
    try {
      const value = getPath(readProjectSettings(root), key);
      if (value !== undefined && value !== "") return value;
    } catch {
      // fall back to the user file
    }
  }
  try {
    return getPath(readSettings(), key);
  } catch {
    return undefined;
  }
}

/** Splits a list setting (array or comma-separated text) into trimmed items. */
export function listSetting(value: unknown): string[] {
  const items = Array.isArray(value) ? value.map(String) : typeof value === "string" ? value.split(",") : [];
  return items.map((item) => item.trim()).filter(Boolean);
}
