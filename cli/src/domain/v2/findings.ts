/**
 * Findings of the Hermes agents (spec 0042): `.specsfy/findings.json`.
 *
 * Every checklist execution is a row in `runs`, also when it finds nothing
 * (`findings: 0`). What an agent finds is an item in `items`, never a change
 * to the project. A person approves, dismisses or resolves the item; an
 * approved item becomes a capture in `specs/inbox/` (no spec) or a comment
 * on its spec, and the reference lands in `outcome`.
 *
 * The file is versioned with the project, written atomically through
 * `json-file.ts`, and unknown keys survive every rewrite.
 */
import { join } from "node:path";
import { AppError, error } from "../../app/errors.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { nowIso, readJsonFile, writeJsonFile, type LoadedJson } from "./json-file.ts";

/** Schema of `.specsfy/findings.json`. */
export const FINDINGS_SCHEMA = "specsfy.findings/1";
/** Finding states. */
export const FINDING_STATUSES = ["open", "approved", "dismissed", "resolved"] as const;
export type FindingStatus = (typeof FINDING_STATUSES)[number];
/** Finding severities, from the lightest. */
export const FINDING_SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type FindingSeverity = (typeof FINDING_SEVERITIES)[number];

/** One checklist execution. */
export interface FindingRun {
  id: string;
  agent: string;
  checklist: string;
  at: string;
  checked: number;
  findings: number;
  summary?: string | null;
  [key: string]: unknown;
}

/** What an approval produced. */
export interface FindingOutcome {
  kind: "inbox" | "comment";
  /** Capture path relative to the project, or the comment id. */
  ref: string;
  spec: string | null;
}

/** One finding. */
export interface Finding {
  id: string;
  run: string | null;
  agent: string;
  area: string;
  severity: FindingSeverity;
  title: string;
  detail: string;
  evidence: string[];
  status: FindingStatus;
  spec: string | null;
  resolution: string | null;
  createdAt: string;
  updatedAt?: string;
  outcome?: FindingOutcome | null;
  [key: string]: unknown;
}

/** Shape of `.specsfy/findings.json`. */
export interface FindingsFile {
  schema: string;
  runs: FindingRun[];
  items: Finding[];
  [key: string]: unknown;
}

/** Path of the findings file. */
export function findingsFilePath(root: string): string {
  return join(root, ".specsfy", "findings.json");
}

/** Loads the findings file; a missing file yields empty lists. */
export async function readFindings(root: string): Promise<LoadedJson<FindingsFile>> {
  const loaded = await readJsonFile<FindingsFile>(findingsFilePath(root), FINDINGS_SCHEMA, () => ({ schema: FINDINGS_SCHEMA, runs: [], items: [] }));
  if (!Array.isArray(loaded.data.runs)) loaded.data.runs = [];
  if (!Array.isArray(loaded.data.items)) loaded.data.items = [];
  return loaded;
}

function compactDay(at: string): string {
  return at.slice(0, 10).replace(/-/gu, "");
}

function agentName(value: unknown): string {
  const text = String(value ?? "").trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*$/u.test(text)) throw error.usage(`--agent must be a lowercase name such as seguranca; got "${String(value ?? "")}".`);
  return text;
}

function severityOf(value: unknown): FindingSeverity {
  const text = String(value ?? "medium");
  if (!(FINDING_SEVERITIES as readonly string[]).includes(text)) throw error.usage(`--severity must be one of ${FINDING_SEVERITIES.join(", ")}; got "${text}".`);
  return text as FindingSeverity;
}

function specOf(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  const match = /^(\d{1,4})/u.exec(String(value).trim());
  if (!match) throw error.usage(`--spec must start with the spec number, such as 0007; got "${String(value)}".`);
  return match[1]!.padStart(4, "0");
}

function listOf(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).map((item) => item.trim()).filter(Boolean);
  if (typeof value === "string") return value.split(",").map((item) => item.trim()).filter(Boolean);
  return [];
}

/** Input of a checklist execution. */
export interface RunInput {
  agent: unknown;
  checklist: unknown;
  checked?: unknown;
  summary?: unknown;
  at?: string;
}

/**
 * Records one checklist execution with `findings: 0`. Each finding added
 * later with `run` set raises the counter.
 */
export async function recordRun(root: string, input: RunInput): Promise<FindingRun> {
  const loaded = await readFindings(root);
  const agent = agentName(input.agent);
  const checklist = String(input.checklist ?? "").trim();
  if (!/^[a-z0-9][a-z0-9-]*$/u.test(checklist)) throw error.usage(`--checklist must be a short id such as daily or weekly; got "${checklist}".`);
  const checked = input.checked === undefined || input.checked === "" ? 0 : Number(input.checked);
  if (!Number.isInteger(checked) || checked < 0) throw error.usage(`--checked must be a non-negative integer; got "${String(input.checked)}".`);
  const at = input.at ?? nowIso();
  const base = `r-${compactDay(at)}-${at.slice(11, 16).replace(":", "")}-${agent}`;
  const taken = new Set(loaded.data.runs.map((run) => run.id));
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
  const run: FindingRun = { id, agent, checklist, at, checked, findings: 0, summary: typeof input.summary === "string" && input.summary.trim() ? input.summary.trim() : null };
  loaded.data.runs.push(run);
  await writeJsonFile(loaded);
  return run;
}

/** Input of a finding. */
export interface FindingInput {
  run?: unknown;
  agent: unknown;
  area?: unknown;
  severity?: unknown;
  title: unknown;
  detail?: unknown;
  evidence?: unknown;
  spec?: unknown;
  at?: string;
}

/** Records one finding, open. With `run`, the run counter goes up. */
export async function addFinding(root: string, input: FindingInput): Promise<Finding> {
  const loaded = await readFindings(root);
  const title = String(input.title ?? "").trim();
  if (!title) throw error.usage("Missing required option: title");
  const agent = agentName(input.agent);
  const runId = typeof input.run === "string" && input.run.trim() ? input.run.trim() : null;
  const run = runId ? loaded.data.runs.find((item) => item.id === runId) : undefined;
  if (runId && !run) throw error.notFound(`Run not found: ${runId}`);
  const at = input.at ?? nowIso();
  const prefix = `a-${compactDay(at)}-`;
  const used = loaded.data.items.filter((item) => item.id.startsWith(prefix)).map((item) => Number(item.id.slice(prefix.length)) || 0);
  const id = `${prefix}${String(Math.max(0, ...used) + 1).padStart(2, "0")}`;
  const finding: Finding = {
    id,
    run: runId,
    agent,
    area: String(input.area ?? "").trim() || "general",
    severity: severityOf(input.severity),
    title,
    detail: String(input.detail ?? "").trim(),
    evidence: listOf(input.evidence),
    status: "open",
    spec: specOf(input.spec),
    resolution: null,
    createdAt: at,
    outcome: null,
  };
  loaded.data.items.push(finding);
  if (run) run.findings = (Number(run.findings) || 0) + 1;
  await writeJsonFile(loaded);
  return finding;
}

/** Filter of `listFindings`. */
export interface FindingFilter {
  status?: unknown;
  agent?: unknown;
  severity?: unknown;
}

/** Lists findings, newest first, with optional filters. */
export async function listFindings(root: string, filter: FindingFilter = {}): Promise<{ runs: FindingRun[]; items: Finding[]; open: number }> {
  const { data } = await readFindings(root);
  if (filter.status && !(FINDING_STATUSES as readonly string[]).includes(String(filter.status))) throw error.usage(`--status must be one of ${FINDING_STATUSES.join(", ")}.`);
  const items = data.items
    .filter((item) => !filter.status || item.status === filter.status)
    .filter((item) => !filter.agent || item.agent === filter.agent)
    .filter((item) => !filter.severity || item.severity === filter.severity)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
  const runs = data.runs.filter((run) => !filter.agent || run.agent === filter.agent).sort((a, b) => b.at.localeCompare(a.at));
  return { runs, items, open: data.items.filter((item) => item.status === "open").length };
}

/** One finding by id; NOT_FOUND otherwise. */
export async function showFinding(root: string, id: string): Promise<Finding> {
  const { data } = await readFindings(root);
  const found = data.items.find((item) => item.id === id);
  if (!found) throw error.notFound(`Finding not found: ${id}`);
  return found;
}

/** Latest run of each agent and checklist, keyed `agent/checklist`. */
export async function latestRuns(root: string): Promise<Map<string, FindingRun>> {
  const { data } = await readFindings(root);
  const out = new Map<string, FindingRun>();
  for (const run of data.runs) {
    const key = `${run.agent}/${run.checklist}`;
    const current = out.get(key);
    // Ties go to the run recorded last.
    if (!current || run.at >= current.at) out.set(key, run);
  }
  return out;
}

/** Text of the capture or comment born from an approved finding. */
export function findingText(finding: Finding): string {
  return [
    `Achado ${finding.id} do agente Hermes ${finding.agent} (${finding.area}, ${finding.severity}): ${finding.title}`,
    finding.detail,
    finding.evidence.length ? `Locais: ${finding.evidence.join(", ")}` : "",
  ].filter(Boolean).join("\n\n");
}

/** Change requested on a finding. */
export interface FindingChange {
  status?: unknown;
  resolution?: unknown;
  /** Overrides the spec of the finding before approval. */
  spec?: unknown;
}

/**
 * Changes the state of a finding. `approved` creates the capture in the
 * inbox (no spec) or the comment on the spec and stores the reference in
 * `outcome`; approving twice keeps the first outcome. `dismissed` requires a
 * resolution (the reason). `open` reopens and clears the resolution.
 */
export async function setFinding(root: string, id: string, change: FindingChange): Promise<Finding> {
  const loaded = await readFindings(root);
  const finding = loaded.data.items.find((item) => item.id === id);
  if (!finding) throw error.notFound(`Finding not found: ${id}`);
  const status = change.status === undefined ? finding.status : String(change.status);
  if (!(FINDING_STATUSES as readonly string[]).includes(status)) throw error.usage(`--status must be one of ${FINDING_STATUSES.join(", ")}; got "${status}".`);
  const resolution = typeof change.resolution === "string" ? change.resolution.trim() : null;
  if (change.spec !== undefined) finding.spec = specOf(change.spec);
  if (status === "dismissed" && !(resolution || finding.resolution)) throw error.usage("Dismissing a finding requires --resolution with the reason.");
  if (status === "approved" && !finding.outcome) finding.outcome = await approveOutcome(root, finding);
  finding.status = status as FindingStatus;
  if (status === "open") finding.resolution = null;
  else if (resolution) finding.resolution = resolution;
  finding.updatedAt = nowIso();
  await writeJsonFile(loaded);
  return finding;
}

/** Creates the inbox capture or the spec comment of an approved finding. */
async function approveOutcome(root: string, finding: Finding): Promise<FindingOutcome> {
  if (finding.spec) {
    const { resolveSpecPath } = await import("../../core/project.ts");
    const { addComment, specTarget } = await import("./comments.ts");
    const comment = await addComment(root, specTarget(await resolveSpecPath(root, finding.spec)), { text: findingText(finding), author: `hermes:${finding.agent}` });
    return { kind: "comment", ref: comment.id, spec: finding.spec };
  }
  const { executeScriptCommand } = await import("../../engine/script-command.ts");
  const { inboxCaptureDef } = await import("../../cli/commands/lifecycle.ts");
  const { data } = await executeScriptCommand(inboxCaptureDef, {
    title: finding.title,
    input: findingText(finding),
    sources: `.specsfy/findings.json#${finding.id}`,
  }, root);
  if (!data.ok) throw new AppError(ExitCode.GENERIC_ERROR, `The inbox capture of ${finding.id} failed: ${data.stderr || "no output"}`);
  return { kind: "inbox", ref: capturePath(root, data), spec: null };
}

/** Project-relative path of the capture written by the inbox script. */
function capturePath(root: string, data: { result?: unknown }): string {
  const result = data.result && typeof data.result === "object" ? (data.result as Record<string, unknown>) : undefined;
  const raw = typeof data.result === "string" ? data.result : "";
  const candidates = [result?.path, result?.file, result?.capture, ...(raw.match(/\S*specs\/inbox\/\S+\.md/gu) ?? [])];
  for (const value of candidates) {
    if (typeof value !== "string" || !value) continue;
    const index = value.indexOf("specs/inbox/");
    if (index >= 0) return value.slice(index);
    if (value.startsWith(root)) return value.slice(root.length + 1);
  }
  return "specs/inbox/";
}
