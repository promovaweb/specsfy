/**
 * Chain of links of the project (spec 0041).
 *
 * MVP item → backlog item → spec → tasks → version, with milestones
 * grouping specs. Each link keeps the reference of its neighbour: the
 * backlog item names the promoted spec and its MVP numbers (`| MVP |` row),
 * `spec.json` keeps `mvp` and `release`, the spec header lists milestones,
 * the changelog items name spec, milestone and MVP items. `collectSources`
 * reads all of it once, read-only, and is shared with the timeline;
 * `traceMap` reports the chain and every loose link.
 */
import { readdir, readFile, stat } from "node:fs/promises";
import { basename, dirname, join, relative, sep } from "node:path";
import { scanBacklogs } from "../backlog.ts";
import { scanSpecs, type SpecProgress } from "../progress.ts";
import { SPEC_FOLDERS, type SpecFolder } from "../spec-paths.ts";
import { readChangelog, specMilestones, type ChangelogFile } from "./changelog.ts";
import { backlogMvpIds, readMvpItems, type MvpItem } from "./mvp-items.ts";
import { readProjectFile, type ProjectFile } from "./project-file.ts";
import { readSpecFile, specNumber, taskViews, type SpecFile, type SpecHistoryEntry, type TaskView } from "./spec-file.ts";
import { specSeconds } from "./releases.ts";

const FOLDER_BY_STATUS: Record<string, SpecFolder> = {
  draft: "draft",
  defined: "defined",
  planned: "planned",
  implementing: "in-progress",
  reviewing: "review",
  complete: "completed",
};

/** Facts of one spec gathered from `spec.md` and `spec.json`. */
export interface SpecFacts {
  spec: string;
  slug: string;
  title: string;
  /** Path relative to the project root, with forward slashes. */
  path: string;
  absolutePath: string;
  folder: SpecFolder;
  milestones: string[];
  mvp: string[];
  release: string | null;
  history: SpecHistoryEntry[];
  tasks: TaskView[];
  seconds: number;
  /** Backlog identifiers that promoted this spec. */
  backlog: string[];
  file: SpecFile;
  hasSpecFile: boolean;
}

/** Facts of one backlog item. */
export interface BacklogFacts {
  identifier: string;
  title: string;
  status: string;
  path: string;
  spec: string | null;
  mvp: string[];
  milestones: string[];
}

/** Every source of the trace map and the timeline, read once. */
export interface TraceSources {
  root: string;
  specs: SpecFacts[];
  backlog: BacklogFacts[];
  mvp: { exists: boolean; items: MvpItem[] };
  changelog: { exists: boolean; file: ChangelogFile };
  project: { exists: boolean; file: ProjectFile };
  /** Every milestone cited by specs, backlog, changelog or `specs/milestones/`, in order. */
  milestones: string[];
}

function portable(root: string, path: string): string {
  return relative(root, path).split(sep).join("/");
}

function folderOf(root: string, spec: SpecProgress): SpecFolder {
  const part = portable(join(root, "specs"), spec.path).split("/")[0] ?? "";
  if ((SPEC_FOLDERS as readonly string[]).includes(part)) return part as SpecFolder;
  return FOLDER_BY_STATUS[spec.status.trim().toLowerCase()] ?? "draft";
}

/** Compares milestone identifiers in natural order (`M2` before `M10`). */
export function compareMilestone(a: string, b: string): number {
  return a.localeCompare(b, "pt-BR", { numeric: true });
}

function milestoneList(value: string | undefined): string[] {
  if (!value) return [];
  return [...new Set(value.split(/[;,]/u).map((item) => item.trim().toUpperCase()).filter((item) => /^M\d{2,}(?:-[A-Z0-9-]+)?$/u.test(item)))];
}

function promotedSpec(content: string): string | null {
  const row = /^\|\s*Spec promovida\s*\|\s*([^|\n]*?)\s*\|\s*$/imu.exec(content);
  if (!row) return null;
  const folder = /(?:^|[/\\`(<])(\d{3,})-[^/\\]*[/\\]spec\.md/u.exec(row[1]!);
  return folder ? folder[1]! : null;
}

async function milestoneFiles(root: string): Promise<string[]> {
  try {
    return (await readdir(join(root, "specs", "milestones"))).filter((name) => name.endsWith(".md")).map((name) => basename(name, ".md").toUpperCase()).filter((id) => /^M\d{2,}/u.test(id));
  } catch {
    return [];
  }
}

/** Reads every source of the chain, without writing anything. */
export async function collectSources(root: string): Promise<TraceSources> {
  const [scanned, backlogItems, mvp, changelog, project, files] = await Promise.all([
    scanSpecs(root),
    scanBacklogs(root),
    readMvpItems(root),
    readChangelog(root),
    readProjectFile(root),
    milestoneFiles(root),
  ]);
  const backlog: BacklogFacts[] = backlogItems.map((item) => {
    const field = /^\|\s*Milestones?\s*\|\s*([^|\n]*?)\s*\|\s*$/imu.exec(item.content)?.[1];
    return {
      identifier: item.identifier,
      title: item.title,
      status: item.status,
      path: portable(root, item.path),
      spec: promotedSpec(item.content),
      mvp: backlogMvpIds(item.content),
      milestones: milestoneList(field),
    };
  });
  const specs: SpecFacts[] = [];
  for (const spec of scanned) {
    const loaded = await readSpecFile(spec.path);
    const number = specNumber(spec.path);
    const linked = backlog.filter((item) => item.spec === number);
    const fromJson = Array.isArray(loaded.data.mvp) ? loaded.data.mvp.map(String) : [];
    specs.push({
      spec: number,
      slug: basename(dirname(spec.path)),
      title: spec.title.replace(/^Especifica[cç][aã]o integrada:\s*/iu, "").replace(/^\d{3,}\s+/u, "").trim() || spec.slug,
      path: portable(root, spec.path),
      absolutePath: spec.path,
      folder: folderOf(root, spec),
      milestones: specMilestones(spec.content),
      mvp: [...new Set([...fromJson, ...linked.flatMap((item) => item.mvp)])].sort(),
      release: typeof loaded.data.release === "string" ? loaded.data.release : null,
      history: Array.isArray(loaded.data.history) ? loaded.data.history : [],
      tasks: taskViews(spec.content, loaded.data),
      seconds: specSeconds(loaded.data),
      backlog: linked.map((item) => item.identifier),
      file: loaded.data,
      hasSpecFile: loaded.exists,
    });
  }
  specs.sort((a, b) => a.spec.localeCompare(b.spec, "en", { numeric: true }));
  const milestones = new Set<string>(files);
  for (const spec of specs) for (const id of spec.milestones) milestones.add(id);
  for (const item of backlog) for (const id of item.milestones) milestones.add(id);
  for (const release of changelog.data.releases) {
    for (const id of release.milestones) milestones.add(id);
    for (const item of release.items) if (item.milestone) milestones.add(item.milestone);
  }
  return {
    root,
    specs,
    backlog,
    mvp: { exists: mvp.exists, items: mvp.items },
    changelog: { exists: changelog.exists, file: changelog.data },
    project: { exists: project.exists, file: project.data },
    milestones: [...milestones].sort(compareMilestone),
  };
}

/** Title of a milestone: first heading of `specs/milestones/<ID>.md`, or the identifier. */
export async function milestoneTitle(root: string, id: string): Promise<string> {
  try {
    const content = await readFile(join(root, "specs", "milestones", `${id}.md`), "utf8");
    return /^#\s+(.+?)\s*$/mu.exec(content)?.[1] ?? id;
  } catch {
    return id;
  }
}

/** Kinds of loose link reported by the trace map. */
export const LOOSE_KINDS = ["mvp.no_spec", "spec.no_milestone", "spec.no_release", "release.no_spec"] as const;

/** One loose link. */
export interface LooseLink {
  kind: (typeof LOOSE_KINDS)[number];
  ref: string;
  message: string;
}

/** Result of `traceMap`. */
export interface TraceMap {
  ok: boolean;
  mvp: Array<{ id: string; title: string; line: number; backlog: string[]; specs: string[] }>;
  backlog: BacklogFacts[];
  specs: Array<{ spec: string; title: string; path: string; folder: SpecFolder; milestones: string[]; mvp: string[]; backlog: string[]; tasks: { total: number; done: number }; release: string | null }>;
  milestones: Array<{ id: string; specs: string[]; done: boolean }>;
  releases: Array<{ version: string | null; status: string; specs: string[]; items: number }>;
  problems: LooseLink[];
}

/** Specs of each version: specs of its items plus specs whose `spec.json` names it. */
export function specsByRelease(sources: TraceSources): Map<string, string[]> {
  const map = new Map<string, Set<string>>();
  for (const release of sources.changelog.file.releases) {
    if (!release.version) continue;
    const set = map.get(release.version) ?? new Set<string>();
    for (const item of release.items) if (item.spec) set.add(item.spec);
    map.set(release.version, set);
  }
  for (const spec of sources.specs) {
    if (!spec.release) continue;
    const set = map.get(spec.release) ?? new Set<string>();
    set.add(spec.spec);
    map.set(spec.release, set);
  }
  return new Map([...map].map(([version, set]) => [version, [...set].sort()]));
}

/** Specs that serve each MVP item, through `spec.json`, the backlog and the changelog. */
export function specsByMvp(sources: TraceSources): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  const add = (id: string, spec: string) => {
    const set = map.get(id) ?? new Set<string>();
    set.add(spec);
    map.set(id, set);
  };
  for (const spec of sources.specs) for (const id of spec.mvp) add(id, spec.spec);
  for (const release of sources.changelog.file.releases) for (const item of release.items) if (item.spec) for (const id of item.mvp) add(id, item.spec);
  return map;
}

/**
 * The chain of links and the loose ones: MVP item without spec (when
 * `MVP.md` numbers its items), spec without milestone, delivered spec
 * without version and released version without spec (both when
 * `.specsfy/changelog.json` exists). Used by `GET /trace`.
 */
export async function traceMap(root: string, sources?: TraceSources): Promise<TraceMap> {
  const src = sources ?? (await collectSources(root));
  const bySpec = specsByMvp(src);
  const byRelease = specsByRelease(src);
  const problems: LooseLink[] = [];
  const mvp = src.mvp.items.map((item) => {
    const specs = [...(bySpec.get(item.id) ?? [])].sort();
    if (!specs.length) problems.push({ kind: "mvp.no_spec", ref: item.id, message: `${item.id} (${item.title}) has no spec.` });
    return { id: item.id, title: item.title, line: item.line, backlog: src.backlog.filter((entry) => entry.mvp.includes(item.id)).map((entry) => entry.identifier), specs };
  });
  const specs = src.specs.map((spec) => {
    if (!spec.milestones.length) problems.push({ kind: "spec.no_milestone", ref: spec.spec, message: `Spec ${spec.slug} has no milestone.` });
    if (src.changelog.exists && spec.folder === "completed" && !spec.release) problems.push({ kind: "spec.no_release", ref: spec.spec, message: `Spec ${spec.slug} was delivered but has no version.` });
    const tasks = spec.tasks.filter((task) => task.kind === "task");
    return {
      spec: spec.spec,
      title: spec.title,
      path: spec.path,
      folder: spec.folder,
      milestones: spec.milestones,
      mvp: spec.mvp,
      backlog: spec.backlog,
      tasks: { total: tasks.length, done: tasks.filter((task) => task.status === "done").length },
      release: spec.release,
    };
  });
  const releases = src.changelog.file.releases.map((release) => {
    const linked = release.version ? byRelease.get(release.version) ?? [] : [...new Set(release.items.map((item) => item.spec).filter((value): value is string => Boolean(value)))].sort();
    if (src.changelog.exists && release.status === "released" && !linked.length) problems.push({ kind: "release.no_spec", ref: release.version!, message: `Version ${release.version} has no spec.` });
    return { version: release.version, status: release.status, specs: linked, items: release.items.length };
  });
  const milestones = src.milestones.map((id) => {
    const linked = src.specs.filter((spec) => spec.milestones.includes(id));
    const shipped = src.changelog.file.releases.some((release) => release.status === "released" && release.milestones.includes(id));
    return { id, specs: linked.map((spec) => spec.spec), done: linked.length ? linked.every((spec) => spec.folder === "completed") : shipped };
  });
  return { ok: problems.length === 0, mvp, backlog: src.backlog, specs, milestones, releases, problems };
}

/**
 * Dates of the commits that touched a file, newest first, following
 * renames (`git log --follow`). Empty outside Git.
 */
export function gitDates(root: string, path: string): string[] {
  try {
    const run = Bun.spawnSync(["git", "-C", root, "log", "--follow", "--format=%cI", "--", path], { stdout: "pipe", stderr: "ignore" });
    if (run.exitCode !== 0) return [];
    return run.stdout.toString().split("\n").map((line) => line.trim()).filter(Boolean).map((value) => new Date(value).toISOString().replace(/\.\d{3}Z$/u, "Z"));
  } catch {
    return [];
  }
}

/** Last modification of a file as ISO 8601 UTC, or `null`. */
export async function modifiedAt(path: string): Promise<string | null> {
  try {
    return (await stat(path)).mtime.toISOString().replace(/\.\d{3}Z$/u, "Z");
  } catch {
    return null;
  }
}
