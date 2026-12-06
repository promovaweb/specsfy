/**
 * Time entries and timesheet (spec 0028): `time start|stop|add|fix|gaps|list`
 * and the top-level `timesheet`. Native definitions shared with the MCP tools
 * `time_start`, `time_stop`, `time_add`, `time_fix`, `time_gaps` and
 * `timesheet`. A target is a spec with a task (`T003`, `R001`), a spec with
 * `--stage`, or `--scope` for work outside a spec (`.specsfy/time.json`).
 */
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { error } from "../../app/errors.ts";
import { resolveSpecPath } from "../../core/project.ts";
import { addEntry, buildTarget, collectEntries, fixEntry, GROUPS, listEntries, SCOPES, STAGES, startEntry, stopEntry, timeGaps, timesheet, type TimeTarget } from "../../domain/v2/time.ts";
import { toCommand, type NativeProjectCommandDef, type ScriptParam } from "../../engine/script-command.ts";
import { table } from "../format.ts";

const bin = manifest.bin;
const specParam: ScriptParam = { name: "spec", kind: "spec", description: "Spec number, folder name, slug or path. Omit with --scope." };
const taskParam: ScriptParam = { name: "task", kind: "positional", description: "Task ID (T003) or review task ID (R001)." };
const stageParam: ScriptParam = { name: "stage", kind: "option", values: STAGES, placeholder: "stage", description: "Spec stage instead of a task." };
const scopeParam: ScriptParam = { name: "scope", kind: "option", values: SCOPES, placeholder: "scope", description: "Work outside a spec, kept in .specsfy/time.json." };
const agentParam: ScriptParam = { name: "agent", kind: "option", placeholder: "agent", description: "Agent name. Defaults to SPECSFY_AGENT, the parent process or human." };
const modelParam: ScriptParam = { name: "model", kind: "option", placeholder: "model", description: "Model name. Defaults to SPECSFY_MODEL." };
const noteParam: ScriptParam = { name: "note", kind: "option", placeholder: "text", description: "Note stored with the entry." };

async function target(project: string, values: Record<string, unknown>): Promise<TimeTarget> {
  const specPath = values.spec ? await resolveSpecPath(project, String(values.spec)) : undefined;
  return buildTarget(project, { specPath, task: values.task as string | undefined, stage: values.stage, scope: values.scope });
}

function hours(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h${String(m).padStart(2, "0")}`;
}

export const timeStartDef: NativeProjectCommandDef = {
  name: "start",
  tool: "time_start",
  description: "Open a time entry on a task, a spec stage or a scope; closes the agent's open entry elsewhere.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [specParam, taskParam, stageParam, scopeParam, agentParam, modelParam, noteParam],
  examples: [`${bin} time start 0007 T003`, `${bin} time start 0007 --stage specify`, `${bin} time start --scope mvp --agent codex`],
  async execute(project, values) {
    const data = await startEntry(project, await target(project, values), values);
    const warning = data.closed.length ? `Closed the open entry of ${data.closed.map((item) => item.key).join(", ")} before opening this one.` : undefined;
    return { data: { ...data }, warning, text: `${data.already_open ? "Already open" : "Started"}\t${data.entry.id}\t${data.entry.start}` };
  },
};

export const timeStopDef: NativeProjectCommandDef = {
  name: "stop",
  tool: "time_stop",
  description: "Close the open time entry of a task, a spec stage or a scope.",
  longDescription: "Closes the entry of the given agent, otherwise the most recent open entry of the target. Exits with code 6 when the target has no open entry.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [specParam, taskParam, stageParam, scopeParam, agentParam, noteParam],
  examples: [`${bin} time stop 0007 T003`, `${bin} time stop --scope mvp`],
  async execute(project, values) {
    const data = await stopEntry(project, await target(project, values), values);
    return { data: { ...data }, text: `Stopped\t${data.entry.id}\t${data.entry.start} → ${data.entry.end}` };
  },
};

export const timeAddDef: NativeProjectCommandDef = {
  name: "add",
  tool: "time_add",
  description: "Record a retroactive time entry with start and end (source manual).",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    specParam, taskParam, stageParam, scopeParam,
    { name: "start", kind: "option", required: true, placeholder: "iso", description: "Start, ISO 8601 date-time." },
    { name: "end", kind: "option", required: true, placeholder: "iso", description: "End, ISO 8601 date-time after the start." },
    agentParam, modelParam, noteParam,
  ],
  examples: [`${bin} time add 0007 T003 --start 2026-12-06T12:40:00Z --end 2026-12-06T13:25:00Z`],
  async execute(project, values) {
    const data = await addEntry(project, await target(project, values), String(values.start), String(values.end), values);
    return { data: { ...data }, text: `Added\t${data.entry.id}\t${data.entry.start} → ${data.entry.end}` };
  },
};

export const timeFixDef: NativeProjectCommandDef = {
  name: "fix",
  tool: "time_fix",
  description: "Record the end of an entry, as suggested by time gaps or typed by hand.",
  longDescription: "<task> is a task ID or a stage name. Use - for <spec> and <task> to fix an entry of .specsfy/time.json (work outside a spec).",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "spec", kind: "spec", required: true, description: "Spec number, folder name, slug or path; - for .specsfy/time.json." },
    { name: "task", kind: "positional", required: true, description: "Task ID or stage name; - for .specsfy/time.json." },
    { name: "entry", kind: "positional", required: true, description: "Entry ID, such as t-20261206-124000-a1." },
    { name: "end", kind: "option", required: true, placeholder: "iso", description: "End, ISO 8601 date-time." },
    { name: "source", kind: "option", values: ["suggested", "manual"], placeholder: "source", description: "suggested (accepted from time gaps) or manual (default)." },
  ],
  examples: [`${bin} time fix 0007 T003 t-20261206-124000-a1 --end 2026-12-06T13:25:10Z --source suggested`],
  async execute(project, values) {
    let found: TimeTarget;
    if (values.spec === "-") {
      const entry = (await collectEntries(project)).find((item) => item.target.kind === "scope" && item.entry.id === values.entry);
      if (!entry) throw error.notFound(`Time entry not found in .specsfy/time.json: ${String(values.entry)}`);
      found = entry.target;
    } else {
      const specPath = await resolveSpecPath(project, String(values.spec));
      const task = String(values.task);
      found = await buildTarget(project, (STAGES as readonly string[]).includes(task) ? { specPath, stage: task } : { specPath, task });
    }
    const data = await fixEntry(project, found, String(values.entry), String(values.end), values.source ?? "manual");
    return { data: { ...data }, text: `Fixed\t${data.entry.id}\t${data.entry.start} → ${data.entry.end}\t${data.entry.source}` };
  },
};

export const timeGapsDef: NativeProjectCommandDef = {
  name: "gaps",
  tool: "time_gaps",
  description: "List open entries and suggest an end for each from Git commits, file changes and the next entry.",
  longDescription: "Sources in order: the next commit that touches the spec files or cites the task, the last modification of the touched files after the start, the start of the next entry of the same agent. The suggestion never passes time.maxEntryHours.",
  effect: "read",
  exitCodes: [],
  params: [],
  examples: [`${bin} time gaps`, `${bin} time gaps --json`],
  async execute(project) {
    const gaps = await timeGaps(project);
    return {
      data: { count: gaps.length, gaps },
      text: () => (gaps.length ? gaps.map((gap) => `${gap.entry.key}\t${gap.entry.id}\t${gap.entry.start} → ${gap.suggestion.end}\t${gap.suggestion.basis}${gap.suggestion.capped ? " (capped)" : ""}`).join("\n") : "No open time entry."),
    };
  },
};

export const timeListDef: NativeProjectCommandDef = {
  name: "list",
  tool: "time_list",
  description: "List time entries of the project or of one spec; --open shows only open entries.",
  effect: "read",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ ...specParam, description: "Only this spec." }, { name: "open", kind: "flag", description: "Only entries without an end." }],
  examples: [`${bin} time list`, `${bin} time list 0007 --open --json`],
  async execute(project, values) {
    const specPath = values.spec ? await resolveSpecPath(project, String(values.spec)) : undefined;
    const entries = await listEntries(project, { specPath, open: values.open === true || values.open === "true" });
    return {
      data: { count: entries.length, entries },
      text: () => (entries.length ? entries.map((entry) => `${entry.key}\t${entry.id}\t${entry.agent}\t${entry.start} → ${entry.end ?? "open"}`).join("\n") : "No time entries."),
    };
  },
};

export const timesheetDef: NativeProjectCommandDef = {
  name: "timesheet",
  tool: "timesheet",
  description: "Timesheet of the project: time by day, week, spec, task, agent or role, with the split by agent.",
  longDescription:
    "Days follow time.timezone (default: the machine timezone); an entry that crosses midnight is split between the days. " +
    "Overlapping intervals of the same agent count once in the agent total and are marked overlap.",
  effect: "read",
  exitCodes: [],
  params: [
    { name: "from", kind: "option", placeholder: "date", description: "First local day, YYYY-MM-DD, inclusive." },
    { name: "to", kind: "option", placeholder: "date", description: "Last local day, YYYY-MM-DD, inclusive." },
    { name: "group", kind: "option", values: GROUPS, placeholder: "group", description: "Grouping: day (default), week, spec, task, agent or role." },
    { name: "timezone", kind: "option", placeholder: "zone", description: "IANA timezone for this report, overriding time.timezone." },
  ],
  examples: [`${bin} timesheet`, `${bin} timesheet --from 2026-12-01 --to 2026-12-07 --group agent --json`],
  async execute(project, values) {
    const data = await timesheet(project, { from: values.from as string | undefined, to: values.to as string | undefined, group: values.group as string | undefined, timezone: values.timezone as string | undefined });
    return {
      data: { ...data },
      text: () => [
        `Timesheet (${data.group}, ${data.timezone})\t${hours(data.totals.seconds)}${data.totals.overlap_seconds ? ` · overlap ${hours(data.totals.overlap_seconds)}` : ""}`,
        data.groups.length ? table(data.groups.map((item): [string, string] => [item.key, `${hours(item.seconds)}  ${Object.entries(item.agents).map(([agent, seconds]) => `${agent} ${hours(seconds)}`).join(", ")}`])) : "  No closed entries in the range.",
        ...(data.open.length ? [`Open entries: ${data.open.length} (see ${bin} time gaps)`] : []),
      ].join("\n"),
    };
  },
};

/** `time` subcommands, in display order. */
export const timeDefs: readonly NativeProjectCommandDef[] = [timeStartDef, timeStopDef, timeAddDef, timeFixDef, timeGapsDef, timeListDef];
/** Definitions exposed as MCP tools (spec 0028 surface). */
export const timeToolDefs: readonly NativeProjectCommandDef[] = [timeStartDef, timeStopDef, timeAddDef, timeFixDef, timeGapsDef, timesheetDef];
export const timeCommands = timeDefs.map(toCommand);
export const timesheetCommand = toCommand(timesheetDef);
