/**
 * Declarative bridge between the framework scripts and the three modes.
 *
 * A `ScriptCommandDef` says which embedded script runs, which parameters it
 * takes and how the project root reaches it. From one definition the module
 * builds the CLI `Command` (`toCommand`) and the MCP tool
 * (`registerScriptTools`), so commands and tools never drift apart.
 *
 * Parameters of kind `spec` accept the identifiers of `resolveSpecPath`
 * (number, folder name, slug or path) and reach the script as the absolute
 * path of `spec.md`. Every command takes `--project <dir>`; the script runs
 * with that directory as its working directory.
 *
 * Exit mapping: 0 is SUCCESS; for a gate, any other code is GATE_FAILED;
 * code 2 from a script is USAGE; anything else is GENERIC_ERROR. The JSON
 * printed by the script, when present, is returned under `data.result`.
 */
import { z } from "zod";
import { ExitCode } from "../app/exit-codes.ts";
import type { Command, Context, OptionDefinition, ArgumentDefinition, Result } from "../cli/registry.ts";
import type { Registrar } from "../mcp/server.ts";
import { isInside, resolveProject, resolveSpecPath } from "../core/project.ts";
import { resolve } from "node:path";
import { error } from "../app/errors.ts";
import { runScript, type ScriptRun } from "./runner.ts";

/** How a parameter is passed to the script. */
export type ScriptParamKind = "spec" | "positional" | "flag" | "option" | "list";

/** One parameter of a script-backed command. */
export interface ScriptParam {
  /** CLI name: positional name, or long option without hyphens. */
  name: string;
  kind: ScriptParamKind;
  description: string;
  required?: boolean;
  /** Closed list of accepted values. */
  values?: readonly string[];
  /** Name of the flag the script reads, when different from `--<name>`. */
  scriptFlag?: string;
  /** For `list`: values are joined with commas; otherwise repeated after the flag. */
  join?: boolean;
  /** Placeholder shown in help for options. */
  placeholder?: string;
  /** The value is a file path that must stay inside the project; it reaches the script resolved. */
  projectPath?: boolean;
}

/** How the project root is handed to the script. */
export type ProjectMode =
  /** First positional argument. */
  | "positional"
  /** Positional argument right after the spec path. */
  | "after-spec"
  /** `--project <dir>`. */
  | "project-flag"
  /** `--root <dir>`. */
  | "root-flag"
  /** Only as the working directory. */
  | "cwd";

/** Description shared by both adapters of a project command. */
interface ProjectCommandDef {
  /** Subcommand name, e.g. `spec` in `gate spec`. */
  name: string;
  /** MCP tool name, in snake_case. */
  tool: string;
  description: string;
  longDescription?: string;
  params: readonly ScriptParam[];
  /**
   * `read` never changes files; `write` changes files in the project;
   * `execute` runs code of the project (its own scripts, `php artisan`), so
   * MCP clients must not auto-approve it as a read.
   */
  effect: "read" | "write" | "execute";
  examples?: readonly string[];
}

/** Definition of a command backed by an embedded script. */
export interface ScriptCommandDef extends ProjectCommandDef {
  /** Path inside the skills tree. */
  script: string;
  project: ProjectMode;
  /** The script accepts `--json`; the binary passes it to get structured data. */
  json?: boolean;
  /** A gate maps any failure to GATE_FAILED. */
  gate?: boolean;
  /** Exit codes besides 0, 1 and 2, replacing the default list. */
  exitCodes?: readonly ExitCode[];
  /**
   * Native policy checked after the script (v2 rules such as the mockup
   * phase or open comments). Its result goes to `data.policy`; `fail`
   * turns the exit code into GATE_FAILED and `messages` reach the text.
   */
  augment?: (project: string, values: Record<string, unknown>, data: ScriptCommandData) => Promise<PolicyResult | null>;
}

/** Result of a native policy added to a script command. */
export interface PolicyResult {
  /** Rule identifier, such as `mockup-phase`. */
  rule: string;
  fail: boolean;
  messages: string[];
  details?: Record<string, unknown>;
}

/** Definition of a native project command shared by CLI and MCP. */
export interface NativeProjectCommandDef extends ProjectCommandDef {
  exitCodes: readonly ExitCode[];
  execute(project: string, values: Record<string, unknown>): Promise<Result & {
    data: Record<string, unknown>;
    warning?: string;
  }>;
}

type CommandDef = ScriptCommandDef | NativeProjectCommandDef;

const PROJECT_OPTION: OptionDefinition = {
  name: "--project",
  argument: { name: "dir" },
  description: "Project root. Defaults to the nearest directory above the current one with specs/, .specsfy/ or skills-lock.json.",
};

/** Shared `--project` option for project commands. */
export const projectOption = PROJECT_OPTION;

/**
 * Resolves a file option against the project and refuses paths outside it,
 * so a tool call can never make a script read or write elsewhere.
 */
export function projectFile(project: string, value: string, name: string): string {
  const path = resolve(project, value);
  if (!isInside(project, path)) throw error.usage(`--${name} must point inside the project: ${value}`);
  return path;
}

/** Builds the argument vector of the script from resolved values. */
async function buildArgv(def: ScriptCommandDef, project: string, values: Record<string, unknown>): Promise<string[]> {
  const positional: string[] = [];
  const flags: string[] = [];
  let specPath: string | undefined;
  for (const param of def.params) {
    const value = values[param.name];
    if (value === undefined || value === false || value === "") continue;
    const flag = param.scriptFlag ?? `--${param.name}`;
    switch (param.kind) {
      case "spec":
        specPath = await resolveSpecPath(project, String(value));
        positional.push(specPath);
        break;
      case "positional":
        if (Array.isArray(value)) positional.push(...value.map(String));
        else positional.push(String(value));
        break;
      case "flag":
        if (value === true || value === "true") flags.push(flag);
        break;
      case "option":
        flags.push(flag, param.projectPath ? projectFile(project, String(value), param.name) : String(value));
        break;
      case "list": {
        const items = Array.isArray(value) ? value.map(String) : String(value).split(",").map((x) => x.trim()).filter(Boolean);
        if (!items.length) break;
        if (param.join) flags.push(flag, items.join(","));
        else flags.push(flag, ...items);
        break;
      }
    }
  }
  if (def.project === "positional") positional.unshift(project);
  if (def.project === "after-spec") {
    const index = specPath ? positional.indexOf(specPath) + 1 : 0;
    positional.splice(index, 0, project);
  }
  if (def.project === "project-flag") flags.push("--project", project);
  if (def.project === "root-flag") flags.push("--root", project);
  if (def.json) flags.push("--json");
  return [...positional, ...flags];
}

/** Maps the script exit code to the binary's exit code. */
function mapCode(def: ScriptCommandDef, run: ScriptRun): ExitCode {
  if (run.code === 0) return ExitCode.SUCCESS;
  if (def.gate) return ExitCode.GATE_FAILED;
  if (run.code === 2) return ExitCode.USAGE;
  return ExitCode.GENERIC_ERROR;
}

/** Public result shape of a script-backed command. */
export interface ScriptCommandData {
  project: string;
  script: string;
  exitCode: number;
  ok: boolean;
  result: unknown;
  stderr: string;
  /** Native v2 policies checked after the script, when any applies. */
  policy?: PolicyResult[];
}

/** Runs a definition with already collected values. Shared by CLI and MCP. */
export async function executeScriptCommand(def: ScriptCommandDef, values: Record<string, unknown>, projectOptionValue?: string | boolean): Promise<{ data: ScriptCommandData; run: ScriptRun; code: ExitCode }> {
  const project = resolveProject(projectOptionValue);
  const argv = await buildArgv(def, project, values);
  const run = await runScript(def.script, argv, { cwd: project });
  let code = mapCode(def, run);
  const data: ScriptCommandData = {
    project,
    script: def.script,
    exitCode: run.code,
    ok: run.code === 0,
    result: run.json ?? run.stdout.trim(),
    stderr: run.stderr.trim(),
  };
  const policy = def.augment ? await def.augment(project, values, data) : null;
  if (policy) {
    data.policy = [policy];
    if (policy.fail) {
      data.ok = false;
      code = ExitCode.GATE_FAILED;
    }
  }
  return { data, run, code };
}

/**
 * Human-readable output of a script-backed command. Scripts asked for JSON
 * print a document; the text mode shows a status line and that document
 * indented, so people never read a single compact JSON line.
 */
export function renderScriptText(def: ScriptCommandDef, run: ScriptRun, policy: readonly PolicyResult[] = []): string {
  const parts: string[] = [];
  const failed = policy.some((item) => item.fail);
  if (def.gate) parts.push(run.code === 0 && !failed ? "✓ passed" : run.code === 0 ? "✗ failed (policy)" : `✗ failed (script exit ${run.code})`);
  if (run.json !== undefined) parts.push(JSON.stringify(run.json, null, 2));
  else if (run.stdout.trim()) parts.push(run.stdout.trimEnd());
  if (run.stderr.trim()) parts.push(run.stderr.trimEnd());
  for (const item of policy) for (const message of item.messages) parts.push(`${item.fail ? "✗" : "!"} ${item.rule}: ${message}`);
  return parts.join("\n");
}

/** CLI `Command` for a definition. */
export function toCommand(def: CommandDef): Command {
  const args: ArgumentDefinition[] = [];
  const options: OptionDefinition[] = [];
  for (const param of def.params) {
    if (param.kind === "spec" || param.kind === "positional") {
      args.push({ name: param.name, description: param.description, required: param.required, values: param.values });
    } else if (param.kind === "flag") {
      options.push({ name: `--${param.name}`, description: param.description });
    } else {
      options.push({
        name: `--${param.name}`,
        description: param.description + (param.kind === "list" ? " Comma-separated list." : ""),
        argument: { name: param.placeholder ?? (param.kind === "list" ? "items" : "value"), values: param.values },
      });
    }
  }
  options.push(PROJECT_OPTION);
  return {
    name: def.name,
    description: def.description,
    longDescription: def.longDescription,
    arguments: args,
    options,
    examples: def.examples,
    exitCodes: "script" in def
      ? (def.exitCodes ?? (def.gate ? [ExitCode.GATE_FAILED, ExitCode.NOT_FOUND] : [ExitCode.NOT_FOUND]))
      : def.exitCodes,
    run: async (ctx: Context): Promise<Result> => {
      const values: Record<string, unknown> = {};
      let index = 0;
      for (const param of def.params) {
        if (param.kind === "spec" || param.kind === "positional") values[param.name] = ctx.args[index++];
        else values[param.name] = ctx.options[param.name];
      }
      const missing = def.params.find((param) => param.required && (values[param.name] === undefined || values[param.name] === ""));
      if (missing) {
        throw error.usage(`Missing required ${missing.kind === "spec" || missing.kind === "positional" ? "argument" : "option"}: ${missing.name}`);
      }
      if (!("script" in def)) {
        const result = await def.execute(resolveProject(ctx.options.project), values);
        if (!ctx.json && result.warning) ctx.stderr(result.warning);
        return result;
      }
      const { data, run, code } = await executeScriptCommand(def, values, ctx.options.project);
      const text = () => renderScriptText(def, run, data.policy);
      return { data, text, code };
    },
  };
}

/** Zod schema of the MCP input for a definition. */
function inputSchema(def: ProjectCommandDef): Record<string, z.ZodTypeAny> {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const param of def.params) {
    let schema: z.ZodTypeAny;
    if (param.kind === "flag") schema = z.boolean();
    else if (param.kind === "list") schema = z.array(z.string());
    else if (param.values?.length) schema = z.enum(param.values as [string, ...string[]]);
    else schema = z.string().min(1);
    schema = schema.describe(param.description);
    shape[param.name] = param.required ? schema : schema.optional();
  }
  shape.project = z.string().optional().describe(PROJECT_OPTION.description);
  return shape;
}

/** Registers one MCP tool per project command definition. */
export function registerCommandTools({ server, catalog }: Registrar, defs: readonly CommandDef[]): void {
  for (const def of defs) {
    catalog.tools.push({ name: def.tool, description: def.description });
    server.registerTool(
      def.tool,
      {
        title: def.description,
        description: "script" in def
          ? `${def.description} Runs ${def.script} from the embedded framework.${def.gate ? " A failed gate returns isError with the findings." : ""}`
          : [def.description, def.longDescription].filter(Boolean).join(" "),
        inputSchema: inputSchema(def),
        annotations: { readOnlyHint: def.effect === "read", destructiveHint: false, idempotentHint: def.effect === "read" },
      },
      async (input: Record<string, unknown>) => {
        const option = input.project as string | undefined;
        const { data, code } = "script" in def
          ? await executeScriptCommand(def, input, option)
          : await def.execute(resolveProject(option), input);
        return {
          content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
          structuredContent: data as unknown as Record<string, unknown>,
          isError: (code ?? ExitCode.SUCCESS) !== ExitCode.SUCCESS,
        };
      },
    );
  }
}

export { registerCommandTools as registerScriptTools };
