/**
 * Gate commands (spec 0004): `gate spec|tasks|interface|trace|acceptance|
 * evidence|findings|database` and the top-level `verify`.
 *
 * `gateDefinitions` lists the script definitions of every gate, in the
 * order the TUI shows them; `gateCommands` and the MCP tools are built from
 * it. Every gate maps a failing script to GATE_FAILED (10).
 *
 * `verify` runs `verify_repo.mjs`, the whole policy and the CI entry point.
 * That script spawns `node` on the scripts in `<project>/.agents/skills/`.
 * `runVerify` passes `SPECSFY_SKILLS_DIR` (the embedded skills tree) and a
 * `node` shim on the PATH: always when the project has no `.agents/skills/`
 * (so the shim can fall back to the embedded scripts), otherwise only when
 * Node.js is missing. The MCP tool `verify` calls the same function.
 *
 * `gateV2Commands` adds the native gates `gate mockup` (spec 0033) and
 * `gate storybook` (spec 0034); their MCP tools come from the same
 * definitions in `src/mcp/tools/mockup.ts`. In the `mockup-first` flow
 * `verify` also runs the Storybook rule (`data.policy`).
 *
 * Paths given to `--attestation` are resolved against the project root,
 * which is the working directory of every script. Specialist warnings are
 * added to the CLI response after the policy runs.
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { error } from "../../app/errors.ts";
import { getPath, readSettings } from "../../config/settings.ts";
import { resolveProject, resolveSpecPath } from "../../core/project.ts";
import { formatSpecialistSignals, type SpecialistSignal, analyzeSpecSpecialists, projectStackSpecialists, installedSpecSpecialists } from "../../domain/spec-specialists.ts";
import { verifyOneSpec } from "../../engine/verify-spec.ts";
import { runScript, skillsRuntimeDir, type ScriptRun } from "../../engine/runner.ts";
import { projectOption, toCommand, type ScriptCommandDef, type ScriptParam, projectFile } from "../../engine/script-command.ts";
import type { Command } from "../registry.ts";
import { loadSpecCatalog } from "./specialists.ts";
import { definitionCommentsPolicy, deliveryReviewPolicy, mockupPhasePolicy, storybookVerifyPolicy } from "../../domain/v2/policies.ts";
import type { PolicyResult } from "../../engine/script-command.ts";
import { gateMockupDef } from "./mockup.ts";
import { gateStorybookDef } from "./storybook.ts";

const bin = manifest.bin;

const specParam: ScriptParam = { name: "spec", kind: "spec", description: "Spec number, folder name, slug or path.", required: true };
const allowDraftParam: ScriptParam = { name: "allow-draft", kind: "flag", description: "Accept a spec in Draft and do not require the gate to be Passed." };
const attestationParam: ScriptParam = {
  name: "attestation",
  projectPath: true,
  kind: "option",
  placeholder: "file",
  description: "Attestation JSON written by verify --attestation, relative to the project root.",
};

/** Script definitions of the gates, in display order. */
export const gateDefinitions: ScriptCommandDef[] = [
  {
    name: "spec",
    tool: "gate_spec",
    description: "Validate the structure of a spec (Specsfy/2.0 contract).",
    longDescription: "Checks the header, the mandatory sections, US/FR/NFR/AC identifiers, the minimum of three BDD scenarios per item, unresolved markers and the interface contract. Without --allow-draft the Definition Gate must be Passed. Open or planned comments (spec 0039) fail in the mockup-first flow and are a warning in classic.",
    script: "specsfy-04-validate/scripts/validate_spec.mjs",
    project: "cwd",
    params: [specParam, allowDraftParam],
    json: true,
    effect: "read",
    gate: true,
    examples: [`${bin} gate spec 0001`, `${bin} gate spec recover-password --allow-draft --json`],
    augment: (project, values) => definitionCommentsPolicy(project, values),
  },
  {
    name: "tasks",
    tool: "gate_tasks",
    description: "Validate the tasks in section 14 of a spec.",
    longDescription: "Checks the task contract (Refs, Depends, tags, canonical checklist), TDD predecessors, coverage of every spec ID and migrations for schema changes. Without --allow-draft the Plan Gate must be Passed. With Evidence Contract 1 it also runs verify_evidence, adding --delivery by itself for specs in Reviewing or Complete. In the mockup phase of the mockup-first flow, open tasks that create migrations, models, controllers, server routes or queues fail.",
    script: "specsfy-05-tasks/scripts/validate_tasks.mjs",
    project: "cwd",
    params: [specParam, allowDraftParam],
    json: true,
    effect: "execute",
    gate: true,
    examples: [`${bin} gate tasks 0001`, `${bin} gate tasks 0001 --allow-draft --json`],
    augment: (project, values) => mockupPhasePolicy(project, values),
  },
  {
    name: "interface",
    tool: "gate_interface",
    description: "Validate the interface phase of the tasks of a spec with a human interface.",
    longDescription: "For specs with \"Interface para pessoas: Sim\", requires the interface phase in section 14, at least one task per screen, the selected React blocks and an INTERFACE.md update. Specs without a human interface pass. The script has no JSON output: data.result is its text and data.stderr lists the problems.",
    script: "specsfy-05-tasks/scripts/validate_interface_tasks.mjs",
    project: "cwd",
    params: [specParam],
    effect: "read",
    gate: true,
    examples: [`${bin} gate interface 0001`],
  },
  {
    name: "trace",
    tool: "gate_trace",
    description: "Check traceability between the spec IDs and the test markers.",
    longDescription: "Looks for SPECSFY: or @ID markers in the test files declared by [TEST] [TDD] tasks (or in the whole project, for legacy specs) and requires the minimum number of test cases per ID. --full-chain also requires a task and an evidence record per ID.",
    script: "specsfy-06-implement/scripts/check_traceability.mjs",
    project: "after-spec",
    params: [
      specParam,
      { name: "kinds", kind: "list", join: true, description: "ID kinds to require: US, FR, NFR, AC. Default: US,FR,NFR,AC.", placeholder: "kinds" },
      { name: "full-chain", kind: "flag", description: "Also require a task and an evidence record for each ID." },
      { name: "minimum-tests", kind: "option", placeholder: "n", description: "Minimum test cases per US, FR and NFR (AC needs 1). Default: 3." },
    ],
    json: true,
    effect: "read",
    gate: true,
    examples: [`${bin} gate trace 0001`, `${bin} gate trace 0001 --kinds US,AC --full-chain --json`],
  },
  {
    name: "acceptance",
    tool: "gate_acceptance",
    description: "Verify that every acceptance criterion (AC) of a spec has a passing result.",
    longDescription: "Reads the acceptance results recorded in the spec and, with --attestation, checks the AC coverage attested by verify.",
    script: "specsfy-06-implement/scripts/verify_acceptance.mjs",
    project: "after-spec",
    params: [specParam, attestationParam],
    json: true,
    effect: "read",
    gate: true,
    examples: [`${bin} gate acceptance 0001`, `${bin} gate acceptance 0001 --attestation .specsfy/attestation.json --json`],
  },
  {
    name: "evidence",
    tool: "gate_evidence",
    description: "Verify the material evidence of the tasks of a spec (Evidence Contract 1).",
    longDescription: "Checks the specsfy:evidence records of each task: files, commands and migrations. Specs without Evidence Contract pass in legacy mode. --delivery also refuses planned migrations still open; --attestation binds the check to a verify attestation of the current commit.",
    script: "specsfy-06-implement/scripts/verify_evidence.mjs",
    project: "after-spec",
    params: [
      specParam,
      { name: "delivery", kind: "flag", description: "Delivery mode: open [MIGRATION] tasks fail." },
      { name: "task", kind: "option", placeholder: "id", description: "Check only this task, e.g. T003." },
      attestationParam,
    ],
    json: true,
    effect: "execute",
    gate: true,
    examples: [`${bin} gate evidence 0001`, `${bin} gate evidence 0001 --delivery --json`, `${bin} gate evidence 0001 --task T003`],
    augment: (project, values) => deliveryReviewPolicy(project, values, values.delivery === true || values.delivery === "true"),
  },
  {
    name: "findings",
    tool: "gate_findings",
    description: "Validate the product, architecture and security findings recorded in a spec.",
    longDescription: "Checks the format of each FIND-PROD/ARCH/SEC entry, its references and its local evidence. An open P1 finding fails the gate.",
    script: "specsfy-04-validate/scripts/review_findings.mjs",
    project: "root-flag",
    params: [specParam],
    json: true,
    effect: "read",
    gate: true,
    examples: [`${bin} gate findings 0001`, `${bin} gate findings 0001 --json`],
  },
  {
    name: "database",
    tool: "gate_database",
    description: "Check Laravel Pest, Laravel for Go and Laravel for Rust DBs.",
    longDescription: "Pest requires a separate database in .env.testing. Go and Rust require their database refresh option when DATABASE_URL is set in the test environment or shell, migrations exist, or laravel-rust enables a database-* feature. Without a runner at the root, the gate checks Cargo workspace members and subdirectories up to two levels deep. With --command, the gate refuses commands or package scripts that drop structures or records. The script status \"ignored\" (exit 3) also fails the gate.",
    script: "specsfy-setup/scripts/check_database_safety.mjs",
    project: "project-flag",
    params: [{ name: "command", kind: "option", placeholder: "command", description: "Command line to check before running it, e.g. \"php artisan test\"." }],
    json: true,
    effect: "execute",
    gate: true,
    examples: [`${bin} gate database`, `${bin} gate database --command "php artisan migrate:fresh" --json`],
  },
];

/** `gate <name>` subcommands. */
export const gateCommands: Command[] = gateDefinitions.map(toCommand);

/** Native v2 gates (specs 0033 and 0034): `gate mockup` and `gate storybook`. */
export const gateV2Commands: Command[] = [gateMockupDef, gateStorybookDef].map(toCommand);

/** Script run by `verify`. */
export const VERIFY_SCRIPT = "specsfy-04-validate/scripts/verify_repo.mjs";

/** Accepted values of `--boundary`. */
export const VERIFY_BOUNDARIES = ["local", "git", "ci"] as const;

/** Options of `runVerify`, already parsed. */
export interface VerifyOptions {
  spec?: string;
  project?: string | boolean;
  boundary?: string;
  attestation?: string;
  timeoutSeconds?: number | string;
  maxOutputBytes?: number | string;
  selfTest?: boolean;
}

/** Result of `verify`, under `data` in `--json`. */
export interface VerifyData {
  project: string;
  script: string;
  boundary: string;
  timeoutSeconds: number;
  /** `project` when `.agents/skills/` exists, otherwise `embedded` (shim fallback). */
  skillsSource: "project" | "embedded";
  exitCode: number;
  ok: boolean;
  /** Payload of verify_repo (`schema_version`, `result`, `checks`, `canaries`...). */
  result: unknown;
  stderr: string;
  warnings: VerifyWarning[];
  /** Native v2 rules added to the policy (Storybook in the mockup-first flow, spec 0034). */
  policy?: PolicyResult[];
}

interface VerifyWarning {
  severity: "warning";
  kind: "unknown-specialist" | "specialist-not-installed" | "undeclared-specialist" | "catalog-unavailable" | "stack-detection-failed";
  message: string;
  spec?: string;
  name?: string;
  mode?: string;
  signal?: string;
  signals?: SpecialistSignal[];
}

/** `gate.timeoutSeconds` from settings, falling back to 300. */
export function defaultGateTimeout(): number {
  try {
    const value = Number(getPath(readSettings(), "gate.timeoutSeconds"));
    if (Number.isFinite(value) && value > 0) return value;
  } catch { /* invalid settings fall back to the default */ }
  return 300;
}

/** Parses a numeric option, raising USAGE when it is out of range. */
function numberOption(name: string, value: number | string | undefined, minimum: number): number | undefined {
  if (value === undefined || value === "") return undefined;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < minimum) throw error.usage(`--${name} must be an integer >= ${minimum}.`);
  return parsed;
}

/**
 * Runs `verify_repo.mjs` on the project with the embedded skills as
 * fallback and a `node` shim when needed. Shared by the CLI and MCP.
 */
export async function runVerify(options: VerifyOptions): Promise<{ data: VerifyData; run: ScriptRun; code: ExitCode }> {
  const project = resolveProject(options.project);
  const boundary = options.boundary ?? "local";
  if (!(VERIFY_BOUNDARIES as readonly string[]).includes(boundary)) throw error.usage(`--boundary must be one of: ${VERIFY_BOUNDARIES.join(", ")}.`);
  const timeoutSeconds = numberOption("timeout-seconds", options.timeoutSeconds, 1) ?? defaultGateTimeout();
  const maxOutputBytes = numberOption("max-output-bytes", options.maxOutputBytes, 0);
  const argv = [project, "--boundary", boundary, "--timeout-seconds", String(timeoutSeconds), "--json"];
  if (maxOutputBytes !== undefined) argv.push("--max-output-bytes", String(maxOutputBytes));
  const attestation = options.attestation ? projectFile(project, options.attestation, "attestation") : undefined;
  if (attestation) argv.push("--attestation", attestation);
  if (options.spec && options.selfTest) throw error.usage("--spec cannot be combined with --self-test.");
  if (options.selfTest) argv.push("--self-test");
  const projectSkills = existsSync(join(project, ".agents", "skills"));
  const spec = options.spec ? await resolveSpecPath(project, options.spec) : undefined;
  const run = spec
    ? await verifyOneSpec({ project, spec, boundary, timeoutSeconds, maxOutputBytes: maxOutputBytes ?? 65536, attestation })
    : await runScript(VERIFY_SCRIPT, argv, {
      cwd: project,
      env: { SPECSFY_SKILLS_DIR: skillsRuntimeDir() },
      nodeShim: projectSkills ? "auto" : "always",
    });
  let code: ExitCode = run.code === 0 ? ExitCode.SUCCESS : run.code === 2 ? ExitCode.USAGE : ExitCode.GATE_FAILED;
  const payload = run.json as VerifyPayload | undefined;
  const data: VerifyData = {
    project,
    script: run.script,
    boundary,
    timeoutSeconds,
    skillsSource: projectSkills ? "project" : "embedded",
    exitCode: run.code,
    ok: run.code === 0,
    result: run.json ?? run.stdout.trim(),
    stderr: run.stderr.trim(),
    warnings: options.selfTest ? [] : await verifySpecialists(project, payload?.checks ?? []),
  };
  const storybook = options.selfTest ? null : await storybookVerifyPolicy(project, spec);
  if (storybook) {
    data.policy = [storybook];
    if (storybook.fail) {
      data.ok = false;
      if (code === ExitCode.SUCCESS) code = ExitCode.GATE_FAILED;
    }
  }
  return { data, run, code };
}

interface VerifyCheck { name: string; status: string; code: number; detail?: string; command?: string[] }
interface VerifyPayload { result: string; boundary: string; spec?: string; checks?: VerifyCheck[]; canaries?: Array<{ name: string; passed: boolean }> }

async function verifySpecialists(project: string, checks: VerifyCheck[]): Promise<VerifyWarning[]> {
  const paths = new Set(
    checks.filter(({ name }) => name.startsWith("spec:"))
      .map(({ command }) => command?.[2])
      .filter((path): path is string => Boolean(path)),
  );
  if (!paths.size) return [];
  const [{ catalog, catalogWarning }, installed] = await Promise.all([
    loadSpecCatalog(),
    installedSpecSpecialists(project),
  ]);
  const known = new Set(catalog.entries.map(({ name }) => name));
  const warnings: VerifyWarning[] = catalogWarning
    ? [{ severity: "warning", kind: "catalog-unavailable", message: catalogWarning }]
    : [];
  const { stack, stackWarning } = await projectStackSpecialists(project, catalog);
  if (stackWarning) warnings.push({ severity: "warning", kind: "stack-detection-failed", message: stackWarning });
  for (const path of paths) {
    const markdown = await readFile(path, "utf8").catch(() => undefined);
    if (markdown === undefined) continue;
    const spec = relative(project, path).split(sep).join("/");
    const { names, suggestions } = analyzeSpecSpecialists(markdown, catalog, installed, stack);
    for (const name of names) {
      if (!known.has(name)) warnings.push({ severity: "warning", kind: "unknown-specialist", spec, name, message: `${name} is not in the specialist catalog.` });
      if (!installed.has(name)) warnings.push({ severity: "warning", kind: "specialist-not-installed", spec, name, message: `${name} is declared but not installed in .agents/skills.` });
    }
    for (const { name, mode, signal, signals, declared } of suggestions) {
      if (declared) continue;
      warnings.push({
        severity: "warning", kind: "undeclared-specialist", spec, name, mode, signal, signals,
        message: `${name}${mode ? ` (${mode})` : ""} matches ${formatSpecialistSignals(signals)} but is not declared.`,
      });
    }
  }
  return warnings;
}

/** Formats the non-blocking findings for CLI stderr and the TUI gate report. */
export function renderVerifyWarnings(data: VerifyData): string {
  return data.warnings.map(({ spec, message }) => `WARNING: ${spec ? `${spec}: ` : ""}${message}`).join("\n");
}

/** Text rendering of a verify payload, close to the script's own text mode. */
export function renderVerify(data: VerifyData): string {
  const payload = data.result as VerifyPayload | string;
  if (typeof payload !== "object" || payload === null) return [String(payload), data.stderr].filter(Boolean).join("\n");
  const lines = [`Specsfy verify: ${String(payload.result).toUpperCase()}`, `Boundary: ${payload.boundary}`];
  if (payload.spec) lines.push(`Spec: ${payload.spec}`);
  if (data.skillsSource === "embedded") lines.push("Skills: .agents/skills/ not found; spec checks used the embedded scripts.");
  for (const check of payload.checks ?? []) {
    lines.push(`- ${check.status.toUpperCase()} ${check.name} (exit ${check.code})`);
    if (check.status !== "passed" && check.detail) lines.push(...check.detail.split("\n").slice(0, 20).map((line) => `    ${line}`));
  }
  for (const canary of payload.canaries ?? []) lines.push(`- ${canary.passed ? "PASS" : "FAIL"} canary:${canary.name}`);
  for (const item of data.policy ?? []) for (const message of item.messages) lines.push(`- ${item.fail ? "FAILED" : "WARNING"} ${item.rule}: ${message}`);
  if (data.stderr) lines.push(data.stderr);
  return lines.join("\n");
}

const verifyCommand: Command = {
  name: "verify",
  description: "Run the Specsfy policy on the project or diagnose one spec.",
  longDescription:
    "Runs verify_repo: validates every spec by status (spec, tasks, traceability, acceptance, evidence and research for complete specs with Evidence Contract 1) and the skills contract, and returns the attestation payload. " +
    "The checks use the scripts in .agents/skills/ of the project; when that folder is missing they fall back to the scripts embedded in the binary, and the skills check fails. Node.js is not required. " +
    "Use --spec to run checks for one spec only. Specialist warnings are informational. Exit code 10 means the policy failed.",
  options: [
    { name: "--spec", argument: { name: "id" }, description: "Diagnose one spec by ID, folder name, slug or path." },
    { name: "--boundary", argument: { name: "boundary", values: VERIFY_BOUNDARIES }, description: "Verification boundary recorded in the attestation. Default: local." },
    { name: "--attestation", argument: { name: "file" }, description: "Write the attestation JSON to this file, relative to the project root." },
    { name: "--timeout-seconds", argument: { name: "seconds" }, description: "Time limit of each check. Default: setting gate.timeoutSeconds (300)." },
    { name: "--max-output-bytes", argument: { name: "bytes" }, description: "Output kept per check. Default: 65536." },
    { name: "--self-test", description: "Exercise the policy and its canaries without checking the specs." },
    projectOption,
  ],
  exitCodes: [ExitCode.GATE_FAILED, ExitCode.NOT_FOUND],
  examples: [`${bin} verify`, `${bin} verify --spec 0001 --json`, `${bin} verify --boundary ci --attestation .specsfy/attestation.json --json`, `${bin} verify --self-test --json`],
  run: async (ctx) => {
    const { data, code } = await runVerify({
      project: ctx.options.project,
      spec: ctx.options.spec as string | undefined,
      boundary: ctx.options.boundary as string | undefined,
      attestation: ctx.options.attestation as string | undefined,
      timeoutSeconds: ctx.options["timeout-seconds"] as string | undefined,
      maxOutputBytes: ctx.options["max-output-bytes"] as string | undefined,
      selfTest: Boolean(ctx.options["self-test"]),
    });
    if (!ctx.json && data.warnings.length) ctx.stderr(renderVerifyWarnings(data));
    return { data, text: () => renderVerify(data), code };
  },
};

/** Top-level gate commands: `verify`. */
export const gateTopLevelCommands: Command[] = [verifyCommand];
