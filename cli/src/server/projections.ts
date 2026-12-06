/**
 * Projections of the v2 modules that arrived after the first server cut
 * (specs 0033, 0034, 0040, 0041 and 0043) into the shapes of `contract.ts`:
 * releases and changelog, timeline with its lanes, trace map, mockup
 * suggestions, mockup routes, the Storybook scan and the migration plan. Like `views.ts`, no
 * business rule lives here: every value comes from `domain/v2/*`, and this
 * file only renames, sums and orders it for the panel.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { showChangelog, type ChangelogItem as DomainItem, type ChangelogRelease } from "../domain/v2/changelog.ts";
import { listReleases, planRelease, type ReleaseView as DomainRelease } from "../domain/v2/releases.ts";
import { buildTimeline, type TimelineEvent as DomainEvent } from "../domain/v2/timeline.ts";
import { collectSources, milestoneTitle, specsByMvp, specsByRelease, traceMap, type SpecFacts, type TraceSources } from "../domain/v2/trace-map.ts";
import type { LocatedFeedback } from "../domain/v2/feedback.ts";
import { readRoutes } from "../domain/v2/mockup.ts";
import { scanStorybook, type ComponentView } from "../domain/v2/storybook.ts";
import { pathExists } from "../domain/filesystem.ts";
import { planMigration } from "../domain/v2/migrate-v1.ts";
import { manifest } from "../app/manifest.ts";
import {
  CHANGE_TYPES,
  TIMELINE_EVENT_TYPES,
  TIMELINE_ZONES,
  VIEWPORTS,
  type ApprovalState,
  type ChangeType,
  type ChangelogFile,
  type ChangelogItem,
  type Feedback,
  type FeedbackKind,
  type MigrationView,
  type MockupRoutes,
  type Release,
  type ReleaseView,
  type ReleasesView,
  type SpecState,
  type StorybookComponent,
  type StorybookView,
  type TaskTotals,
  type Timeline,
  type TimelineEvent,
  type TimelineEventType,
  type TimelineLane,
  type TimelineZone,
  type TraceLinkIssue,
  type TraceMap,
  type Viewport,
  type ViewportName,
} from "./contract.ts";

// ---------------------------------------------------------------- changelog and releases

function itemView(item: DomainItem): ChangelogItem {
  return { id: item.id, type: item.type as ChangeType, text: item.text, spec: item.spec, milestone: item.milestone, mvp: item.mvp ?? [], at: item.at };
}

function releaseOf(release: ChangelogRelease): Release {
  return {
    version: release.version,
    status: release.status,
    date: release.date,
    target: release.target,
    tag: (release.tag as string | null | undefined) ?? null,
    summary: release.summary,
    milestones: release.milestones ?? [],
    items: release.items.map(itemView),
  };
}

/** `GET /changelog`: the stored `changelog.json` (an empty one when the file does not exist). */
export async function changelogView(root: string): Promise<ChangelogFile> {
  const shown = await showChangelog(root);
  return { schema: "specsfy.changelog/1", versionFile: shown.versionFile, releases: shown.releases.map(releaseOf) };
}

/** One release of `release list|show` in the contract shape. */
export function releaseView(release: DomainRelease): ReleaseView {
  const byType = Object.fromEntries(CHANGE_TYPES.map((type) => [type, 0])) as Record<ChangeType, number>;
  for (const item of release.items) if ((CHANGE_TYPES as readonly string[]).includes(item.type)) byType[item.type as ChangeType] += 1;
  return {
    version: release.version,
    status: release.status,
    date: release.date,
    target: release.target,
    tag: release.tag,
    summary: release.summary,
    milestones: release.milestones,
    items: release.items.map(itemView),
    specs: release.specs.map((spec) => ({ id: spec.spec, title: spec.title ?? spec.spec, state: (spec.folder ?? "draft") as SpecState, seconds: spec.seconds })),
    seconds: release.seconds,
    byType,
  };
}

/** `GET /releases`: every version, the latest released, the suggestion and the sync state. */
export async function releasesView(root: string): Promise<ReleasesView> {
  const [releases, plan, shown] = await Promise.all([listReleases(root), planRelease(root), showChangelog(root)]);
  const unreleased = releases.find((release) => release.status === "unreleased");
  return {
    current: plan.latest,
    suggested: unreleased?.items.length ? { version: plan.suggestion.version, bump: plan.suggestion.bump, reason: plan.suggestion.reason, cause: plan.suggestion.cause, item: plan.suggestion.item } : null,
    versionFile: plan.version_file,
    inSync: shown.exists ? shown.in_sync : true,
    releases: releases.map(releaseView),
  };
}

// ---------------------------------------------------------------- timeline

const TASK_EVENTS = new Set<string>(["task.done", "task.active", "review.open"]);

function taskTotals(spec: SpecFacts): TaskTotals {
  const tasks = spec.tasks.filter((task) => task.kind === "task");
  const count = (status: string) => tasks.filter((task) => task.status === status).length;
  return { open: count("open"), in_progress: count("in_progress"), done: count("done"), error: count("error"), total: tasks.length };
}

function specPercent(spec: SpecFacts): number {
  const totals = taskTotals(spec);
  if (spec.folder === "completed") return 100;
  return totals.total ? Math.round((totals.done * 100) / totals.total) : 0;
}

function openTasks(spec: SpecFacts): number {
  return spec.tasks.filter((task) => task.kind === "task" && task.status !== "done").length;
}

function laneSpecs(specs: readonly SpecFacts[]): TimelineLane["specs"] {
  return specs.map((spec) => ({ id: spec.spec, title: spec.title, state: spec.folder as SpecState, percent: specPercent(spec), release: spec.release }));
}

function remainingOf(specs: readonly SpecFacts[]): { specs: number; tasks: number } {
  const open = specs.filter((spec) => spec.folder !== "completed");
  return { specs: open.length, tasks: open.reduce((sum, spec) => sum + openTasks(spec), 0) };
}

function zoneOf(specs: readonly SpecFacts[], shipped: boolean): TimelineZone {
  if (shipped || (specs.length && specs.every((spec) => spec.folder === "completed"))) return "done";
  if (specs.some((spec) => spec.folder !== "draft" && spec.folder !== "defined" && spec.folder !== "planned")) return "now";
  return "next";
}

async function lanesOf(root: string, src: TraceSources, done: readonly DomainEvent[]): Promise<TimelineLane[]> {
  const lanes: TimelineLane[] = [];
  const releases = src.changelog.file.releases;
  for (const id of src.milestones) {
    const specs = src.specs.filter((spec) => spec.milestones.includes(id));
    const shippedIn = releases.filter((release) => release.status === "released" && release.milestones.includes(id));
    const zone = zoneOf(specs, !specs.length && shippedIn.length > 0);
    const planned = releases.find((release) => release.status === "planned" && release.milestones.includes(id) && release.target);
    const finished = done.find((event) => event.type === "milestone.done" && event.milestone === id);
    let date: string | null = null;
    let dateKind: TimelineLane["dateKind"] = null;
    if (zone === "done" && shippedIn[0]?.date) [date, dateKind] = [shippedIn[0].date, "released"];
    else if (zone === "done" && finished?.at) [date, dateKind] = [finished.at.slice(0, 10), "completed"];
    else if (planned?.target) [date, dateKind] = [planned.target, "target"];
    const completed = specs.filter((spec) => spec.folder === "completed").length;
    lanes.push({
      kind: "milestone",
      id,
      title: await milestoneTitle(root, id),
      zone,
      date,
      dateKind,
      percent: specs.length ? Math.round((completed * 100) / specs.length) : zone === "done" ? 100 : 0,
      specs: laneSpecs(specs),
      remaining: remainingOf(specs),
    });
  }
  const byRelease = specsByRelease(src);
  for (const release of releases) {
    if (!release.version || release.status === "unreleased") continue;
    const released = release.status === "released";
    const specs = released
      ? src.specs.filter((spec) => (byRelease.get(release.version!) ?? []).includes(spec.spec))
      : src.specs.filter((spec) => spec.milestones.some((id) => release.milestones.includes(id)));
    const completed = specs.filter((spec) => spec.folder === "completed").length;
    lanes.push({
      kind: "release",
      id: release.version,
      title: release.summary ?? release.version,
      zone: released ? "done" : zoneOf(specs, false) === "done" ? "now" : zoneOf(specs, false),
      date: released ? release.date : release.target,
      dateKind: released ? (release.date ? "released" : null) : release.target ? "target" : null,
      percent: released ? 100 : specs.length ? Math.round((completed * 100) / specs.length) : 0,
      specs: laneSpecs(specs),
      remaining: released ? { specs: 0, tasks: 0 } : remainingOf(specs),
    });
  }
  return lanes;
}

function eventView(event: DomainEvent, index: number): TimelineEvent {
  return {
    id: `${event.zone}-${index + 1}`,
    at: event.at,
    zone: event.zone,
    type: event.type,
    title: event.title,
    spec: event.spec,
    task: TASK_EVENTS.has(event.type) ? event.ref ?? null : null,
    milestone: event.milestone,
    release: event.release,
    mvp: event.mvp,
    seconds: event.seconds,
    estimated: event.estimated,
    remaining: event.remaining ?? null,
    order: index,
  };
}

/** Filters of `GET /timeline`: the domain ones plus `spec` and `type`, applied here. */
export interface TimelineQuery {
  zone?: string | null;
  milestone?: string | null;
  release?: string | null;
  spec?: string | null;
  type?: string | null;
}

/** `GET /timeline`: the "you are here" block, the events of the three zones and the lanes. */
export async function timelineView(root: string, query: TimelineQuery = {}): Promise<Timeline> {
  const src = await collectSources(root);
  const timeline = await buildTimeline(root, { zone: query.zone ?? undefined, milestone: query.milestone ?? undefined, release: query.release ?? undefined }, src);
  const all = query.zone || query.milestone || query.release ? await buildTimeline(root, {}, src) : timeline;
  const type = query.type && (TIMELINE_EVENT_TYPES as readonly string[]).includes(query.type) ? (query.type as TimelineEventType) : null;
  const spec = query.spec ? query.spec.padStart(4, "0") : null;
  const events: TimelineEvent[] = [];
  for (const zone of TIMELINE_ZONES) {
    timeline[zone].forEach((event, index) => {
      if (type && event.type !== type) return;
      if (spec && event.spec !== spec) return;
      events.push(eventView(event, index));
    });
  }
  const { summary } = timeline;
  const milestoneSpecs = summary.milestone ? src.specs.filter((item) => item.milestones.includes(summary.milestone!.id)) : [];
  const milestoneDone = milestoneSpecs.filter((item) => item.folder === "completed").length;
  let lanes = await lanesOf(root, src, all.done);
  if (query.milestone) lanes = lanes.filter((lane) => lane.kind === "release" || lane.id === query.milestone!.toUpperCase());
  if (query.release) lanes = lanes.filter((lane) => lane.kind === "milestone" || lane.id === query.release);
  if (spec) lanes = lanes.filter((lane) => lane.specs.some((item) => item.id === spec));
  if (query.zone) lanes = lanes.filter((lane) => lane.zone === query.zone);
  return {
    here: {
      phase: (summary.phase as Timeline["here"]["phase"]) ?? null,
      mvpPercent: summary.mvp.percent ?? 0,
      mvp: { delivered: summary.mvp.delivered, total: summary.mvp.total },
      milestone: summary.milestone
        ? { id: summary.milestone.id, title: summary.milestone.title, percent: milestoneSpecs.length ? Math.round((milestoneDone * 100) / milestoneSpecs.length) : 0 }
        : null,
      nextRelease: summary.next_release
        ? { version: summary.next_release.version, target: summary.next_release.target, remaining: summary.next_release.remaining, items: summary.next_release.items }
        : null,
    },
    events,
    lanes,
  };
}

// ---------------------------------------------------------------- trace map

const ISSUE: Record<string, TraceLinkIssue> = {
  "mvp.no_spec": "mvp-without-spec",
  "spec.no_milestone": "spec-without-milestone",
  "spec.no_release": "delivered-without-release",
  "release.no_spec": "release-without-spec",
};

/** `GET /trace`: one chain per spec (and per MVP item without spec) and the loose links. */
export async function traceView(root: string): Promise<TraceMap> {
  const src = await collectSources(root);
  const map = await traceMap(root, src);
  const byMvp = specsByMvp(src);
  const chains: TraceMap["chains"] = [];
  for (const spec of src.specs) {
    const mvpId = spec.mvp[0] ?? [...byMvp].find(([, specs]) => specs.has(spec.spec))?.[0] ?? null;
    const mvp = mvpId ? src.mvp.items.find((item) => item.id === mvpId) : undefined;
    chains.push({
      mvp: mvpId ? { id: mvpId, title: mvp?.title ?? mvpId } : null,
      backlog: spec.backlog[0] ?? null,
      spec: { id: spec.spec, title: spec.title, state: spec.folder as SpecState },
      tasks: taskTotals(spec),
      release: spec.release,
      milestone: spec.milestones[0] ?? null,
    });
  }
  for (const item of map.mvp) {
    if (item.specs.length) continue;
    chains.push({ mvp: { id: item.id, title: item.title }, backlog: item.backlog[0] ?? null, spec: null, tasks: null, release: null, milestone: null });
  }
  return { chains, issues: map.problems.map((problem) => ({ type: ISSUE[problem.kind] ?? "spec-without-milestone", ref: problem.ref, message: problem.message })) };
}

// ---------------------------------------------------------------- mockup

function viewportOf(value: LocatedFeedback["viewport"]): Viewport | null {
  if (!value) return null;
  const known = VIEWPORTS.find((item) => item.name === value.name || (item.width === value.width && item.height === value.height));
  if (known) return { name: known.name, width: value.width ?? known.width, height: value.height ?? known.height };
  if (typeof value.width === "number" && typeof value.height === "number") return { name: (value.name ?? "notebook") as ViewportName, width: value.width, height: value.height };
  return null;
}

/** One suggestion of `feedback.json` in the contract shape. */
export function feedbackView(item: LocatedFeedback): Feedback {
  const target = item.target
    ? { component: item.target.component ?? null, file: item.target.file ?? null, selector: item.target.selector ?? null, rect: item.target.rect ?? null }
    : null;
  return {
    id: item.id,
    createdAt: item.createdAt,
    source: item.source === "app" ? "app" : "mockup",
    route: item.route ?? "/",
    variant: item.variant ?? null,
    viewport: viewportOf(item.viewport),
    kind: item.kind as FeedbackKind,
    text: item.text,
    target,
    status: item.status,
    spec: item.spec,
    task: item.task,
    resolution: item.resolution,
  };
}

/** `GET /mockup/routes`: routes of `mockup/routes.json`, empty when the mockup was not created. */
export async function mockupRoutesView(root: string): Promise<MockupRoutes> {
  if (!(await pathExists(join(root, "mockup", "routes.json")))) return { seed: 0, routes: [] };
  const file = await readRoutes(root);
  return {
    seed: typeof file.seed === "number" ? file.seed : 0,
    routes: (file.routes ?? []).map((route) => ({ path: route.path, page: route.page, data: route.data, variants: route.variants?.length ? route.variants : ["default"], spec: route.spec ?? null })),
  };
}

// ---------------------------------------------------------------- Storybook

const APPROVAL: Record<ComponentView["approval"], ApprovalState> = { approved: "approved", stale: "stale", pending: "pending", revoked: "revoked", "no-story": "missing-story" };

function sanitize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/gu, "-").replace(/^-+|-+$/gu, "");
}

/** Storybook id of the first story: the meta `title` or the automatic title from the path, plus the export name. */
function storyIdOf(view: ComponentView, content: string | null): string | null {
  if (!content || !view.stories.length) return null;
  const declared = content.match(/\btitle\s*:\s*['"`]([^'"`]+)['"`]/u)?.[1];
  const auto = view.story.replace(/^resources\/js\/components\//u, "").replace(/\.stories\.(t|j)sx?$/u, "");
  const exportName = view.stories[0]!.replace(/([a-z0-9])([A-Z])/gu, "$1 $2");
  return `${sanitize(declared ?? auto)}--${sanitize(exportName)}`;
}

/** One component of the scan in the contract shape. */
export async function storybookComponentView(root: string, view: ComponentView): Promise<StorybookComponent> {
  const content = view.hasStory ? await readFile(join(root, view.story), "utf8").catch(() => null) : null;
  return {
    file: view.component,
    name: view.name,
    story: view.hasStory ? view.story : null,
    stories: view.stories,
    missing: view.missing,
    hash: view.hash,
    approvedAt: view.approvedAt,
    approvedBy: view.approvedBy,
    revokedAt: view.revokedAt,
    revokedBy: view.revokedBy,
    spec: view.spec,
    state: APPROVAL[view.approval],
    storyId: storyIdOf(view, content),
  };
}

/** `GET /storybook`: every component with its stories, approval and the totals per state. */
export async function storybookView(root: string): Promise<StorybookView> {
  const components = await Promise.all((await scanStorybook(root)).map((view) => storybookComponentView(root, view)));
  const totals: Record<ApprovalState, number> = { approved: 0, pending: 0, stale: 0, revoked: 0, "missing-story": 0 };
  for (const component of components) totals[component.state] += 1;
  return { components, totals };
}

/** `GET /migration` (spec 0043): the plan of `migrate v2 --check`, without file contents. */
export async function migrationView(root: string): Promise<MigrationView> {
  const plan = await planMigration(root);
  return {
    needed: plan.needed,
    v1: plan.v1,
    flow: plan.flow,
    command: `${manifest.bin} migrate v2 --check`,
    totals: plan.totals,
    files: [plan.project, plan.agents, plan.changelog, ...plan.mcp].map((entry) => ({ path: entry.path, action: entry.action, reason: entry.reason })),
    specs: plan.specs.map((spec) => ({ path: spec.path, action: spec.action, reason: spec.reason, spec: spec.spec, state: spec.folder as SpecState, tasks: { total: spec.tasks.total, done: spec.tasks.done }, release: spec.release })),
    skills: plan.skills.map((entry) => ({ folder: entry.folder, missing: [...entry.missing], command: entry.command })),
    warnings: plan.warnings,
  };
}
