/**
 * Findings of the Hermes agents (spec 0042):
 * `findings list|show|add|run|approve|dismiss|resolve`. Native definitions
 * shared with the MCP tools `findings_list`, `findings_add`, `findings_run`
 * and `findings_set` (one tool for approve, dismiss, resolve and reopen).
 * An approved finding becomes a capture in `specs/inbox/` or a comment on
 * its spec; nothing an agent finds is applied directly.
 */
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import {
  addFinding,
  FINDING_SEVERITIES,
  FINDING_STATUSES,
  listFindings,
  recordRun,
  setFinding,
  showFinding,
  type Finding,
  type FindingRun,
} from "../../domain/v2/findings.ts";
import { toCommand, type NativeProjectCommandDef } from "../../engine/script-command.ts";

const bin = manifest.bin;

function line(item: Finding): string {
  return `${item.id}\t${item.status}\t${item.severity}\t${item.agent}\t${item.spec ?? "-"}\t${item.title}`;
}

function detail(item: Finding): string {
  return [
    line(item),
    ...(item.detail ? [item.detail] : []),
    ...(item.evidence.length ? [`Evidence\t${item.evidence.join(", ")}`] : []),
    ...(item.run ? [`Run\t${item.run}`] : []),
    ...(item.outcome ? [`Outcome\t${item.outcome.kind} ${item.outcome.ref}`] : []),
    ...(item.resolution ? [`Resolution\t${item.resolution}`] : []),
  ].join("\n");
}

function runLine(run: FindingRun): string {
  return `${run.id}\t${run.agent}\t${run.checklist}\t${run.at}\tchecked ${run.checked}\tfindings ${run.findings}`;
}

export const findingsListDef: NativeProjectCommandDef = {
  name: "list",
  tool: "findings_list",
  description: "List the findings of the Hermes agents and their latest checklist runs, newest first.",
  longDescription: "Reads .specsfy/findings.json. Filters combine: --status, --agent and --severity.",
  effect: "read",
  exitCodes: [],
  params: [
    { name: "status", kind: "option", values: FINDING_STATUSES, placeholder: "status", description: "Only findings in this state." },
    { name: "agent", kind: "option", placeholder: "name", description: "Only findings and runs of this agent, such as seguranca." },
    { name: "severity", kind: "option", values: FINDING_SEVERITIES, placeholder: "level", description: "Only findings of this severity." },
  ],
  examples: [`${bin} findings list --status open`, `${bin} findings list --agent seguranca --json`],
  async execute(project, values) {
    const data = await listFindings(project, values);
    return {
      data: { count: data.items.length, open: data.open, items: data.items, runs: data.runs },
      text: () => [data.items.length ? data.items.map(line).join("\n") : "No findings.", ...(data.runs.length ? ["", "Runs", ...data.runs.slice(0, 10).map(runLine)] : [])].join("\n"),
    };
  },
};

export const findingsShowDef: NativeProjectCommandDef = {
  name: "show",
  tool: "findings_show",
  description: "Show one finding with its detail, evidence, run, outcome and resolution.",
  effect: "read",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ name: "id", kind: "positional", required: true, description: "Finding ID, such as a-20261206-01." }],
  examples: [`${bin} findings show a-20261206-01`],
  async execute(project, values) {
    const data = await showFinding(project, String(values.id));
    return { data: { ...data }, text: () => detail(data) };
  },
};

export const findingsRunDef: NativeProjectCommandDef = {
  name: "run",
  tool: "findings_run",
  description: "Record one checklist execution of a Hermes agent, also when it finds nothing.",
  longDescription: "The run starts with findings 0; each findings add with --run raises the counter. Every execution is recorded, so a quiet checklist still leaves its line.",
  effect: "write",
  exitCodes: [],
  params: [
    { name: "agent", kind: "option", required: true, placeholder: "name", description: "Agent that ran the checklist, such as seguranca." },
    { name: "checklist", kind: "option", required: true, placeholder: "id", description: "Checklist id: daily or weekly." },
    { name: "checked", kind: "option", placeholder: "n", description: "How many items were checked." },
    { name: "summary", kind: "option", placeholder: "text", description: "One-line summary of the run." },
  ],
  examples: [`${bin} findings run --agent seguranca --checklist daily --checked 4`],
  async execute(project, values) {
    const data = await recordRun(project, values as never);
    return { data: { ...data }, text: () => runLine(data) };
  },
};

export const findingsAddDef: NativeProjectCommandDef = {
  name: "add",
  tool: "findings_add",
  description: "Record a finding of a Hermes agent; it stays open until a person approves or dismisses it.",
  longDescription: "A finding is never applied directly. With --spec, approval becomes a comment on that spec; without it, a capture in specs/inbox/. With --run, the run counter goes up.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "agent", kind: "option", required: true, placeholder: "name", description: "Agent that found it, such as seguranca." },
    { name: "title", kind: "option", required: true, placeholder: "text", description: "Short title of the finding." },
    { name: "run", kind: "option", placeholder: "id", description: "Run the finding belongs to, from findings run." },
    { name: "area", kind: "option", placeholder: "area", description: "Area, such as security, database, interface, code or product." },
    { name: "severity", kind: "option", values: FINDING_SEVERITIES, placeholder: "level", description: "Severity; defaults to medium." },
    { name: "detail", kind: "option", placeholder: "text", description: "What was seen, in plain words." },
    { name: "evidence", kind: "list", placeholder: "items", description: "Places checked: file:line, route or command." },
    { name: "spec", kind: "option", placeholder: "spec", description: "Related spec number, such as 0007." },
  ],
  examples: [`${bin} findings add --agent seguranca --severity high --area security --title "Rota /admin/exports sem policy" --evidence routes/web.php:88`],
  async execute(project, values) {
    const data = await addFinding(project, values as never);
    return { data: { ...data }, text: () => line(data) };
  },
};

export const findingsSetDef: NativeProjectCommandDef = {
  name: "set",
  tool: "findings_set",
  description: "Change the state of a finding: approved (becomes inbox capture or spec comment), dismissed, resolved or open.",
  longDescription: "dismissed requires --resolution with the reason. approved keeps the first outcome when repeated.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "id", kind: "positional", required: true, description: "Finding ID." },
    { name: "status", kind: "option", required: true, values: FINDING_STATUSES, placeholder: "status", description: "New state." },
    { name: "resolution", kind: "option", placeholder: "text", description: "Reason (dismissed) or note (approved, resolved)." },
    { name: "spec", kind: "option", placeholder: "spec", description: "Spec to comment on when approving, overriding the finding's spec." },
  ],
  examples: [`${bin} findings set a-20261206-01 --status approved`],
  async execute(project, values) {
    const data = await setFinding(project, String(values.id), values);
    return { data: { ...data }, text: () => detail(data) };
  },
};

function shortcut(name: "approve" | "dismiss" | "resolve", status: "approved" | "dismissed" | "resolved", description: string): NativeProjectCommandDef {
  return {
    name,
    tool: `findings_${name}`,
    description,
    effect: "write",
    exitCodes: [ExitCode.NOT_FOUND],
    params: [
      { name: "id", kind: "positional", required: true, description: "Finding ID." },
      { name: "resolution", kind: "option", required: status === "dismissed", placeholder: "text", description: status === "dismissed" ? "Reason for dismissing." : "Optional note." },
      ...(status === "approved" ? [{ name: "spec", kind: "option" as const, placeholder: "spec", description: "Spec to comment on instead of the finding's spec." }] : []),
    ],
    examples: [`${bin} findings ${name} a-20261206-01${status === "dismissed" ? ' --resolution "não se aplica"' : ""}`],
    async execute(project, values) {
      const data = await setFinding(project, String(values.id), { ...values, status });
      return { data: { ...data }, text: () => detail(data) };
    },
  };
}

export const findingsApproveDef = shortcut("approve", "approved", "Approve a finding: it becomes a capture in specs/inbox/ or a comment on its spec.");
export const findingsDismissDef = shortcut("dismiss", "dismissed", "Dismiss a finding with the reason.");
export const findingsResolveDef = shortcut("resolve", "resolved", "Mark a finding as resolved.");

/** `findings` subcommands, in display order. */
export const findingsDefs: readonly NativeProjectCommandDef[] = [findingsListDef, findingsShowDef, findingsAddDef, findingsRunDef, findingsApproveDef, findingsDismissDef, findingsResolveDef];
/** Definitions exposed as MCP tools (spec 0042 surface). */
export const findingsToolDefs: readonly NativeProjectCommandDef[] = [findingsAddDef, findingsRunDef, findingsListDef, findingsSetDef];
export const findingsCommands = findingsDefs.map(toCommand);
