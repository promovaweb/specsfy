/**
 * Time entries and timesheet (spec 0028).
 *
 * A task or stage keeps an array of entries in `spec.json`; work outside a
 * spec (MVP, setup, general mockup) goes to `.specsfy/time.json` with a
 * `scope`. `end: null` is an open entry. Opening an entry closes the open
 * entry of the same agent on any other target. `timeGaps` suggests an end for
 * open entries from the Git history, the file modification times and the
 * next entry of the same agent, never past `time.maxEntryHours`. The
 * timesheet splits entries at local midnight in `time.timezone` and counts
 * overlapping intervals of the same agent once in the agent total. Nothing
 * here depends on a server: the CLI, the MCP server, the TUI and the web
 * panel share these functions.
 */
import { readdir, stat } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { error } from "../../app/errors.ts";
import { settingFor } from "../../config/project-settings.ts";
import { scanSpecPaths } from "../spec-paths.ts";
import { readFile } from "node:fs/promises";
import { nowIso, readJsonFile, stampId, toIso, writeJsonFile, type LoadedJson } from "./json-file.ts";
import { currentAgent, currentModel, deduceRole } from "./agents-file.ts";
import { findTask, readSpecFile, specNumber, taskRecord, writeSpecFile, type SpecFile, type TimeEntry } from "./spec-file.ts";

/** Schema of `.specsfy/time.json`. */
export const TIME_SCHEMA = "specsfy.time/1";
/** Scopes of work outside a spec. */
export const SCOPES = ["mvp", "setup", "mockup", "project"] as const;
/** Stages of a spec that receive time entries. */
export const STAGES = ["specify", "validate", "tasks", "implement", "review", "delivery"] as const;
/** Timesheet groupings. */
export const GROUPS = ["day", "week", "spec", "task", "agent", "role"] as const;

/** Content of `.specsfy/time.json`. */
export interface ProjectTimeFile {
  schema: string;
  entries: TimeEntry[];
  [key: string]: unknown;
}

/** Where an entry lives. */
export type TimeTarget =
  | { kind: "task"; specPath: string; spec: string; task: string }
  | { kind: "stage"; specPath: string; spec: string; stage: string }
  | { kind: "scope"; scope: string };

/** An entry with its target, as listed by `time list` and `time gaps`. */
export interface LocatedEntry {
  entry: TimeEntry;
  target: TimeTarget;
}

/** Stable text key of a target: `0007/T003`, `0007/stage:specify`, `scope:mvp`. */
export function targetKey(target: TimeTarget): string {
  if (target.kind === "task") return `${target.spec}/${target.task}`;
  if (target.kind === "stage") return `${target.spec}/stage:${target.stage}`;
  return `scope:${target.scope}`;
}

function publicTarget(target: TimeTarget) {
  if (target.kind === "task") return { kind: target.kind, spec: target.spec, task: target.task };
  if (target.kind === "stage") return { kind: target.kind, spec: target.spec, stage: target.stage };
  return { kind: target.kind, scope: target.scope };
}

/** Entry plus its public target, used in command output. */
export function describeEntry(item: LocatedEntry) {
  return { ...item.entry, target: publicTarget(item.target), key: targetKey(item.target) };
}

function timeFilePath(root: string): string {
  return join(root, ".specsfy", "time.json");
}

async function readTimeFile(root: string): Promise<LoadedJson<ProjectTimeFile>> {
  const loaded = await readJsonFile<ProjectTimeFile>(timeFilePath(root), TIME_SCHEMA, () => ({ schema: TIME_SCHEMA, entries: [] }));
  if (!Array.isArray(loaded.data.entries)) loaded.data.entries = [];
  return loaded;
}

/** Builds a target from command values: a spec with a task or stage, or a scope. */
export async function buildTarget(root: string, input: { specPath?: string; task?: string | null; stage?: unknown; scope?: unknown }): Promise<TimeTarget> {
  if (input.scope !== undefined && input.scope !== null && input.scope !== "") {
    if (input.specPath) throw error.usage("Use either <spec> or --scope, not both.");
    if (!(SCOPES as readonly string[]).includes(String(input.scope))) throw error.usage(`Invalid scope: ${String(input.scope)}. Accepted: ${SCOPES.join(", ")}.`, { accepted: [...SCOPES] });
    return { kind: "scope", scope: String(input.scope) };
  }
  if (!input.specPath) throw error.usage("Missing <spec> (or --scope for work outside a spec).");
  const spec = specNumber(input.specPath);
  if (input.task) {
    if (input.stage) throw error.usage("Use either <task> or --stage, not both.");
    const task = findTask(await readFile(input.specPath, "utf8"), input.task);
    return { kind: "task", specPath: input.specPath, spec, task: task.id };
  }
  const stage = input.stage ? String(input.stage) : null;
  if (!stage) throw error.usage("Missing <task> or --stage for a spec entry.");
  if (!(STAGES as readonly string[]).includes(stage)) throw error.usage(`Invalid stage: ${stage}. Accepted: ${STAGES.join(", ")}.`, { accepted: [...STAGES] });
  return { kind: "stage", specPath: input.specPath, spec, stage };
}

/** Entries array of a target inside a loaded file, created when missing. */
function entriesOf(target: TimeTarget, spec: SpecFile | null, time: ProjectTimeFile | null): TimeEntry[] {
  if (target.kind === "scope") return time!.entries;
  if (target.kind === "task") {
    const record = taskRecord(spec!, target.task, true);
    if (!Array.isArray(record.time)) record.time = [];
    return record.time;
  }
  const stage = (spec!.stages[target.stage] ??= { time: [] });
  if (!Array.isArray(stage.time)) stage.time = [];
  return stage.time;
}

/** Loads the file of a target, lets `fn` change its entries and writes it back when `fn` returns `true`. */
async function mutateTarget<R>(root: string, target: TimeTarget, fn: (entries: TimeEntry[], spec: SpecFile | null) => { result: R; changed: boolean }): Promise<R> {
  if (target.kind === "scope") {
    const loaded = await readTimeFile(root);
    const outcome = fn(entriesOf(target, null, loaded.data), null);
    if (outcome.changed) await writeJsonFile(loaded);
    return outcome.result;
  }
  const loaded = await readSpecFile(target.specPath);
  const outcome = fn(entriesOf(target, loaded.data, null), loaded.data);
  if (outcome.changed) await writeSpecFile(loaded);
  return outcome.result;
}

/** Every entry of the project: every `spec.json` and `.specsfy/time.json`. */
export async function collectEntries(root: string): Promise<LocatedEntry[]> {
  const out: LocatedEntry[] = [];
  for (const specPath of await scanSpecPaths(root)) {
    const loaded = await readSpecFile(specPath);
    if (!loaded.exists) continue;
    const spec = specNumber(specPath);
    for (const [task, record] of Object.entries(loaded.data.tasks)) {
      for (const entry of Array.isArray(record?.time) ? record.time : []) out.push({ entry, target: { kind: "task", specPath, spec, task } });
    }
    for (const [stage, record] of Object.entries(loaded.data.stages)) {
      for (const entry of Array.isArray(record?.time) ? record.time : []) out.push({ entry, target: { kind: "stage", specPath, spec, stage } });
    }
  }
  for (const entry of (await readTimeFile(root)).data.entries) out.push({ entry, target: { kind: "scope", scope: entry.scope ?? "project" } });
  return out.sort((a, b) => a.entry.start.localeCompare(b.entry.start));
}

function sameTarget(a: TimeTarget, b: TimeTarget): boolean {
  return targetKey(a) === targetKey(b);
}

/** Role recorded for a task entry: `spec.json` role, or the deduced one. */
async function roleOf(target: TimeTarget, explicit?: unknown): Promise<string | null> {
  if (typeof explicit === "string" && explicit) return explicit;
  if (target.kind === "stage") return "specification";
  if (target.kind === "scope") return target.scope === "mockup" ? "interface" : "orchestrator";
  const record = taskRecord((await readSpecFile(target.specPath)).data, target.task);
  if (record?.role) return record.role;
  return deduceRole(await readFile(target.specPath, "utf8"), target.task);
}

/** Input shared by `startEntry` and `addEntry`. */
export interface EntryInput {
  agent?: unknown;
  model?: unknown;
  role?: unknown;
  note?: unknown;
}

/**
 * Opens an entry on `target`. The open entry of the same agent on any other
 * target is closed first and returned in `closed`. When the same agent
 * already has an open entry on this target, it is returned unchanged.
 */
export async function startEntry(root: string, target: TimeTarget, input: EntryInput = {}, now: string = nowIso()): Promise<{ entry: TimeEntry; target: ReturnType<typeof publicTarget>; closed: ReturnType<typeof describeEntry>[]; already_open: boolean }> {
  const agent = currentAgent(input.agent);
  const all = await collectEntries(root);
  const existing = all.find((item) => item.entry.end === null && item.entry.agent === agent && sameTarget(item.target, target));
  const closed: ReturnType<typeof describeEntry>[] = [];
  for (const item of all.filter((candidate) => candidate.entry.end === null && candidate.entry.agent === agent && !sameTarget(candidate.target, target))) {
    await mutateTarget(root, item.target, (entries) => {
      const found = entries.find((entry) => entry.id === item.entry.id);
      if (found) found.end = now < found.start ? found.start : now;
      return { result: undefined, changed: Boolean(found) };
    });
    closed.push(describeEntry({ entry: { ...item.entry, end: now < item.entry.start ? item.entry.start : now }, target: item.target }));
  }
  if (existing) return { entry: existing.entry, target: publicTarget(target), closed, already_open: true };
  const taken = new Set(all.map((item) => item.entry.id));
  const entry: TimeEntry = {
    id: stampId("t", now, taken),
    start: now,
    end: null,
    agent,
    model: currentModel(input.model),
    role: await roleOf(target, input.role),
    source: "recorded",
    note: typeof input.note === "string" && input.note ? input.note : null,
    ...(target.kind === "scope" ? { scope: target.scope } : {}),
  };
  await mutateTarget(root, target, (entries) => {
    entries.push(entry);
    return { result: undefined, changed: true };
  });
  return { entry, target: publicTarget(target), closed, already_open: false };
}

/**
 * Closes the open entry of `target`: the one of the given agent, otherwise
 * the most recent open entry. NOT_FOUND when the target has none.
 */
export async function stopEntry(root: string, target: TimeTarget, input: { agent?: unknown; note?: unknown } = {}, now: string = nowIso()): Promise<{ entry: TimeEntry; target: ReturnType<typeof publicTarget> }> {
  const agent = currentAgent(input.agent);
  const entry = await mutateTarget(root, target, (entries) => {
    const open = entries.filter((item) => item.end === null);
    const found = open.find((item) => item.agent === agent) ?? open.at(-1);
    if (!found) return { result: null, changed: false };
    found.end = now < found.start ? found.start : now;
    if (typeof input.note === "string" && input.note) found.note = input.note;
    return { result: { ...found }, changed: true };
  });
  if (!entry) throw error.notFound(`No open time entry on ${targetKey(target)}.`, { target: publicTarget(target) });
  return { entry, target: publicTarget(target) };
}

/** Closes the open entries of `target` silently; used by the automatic tracking. */
export async function stopIfOpen(root: string, target: TimeTarget, agent: string, now: string = nowIso()): Promise<TimeEntry | null> {
  try {
    return (await stopEntry(root, target, { agent }, now)).entry;
  } catch {
    return null;
  }
}

/** Records a retroactive entry with start and end (`source: "manual"`). */
export async function addEntry(root: string, target: TimeTarget, start: string, end: string, input: EntryInput = {}): Promise<{ entry: TimeEntry; target: ReturnType<typeof publicTarget> }> {
  const from = toIso(start, "start");
  const to = toIso(end, "end");
  if (to <= from) throw error.usage("--end must be after --start.");
  const taken = new Set((await collectEntries(root)).map((item) => item.entry.id));
  const entry: TimeEntry = {
    id: stampId("t", from, taken),
    start: from,
    end: to,
    agent: currentAgent(input.agent),
    model: currentModel(input.model),
    role: await roleOf(target, input.role),
    source: "manual",
    note: typeof input.note === "string" && input.note ? input.note : null,
    ...(target.kind === "scope" ? { scope: target.scope } : {}),
  };
  await mutateTarget(root, target, (entries) => {
    entries.push(entry);
    return { result: undefined, changed: true };
  });
  return { entry, target: publicTarget(target) };
}

/** Records the accepted end of an entry, with `source` `suggested` or `manual`. */
export async function fixEntry(root: string, target: TimeTarget, entryId: string, end: string, source: unknown = "manual"): Promise<{ entry: TimeEntry; target: ReturnType<typeof publicTarget> }> {
  if (source !== "suggested" && source !== "manual") throw error.usage(`Invalid source: ${String(source)}. Accepted: suggested, manual.`);
  const to = toIso(end, "end");
  const entry = await mutateTarget(root, target, (entries) => {
    const found = entries.find((item) => item.id === entryId);
    if (!found) return { result: null, changed: false };
    if (to < found.start) throw error.usage(`--end ${to} is before the start of the entry (${found.start}).`);
    found.end = to;
    found.source = source;
    return { result: { ...found }, changed: true };
  });
  if (!entry) throw error.notFound(`Time entry not found on ${targetKey(target)}: ${entryId}`);
  return { entry, target: publicTarget(target) };
}

/** Settings used by the time functions. */
export interface TimeSettings {
  timezone: string;
  maxEntryHours: number;
  autoTrack: boolean;
}

/**
 * Reads `time.*` with the machine timezone as fallback. With `root`, a key
 * in the project settings (`.specsfy/settings.json`) wins over the user one.
 */
export function timeSettings(root?: string | null): TimeSettings {
  const zone = String(settingFor("time.timezone", root) ?? "").trim();
  const hours = Number(settingFor("time.maxEntryHours", root));
  return {
    timezone: zone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    maxEntryHours: Number.isFinite(hours) && hours > 0 ? hours : 8,
    autoTrack: settingFor("time.autoTrack", root) !== false,
  };
}

function git(root: string, args: string[]): string | null {
  try {
    const run = Bun.spawnSync(["git", "-C", root, ...args], { stdout: "pipe", stderr: "ignore" });
    return run.exitCode === 0 ? run.stdout.toString() : null;
  } catch {
    return null;
  }
}

/** Earliest commit after `start` touching the spec folder or citing the task. */
function commitAfter(root: string, item: LocatedEntry): string | null {
  if (item.target.kind === "scope") return null;
  const since = item.entry.start;
  const dates: string[] = [];
  const folder = relative(root, dirname(item.target.specPath)) || ".";
  const byPath = git(root, ["log", `--since=${since}`, "--format=%cI", "--", folder]);
  if (byPath) dates.push(...byPath.split("\n").filter(Boolean));
  if (item.target.kind === "task") {
    const byTask = git(root, ["log", `--since=${since}`, "--format=%cI", `--grep=${item.target.task}`]);
    if (byTask) dates.push(...byTask.split("\n").filter(Boolean));
  }
  const after = dates.map((date) => Date.parse(date)).filter((ms) => Number.isFinite(ms) && ms > Date.parse(since)).sort((a, b) => a - b);
  return after.length ? nowIso(new Date(after[0]!)) : null;
}

async function filesOf(directory: string): Promise<string[]> {
  try {
    const out: string[] = [];
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) out.push(...(await filesOf(path)));
      else if (entry.isFile() && !["spec.json", "feedback.json"].includes(entry.name)) out.push(path);
    }
    return out;
  } catch {
    return [];
  }
}

/** Latest modification after `start` of the spec files and the files changed in the worktree. */
async function lastModification(root: string, item: LocatedEntry): Promise<string | null> {
  const files = new Set<string>();
  if (item.target.kind !== "scope") for (const file of await filesOf(dirname(item.target.specPath))) files.add(file);
  const changed = git(root, ["status", "--porcelain", "--untracked-files=all"]);
  for (const line of changed?.split("\n") ?? []) {
    const name = line.slice(3).trim().split(" -> ").at(-1);
    if (name && !/(^|\/)(spec|feedback|time|agents|project)\.json$/u.test(name)) files.add(join(root, name));
  }
  const start = Date.parse(item.entry.start) + 1000;
  let latest = 0;
  for (const file of files) {
    try {
      const mtime = (await stat(file)).mtimeMs;
      if (mtime > start && mtime > latest) latest = mtime;
    } catch {
      // Removed file: nothing to read.
    }
  }
  return latest ? nowIso(new Date(latest)) : null;
}

/** One open entry with its suggested end. */
export interface GapSuggestion {
  entry: ReturnType<typeof describeEntry>;
  suggestion: { end: string; basis: "git-commit" | "file-mtime" | "next-entry" | "max-hours"; capped: boolean };
}

/**
 * Lists open entries and suggests an end for each one: the next Git commit
 * touching the spec or citing the task, then the last modification of the
 * touched files, then the start of the next entry of the same agent. The
 * suggestion never passes `maxEntryHours` after the start nor the present.
 */
export async function timeGaps(root: string, settings: TimeSettings = timeSettings(root), now: string = nowIso()): Promise<GapSuggestion[]> {
  const all = await collectEntries(root);
  const out: GapSuggestion[] = [];
  for (const item of all.filter((candidate) => candidate.entry.end === null)) {
    const next = all
      .filter((other) => other.entry.agent === item.entry.agent && other.entry.start > item.entry.start && other.entry.id !== item.entry.id)
      .map((other) => other.entry.start)[0] ?? null;
    let basis: GapSuggestion["suggestion"]["basis"] = "max-hours";
    let end: string | null = commitAfter(root, item);
    if (end) basis = "git-commit";
    else if ((end = await lastModification(root, item))) basis = "file-mtime";
    else if ((end = next)) basis = "next-entry";
    const cap = nowIso(new Date(Math.min(Date.parse(item.entry.start) + settings.maxEntryHours * 3_600_000, Date.parse(now))));
    let capped = false;
    if (!end || end > cap) {
      capped = Boolean(end);
      end = cap;
      if (basis !== "max-hours" && !capped) basis = "max-hours";
    }
    out.push({ entry: describeEntry(item), suggestion: { end, basis, capped } });
  }
  return out;
}

/** Entries of the project, optionally of one spec or only open ones. */
export async function listEntries(root: string, filter: { specPath?: string; open?: boolean } = {}) {
  const spec = filter.specPath ? specNumber(filter.specPath) : null;
  return (await collectEntries(root))
    .filter((item) => !spec || (item.target.kind !== "scope" && item.target.spec === spec))
    .filter((item) => !filter.open || item.entry.end === null)
    .map(describeEntry);
}

// --- Timesheet ---------------------------------------------------------------

/** Asserts that `zone` is an IANA timezone known to the runtime. */
export function assertTimezone(zone: string): string {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return zone;
  } catch {
    throw error.usage(`Unknown timezone: ${zone}. Use an IANA name such as America/Sao_Paulo or UTC.`);
  }
}

const formatters = new Map<string, Intl.DateTimeFormat>();
function parts(ms: number, zone: string): number[] {
  let format = formatters.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
    formatters.set(zone, format);
  }
  const map = Object.fromEntries(format.formatToParts(new Date(ms)).map((part) => [part.type, part.value]));
  return [Number(map.year), Number(map.month), Number(map.day), Number(map.hour) % 24, Number(map.minute), Number(map.second)];
}

function offset(ms: number, zone: string): number {
  const [y, m, d, h, mi, s] = parts(ms, zone);
  return Date.UTC(y!, m! - 1, d!, h!, mi!, s!) - Math.floor(ms / 1000) * 1000;
}

/** Local calendar day (`YYYY-MM-DD`) of an instant in `zone`. */
export function localDay(ms: number, zone: string): string {
  const [y, m, d] = parts(ms, zone);
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Instant of the local midnight that follows `ms` in `zone`. */
function nextMidnight(ms: number, zone: string): number {
  const [y, m, d] = parts(ms, zone);
  const wall = Date.UTC(y!, m! - 1, d! + 1);
  let guess = wall - offset(wall, zone);
  guess = wall - offset(guess, zone);
  return guess <= ms ? ms + 86_400_000 : guess;
}

/** ISO week key (`2026-W49`) of a `YYYY-MM-DD` day. */
export function isoWeek(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(Date.UTC(y!, m! - 1, d!));
  const weekday = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - weekday);
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((date.getTime() - yearStart) / 86_400_000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

interface Segment {
  item: LocatedEntry;
  day: string;
  start: number;
  end: number;
}

/** Splits an entry at each local midnight. */
function segments(item: LocatedEntry, zone: string): Segment[] {
  const out: Segment[] = [];
  let start = Date.parse(item.entry.start);
  const end = Date.parse(item.entry.end!);
  while (start < end) {
    const cut = Math.min(end, nextMidnight(start, zone));
    out.push({ item, day: localDay(start, zone), start, end: cut });
    start = cut;
  }
  return out;
}

/** Seconds covered by the union of intervals (overlaps count once). */
function unionSeconds(intervals: Array<{ start: number; end: number }>): number {
  const sorted = [...intervals].sort((a, b) => a.start - b.start);
  let total = 0;
  let current: { start: number; end: number } | null = null;
  for (const interval of sorted) {
    if (!current || interval.start > current.end) {
      if (current) total += current.end - current.start;
      current = { ...interval };
    } else current.end = Math.max(current.end, interval.end);
  }
  if (current) total += current.end - current.start;
  return Math.round(total / 1000);
}

function byAgent(list: Segment[]): Record<string, number> {
  const groups = new Map<string, Segment[]>();
  for (const segment of list) groups.set(segment.item.entry.agent, [...(groups.get(segment.item.entry.agent) ?? []), segment]);
  return Object.fromEntries([...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([agent, items]) => [agent, unionSeconds(items)]));
}

function rawSeconds(list: Segment[]): number {
  return Math.round(list.reduce((total, segment) => total + segment.end - segment.start, 0) / 1000);
}

/** Options of `timesheet`. */
export interface TimesheetOptions {
  from?: string;
  to?: string;
  group?: string;
  timezone?: string;
}

function assertDay(value: string | undefined, name: string): string | null {
  if (value === undefined || value === "") return null;
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value) || !Number.isFinite(Date.parse(`${value}T00:00:00Z`))) throw error.usage(`--${name} must be a date such as 2026-12-06; got "${value}".`);
  return value;
}

/**
 * Timesheet of the project: `{ range, timezone, totals, groups[], entries[], open[] }`.
 * Closed entries are split by local day; `from` and `to` are inclusive local
 * days. Group seconds are raw sums; the agent breakdown of each group and of
 * the totals counts overlapping intervals of the same agent once.
 */
export async function timesheet(root: string, options: TimesheetOptions = {}, settings: TimeSettings = timeSettings(root)) {
  const zone = assertTimezone(options.timezone || settings.timezone);
  const group = options.group ?? "day";
  if (!(GROUPS as readonly string[]).includes(group)) throw error.usage(`Invalid group: ${group}. Accepted: ${GROUPS.join(", ")}.`, { accepted: [...GROUPS] });
  const from = assertDay(options.from, "from");
  const to = assertDay(options.to, "to");
  if (from && to && from > to) throw error.usage("--from must not be after --to.");
  const all = await collectEntries(root);
  const closed = all.filter((item) => item.entry.end !== null && item.entry.end > item.entry.start);
  const segs = closed.flatMap((item) => segments(item, zone)).filter((segment) => (!from || segment.day >= from) && (!to || segment.day <= to));
  const overlapping = new Set<string>();
  const perAgent = new Map<string, Segment[]>();
  for (const segment of segs) perAgent.set(segment.item.entry.agent, [...(perAgent.get(segment.item.entry.agent) ?? []), segment]);
  for (const list of perAgent.values()) {
    const sorted = [...list].sort((a, b) => a.start - b.start);
    let reach: Segment | null = null;
    for (const segment of sorted) {
      if (reach && segment.start < reach.end && segment.item.entry.id !== reach.item.entry.id) {
        overlapping.add(segment.item.entry.id);
        overlapping.add(reach.item.entry.id);
      }
      if (!reach || segment.end > reach.end) reach = segment;
    }
  }
  const keyOf = (segment: Segment): string => {
    const { entry, target } = segment.item;
    switch (group) {
      case "day": return segment.day;
      case "week": return isoWeek(segment.day);
      case "spec": return target.kind === "scope" ? `scope:${target.scope}` : target.spec;
      case "task": return targetKey(target);
      case "agent": return entry.agent;
      default: return entry.role ?? "none";
    }
  };
  const grouped = new Map<string, Segment[]>();
  for (const segment of segs) grouped.set(keyOf(segment), [...(grouped.get(keyOf(segment)) ?? []), segment]);
  const groups = [...grouped].sort((a, b) => a[0].localeCompare(b[0])).map(([key, list]) => ({
    key,
    seconds: rawSeconds(list),
    entries: new Set(list.map((segment) => segment.item.entry.id)).size,
    agents: byAgent(list),
  }));
  const agents = byAgent(segs);
  const raw = rawSeconds(segs);
  const counted = Object.values(agents).reduce((total, value) => total + value, 0);
  const inRange = new Map<string, Segment[]>();
  for (const segment of segs) inRange.set(segment.item.entry.id, [...(inRange.get(segment.item.entry.id) ?? []), segment]);
  return {
    range: { from, to },
    timezone: zone,
    group,
    totals: { seconds: counted, raw_seconds: raw, overlap_seconds: raw - counted, entries: inRange.size, agents },
    groups,
    entries: [...inRange.values()].map((list) => ({
      ...describeEntry(list[0]!.item),
      seconds: rawSeconds(list),
      days: [...new Set(list.map((segment) => segment.day))],
      overlap: overlapping.has(list[0]!.item.entry.id),
    })),
    open: all.filter((item) => item.entry.end === null).map(describeEntry),
  };
}
