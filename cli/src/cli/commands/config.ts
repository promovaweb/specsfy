/**
 * `config` command: reads and writes settings.json.
 *
 * Subcommands: `list`, `get`, `set`, `unset`, `path` and `schema`. Keys use
 * dot notation. Values are converted according to `SETTINGS_SCHEMA`.
 */
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { error } from "../../app/errors.ts";
import { paths, exists } from "../../config/paths.ts";
import {
  SETTINGS_SCHEMA,
  flatten,
  convertValue,
  definitionOf,
  setPath,
  writeSettings,
  readSettings,
  getPath,
  removePath,
} from "../../config/settings.ts";
import { projectSettingsPath, readProjectSettings, writeProjectSettings } from "../../config/project-settings.ts";
import { resolveProject } from "../../core/project.ts";
import { blocks, color, section, table } from "../format.ts";
import type { Command } from "../registry.ts";

const codes = [ExitCode.CONFIG, ExitCode.PERMISSION, ExitCode.NOT_FOUND] as const;

const projectScope = {
  name: "--project",
  argument: { name: "dir" },
  description: "Use the project settings (<dir>/.specsfy/settings.json), which win over the user file for commands run on that project.",
} as const;

/** Project root when `--project` was given, else `null` (user file). */
function scope(value: unknown): string | null {
  if (value === undefined || value === false) return null;
  return resolveProject(value === true ? undefined : String(value));
}

const list: Command = {
  name: "list",
  // `show` is the name the previous CLI used.
  aliases: ["ls", "show"],
  description: "List every key with its effective value (file merged with defaults).",
  exitCodes: codes,
  options: [projectScope],
  examples: [`${manifest.bin} config list`, `${manifest.bin} config list --json`, `${manifest.bin} config list --project .`],
  run: (ctx) => {
    const root = scope(ctx.options.project);
    if (root) {
      const file = projectSettingsPath(root);
      const pairs = flatten(readProjectSettings(root));
      return {
        data: { file, exists: exists(file), values: Object.fromEntries(pairs) },
        text: () => blocks(`${color.dim("File:")} ${file}${exists(file) ? "" : color.dim(" (not created yet)")}`, pairs.length ? table(pairs.map(([k, v]) => [k, JSON.stringify(v)])) : color.dim("No project key.")),
      };
    }
    const settings = readSettings();
    const pairs = flatten(settings);
    return {
      data: { file: paths.settings(), exists: exists(paths.settings()), values: Object.fromEntries(pairs) },
      text: () =>
        blocks(
          `${color.dim("File:")} ${paths.settings()}${exists(paths.settings()) ? "" : color.dim(" (not created yet; defaults)")}`,
          table(pairs.map(([k, v]) => [k, JSON.stringify(v)])),
        ),
    };
  },
};

const get: Command = {
  name: "get",
  description: "Show the value of a key.",
  arguments: [{ name: "key", description: "Key in dot notation, e.g. output.format.", required: true }],
  exitCodes: codes,
  options: [projectScope],
  examples: [`${manifest.bin} config get tui.initialTab`, `${manifest.bin} config get time.timezone --project .`],
  run: (ctx) => {
    const key = ctx.args[0] as string;
    const root = scope(ctx.options.project);
    const value = getPath(root ? readProjectSettings(root) : readSettings(), key);
    if (value === undefined) {
      throw error.config(`Key "${key}" does not exist. See "${manifest.bin} config schema".`, { key });
    }
    return { data: { key, value }, text: () => (typeof value === "string" ? value : JSON.stringify(value)) };
  },
};

const set: Command = {
  name: "set",
  description: "Write a value to settings.json, converting the type according to the schema.",
  arguments: [
    { name: "key", description: "Key in dot notation." },
    { name: "value", description: "Value as text. Booleans accept true/false, yes/no, 1/0, on/off." },
  ],
  options: [
    // Previous CLI: `config set --project <dir> --watch-interval <seconds>` wrote .specsfy/config.json.
    { name: "--watch-interval", argument: { name: "seconds" }, description: "Write watch_interval to the project's .specsfy/config.json (previous CLI form).", hidden: true },
    projectScope,
  ],
  exitCodes: codes,
  examples: [`${manifest.bin} config set output.format json`, `${manifest.bin} config set output.colors false`, `${manifest.bin} config set time.timezone America/Sao_Paulo --project .`],
  run: async (ctx) => {
    if (ctx.options["watch-interval"] !== undefined) {
      const { updateConfig } = await import("../../domain/config.ts");
      const { resolveProject } = await import("../../core/project.ts");
      const seconds = Number(ctx.options["watch-interval"]);
      if (!Number.isFinite(seconds)) throw error.usage("--watch-interval must be a number of seconds.");
      const data = await updateConfig(resolveProject(ctx.options.project), seconds);
      return { data, text: () => `${color.ok("✓")} watch_interval = ${data.watch_interval} (${data.project}/.specsfy/config.json)` };
    }
    if (ctx.args.length < 2) throw error.usage("Provide a key and a value: config set <key> <value>.");
    const [key, text] = ctx.args as [string, string];
    const value = convertValue(key, text);
    const root = scope(ctx.options.project);
    let file: string;
    if (root) {
      const settings = readProjectSettings(root);
      setPath(settings, key, value);
      file = writeProjectSettings(root, settings);
    } else {
      const settings = readSettings();
      setPath(settings, key, value);
      file = writeSettings(settings);
    }
    const unknownKey = definitionOf(key) === undefined;
    return {
      data: { key, value, file, unknownKey, scope: root ? "project" : "user" },
      text: () => `${color.ok("✓")} ${key} = ${JSON.stringify(value)}${root ? color.dim(` (project: ${file})`) : ""}${unknownKey ? color.dim(" (key outside the schema, stored as text)") : ""}`,
    };
  },
};

const unset: Command = {
  name: "unset",
  aliases: ["rm"],
  description: "Remove a key from the file. The key falls back to its default, if any.",
  arguments: [{ name: "key", description: "Key in dot notation.", required: true }],
  exitCodes: codes,
  options: [projectScope],
  examples: [`${manifest.bin} config unset telemetry.enabled`, `${manifest.bin} config unset time.timezone --project .`],
  run: (ctx) => {
    const key = ctx.args[0] as string;
    const root = scope(ctx.options.project);
    const settings = root ? readProjectSettings(root) : exists(paths.settings()) ? readSettings() : {};
    const removed = removePath(settings, key);
    if (removed) {
      if (root) writeProjectSettings(root, settings);
      else writeSettings(settings);
    }
    return {
      data: { key, removed },
      text: () => (removed ? `${color.ok("✓")} ${key} removed` : `${color.warn("•")} ${key} was not stored`),
    };
  },
};

const path: Command = {
  name: "path",
  description: "Print the data directory and file paths.",
  examples: [`${manifest.bin} config path`],
  run: () => {
    const d = { base: paths.base(), settings: paths.settings(), credentials: paths.credentials(), masterKey: paths.masterKey() };
    return {
      data: d,
      text: () =>
        table([
          ["Directory", d.base],
          ["settings.json", d.settings],
          ["credentials.json", d.credentials],
          ["master.key", d.masterKey],
        ]),
    };
  },
};

const schema: Command = {
  name: "schema",
  description: "List the known keys with type, default and description.",
  examples: [`${manifest.bin} config schema --json`],
  run: () => ({
    data: { keys: SETTINGS_SCHEMA.map((d) => ({ ...d })) },
    text: () =>
      blocks(
        section("Known keys"),
        table(
          SETTINGS_SCHEMA.map((d) => [
            d.key,
            `${d.description} ${color.dim(`[${d.type}${d.values ? `: ${d.values.join("|")}` : ""}; default ${JSON.stringify(d.default)}]`)}`,
          ]),
        ),
      ),
  }),
};

export const configCommand: Command = {
  name: "config",
  description: `Read and write preferences in ~/.${manifest.bin}/settings.json.`,
  longDescription:
    `Preferences are stored in plain text at ${paths.settings()}. Nested keys use dot\n` +
    `notation. Keys outside the schema are accepted as text to leave room for project\n` +
    `extensions. Secrets never go here: use "${manifest.bin} credentials".\n` +
    `With --project <dir>, list, get, set and unset use <dir>/.specsfy/settings.json:\n` +
    `a key there wins over the user file for commands run on that project.`,
  subcommands: [list, get, set, unset, path, schema],
  exitCodes: codes,
};
