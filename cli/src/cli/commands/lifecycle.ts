/**
 * Spec lifecycle commands (spec 0003).
 *
 * Script-backed: `inbox capture` (capturar_inbox), `backlog start`
 * (iniciar_backlog), `specs new` (iniciar_spec), `specs research`
 * (load_research), `specs change` (analyze_change), the default mode of
 * `tasks next` (next_task) and `tasks delivery` (render_delivery). Each one is a
 * `ScriptCommandDef`, shared with the MCP tools in
 * `src/mcp/tools/lifecycle.ts`.
 *
 * Native, over `src/domain/`: `specs transition`, `specs effort`,
 * `specs migrate`, `inbox process` and `tasks check`. The functions in
 * `lifecycleActions` are the single implementation used by the CLI and by
 * the MCP tools. A transition outside the method order exits with USAGE (2)
 * and lists the accepted destinations; an unknown task or item exits with
 * NOT_FOUND (6).
 *
 * v2 (specs 0027 and 0039): `tasks status`, `tasks flag`, `specs repair`
 * and `specs review add|list` are native definitions shared with the MCP
 * tools `tasks_status`, `tasks_flag`, `spec_review_add` and
 * `spec_reviews`, over `src/domain/v2/`.
 */
import { readFile } from "node:fs/promises";
import { basename, dirname, relative } from "node:path";
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { error } from "../../app/errors.ts";
import { resolveProject, resolveSpecPath } from "../../core/project.ts";
import { renameSpec, renameText } from "../../domain/v2/spec-rename.ts";
import { migrateSpecs, SPEC_FOLDERS, transitionSpec, updateSpecEffort, type SpecFolder, type SpecTransition } from "../../domain/lifecycle.ts";
import { processInboxCapture } from "../../domain/inbox.ts";
import { nextRedTask } from "../../domain/red-tasks.ts";
import { setTaskCheck } from "../../domain/progress.ts";
import { clickUpfyHandoff, type ClickUpfyHandoff } from "../../domain/clickupfy.ts";
import { writeTextAtomic } from "../../domain/filesystem.ts";
import { executeScriptCommand, projectOption, renderScriptText, toCommand, type NativeProjectCommandDef, type ScriptCommandDef } from "../../engine/script-command.ts";
import type { Command, Context } from "../registry.ts";
import { TASK_STATUSES } from "../../domain/progress.ts";
import { deliveryReviewPolicy } from "../../domain/v2/policies.ts";
import { addReview, listReviews, REVIEW_KINDS, REVIEW_RESULTS, repairSpec, setTaskFlag } from "../../domain/v2/spec-file.ts";
import { afterTaskCheck, setStatus } from "../../domain/v2/task-status.ts";
import { currentAgent } from "../../domain/v2/agents-file.ts";

const bin = manifest.bin;
const SPEC_ARG = "Spec number, folder name, slug or path.";

/** `inbox capture`: records a capture in `specs/inbox/` without interaction. */
export const inboxCaptureDef: ScriptCommandDef = {
  name: "capture",
  tool: "inbox_capture",
  description: "Record a capture in specs/inbox/ from the original text, without interaction.",
  longDescription:
    "The original text is kept verbatim with its SHA-256. Fields left out are written as \"not identified in the original text\" " +
    "so the capture can be reviewed later. Prints the path of the new file.",
  script: "specsfy-01-inbox/scripts/capturar_inbox.mjs",
  project: "root-flag",
  effect: "write",
  params: [
    { name: "input", kind: "option", required: true, description: "Original text of the request, kept verbatim.", placeholder: "text" },
    { name: "title", kind: "option", required: true, description: "One-line title of the capture.", placeholder: "title" },
    { name: "slug", kind: "option", description: "ASCII kebab-case slug. Defaults to the slug of the title.", placeholder: "slug" },
    { name: "summary", kind: "option", description: "Short summary of the request.", placeholder: "text" },
    { name: "problem", kind: "option", description: "Problem or opportunity.", placeholder: "text" },
    { name: "people", kind: "option", description: "People affected.", placeholder: "text" },
    { name: "value", kind: "option", description: "Expected value.", placeholder: "text" },
    { name: "signals", kind: "option", description: "Signals extracted from the text.", placeholder: "text" },
    { name: "data", kind: "option", description: "Signals about information the system must keep.", placeholder: "text" },
    { name: "risks", kind: "option", description: "Risks and dependencies.", placeholder: "text" },
    { name: "directions", kind: "option", description: "Future directions.", placeholder: "text" },
    { name: "review", kind: "option", description: "Points to review before promotion.", placeholder: "text" },
    { name: "session", kind: "option", description: "Discovery session the capture came from.", placeholder: "text" },
    { name: "turn", kind: "option", description: "Conversation turn the capture came from.", placeholder: "text" },
    { name: "sources", kind: "option", description: "Context sources consulted.", placeholder: "text" },
  ],
  examples: [`${bin} inbox capture --title "Export orders" --input "Customers want to export their orders as CSV" --json`],
};

/** `backlog start`: creates a numbered backlog item. */
export const backlogStartDef: ScriptCommandDef = {
  name: "start",
  tool: "backlog_start",
  description: "Create a numbered backlog item in specs/backlog/ without promoting a spec.",
  script: "specsfy-02-backlog/scripts/iniciar_backlog.mjs",
  project: "root-flag",
  effect: "write",
  params: [
    { name: "title", kind: "option", required: true, description: "One-line title of the item.", placeholder: "title" },
    { name: "idea", kind: "option", required: true, description: "Original idea.", placeholder: "text" },
    { name: "problem", kind: "option", required: true, description: "Perceived problem.", placeholder: "text" },
    { name: "person", kind: "option", required: true, description: "Person affected or benefited.", placeholder: "text" },
    { name: "result", kind: "option", required: true, description: "Expected result or value.", placeholder: "text" },
    { name: "context", kind: "option", required: true, description: "Context of the idea.", placeholder: "text" },
    { name: "slug", kind: "option", description: "ASCII kebab-case slug. Defaults to the slug of the title.", placeholder: "slug" },
  ],
  examples: [`${bin} backlog start --title "Export orders" --idea "..." --problem "..." --person "..." --result "..." --context "..."`],
};

/** `specs new`: creates a spec in `specs/draft/` from the installed template. */
export const specCreateDef: ScriptCommandDef = {
  name: "new",
  tool: "spec_create",
  description: "Create a spec in specs/draft/ with the next number, from the installed template.",
  script: "specsfy-03-specify/scripts/iniciar_spec.mjs",
  project: "root-flag",
  effect: "write",
  params: [
    { name: "title", kind: "option", required: true, description: "One-line title of the spec.", placeholder: "title" },
    { name: "slug", kind: "option", description: "ASCII kebab-case slug. Defaults to the slug of the title.", placeholder: "slug" },
  ],
  examples: [`${bin} specs new --title "Recover password" --json`],
};

/** `specs research`: lists and loads the research indexed by a spec. */
export const specResearchDef: ScriptCommandDef = {
  name: "research",
  tool: "spec_research",
  description: "List and load the local research indexed by a spec and check its claims.",
  script: "specsfy-03-specify/scripts/load_research.mjs",
  project: "cwd",
  json: true,
  effect: "read",
  params: [
    { name: "spec", kind: "spec", required: true, description: SPEC_ARG },
    { name: "emit-content", kind: "flag", description: "Include the content of each artifact." },
    { name: "max-bytes", kind: "option", description: "Maximum bytes read per artifact (default 65536).", placeholder: "bytes" },
  ],
  examples: [`${bin} specs research 0001 --json`, `${bin} specs research 0001 --emit-content --json`],
};

/** `specs change`: impact of the worktree spec against a Git revision. */
export const specChangeDef: ScriptCommandDef = {
  name: "change",
  tool: "spec_change_analyze",
  description: "Analyze the impact between the spec in Git and the worktree version: changed IDs, sections and gates to reopen.",
  script: "specsfy-update-spec/scripts/analyze_change.mjs",
  project: "cwd",
  json: true,
  effect: "read",
  params: [
    { name: "spec", kind: "spec", required: true, description: SPEC_ARG },
    { name: "base", kind: "option", description: "Git revision to compare with (default HEAD).", placeholder: "rev" },
    { name: "mode", kind: "option", values: ["impact", "changelog"], description: "impact (default) or changelog." },
  ],
  examples: [`${bin} specs change 0001 --json`, `${bin} specs change 0001 --base main --mode changelog`],
};

/** `tasks next`: next ready task of section 14. */
export const taskNextDef: ScriptCommandDef = {
  name: "next",
  tool: "task_next",
  description: "Show the next ready task of a spec, with its next checklist item; --all lists every ready task.",
  longDescription: "Exit code 1 means every open task is blocked by dependencies; 2 means the spec is not ready for implementation (gates, Status or task format).",
  script: "specsfy-06-implement/scripts/next_task.mjs",
  project: "cwd",
  json: true,
  effect: "read",
  params: [
    { name: "spec", kind: "spec", required: true, description: SPEC_ARG },
    { name: "all", kind: "flag", description: "List every ready task instead of the first." },
  ],
  examples: [`${bin} tasks next 0001`, `${bin} tasks next 0001 --all --json`],
};

/** Adds pre-gate RED selection while retaining the framework's default task selection. */
export const taskNextCommandDef: NativeProjectCommandDef = {
  name: taskNextDef.name,
  tool: taskNextDef.tool,
  description: taskNextDef.description,
  longDescription: taskNextDef.longDescription + " Use --phase red for the first ready TDD test before the Plan Gate passes.",
  effect: "read",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    ...taskNextDef.params,
    { name: "phase", kind: "option", values: ["red"], placeholder: "phase", description: "Select one ready TDD test in Defined with Plan Gate Pending. In this phase --all still returns at most one." },
  ],
  examples: [...taskNextDef.examples!, `${bin} tasks next 0001 --phase red --json`],
  async execute(project, values) {
    if (values.phase !== "red") {
      const { data, run, code } = await executeScriptCommand(taskNextDef, values, project);
      return { data: { ...data }, text: () => renderScriptText(taskNextDef, run), code };
    }
    const path = await resolveSpecPath(project, String(values.spec));
    const result = nextRedTask(await readFile(path, "utf8"));
    const ok = result.state !== "blocked";
    const code = ok ? ExitCode.SUCCESS : ExitCode.GENERIC_ERROR;
    return {
      data: { project, exitCode: code, ok, result, stderr: "" },
      text: () => JSON.stringify(result, null, 2),
      code,
    };
  },
};

/** `tasks delivery`: delivery summary of a spec. */
export const deliveryRenderDef: ScriptCommandDef = {
  name: "delivery",
  tool: "delivery_render",
  description: "Render the delivery summary of a spec: gates, delivered IDs, tasks, evidence and rollback.",
  longDescription:
    "Without --preview the summary requires Delivery Gate Passed, no open task and no open review task (R), which exits with code 10. With --json and no --format, the CLI asks the script for JSON. " +
    "Over MCP, pass format json for structured data.",
  script: "specsfy-06-implement/scripts/render_delivery.mjs",
  project: "cwd",
  effect: "read",
  params: [
    { name: "spec", kind: "spec", required: true, description: SPEC_ARG },
    { name: "format", kind: "option", values: ["markdown", "json"], description: "markdown (default) or json." },
    { name: "preview", kind: "flag", description: "Render even with open tasks or Delivery Gate not passed." },
  ],
  examples: [`${bin} tasks delivery 0001`, `${bin} tasks delivery 0001 --preview --json`],
  exitCodes: [ExitCode.NOT_FOUND, ExitCode.GATE_FAILED],
  augment: (project, values) => deliveryReviewPolicy(project, values, !(values.preview === true || values.preview === "true")),
};

/** Definitions shared with MCP, in tool registration order. */
export const lifecycleCommandDefs: readonly (ScriptCommandDef | NativeProjectCommandDef)[] = [
  inboxCaptureDef,
  backlogStartDef,
  specCreateDef,
  specResearchDef,
  specChangeDef,
  taskNextCommandDef,
  deliveryRenderDef,
];

/** Folder name of a spec identifier, resolved with `resolveSpecPath`. */
export async function specIdentifier(project: string, spec: string): Promise<string> {
  return basename(dirname(await resolveSpecPath(project, spec)));
}

/** Transition data returned by `specs transition` and `spec_transition`. */
export type TransitionData = SpecTransition & { relativePath: string; clickupfy: ClickUpfyHandoff };

/** Native lifecycle operations, shared by the CLI and the MCP tools. */
export const lifecycleActions = {
  /** Moves a spec to another state folder and syncs milestones. */
  async transition(project: string, spec: string, to: string): Promise<TransitionData> {
    if (!(SPEC_FOLDERS as readonly string[]).includes(to)) {
      throw error.usage(`Invalid state: ${to}. Accepted: ${SPEC_FOLDERS.join(", ")}.`, { accepted: [...SPEC_FOLDERS] });
    }
    const result = await transitionSpec(project, spec, to as SpecFolder);
    return { ...result, relativePath: relative(project, result.path) };
  },

  /** Records the effort (1 to 10) of a spec with its rationale. */
  async effort(project: string, spec: string, effort: string | number, reason: string | undefined) {
    if (!reason || !reason.trim()) throw error.usage("Missing required option: --reason");
    const value = typeof effort === "number" ? effort : /^\d+$/.test(effort.trim()) ? Number(effort) : Number.NaN;
    const identifier = await specIdentifier(project, spec);
    const result = await updateSpecEffort(project, identifier, value, reason);
    return { ...result, relativePath: relative(project, result.path), clickupfy: await clickUpfyHandoff(project, result.path, "effort") };
  },

  /** Moves legacy specs (`specs/<slug>/`, `specs/specs/<slug>/`) to state folders. */
  async migrate(project: string) {
    const migrated = await migrateSpecs(project);
    return { count: migrated.length, migrated: migrated.map((item) => ({ ...item, relativePath: relative(project, item.path) })) };
  },

  /** Moves a capture to specs/inbox/processed/ once the given specs cover it. */
  async process(project: string, capture: string, specs: readonly string[]) {
    const identifiers = await Promise.all(specs.map((spec) => specIdentifier(project, spec)));
    return processInboxCapture(project, capture, identifiers);
  },

  /** Marks or unmarks a task, or an item of its checklist, in spec.md. */
  async check(project: string, spec: string, task: string, item: string | undefined, undo: boolean) {
    const path = await resolveSpecPath(project, spec);
    const content = await readFile(path, "utf8");
    const result = setTaskCheck(content, task, item, !undo);
    if (result.changed) await writeTextAtomic(path, result.content);
    if (result.item === null) await afterTaskCheck(project, path, result.task, !undo);
    const { content: _content, ...data } = result;
    return { spec: basename(dirname(path)), path: relative(project, path), ...data };
  },
};

/** Splits `a,b` and repeated values into a clean list. */
function list(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(list);
  if (typeof value !== "string") return [];
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

function transitionText(data: { identifier: string; from: string; to: string; status: string; clickupfy: ClickUpfyHandoff }): string {
  const lines = [`${data.identifier}\t${data.from} → ${data.to}\t${data.status}`];
  if (data.clickupfy.available && data.clickupfy.task_id) lines.push(`ClickUpfy\tforward ${data.clickupfy.action} to task ${data.clickupfy.task_id}`);
  return lines.join("\n");
}

const specsTransition: Command = {
  name: "transition",
  description: "Move a spec to another state folder and update its Status and backlog links.",
  longDescription:
    `Order: ${SPEC_FOLDERS.join(" → ")}. From each state the spec may stay, go one step forward or one step back; completed may reopen to draft or defined. ` +
    "An invalid transition exits with code 2 and lists the accepted destinations. Milestones are synced afterwards.",
  arguments: [
    { name: "spec", description: SPEC_ARG, required: true },
    { name: "state", description: "Destination state folder.", required: true, values: SPEC_FOLDERS },
  ],
  options: [projectOption],
  exitCodes: [ExitCode.NOT_FOUND],
  examples: [`${bin} specs transition 0001 defined`, `${bin} specs transition recover-password in-progress --json`],
  run: async (ctx) => {
    const data = await lifecycleActions.transition(resolveProject(ctx.options.project), ctx.args[0]!, ctx.args[1]!);
    return { data, text: () => transitionText(data) };
  },
};

const specsEffort: Command = {
  name: "effort",
  description: "Record the estimated effort of a spec (integer 1 to 10) with a rationale.",
  arguments: [
    { name: "spec", description: SPEC_ARG, required: true },
    { name: "effort", description: "Integer from 1 to 10.", required: true },
  ],
  options: [{ name: "--reason", argument: { name: "text" }, description: "Rationale of the estimate. Required." }, projectOption],
  exitCodes: [ExitCode.NOT_FOUND],
  examples: [`${bin} specs effort 0001 5 --reason "Two integrations and a migration"`],
  run: async (ctx) => {
    const data = await lifecycleActions.effort(resolveProject(ctx.options.project), ctx.args[0]!, ctx.args[1]!, ctx.options.reason as string | undefined);
    return {
      data,
      text: () => [`${data.identifier}\tEffort ${data.effort}/10`, ...(data.clickupfy.available && data.clickupfy.task_id ? [`ClickUpfy\tforward effort to task ${data.clickupfy.task_id}`] : [])].join("\n"),
    };
  },
};

const specsMigrate: Command = {
  name: "migrate",
  description: "Move specs from the legacy layouts (specs/<slug>/, specs/specs/<slug>/) to the state folders, by their Status.",
  options: [projectOption],
  examples: [`${bin} specs migrate`, `${bin} specs migrate --json`],
  run: async (ctx) => {
    const data = await lifecycleActions.migrate(resolveProject(ctx.options.project));
    return { data, text: () => (data.count ? data.migrated.map((item) => `${item.identifier}\t→ ${item.to}\t${item.status}`).join("\n") : "No legacy spec to migrate.") };
  },
};

const inboxProcess: Command = {
  name: "process",
  description: "Move a capture out of the active inbox queue once specs with the Definition Gate passed cover it.",
  longDescription:
    "The capture moves to specs/inbox/processed/ with its original text intact, Status Processada and the derived specs recorded; " +
    "references in specs/ and specs/backlog/ are updated. A spec without the Definition Gate passed exits with code 10.",
  arguments: [{ name: "capture", description: "Capture file in specs/inbox/, by name or path.", required: true }],
  options: [
    { name: "--spec", argument: { name: "ids" }, description: "Spec(s) that cover the capture, comma-separated. Required." },
    projectOption,
  ],
  exitCodes: [ExitCode.NOT_FOUND, ExitCode.GATE_FAILED],
  examples: [`${bin} inbox process 2026-11-13-101500-export-orders.md --spec 0004,0005`],
  run: async (ctx) => {
    const specs = list(ctx.options.spec);
    if (!specs.length) throw error.usage("Missing required option: --spec");
    const data = await lifecycleActions.process(resolveProject(ctx.options.project), ctx.args[0]!, specs);
    return {
      data,
      text: () => [
        `${data.name}\t${data.from} → ${data.to}\t${data.status}`,
        ...data.specs.map((spec) => `Spec\t${spec.identifier}\t${spec.path}`),
        ...data.updated_references.map((path) => `Reference\t${path}`),
      ].join("\n"),
    };
  },
};

const tasksCheck: Command = {
  name: "check",
  description: "Mark (or with --undo unmark) a task or one item of its checklist in spec.md.",
  longDescription:
    "<task> is the task ID (T001). [item] is a checklist key (PREP, EXECUTE, VERIFY, VISUAL, EVIDENCE, IMPROVE) or the 1-based position of the item under the task; " +
    "without it the task line itself is changed. A task or item that does not exist exits with code 6.",
  arguments: [
    { name: "spec", description: SPEC_ARG, required: true },
    { name: "task", description: "Task ID, such as T001.", required: true },
    { name: "item", description: "Checklist key or 1-based position." },
  ],
  options: [{ name: "--undo", description: "Unmark instead of mark." }, projectOption],
  exitCodes: [ExitCode.NOT_FOUND],
  examples: [`${bin} tasks check 0001 T001 PREP`, `${bin} tasks check 0001 T001`, `${bin} tasks check 0001 T001 EXECUTE --undo --json`],
  run: async (ctx: Context) => {
    const data = await lifecycleActions.check(resolveProject(ctx.options.project), ctx.args[0]!, ctx.args[1]!, ctx.args[2], Boolean(ctx.options.undo));
    return {
      data,
      text: () => `${data.spec}\t${data.task}${data.item ? ` ${data.item}` : ""}\t${data.checked ? "[x]" : "[ ]"}${data.changed ? "" : " (unchanged)"}\tline ${data.line_number}`,
    };
  },
};

/** `tasks delivery`: with `--json` and no `--format`, asks the script for JSON. */
function deliveryCommand(): Command {
  const base = toCommand(deliveryRenderDef);
  return {
    ...base,
    run: (ctx) => base.run!(ctx.json && ctx.options.format === undefined ? { ...ctx, options: { ...ctx.options, format: "json" } } : ctx),
  };
}

export const specsWriteCommands: Command[] = [
  toCommand(specCreateDef),
  specsTransition,
  specsEffort,
  specsMigrate,
  toCommand(specResearchDef),
  toCommand(specChangeDef),
];
export const inboxWriteCommands: Command[] = [toCommand(inboxCaptureDef), inboxProcess];
export const backlogWriteCommands: Command[] = [toCommand(backlogStartDef)];
export const tasksCommands: Command[] = [toCommand(taskNextCommandDef), tasksCheck, deliveryCommand()];

const flagValue = (value: unknown) => value === true || value === "true";

/** `tasks status`: four-way status of a task or review task (spec 0027). */
export const tasksStatusDef: NativeProjectCommandDef = {
  name: "status",
  tool: "tasks_status",
  description: "Set the status of a task or review task: open, in_progress, done or error.",
  longDescription:
    "Writes the marker in spec.md ([ ], [~], [x], [!]) and the status in spec.json. error requires a flag. One task in_progress per spec and agent; --parallel allows more. " +
    "With time.autoTrack, in_progress opens a time entry and done or error closes it, unless --no-time. On a review task (R) the comment or mockup suggestion follows.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "spec", kind: "spec", required: true, description: SPEC_ARG },
    { name: "task", kind: "positional", required: true, description: "Task ID (T003) or review task ID (R001)." },
    { name: "status", kind: "positional", required: true, values: TASK_STATUSES, description: "open, in_progress, done or error." },
    { name: "flag", kind: "option", placeholder: "text", description: "Short note (up to 160 characters) shown next to the task. Required for error unless one is already set." },
    { name: "parallel", kind: "flag", description: "Allow another task in_progress for the same agent in this spec." },
    { name: "no-time", kind: "flag", description: "Do not open or close a time entry." },
    { name: "dismiss", kind: "option", placeholder: "reason", description: "Close a review task as dismissed, with the reason." },
    { name: "agent", kind: "option", placeholder: "agent", description: "Agent name. Defaults to SPECSFY_AGENT, the parent process or human." },
    { name: "model", kind: "option", placeholder: "model", description: "Model recorded in the time entry. Defaults to SPECSFY_MODEL." },
  ],
  examples: [`${bin} tasks status 0007 T003 in_progress`, `${bin} tasks status 0007 T003 error --flag "Waiting for the DataTable story"`, `${bin} tasks status 0007 R001 done --json`],
  async execute(project, values) {
    const path = await resolveSpecPath(project, String(values.spec));
    const data = await setStatus(project, path, String(values.task), String(values.status), {
      flag: values.flag as string | undefined,
      parallel: flagValue(values.parallel),
      noTime: flagValue(values["no-time"]),
      dismiss: values.dismiss as string | undefined,
      agent: values.agent as string | undefined,
      model: values.model as string | undefined,
    });
    const warning = data.time.closed.length ? `Closed the open entry of ${data.time.closed.map((item) => item.key).join(", ")}.` : undefined;
    return { data: { ...data }, warning, text: `${data.spec}\t${data.task}\t${data.previous} → ${data.status}${data.flag ? `\t${data.flag}` : ""}\tline ${data.line_number}` };
  },
};

/** `tasks flag`: short note next to a task (spec 0027). */
export const tasksFlagDef: NativeProjectCommandDef = {
  name: "flag",
  tool: "tasks_flag",
  description: "Record (or with --clear remove) the flag of a task: a short note on what is happening in it.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "spec", kind: "spec", required: true, description: SPEC_ARG },
    { name: "task", kind: "positional", required: true, description: "Task ID (T003) or review task ID (R001)." },
    { name: "text", kind: "option", placeholder: "text", description: "Flag text, up to 160 characters." },
    { name: "clear", kind: "flag", description: "Remove the flag. Refused while the task is in error." },
  ],
  examples: [`${bin} tasks flag 0007 T003 --text "Waiting for the DataTable story"`, `${bin} tasks flag 0007 T003 --clear`],
  async execute(project, values) {
    const clear = flagValue(values.clear);
    if (clear === (typeof values.text === "string")) throw error.usage("Give either --text or --clear.");
    const path = await resolveSpecPath(project, String(values.spec));
    const data = await setTaskFlag(path, String(values.task), clear ? null : String(values.text));
    return { data: { spec: basename(dirname(path)), ...data }, text: `${data.task}\t${data.flag ?? "(no flag)"}` };
  },
};

/** `specs repair`: aligns markers and spec.json (spec 0027). */
export const specsRepairDef: NativeProjectCommandDef = {
  name: "repair",
  tool: "spec_repair",
  description: "Align the task markers of spec.md with the statuses of spec.json.",
  longDescription: "The Markdown wins for open and done; spec.json distinguishes in_progress and error when the marker is open. Each change is listed.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ name: "spec", kind: "spec", required: true, description: SPEC_ARG }],
  examples: [`${bin} specs repair 0007`, `${bin} specs repair 0007 --json`],
  async execute(project, values) {
    const path = await resolveSpecPath(project, String(values.spec));
    const data = await repairSpec(path);
    return {
      data: { spec: basename(dirname(path)), ...data },
      text: () => (data.changes.length ? data.changes.map((change) => `${change.task}\tmarkdown ${change.markdown}\tjson ${change.json ?? "none"}\t→ ${change.status}`).join("\n") : "Markdown and spec.json already agree."),
    };
  },
};

/** `specs rename`: new slug for a spec folder, keeping its number (lote R of spec 0032). */
export const specsRenameDef: NativeProjectCommandDef = {
  name: "rename",
  tool: "spec_rename",
  description: "Change the slug of a spec folder, keeping its number, and update every file that cites the old folder name.",
  longDescription:
    "Moves specs/<state>/<NNNN>-<old>/ and the backlog item specs/backlog/<NNNN>-<old>.md to the new slug and replaces the old folder name, as a whole name, " +
    "in the text files under specs/, in specs.md, in the JSON files of .specsfy/ and in mockup/routes.json. spec.json and the other JSON files refer to the spec by number, which stays. " +
    "An invalid or unchanged slug, or an existing destination, exits with code 2. --dry-run lists the changes without writing.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "spec", kind: "spec", required: true, description: SPEC_ARG },
    { name: "slug", kind: "positional", required: true, description: "New slug in ASCII kebab-case, without the number (cadastro-de-pacientes)." },
    { name: "dry-run", kind: "flag", description: "List what would change without writing." },
  ],
  examples: [`${bin} specs rename 0001 cadastro-de-pacientes`, `${bin} specs rename 0001 cadastro-de-pacientes --dry-run --json`],
  async execute(project, values) {
    const data = await renameSpec(project, String(values.spec), String(values.slug), { dryRun: flagValue(values["dry-run"]) });
    return { data: { ...data }, text: () => renameText(data) };
  },
};

/** `specs review add`: records a review in spec.json (spec 0027). */
export const specsReviewAddDef: NativeProjectCommandDef = {
  name: "add",
  tool: "spec_review_add",
  description: "Record a review of a spec: who, kind, result, summary and optional task.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "spec", kind: "spec", required: true, description: SPEC_ARG },
    { name: "kind", kind: "option", required: true, values: REVIEW_KINDS, placeholder: "kind", description: `Review kind: ${REVIEW_KINDS.join(", ")}.` },
    { name: "result", kind: "option", required: true, values: REVIEW_RESULTS, placeholder: "result", description: `Result: ${REVIEW_RESULTS.join(", ")}.` },
    { name: "summary", kind: "option", required: true, placeholder: "text", description: "One-line summary of the review." },
    { name: "task", kind: "option", placeholder: "id", description: "Task the review is about." },
    { name: "by", kind: "option", placeholder: "agent", description: "Reviewer. Defaults to the running agent." },
  ],
  examples: [`${bin} specs review add 0007 --kind code --result changes --summary "Missing empty state" --task T003`],
  async execute(project, values) {
    const path = await resolveSpecPath(project, String(values.spec));
    const review = await addReview(path, { by: currentAgent(values.by), kind: String(values.kind), result: String(values.result), summary: String(values.summary), task: values.task as string | undefined });
    return { data: { spec: basename(dirname(path)), review }, text: `${review.at}\t${review.by}\t${review.kind}\t${review.result}\t${review.summary}` };
  },
};

/** `specs review list`: reviews recorded in spec.json. */
export const specsReviewListDef: NativeProjectCommandDef = {
  name: "list",
  tool: "spec_reviews",
  description: "List the reviews recorded in spec.json, oldest first.",
  effect: "read",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ name: "spec", kind: "spec", required: true, description: SPEC_ARG }],
  examples: [`${bin} specs review list 0007 --json`],
  async execute(project, values) {
    const path = await resolveSpecPath(project, String(values.spec));
    const reviews = await listReviews(path);
    return { data: { spec: basename(dirname(path)), count: reviews.length, reviews }, text: () => (reviews.length ? reviews.map((review) => `${review.at}\t${review.by}\t${review.kind}\t${review.result}\t${review.summary}`).join("\n") : "No reviews.") };
  },
};

/** v2 lifecycle definitions exposed as MCP tools. */
export const lifecycleV2ToolDefs: readonly NativeProjectCommandDef[] = [tasksStatusDef, tasksFlagDef, specsReviewListDef, specsReviewAddDef, specsRenameDef];
export const tasksV2Commands: Command[] = [toCommand(tasksStatusDef), toCommand(tasksFlagDef)];
export const specsV2Commands: Command[] = [
  toCommand(specsRepairDef),
  toCommand(specsRenameDef),
  { name: "review", description: "Reviews recorded in spec.json: list and add.", subcommands: [toCommand(specsReviewListDef), toCommand(specsReviewAddDef)] },
];
