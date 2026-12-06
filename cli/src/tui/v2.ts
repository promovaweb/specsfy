/**
 * Read model of the v2 project data shown by the TUI (spec 0037).
 *
 * The web panel reads the project through `src/server/views.ts`; the TUI is
 * its short version and reads the same domain modules of `src/domain/v2/`
 * and the same server supervisor of `src/server/processes.ts`, so the two
 * surfaces never disagree. `loadV2` builds one snapshot with the phase of
 * the project, the tasks in progress (with the open time entry, when there
 * is one, so the screens can run the clock), per-spec counters of comments,
 * review tasks and flags, the time totals, the agents file, the servers and
 * the mockup and Storybook counters, and the short timeline digest of
 * spec 0041 (version in preparation, done, in progress, ahead, you are here).
 *
 * Every read is read-only: a project without `.specsfy/` (classic flow)
 * yields an empty snapshot and no file is created. `v2Fingerprint` stats the
 * v2 files so the project store reloads when one of them changes, also when
 * another terminal or the web panel wrote it.
 */
import { migrationNotice } from "../domain/v2/migrate-v1.ts";
import { stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { scanSpecs } from "../domain/progress.ts";
import { scanSpecPaths } from "../domain/spec-paths.ts";
import { readSpecFile, specNumber, taskViews, type TaskView, type TimeEntry } from "../domain/v2/spec-file.ts";
import { showProject, type ProjectView } from "../domain/v2/project-file.ts";
import { assertTimezone, collectEntries, isoWeek, localDay, timeSettings } from "../domain/v2/time.ts";
import { showAgents } from "../domain/v2/agents-file.ts";
import { hasStorybook, scanStorybook } from "../domain/v2/storybook.ts";
import { feedbackItems, secondsOf } from "../server/views.ts";
import { serversStatus } from "../server/processes.ts";
import type { ServerStatus } from "../server/contract.ts";
import { buildTimeline } from "../domain/v2/timeline.ts";

/** One task in progress, with the open time entry when it has one. */
export interface ActiveWork {
  /** Spec number, such as `0007`. */
  spec: string;
  specSlug: string;
  specTitle: string;
  /** Absolute path of `spec.md`. */
  specPath: string;
  task: string;
  text: string;
  flag: string | null;
  agent: string | null;
  /** Start of the open entry (ISO), or `null` when the clock is not running. */
  since: string | null;
  /** Open comments (open or planned) of the spec. */
  comments: number;
  /** Review tasks of the spec not done yet. */
  reviews: number;
}

/** Counters of one spec, keyed by the absolute path of its `spec.md`. */
export interface SpecCounters {
  comments: number;
  reviews: number;
  flagged: number;
  activeTask: string | null;
}

/** Short form of the timeline (spec 0041) shown on the Overview. */
export interface TimelineDigest {
  /** Version in preparation (planned or unreleased), or `null`. */
  version: string | null;
  status: "planned" | "unreleased" | null;
  /** Target date of the version, when one was set. */
  target: string | null;
  /** Open specs and tasks of the version. */
  remaining: { specs: number; tasks: number } | null;
  /** Events of the three zones. */
  done: number;
  now: number;
  next: number;
  /** "You are here": phase, current milestone and MVP coverage. */
  phase: string | null;
  milestone: { id: string; title: string; specs: number; done: number } | null;
  mvp: { total: number; delivered: number; percent: number | null };
}

/** v2 data of the project, as the TUI shows it. */
export interface V2Snapshot {
  /** `project show`, or `null` when `.specsfy/project.json` does not exist. */
  project: ProjectView | null;
  active: ActiveWork[];
  specs: Record<string, SpecCounters>;
  time: { todaySeconds: number; weekSeconds: number; projectSeconds: number; open: number; entries: number };
  agents: { exists: boolean; assigned: number; roles: number; overrides: number };
  /** Servers with state and addresses, or `null` when they could not be read. */
  servers: ServerStatus[] | null;
  feedback: { open: number; planned: number };
  /** Storybook approvals, or `null` when the project has no Storybook. */
  storybook: { approved: number; pending: number; stale: number; revoked: number; missing: number; total: number } | null;
  /** Timeline digest, or `null` in a project without `.specsfy/project.json` (classic flow). */
  timeline: TimelineDigest | null;
  /** Notice of a v1 project to migrate (spec 0043), or `null`. */
  migration: { specs: number; message: string } | null;
}

/** Snapshot of a project with no v2 data. */
export function emptyV2(): V2Snapshot {
  return {
    project: null,
    active: [],
    specs: {},
    time: { todaySeconds: 0, weekSeconds: 0, projectSeconds: 0, open: 0, entries: 0 },
    agents: { exists: false, assigned: 0, roles: 0, overrides: 0 },
    servers: null,
    feedback: { open: 0, planned: 0 },
    storybook: null,
    timeline: null,
    migration: null,
  };
}

/** True when the project follows the `mockup-first` flow with a phase recorded. */
export function hasPhase(v2: V2Snapshot | undefined): v2 is V2Snapshot & { project: ProjectView } {
  return Boolean(v2?.project?.exists && v2.project.flow === "mockup-first");
}

/** Open time entry of a task record, if any. */
function openEntry(entries: readonly TimeEntry[] | undefined): TimeEntry | undefined {
  return (entries ?? []).find((entry) => entry.end === null);
}

function zone(root: string): string {
  try {
    return assertTimezone(timeSettings(root).timezone);
  } catch {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  }
}

/** Runs `read`, returning `fallback` when it fails (a broken file never breaks the TUI). */
async function safe<T>(read: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await read();
  } catch {
    return fallback;
  }
}

/** Builds the v2 snapshot of a project. Reads only; `probePorts: false` skips the port probe of the servers (showcase). */
export async function loadV2(root: string, now: number = Date.now(), options: { probePorts?: boolean } = {}): Promise<V2Snapshot> {
  const out = emptyV2();
  const project = await safe(() => showProject(root), null);
  out.project = project?.exists ? project : null;
  out.migration = await safe(() => migrationNotice(root), null);
  if (out.project) out.timeline = await safe(async () => timelineDigest(await buildTimeline(root, {}, undefined, { git: false })), null);

  for (const spec of await safe(() => scanSpecs(root), [])) {
    const loaded = await safe(() => readSpecFile(spec.path), null);
    if (!loaded) continue;
    const file = loaded.data;
    let views: TaskView[] = [];
    try {
      views = taskViews(spec.content, file);
    } catch {
      views = [];
    }
    const comments = Array.isArray(file.comments) ? (file.comments as Array<{ status?: string }>) : [];
    const counters: SpecCounters = {
      comments: comments.filter((comment) => comment.status === "open" || comment.status === "planned").length,
      reviews: views.filter((view) => view.kind === "review" && view.status !== "done").length,
      flagged: views.filter((view) => view.flag).length,
      activeTask: views.find((view) => view.kind === "task" && view.status === "in_progress")?.id ?? null,
    };
    out.specs[spec.path] = counters;
    for (const view of views.filter((item) => item.status === "in_progress")) {
      const key = Object.keys(file.tasks).find((candidate) => candidate.toUpperCase() === view.id.toUpperCase());
      const entry = openEntry(key ? file.tasks[key]?.time : undefined);
      out.active.push({
        spec: specNumber(spec.path),
        specSlug: spec.slug,
        specTitle: spec.title,
        specPath: spec.path,
        task: view.id,
        text: view.text,
        flag: view.flag,
        agent: entry?.agent ?? view.agent,
        since: entry?.start ?? null,
        comments: counters.comments,
        reviews: counters.reviews,
      });
    }
  }

  const tz = zone(root);
  const today = localDay(now, tz);
  const week = isoWeek(today);
  for (const { entry } of await safe(() => collectEntries(root), [])) {
    const start = Date.parse(entry.start);
    if (!Number.isFinite(start)) continue;
    const seconds = secondsOf([entry], now);
    const day = localDay(start, tz);
    out.time.entries += 1;
    out.time.projectSeconds += seconds;
    if (entry.end === null) out.time.open += 1;
    if (day === today) out.time.todaySeconds += seconds;
    if (isoWeek(day) === week) out.time.weekSeconds += seconds;
  }

  const agents = await safe(() => showAgents(root), null);
  if (agents) {
    out.agents = {
      exists: agents.exists,
      assigned: agents.roles.filter((role) => role.source === "file").length,
      roles: agents.roles.length,
      overrides: agents.overrides.length,
    };
  }
  out.servers = await safe(async () => (await serversStatus(root, undefined, { probe: options.probePorts !== false })).servers, null);
  const feedback = await safe(() => feedbackItems(root), []);
  out.feedback = { open: feedback.filter((item) => item.status === "open").length, planned: feedback.filter((item) => item.status === "planned").length };
  if (hasStorybook(root)) {
    const components = await safe(() => scanStorybook(root), []);
    const count = (state: string) => components.filter((item) => item.approval === state).length;
    out.storybook = { approved: count("approved"), pending: count("pending"), stale: count("stale"), revoked: count("revoked"), missing: count("no-story"), total: components.length };
  }
  return out;
}

/** Reduces a timeline to the counters and the "you are here" block of the Overview. */
export function timelineDigest(timeline: Awaited<ReturnType<typeof buildTimeline>>): TimelineDigest {
  const release = timeline.summary.next_release;
  return {
    version: release?.version ?? null,
    status: release?.status ?? null,
    target: release?.target ?? null,
    remaining: release ? { ...release.remaining } : null,
    done: timeline.done.length,
    now: timeline.now.length,
    next: timeline.next.length,
    phase: timeline.summary.phase,
    milestone: timeline.summary.milestone ? { ...timeline.summary.milestone } : null,
    mvp: { ...timeline.summary.mvp },
  };
}

/** Files whose change reloads the v2 snapshot, relative to the project root. */
const V2_FILES = [
  ".specsfy/project.json",
  ".specsfy/time.json",
  ".specsfy/agents.json",
  ".specsfy/servers.json",
  ".specsfy/feedback.json",
  ".specsfy/storybook.json",
  ".specsfy/changelog.json",
  ".specsfy/run/servers.json",
];

/** Modification time and size of a file, or `-` when it does not exist. */
async function stamp(path: string): Promise<string> {
  try {
    const info = await stat(path);
    return `${info.mtimeMs}:${info.size}`;
  } catch {
    return "-";
  }
}

/** Cheap fingerprint of the v2 files: project files and every `spec.json` and `feedback.json`. */
export async function v2Fingerprint(root: string): Promise<string> {
  const paths = V2_FILES.map((file) => join(root, file));
  for (const specPath of await safe(() => scanSpecPaths(root), [])) {
    paths.push(join(dirname(specPath), "spec.json"), join(dirname(specPath), "feedback.json"));
  }
  return (await Promise.all(paths.map(stamp))).join("|");
}

/** Short duration: `45m`, `3h05`, `0m`. */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds / 60));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return hours ? `${hours}h${String(minutes).padStart(2, "0")}` : `${minutes}m`;
}

/** Running clock since `since` (ISO): `00:12:04`, or `--:--:--` without a start. */
export function formatClock(since: string | null, now: number = Date.now()): string {
  const start = since ? Date.parse(since) : Number.NaN;
  if (!Number.isFinite(start)) return "--:--:--";
  const seconds = Math.max(0, Math.floor((now - start) / 1000));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
