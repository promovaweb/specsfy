/**
 * Timeline of the whole system (spec 0041).
 *
 * Computed on every read from the sources, never stored: `changelog.json`
 * (versions), `project.json` (phase history and mockup approval),
 * `spec.json` (state history, time entries, task statuses, `release`),
 * the spec folders, the backlog, the milestones and the numbered items of
 * `MVP.md`. Three zones: `done` (past, with date), `now` (current work) and
 * `next` (what comes, in milestone order). Nothing in `next` gets a date
 * unless the person set a target with `release target --date`. A spec
 * without `history` takes its dates from `git log --follow` (or the file
 * modification time) and is marked `estimated`.
 */
import { error } from "../../app/errors.ts";
import { assertSemver, compareSemver, releasedOf, unreleasedOf, type ChangelogRelease } from "./changelog.ts";
import { suggestVersion } from "./releases.ts";
import { collectSources, compareMilestone, gitDates, milestoneTitle, modifiedAt, specsByMvp, specsByRelease, type SpecFacts, type TraceSources } from "./trace-map.ts";

/** Title of a task event: the parsed text already starts with the task ID, so it is not repeated. */
function taskTitle(task: { id: string; text: string }): string {
  return task.text.startsWith(`${task.id} `) || task.text === task.id ? task.text : `${task.id} ${task.text}`;
}

/** Zones of the timeline, in display order. */
export const ZONES = ["done", "now", "next"] as const;
/** Event types of the timeline. */
export const EVENT_TYPES = [
  "release", "milestone.done", "spec.delivered", "spec.state", "task.done", "phase", "mockup.approved",
  "spec.active", "task.active", "review.open",
  "spec.planned", "backlog", "milestone.planned", "mvp.pending", "release.planned",
] as const;

export type Zone = (typeof ZONES)[number];
export type EventType = (typeof EVENT_TYPES)[number];

/** One event of the timeline. */
export interface TimelineEvent {
  /** ISO 8601 UTC; `null` in `next` when no target was set. */
  at: string | null;
  zone: Zone;
  type: EventType;
  title: string;
  spec: string | null;
  milestone: string | null;
  release: string | null;
  mvp: string[];
  /** Time spent, when it applies. */
  seconds: number | null;
  /** The date comes from Git or the file, not from a recorded history. */
  estimated: boolean;
  /** Task id, backlog path, MVP line or phase, depending on the type. */
  ref?: string | null;
  /** Milestones of a version event. */
  milestones?: string[];
  /** Specs and tasks still open, for `next` events. */
  remaining?: { specs: number; tasks: number };
  /** `true` on `task.active` when a time entry is open. */
  running?: boolean;
}

/** The "you are here" block. */
export interface TimelineSummary {
  flow: string | null;
  phase: string | null;
  mvp: { total: number; delivered: number; percent: number | null };
  milestone: { id: string; title: string; specs: number; done: number } | null;
  next_release: { version: string; status: "planned" | "unreleased"; target: string | null; items: number; remaining: { specs: number; tasks: number } } | null;
}

/** Filters of `buildTimeline`. */
export interface TimelineFilter {
  zone?: unknown;
  milestone?: unknown;
  release?: unknown;
}

/** Options of `buildTimeline`. */
export interface TimelineOptions {
  /**
   * `false` skips `git log --follow` for specs without history and dates
   * them by the file modification time. The zones and counters do not
   * change; the TUI digest uses it so a synchronous Git call never holds
   * the screen.
   */
  git?: boolean;
}

/** Result of `buildTimeline`. */
export interface Timeline {
  summary: TimelineSummary;
  done: TimelineEvent[];
  now: TimelineEvent[];
  next: TimelineEvent[];
}

function event(partial: Partial<TimelineEvent> & Pick<TimelineEvent, "zone" | "type" | "title">): TimelineEvent {
  return { at: null, spec: null, milestone: null, release: null, mvp: [], seconds: null, estimated: false, ...partial };
}

function dayStart(day: string): string {
  return `${day}T00:00:00Z`;
}

/** Date the spec entered its current folder: history, else Git, else the file time (estimated). */
async function enteredAt(root: string, spec: SpecFacts, useGit = true): Promise<{ at: string | null; estimated: boolean }> {
  const recorded = [...spec.history].reverse().find((entry) => entry.to === spec.folder);
  if (recorded) return { at: recorded.at, estimated: false };
  const dates = useGit ? gitDates(root, spec.path) : [];
  if (dates.length) return { at: dates[0]!, estimated: true };
  return { at: await modifiedAt(spec.absolutePath), estimated: true };
}

function openTasks(spec: SpecFacts): number {
  return spec.tasks.filter((task) => task.kind === "task" && task.status !== "done").length;
}

/** Oldest version that lists the milestone. */
function releaseOfMilestone(releases: readonly ChangelogRelease[], id: string): ChangelogRelease | undefined {
  return releases.filter((release) => release.version && release.milestones.includes(id)).sort((a, b) => compareSemver(a.version!, b.version!))[0];
}

function matches(item: TimelineEvent, filter: { milestone: string | null; release: string | null }): boolean {
  if (filter.milestone && item.milestone !== filter.milestone && !(item.milestones ?? []).includes(filter.milestone)) return false;
  if (filter.release && item.release !== filter.release) return false;
  return true;
}

/**
 * Builds the timeline of the project. Used by `timeline`, the MCP tool and
 * `GET /timeline`. `sources` lets a caller reuse a scan already made.
 */
export async function buildTimeline(root: string, filter: TimelineFilter = {}, sources?: TraceSources, options: TimelineOptions = {}): Promise<Timeline> {
  const zone = filter.zone === undefined || filter.zone === "" ? null : String(filter.zone);
  if (zone && !(ZONES as readonly string[]).includes(zone)) throw error.usage(`Invalid zone: ${zone}. Accepted: ${ZONES.join(", ")}.`, { accepted: [...ZONES] });
  const milestoneFilter = typeof filter.milestone === "string" && filter.milestone ? filter.milestone.toUpperCase() : null;
  const releaseFilter = typeof filter.release === "string" && filter.release ? assertSemver(filter.release) : null;

  const src = sources ?? (await collectSources(root));
  const releases = src.changelog.file.releases;
  const byRelease = specsByRelease(src);
  const bySpecOfMvp = specsByMvp(src);
  const done: TimelineEvent[] = [];
  const now: TimelineEvent[] = [];
  const next: TimelineEvent[] = [];
  const deliveredAt = new Map<string, { at: string | null; estimated: boolean }>();

  // Specs: delivered, state changes, tasks, active work and planned specs.
  for (const spec of src.specs) {
    const entered = await enteredAt(root, spec, options.git !== false);
    const base = { spec: spec.spec, milestone: spec.milestones[0] ?? null, release: spec.release, mvp: spec.mvp };
    const delivered = spec.folder === "completed" ? entered : null;
    if (delivered) {
      deliveredAt.set(spec.spec, delivered);
      done.push(event({ ...base, zone: "done", type: "spec.delivered", title: spec.title, at: delivered.at, estimated: delivered.estimated, seconds: spec.seconds }));
    }
    const lastToCompleted = spec.folder === "completed" ? [...spec.history].reverse().find((entry) => entry.to === "completed") : undefined;
    for (const entry of spec.history) {
      if (entry === lastToCompleted) continue;
      done.push(event({ ...base, zone: "done", type: "spec.state", title: `${spec.title}: ${entry.from ?? "—"} → ${entry.to}`, at: entry.at, ref: entry.to }));
    }
    for (const task of spec.tasks) {
      const record = spec.file.tasks[task.id] ?? Object.entries(spec.file.tasks).find(([key]) => key.toUpperCase() === task.id.toUpperCase())?.[1];
      const time = Array.isArray(record?.time) ? record!.time! : [];
      const seconds = time.reduce((sum, entry) => {
        const start = Date.parse(entry.start);
        const end = entry.end ? Date.parse(entry.end) : NaN;
        return Number.isFinite(start) && Number.isFinite(end) && end > start ? sum + Math.round((end - start) / 1000) : sum;
      }, 0);
      if (task.kind === "task" && task.status === "done" && typeof record?.updatedAt === "string") {
        done.push(event({ ...base, zone: "done", type: "task.done", title: taskTitle(task), at: record.updatedAt, seconds, ref: task.id }));
      }
      if (task.kind === "task" && task.status === "in_progress") {
        const open = [...time].reverse().find((entry) => !entry.end);
        now.push(event({ ...base, zone: "now", type: "task.active", title: taskTitle(task), at: open?.start ?? (typeof record?.updatedAt === "string" ? record.updatedAt : null), seconds, ref: task.id, running: Boolean(open) }));
      }
      if (task.kind === "review" && task.status !== "done") {
        now.push(event({ ...base, zone: "now", type: "review.open", title: taskTitle(task), at: typeof record?.updatedAt === "string" ? record.updatedAt : null, ref: task.id }));
      }
    }
    if (spec.folder === "in-progress" || spec.folder === "review") {
      now.push(event({ ...base, zone: "now", type: "spec.active", title: spec.title, at: entered.at, estimated: entered.estimated, seconds: spec.seconds, ref: spec.folder, remaining: { specs: 1, tasks: openTasks(spec) } }));
    }
    if (spec.folder === "draft" || spec.folder === "defined" || spec.folder === "planned") {
      next.push(event({ ...base, zone: "next", type: "spec.planned", title: spec.title, ref: spec.folder, remaining: { specs: 1, tasks: openTasks(spec) } }));
    }
  }

  // Versions.
  for (const release of releasedOf(src.changelog.file)) {
    const specs = byRelease.get(release.version!) ?? [];
    const seconds = src.specs.filter((spec) => specs.includes(spec.spec)).reduce((sum, spec) => sum + spec.seconds, 0);
    const cut = typeof release.cutAt === "string" ? release.cutAt : null;
    done.push(event({ zone: "done", type: "release", title: release.summary ?? release.version!, at: cut ?? (release.date ? dayStart(release.date) : null), estimated: !cut, release: release.version, milestone: release.milestones[0] ?? null, milestones: release.milestones, seconds, ref: (release.tag as string | null | undefined) ?? null }));
  }
  for (const release of releases.filter((item) => item.status === "planned")) {
    const specs = src.specs.filter((spec) => spec.milestones.some((id) => release.milestones.includes(id)) && spec.folder !== "completed");
    next.push(event({ zone: "next", type: "release.planned", title: release.summary ?? release.version!, at: release.target ? dayStart(release.target) : null, release: release.version, milestone: [...release.milestones].sort(compareMilestone)[0] ?? null, milestones: release.milestones, remaining: { specs: specs.length, tasks: specs.reduce((sum, spec) => sum + openTasks(spec), 0) } }));
  }

  // Milestones.
  for (const id of src.milestones) {
    const linked = src.specs.filter((spec) => spec.milestones.includes(id));
    const completed = linked.filter((spec) => spec.folder === "completed");
    const target = releaseOfMilestone(releases, id);
    const title = await milestoneTitle(root, id);
    const shipped = !linked.length ? releasedOf(src.changelog.file).filter((release) => release.milestones.includes(id)).at(-1) : undefined;
    if (shipped) {
      const cut = typeof shipped.cutAt === "string" ? shipped.cutAt : null;
      done.push(event({ zone: "done", type: "milestone.done", title, milestone: id, release: shipped.version, at: cut ?? (shipped.date ? dayStart(shipped.date) : null), estimated: !cut }));
    } else if (linked.length && completed.length === linked.length) {
      const dates = completed.map((spec) => deliveredAt.get(spec.spec)).filter((value): value is { at: string | null; estimated: boolean } => Boolean(value?.at));
      const last = dates.sort((a, b) => a.at!.localeCompare(b.at!)).at(-1);
      done.push(event({ zone: "done", type: "milestone.done", title, milestone: id, release: target?.version ?? null, at: last?.at ?? null, estimated: dates.some((value) => value.estimated), seconds: completed.reduce((sum, spec) => sum + spec.seconds, 0) }));
    } else if (!completed.length && !linked.some((spec) => spec.folder === "in-progress" || spec.folder === "review")) {
      const open = linked.filter((spec) => spec.folder !== "completed");
      const date = target && target.status === "planned" && target.target ? dayStart(target.target) : null;
      next.push(event({ zone: "next", type: "milestone.planned", title, milestone: id, release: target?.version ?? null, at: date, remaining: { specs: open.length, tasks: open.reduce((sum, spec) => sum + openTasks(spec), 0) } }));
    }
  }

  // Backlog items not promoted yet, and MVP items without spec or backlog.
  for (const item of src.backlog) {
    if (item.spec || /^promoted$/iu.test(item.status) || /^(discarded|descartad[oa])$/iu.test(item.status)) continue;
    next.push(event({ zone: "next", type: "backlog", title: item.title, milestone: item.milestones[0] ?? null, mvp: item.mvp, ref: item.path }));
  }
  for (const item of src.mvp.items) {
    if (bySpecOfMvp.has(item.id) || src.backlog.some((entry) => entry.mvp.includes(item.id))) continue;
    next.push(event({ zone: "next", type: "mvp.pending", title: item.title, mvp: [item.id], ref: `MVP.md:${item.line}` }));
  }

  // Project phases and mockup approval.
  if (src.project.exists) {
    for (const change of src.project.file.history ?? []) {
      done.push(event({ zone: "done", type: "phase", title: `${change.from ?? "—"} → ${change.to}`, at: change.at, ref: change.to }));
    }
    const approved = src.project.file.mockup?.approvedAt;
    if (approved) done.push(event({ zone: "done", type: "mockup.approved", title: src.project.file.mockup?.note ?? "Mockup approved", at: approved, ref: src.project.file.mockup?.approvedBy ?? null }));
  }

  // Same instant: the cause comes before the consequence (task, spec, milestone, version).
  const tie: EventType[] = ["phase", "mockup.approved", "spec.state", "task.done", "spec.delivered", "milestone.done", "release", "spec.active", "task.active", "review.open"];
  const byAt = (a: TimelineEvent, b: TimelineEvent) => (a.at ?? "\uffff").localeCompare(b.at ?? "\uffff") || tie.indexOf(a.type) - tie.indexOf(b.type) || (a.spec ?? "").localeCompare(b.spec ?? "");
  const nextRank: EventType[] = ["milestone.planned", "spec.planned", "backlog", "mvp.pending", "release.planned"];
  const milestoneRank = (id: string | null) => (id ? src.milestones.indexOf(id) : Number.MAX_SAFE_INTEGER);
  const byOrder = (a: TimelineEvent, b: TimelineEvent) =>
    milestoneRank(a.milestone) - milestoneRank(b.milestone) || nextRank.indexOf(a.type) - nextRank.indexOf(b.type) ||
    (a.spec ?? a.ref ?? "").localeCompare(b.spec ?? b.ref ?? "", "en", { numeric: true }) || a.title.localeCompare(b.title);

  const selected = { milestone: milestoneFilter, release: releaseFilter };
  const keep = (list: TimelineEvent[], name: Zone) => (zone && zone !== name ? [] : list.filter((item) => matches(item, selected)));
  const summary = summarize(src, bySpecOfMvp);
  if (summary.milestone) summary.milestone.title = await milestoneTitle(root, summary.milestone.id);
  return {
    summary,
    done: keep(done.filter((item) => item.at).sort(byAt), "done"),
    now: keep(now.sort(byAt), "now"),
    next: keep(next.sort(byOrder), "next"),
  };
}

function summarize(src: TraceSources, bySpecOfMvp: Map<string, Set<string>>): TimelineSummary {
  const state = new Map(src.specs.map((spec) => [spec.spec, spec.folder]));
  const delivered = src.mvp.items.filter((item) => {
    const specs = [...(bySpecOfMvp.get(item.id) ?? [])];
    return specs.length > 0 && specs.every((spec) => state.get(spec) === "completed");
  }).length;
  const total = src.mvp.items.length;
  let milestone: TimelineSummary["milestone"] = null;
  for (const id of src.milestones) {
    const linked = src.specs.filter((spec) => spec.milestones.includes(id));
    const done = linked.filter((spec) => spec.folder === "completed").length;
    if (linked.length && done === linked.length) continue;
    if (!linked.length && releasedOf(src.changelog.file).some((release) => release.milestones.includes(id))) continue;
    milestone = { id, title: id, specs: linked.length, done };
    break;
  }
  const remainingFor = (milestones: readonly string[]) => {
    const open = src.specs.filter((spec) => spec.folder !== "completed" && spec.milestones.some((id) => milestones.includes(id)));
    return { specs: open.length, tasks: open.reduce((sum, spec) => sum + openTasks(spec), 0) };
  };
  const planned = src.changelog.file.releases.filter((release) => release.status === "planned" && release.version).sort((a, b) => compareSemver(a.version!, b.version!))[0];
  const unreleased = unreleasedOf(src.changelog.file);
  let nextRelease: TimelineSummary["next_release"] = null;
  if (planned) {
    nextRelease = { version: planned.version!, status: "planned", target: planned.target, items: unreleased.items.length, remaining: remainingFor(planned.milestones) };
  } else if (unreleased.items.length) {
    const latest = releasedOf(src.changelog.file)[0]?.version ?? null;
    nextRelease = { version: suggestVersion(latest, unreleased.items).version, status: "unreleased", target: null, items: unreleased.items.length, remaining: remainingFor(unreleased.milestones) };
  }
  return {
    flow: src.project.exists ? src.project.file.flow ?? null : null,
    phase: src.project.exists ? src.project.file.phase ?? null : null,
    mvp: { total, delivered, percent: total ? Math.round((delivered * 100) / total) : null },
    milestone,
    next_release: nextRelease,
  };
}
