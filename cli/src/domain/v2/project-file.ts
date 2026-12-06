/**
 * `.specsfy/project.json`: flow, phase and stack of a v2 project (spec 0026).
 *
 * Without the file the project runs the `classic` flow, the v1 one: no new
 * stage is required and no new gate fails. In the `mockup-first` flow the
 * phases go `mvp` → `specification` → `mockup` → `backend` → `delivered`.
 * A phase change moves one step forward when its conditions pass; any other
 * move, or a move with failing conditions, needs `force` with a reason, and
 * the history records the exception.
 *
 * `serverTaskViolations` is the rule of the `mockup` phase: open tasks that
 * create migrations, models, controllers, server routes or queues belong to
 * the `backend` phase.
 */
import { basename, join, relative, resolve } from "node:path";
import { error } from "../../app/errors.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { AppError } from "../../app/errors.ts";
import { scanSpecs } from "../progress.ts";
import { parseTasks } from "../progress.ts";
import { nowIso, readJsonFile, writeJsonFile, type LoadedJson } from "./json-file.ts";
import { currentAgent } from "./agents-file.ts";
import { openFeedback } from "./feedback.ts";

/** Schema name and version written by this binary. */
export const PROJECT_SCHEMA = "specsfy.project/1";
export const FLOWS = ["classic", "mockup-first"] as const;
export const PHASES = ["mvp", "specification", "mockup", "backend", "delivered"] as const;
export const ORIGINS = ["new", "existing"] as const;
export const BACKENDS = ["laravel-php", "laravel-go", "laravel-rust"] as const;
export const MVP_MODES = ["interview", "code", "skipped"] as const;
export type Flow = (typeof FLOWS)[number];
export type Phase = (typeof PHASES)[number];

/** One phase change. */
export interface PhaseChange {
  at: string;
  from: Phase | null;
  to: Phase;
  by: string;
  forced: boolean;
  reason: string | null;
}

/** Content of `.specsfy/project.json`. */
export interface ProjectFile {
  schema: string;
  /** Display name of the project (panel and `project show`); the folder name when absent. */
  name?: string | null;
  flow: Flow;
  phase: Phase | null;
  origin: (typeof ORIGINS)[number] | null;
  stack: { backend: string | null; frontend: string | null; styling: string | null; kits: string[]; [key: string]: unknown };
  mvp: { mode: (typeof MVP_MODES)[number]; file: string; completedAt: string | null; [key: string]: unknown };
  mockup: { approvedAt: string | null; approvedBy: string | null; note: string | null; [key: string]: unknown };
  history: PhaseChange[];
  [key: string]: unknown;
}

/** Display name: `name` of `project.json` when set, else the folder name. */
export function projectDisplayName(root: string, data: Pick<ProjectFile, "name"> | null | undefined): string {
  const name = typeof data?.name === "string" ? data.name.trim() : "";
  return name || basename(resolve(root));
}

/** Path of `.specsfy/project.json`. */
export function projectFilePath(root: string): string {
  return join(root, ".specsfy", "project.json");
}

function defaults(): ProjectFile {
  return {
    schema: PROJECT_SCHEMA,
    flow: "classic",
    phase: null,
    origin: null,
    stack: { backend: null, frontend: null, styling: null, kits: [] },
    mvp: { mode: "interview", file: "MVP.md", completedAt: null },
    mockup: { approvedAt: null, approvedBy: null, note: null },
    history: [],
  };
}

/** Reads `.specsfy/project.json`; a missing file yields the `classic` flow. */
export async function readProjectFile(root: string): Promise<LoadedJson<ProjectFile>> {
  const loaded = await readJsonFile<ProjectFile>(projectFilePath(root), PROJECT_SCHEMA, defaults);
  const data = loaded.data;
  if (!(FLOWS as readonly string[]).includes(data.flow)) {
    throw error.usage(`${loaded.path}: invalid flow "${String(data.flow)}". Accepted: ${FLOWS.join(", ")}.`, { accepted: [...FLOWS] });
  }
  if (data.phase !== null && !(PHASES as readonly string[]).includes(data.phase)) {
    throw error.usage(`${loaded.path}: invalid phase "${String(data.phase)}". Accepted: ${PHASES.join(", ")}.`, { accepted: [...PHASES] });
  }
  data.stack = { ...defaults().stack, ...(data.stack ?? {}) };
  data.mvp = { ...defaults().mvp, ...(data.mvp ?? {}) };
  data.mockup = { ...defaults().mockup, ...(data.mockup ?? {}) };
  if (!Array.isArray(data.history)) data.history = [];
  return loaded;
}

function pick<T extends string>(value: unknown, accepted: readonly T[], name: string, fallback: T | null): T | null {
  if (value === undefined || value === null || value === "") return fallback;
  if (!(accepted as readonly string[]).includes(String(value))) throw error.usage(`Invalid ${name}: ${String(value)}. Accepted: ${accepted.join(", ")}.`, { accepted: [...accepted] });
  return value as T;
}

/** Creates `.specsfy/project.json`; refuses when it already exists. */
export async function initProject(root: string, input: { flow?: unknown; backend?: unknown; origin?: unknown; mvp?: unknown; name?: unknown }): Promise<ProjectFile & { path: string }> {
  const loaded = await readProjectFile(root);
  if (loaded.exists) throw error.usage(`${relative(root, loaded.path)} already exists. Use project phase to move between phases.`, { path: loaded.path });
  const flow = pick(input.flow, FLOWS, "flow", "mockup-first")!;
  const data = loaded.data;
  if (input.name !== undefined && input.name !== null) {
    const name = String(input.name).trim();
    if (!name) throw error.usage("--name needs a non-empty name.");
    data.name = name;
  }
  data.flow = flow;
  data.origin = pick(input.origin, ORIGINS, "origin", "new");
  data.stack.backend = pick(input.backend, BACKENDS, "backend", flow === "mockup-first" ? "laravel-php" : null);
  if (flow === "mockup-first") {
    data.stack.frontend = "inertia-react";
    data.stack.styling = "tailwind";
    data.stack.kits = ["shadcn", "reui", "kokonut-ui"];
    data.mvp.mode = pick(input.mvp, MVP_MODES, "mvp mode", data.origin === "existing" ? "code" : "interview")!;
    data.phase = data.mvp.mode === "skipped" ? "specification" : "mvp";
    data.history.push({ at: nowIso(), from: null, to: data.phase, by: currentAgent(), forced: false, reason: null });
  }
  await writeJsonFile(loaded);
  return { ...data, path: loaded.path };
}

/** One condition of the next phase change. */
export interface PhaseCondition {
  id: string;
  ok: boolean;
  message: string;
  /** Number behind the condition (defined specs, open suggestions, open specs), when there is one. */
  count?: number;
}

/** Phase after `phase` in the `mockup-first` order, or `null` at the end. */
export function nextPhase(phase: Phase | null): Phase | null {
  if (phase === null) return PHASES[0];
  return PHASES[PHASES.indexOf(phase) + 1] ?? null;
}

/** Conditions to leave `from` for the next phase. */
export async function phaseConditions(root: string, file: ProjectFile, from: Phase | null): Promise<PhaseCondition[]> {
  switch (from) {
    case "mvp":
      return [{
        id: "mvp-done",
        ok: file.mvp.mode === "skipped" || Boolean(file.mvp.completedAt),
        message: file.mvp.mode === "skipped" ? "The MVP stage was skipped." : file.mvp.completedAt ? `MVP completed at ${file.mvp.completedAt}.` : `The MVP (${file.mvp.file}) is not completed: mvp.completedAt is empty.`,
      }];
    case "specification": {
      const specs = await scanSpecs(root);
      const defined = specs.filter((spec) => spec.definition_gate.toLowerCase() === "passed").length;
      return [{ id: "specs-defined", ok: defined > 0, count: defined, message: defined ? `${defined} spec(s) with the Definition Gate passed.` : "No spec has the Definition Gate passed yet." }];
    }
    case "mockup": {
      // With rounds, only the suggestions of the approved specs count: a
      // later round already planned does not hold the phase back.
      const approved = Array.isArray(file.mockup.specs) ? (file.mockup.specs as unknown[]).map(String) : [];
      const open = (await openFeedback(root)).filter((item) => !file.mockup.approvedAt || !approved.length || (item.spec !== null && approved.includes(item.spec)));
      return [{
        id: "mockup-approved",
        ok: Boolean(file.mockup.approvedAt),
        message: file.mockup.approvedAt ? `Mockup approved at ${file.mockup.approvedAt}${file.mockup.approvedBy ? ` by ${file.mockup.approvedBy}` : ""}.` : "The mockup has no recorded approval (mockup.approvedAt).",
      }, {
        id: "no-open-suggestions",
        ok: open.length === 0,
        count: open.length,
        message: open.length ? `${open.length} mockup suggestion(s) open or planned: ${open.map((item) => item.id).join(", ")}.` : "No mockup suggestion open or planned.",
      }];
    }
    case "backend": {
      const specs = await scanSpecs(root);
      const open = specs.filter((spec) => spec.status.toLowerCase() !== "complete").map((spec) => spec.slug);
      return [{ id: "specs-complete", ok: specs.length > 0 && open.length === 0, count: open.length, message: !specs.length ? "The project has no spec." : open.length ? `Specs not complete: ${open.join(", ")}.` : "Every spec is complete." }];
    }
    default:
      return [];
  }
}

/** Overview returned by `project show`. */
export interface ProjectView {
  /** Display name: `name` of `project.json`, else the folder name. */
  name: string;
  /** `project` when `name` comes from `project.json`, `folder` otherwise. */
  nameSource: "project" | "folder";
  path: string;
  exists: boolean;
  readOnly: boolean;
  flow: Flow;
  phase: Phase | null;
  origin: string | null;
  stack: ProjectFile["stack"];
  mvp: ProjectFile["mvp"];
  mockup: ProjectFile["mockup"];
  next: { phase: Phase | null; ready: boolean; conditions: PhaseCondition[] };
  history: PhaseChange[];
}

/** Flow, phase, stack and what is missing for the next phase. */
export async function showProject(root: string): Promise<ProjectView> {
  const loaded = await readProjectFile(root);
  const data = loaded.data;
  const target = data.flow === "mockup-first" ? nextPhase(data.phase) : null;
  const conditions = target ? await phaseConditions(root, data, data.phase) : [];
  return {
    name: projectDisplayName(root, data),
    nameSource: typeof data.name === "string" && data.name.trim() ? "project" : "folder",
    path: loaded.path,
    exists: loaded.exists,
    readOnly: loaded.readOnly,
    flow: data.flow,
    phase: data.phase,
    origin: data.origin,
    stack: data.stack,
    mvp: data.mvp,
    mockup: data.mockup,
    next: { phase: target, ready: Boolean(target) && conditions.every((item) => item.ok), conditions },
    history: data.history,
  };
}

/**
 * Moves the project to `to`. One step forward with passing conditions is
 * accepted; anything else exits with GATE_FAILED unless `force` is given with
 * a reason, recorded in the history.
 */
export async function changePhase(root: string, to: unknown, input: { force?: boolean; reason?: unknown; by?: unknown }): Promise<{ from: Phase | null; to: Phase; forced: boolean; conditions: PhaseCondition[]; change: PhaseChange }> {
  const target = pick(to, PHASES, "phase", null);
  if (!target) throw error.usage(`Missing phase. Accepted: ${PHASES.join(", ")}.`);
  const loaded = await readProjectFile(root);
  const data = loaded.data;
  if (data.flow !== "mockup-first") {
    throw error.usage(`The ${data.flow} flow has no phases. Create .specsfy/project.json with "project init --flow mockup-first" first.`, { flow: data.flow });
  }
  const reason = typeof input.reason === "string" && input.reason.trim() ? input.reason.trim() : null;
  if (input.force && !reason) throw error.usage("--force requires --reason with the motive of the exception.");
  const from = data.phase;
  if (from === target) throw error.usage(`The project is already in the ${target} phase.`);
  const step = nextPhase(from) === target;
  const conditions = step ? await phaseConditions(root, data, from) : [{ id: "order", ok: false, message: `${target} is not the phase after ${from ?? "none"} (${PHASES.join(" → ")}).` }];
  const failing = conditions.filter((item) => !item.ok);
  if (failing.length && !input.force) {
    throw new AppError(ExitCode.GATE_FAILED, `Cannot move from ${from ?? "none"} to ${target}: ${failing.map((item) => item.message).join(" ")} Use --force --reason to record an exception.`, { from, to: target, conditions });
  }
  const change: PhaseChange = { at: nowIso(), from, to: target, by: currentAgent(input.by), forced: failing.length > 0, reason };
  data.phase = target;
  data.history.push(change);
  await writeJsonFile(loaded);
  return { from, to: target, forced: change.forced, conditions, change };
}

/** Pattern of task text that belongs to the backend phase. */
const SERVER_TASK = new RegExp([
  String.raw`\[(MIGRATION|BACKEND|API|QUEUE|JOB)\]`,
  String.raw`\bmigrations?\b`, String.raw`\bmigra[cç](?:ão|ões|ao|oes)\b`,
  String.raw`\bmodels?\b`, String.raw`\beloquent\b`,
  String.raw`\bcontrollers?\b`, String.raw`\bcontroladora?s?\b`,
  String.raw`\bserver routes?\b`, String.raw`\brotas? (?:de|do) servidor\b`, String.raw`routes/(?:web|api)\.php`,
  String.raw`\bqueues?\b`, String.raw`\bfilas?\b`, String.raw`\bjobs?\b`,
  String.raw`database/migrations`, String.raw`app/Models`, String.raw`app/Http/Controllers`, String.raw`app/Jobs`,
].join("|"), "iu");

const SERVER_PHASE_HEADING = /^#{3,6}\s+Fase de servidor\b/iu;
const INTERFACE_PHASE_HEADING = /^#{3,6}\s+Fase de interface\b/iu;

/** Phase heading (`interface`, `server` or `other`) each line of the spec sits under. */
function phaseOfLines(content: string): Array<"interface" | "server" | "other"> {
  let current: "interface" | "server" | "other" = "other";
  return content.split("\n").map((line) => {
    if (/^#{1,6}\s/u.test(line)) current = SERVER_PHASE_HEADING.test(line) ? "server" : INTERFACE_PHASE_HEADING.test(line) ? "interface" : "other";
    return current;
  });
}

/**
 * Open tasks of a spec that create server code, refused in the `mockup`
 * phase. A task under `#### Fase de servidor` is planned for the backend
 * phase, as the template asks, and never fails; a server task mixed in
 * `#### Fase de interface` fails. In a spec without the server phase
 * heading, every other open server task fails as before.
 */
export function serverTaskViolations(content: string): Array<{ task: string; text: string; line_number: number }> {
  const phases = phaseOfLines(content);
  const hasServerPhase = phases.includes("server");
  return parseTasks(content)
    .filter((task) => {
      if (task.status === "done" || !SERVER_TASK.test(task.text)) return false;
      const phase = phases[task.line_number - 1] ?? "other";
      return phase === "interface" || (phase === "other" && !hasServerPhase);
    })
    .map((task) => ({ task: task.id, text: task.text, line_number: task.line_number }));
}
