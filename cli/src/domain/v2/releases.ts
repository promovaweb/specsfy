/**
 * Releases of the consumer project (spec 0040).
 *
 * Suggests the next version from the unreleased items (SemVer: a declared
 * incompatible change asks for major, `added` or `removed` for minor, the
 * rest for patch), cuts a release (moves the unreleased items to the
 * version with the date, writes the version file of the project, records
 * `release` in the `spec.json` of the specs that shipped and, with `tag`,
 * commits those files and creates the local Git tag on that commit), lists and shows releases with the time spent
 * on their specs and sets a target version for milestones. Specsfy never
 * pushes, publishes or deploys.
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { isAbsolute, join, relative, resolve } from "node:path";
import { AppError, error } from "../../app/errors.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { getPath, readSettings } from "../../config/settings.ts";
import { scanSpecs } from "../progress.ts";
import { writeTextAtomic } from "../filesystem.ts";
import { isInside, resolveSpecPath } from "../spec-paths.ts";
import {
  assertSemver,
  compareSemver,
  parseSemver,
  readChangelog,
  releasedOf,
  unreleasedOf,
  writeChangelog,
  type ChangelogFile,
  type ChangelogItem,
  type ChangelogRelease,
} from "./changelog.ts";
import { nowIso } from "./json-file.ts";
import { readSpecFile, specNumber, writeSpecFile, type SpecFile } from "./spec-file.ts";

/** Version files detected in this order when nothing is configured. */
export const VERSION_FILE_CANDIDATES = ["composer.json", "package.json", "Cargo.toml", "VERSION"] as const;

/** Settings used by the release functions. */
export interface ReleaseSettings {
  versionFile: string | null;
  tagPrefix: string;
}

/** Reads `release.*` from the settings. */
export function releaseSettings(): ReleaseSettings {
  const settings = readSettings();
  const file = String(getPath(settings, "release.versionFile") ?? "").trim();
  const prefix = getPath(settings, "release.tagPrefix");
  return { versionFile: file || null, tagPrefix: typeof prefix === "string" ? prefix : "v" };
}

// ---------------------------------------------------------------- suggestion

/** Version suggested for the unreleased items. */
export interface VersionSuggestion {
  base: string;
  version: string;
  bump: "major" | "minor" | "patch";
  /** Message in English for the CLI. */
  reason: string;
  /** Stable code of the reason, translated by the panel. */
  cause: "breaking" | "removed" | "added" | "patch" | "empty";
  /** Item that decided the bump, when one did. */
  item: string | null;
}

/**
 * Next version from the latest released one (or 0.0.0) and the item types.
 * `breakingSpecs` holds specs whose `spec.json` declares `breaking: true`.
 */
export function suggestVersion(base: string | null, items: readonly ChangelogItem[], breakingSpecs: ReadonlySet<string> = new Set()): VersionSuggestion {
  const from = base ?? "0.0.0";
  const parsed = parseSemver(from) ?? { major: 0, minor: 0, patch: 0, pre: null };
  const breaking = items.find((item) => item.breaking || (item.spec && breakingSpecs.has(item.spec)));
  if (breaking) return { base: from, version: `${parsed.major + 1}.0.0`, bump: "major", reason: `incompatible change declared (${breaking.id})`, cause: "breaking", item: breaking.id };
  // A removed item is not incompatible by itself (a header nobody used, a
  // dead option): it asks for minor, and `changelog add --breaking` (or
  // `breaking: true` in spec.json) is the way to ask for major.
  const removed = items.find((item) => item.type === "removed");
  if (removed) return { base: from, version: `${parsed.major}.${parsed.minor + 1}.0`, bump: "minor", reason: `removed item (${removed.id}); mark it --breaking for major`, cause: "removed", item: removed.id };
  const added = items.find((item) => item.type === "added");
  if (added) return { base: from, version: `${parsed.major}.${parsed.minor + 1}.0`, bump: "minor", reason: `added item (${added.id})`, cause: "added", item: added.id };
  return { base: from, version: `${parsed.major}.${parsed.minor}.${parsed.patch + 1}`, bump: "patch", reason: items.length ? "only changed, fixed or security items" : "no unreleased item", cause: items.length ? "patch" : "empty", item: null };
}

async function breakingSpecs(root: string, items: readonly ChangelogItem[]): Promise<Set<string>> {
  const out = new Set<string>();
  for (const spec of new Set(items.map((item) => item.spec).filter((value): value is string => Boolean(value)))) {
    const path = await specPathOf(root, spec);
    if (path && (await readSpecFile(path)).data.breaking === true) out.add(spec);
  }
  return out;
}

async function specPathOf(root: string, spec: string): Promise<string | null> {
  try {
    return await resolveSpecPath(root, spec);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- time and spec facts

/** Seconds of the closed time entries of a `spec.json` (tasks and stages). */
export function specSeconds(file: SpecFile): number {
  let seconds = 0;
  const add = (entries: unknown) => {
    for (const entry of Array.isArray(entries) ? entries : []) {
      const start = Date.parse(String(entry?.start ?? ""));
      const end = Date.parse(String(entry?.end ?? ""));
      if (Number.isFinite(start) && Number.isFinite(end) && end > start) seconds += Math.round((end - start) / 1000);
    }
  };
  for (const record of Object.values(file.tasks ?? {})) add(record?.time);
  for (const record of Object.values(file.stages ?? {})) add(record?.time);
  return seconds;
}

/** One spec of a release, with its state and time. */
export interface ReleaseSpec {
  spec: string;
  title: string | null;
  folder: string | null;
  seconds: number;
}

async function releaseSpecs(root: string, numbers: readonly string[]): Promise<ReleaseSpec[]> {
  const scanned = await scanSpecs(root);
  const out: ReleaseSpec[] = [];
  for (const spec of numbers) {
    const found = scanned.find((item) => specNumber(item.path) === spec);
    if (!found) {
      out.push({ spec, title: null, folder: null, seconds: 0 });
      continue;
    }
    out.push({ spec, title: found.title, folder: relative(join(root, "specs"), found.path).split(/[\\/]/u)[0] ?? null, seconds: specSeconds((await readSpecFile(found.path)).data) });
  }
  return out;
}

function specsOfItems(items: readonly ChangelogItem[]): string[] {
  return [...new Set(items.map((item) => item.spec).filter((value): value is string => Boolean(value)))].sort();
}

/** Specs of a release: the specs of its items plus specs whose `spec.json` names the version. */
async function specsOfRelease(root: string, release: ChangelogRelease): Promise<string[]> {
  const numbers = new Set(specsOfItems(release.items));
  if (release.version) {
    for (const spec of await scanSpecs(root)) {
      const file = (await readSpecFile(spec.path)).data;
      if (file.release === release.version) numbers.add(specNumber(spec.path));
    }
  }
  return [...numbers].sort();
}

/** Public view of a release, used by `release list|show` and the API. */
export interface ReleaseView {
  version: string | null;
  status: ChangelogRelease["status"];
  date: string | null;
  target: string | null;
  tag: string | null;
  summary: string | null;
  milestones: string[];
  items: ChangelogItem[];
  specs: ReleaseSpec[];
  seconds: number;
}

async function viewOf(root: string, release: ChangelogRelease): Promise<ReleaseView> {
  const specs = await releaseSpecs(root, await specsOfRelease(root, release));
  const milestones = [...new Set([...release.milestones, ...release.items.map((item) => item.milestone).filter((value): value is string => Boolean(value))])].sort();
  return {
    version: release.version,
    status: release.status,
    date: release.date,
    target: release.target,
    tag: (release.tag as string | null | undefined) ?? null,
    summary: release.summary,
    milestones,
    items: release.items,
    specs,
    seconds: specs.reduce((sum, spec) => sum + spec.seconds, 0),
  };
}

// ---------------------------------------------------------------- plan, list, show

/** Data of `release plan`. */
export interface ReleasePlan {
  unreleased: ReleaseView;
  suggestion: VersionSuggestion;
  latest: string | null;
  planned: ReleaseView[];
  version_file: string | null;
}

/** What is unreleased, the specs and milestones involved and the suggested version. */
export async function planRelease(root: string, settings: ReleaseSettings = releaseSettings()): Promise<ReleasePlan> {
  const loaded = await readChangelog(root);
  const unreleased = unreleasedOf(loaded.data);
  const latest = releasedOf(loaded.data)[0]?.version ?? null;
  return {
    unreleased: await viewOf(root, unreleased),
    suggestion: suggestVersion(latest, unreleased.items, await breakingSpecs(root, unreleased.items)),
    latest,
    planned: await Promise.all(loaded.data.releases.filter((release) => release.status === "planned").sort((a, b) => compareSemver(a.version ?? "0.0.0", b.version ?? "0.0.0")).map((release) => viewOf(root, release))),
    version_file: detectVersionFile(root, loaded.data, settings),
  };
}

/** Every release, newest first, with the unreleased block on top. Used by `GET /releases`. */
export async function listReleases(root: string): Promise<ReleaseView[]> {
  const loaded = await readChangelog(root);
  const ordered = [unreleasedOf(loaded.data), ...loaded.data.releases.filter((release) => release.status !== "unreleased").sort((a, b) => compareSemver(b.version ?? "0.0.0", a.version ?? "0.0.0"))];
  return Promise.all(ordered.map((release) => viewOf(root, release)));
}

/** One release by version (`unreleased` for the open block). Used by `GET /releases/:version`. */
export async function showRelease(root: string, version: string): Promise<ReleaseView> {
  const loaded = await readChangelog(root);
  const wanted = version === "unreleased" ? null : assertSemver(version);
  const release = wanted === null ? unreleasedOf(loaded.data) : loaded.data.releases.find((item) => item.version === wanted);
  if (!release) throw error.notFound(`Release not found: ${version}`, { versions: loaded.data.releases.map((item) => item.version).filter(Boolean) });
  return viewOf(root, release);
}

// ---------------------------------------------------------------- version file

/**
 * Version file of the project, relative to the root: `versionFile` of the
 * changelog, `release.versionFile` of the settings, or the first of
 * composer.json, package.json, Cargo.toml and VERSION that exists. `null`
 * when none exists (the cut then creates VERSION).
 */
export function detectVersionFile(root: string, file: ChangelogFile, settings: ReleaseSettings = releaseSettings()): string | null {
  const configured = file.versionFile ?? settings.versionFile;
  if (configured) return configured;
  return VERSION_FILE_CANDIDATES.find((name) => existsSync(join(root, name))) ?? null;
}

function indentOf(text: string): string {
  return /\n([ \t]+)"/u.exec(text)?.[1] ?? "  ";
}

/** Rewrites the version inside the content of a version file. */
export function setVersionInContent(name: string, content: string | null, version: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith(".json")) {
    let data: Record<string, unknown> = {};
    if (content !== null && content.trim()) {
      try {
        data = JSON.parse(content) as Record<string, unknown>;
      } catch {
        throw error.usage(`${name} does not contain valid JSON; the version was not written.`);
      }
      if (!data || typeof data !== "object" || Array.isArray(data)) throw error.usage(`${name} must contain a JSON object.`);
    }
    let next: Record<string, unknown>;
    if ("version" in data) next = { ...data, version };
    else {
      next = {};
      let placed = false;
      for (const [key, value] of Object.entries(data)) {
        next[key] = value;
        if (key === "name") {
          next.version = version;
          placed = true;
        }
      }
      if (!placed) next = { version, ...data };
    }
    return `${JSON.stringify(next, null, indentOf(content ?? ""))}\n`;
  }
  if (lower.endsWith(".toml")) {
    const text = content ?? "";
    const lines = text.split("\n");
    const start = lines.findIndex((line) => /^\s*\[package\]\s*$/u.test(line));
    if (start < 0) throw error.usage(`${name} has no [package] section; set release.versionFile to another file.`);
    let end = lines.findIndex((line, index) => index > start && /^\s*\[/u.test(line));
    if (end < 0) end = lines.length;
    const at = lines.findIndex((line, index) => index > start && index < end && /^\s*version\s*=/u.test(line));
    if (at >= 0) lines[at] = lines[at]!.replace(/=\s*(?:"[^"]*"|'[^']*'|\{[^}]*\})/u, `= "${version}"`);
    else {
      const nameLine = lines.findIndex((line, index) => index > start && index < end && /^\s*name\s*=/u.test(line));
      lines.splice((nameLine >= 0 ? nameLine : start) + 1, 0, `version = "${version}"`);
    }
    return lines.join("\n");
  }
  return `${version}\n`;
}

/** Writes the version in the project's version file; returns the relative path written. */
export async function writeProjectVersion(root: string, file: ChangelogFile, version: string, settings: ReleaseSettings = releaseSettings()): Promise<{ path: string; previous: string | null }> {
  const name = detectVersionFile(root, file, settings) ?? "VERSION";
  const path = isAbsolute(name) ? name : resolve(root, name);
  if (!isInside(root, path)) throw error.usage(`The version file must be inside the project: ${name}`);
  let content: string | null = null;
  try {
    content = await readFile(path, "utf8");
  } catch (e) {
    if ((e as { code?: string }).code !== "ENOENT") throw e;
  }
  const previous = content === null ? null : readVersionFromContent(name, content);
  await writeTextAtomic(path, setVersionInContent(name, content, version));
  return { path: relative(root, path), previous };
}

/** Version currently written in a version file content, or `null`. */
export function readVersionFromContent(name: string, content: string): string | null {
  const lower = name.toLowerCase();
  if (lower.endsWith(".json")) {
    try {
      const value = (JSON.parse(content) as { version?: unknown }).version;
      return typeof value === "string" ? value : null;
    } catch {
      return null;
    }
  }
  if (lower.endsWith(".toml")) return /^\s*version\s*=\s*"([^"]*)"/mu.exec(content)?.[1] ?? null;
  return content.trim() || null;
}

// ---------------------------------------------------------------- git tag

function git(root: string, args: string[]): { code: number; stdout: string; stderr: string } {
  const run = Bun.spawnSync(["git", "-C", root, ...args], { stdout: "pipe", stderr: "pipe" });
  return { code: run.exitCode, stdout: run.stdout.toString().trim(), stderr: run.stderr.toString().trim() };
}

/** Refuses the tag before any write: the project must be a Git work tree with a commit and the tag must be free. */
function assertTagPossible(root: string, tag: string): void {
  if (git(root, ["rev-parse", "--is-inside-work-tree"]).code !== 0) throw error.usage(`--tag needs a Git repository; ${root} is not one.`);
  if (git(root, ["rev-parse", "--verify", "HEAD"]).code !== 0) throw error.usage("--tag needs at least one commit in the repository.");
  if (git(root, ["rev-parse", "--verify", "--quiet", `refs/tags/${tag}`]).code === 0) throw error.usage(`The tag ${tag} already exists; tags are not moved.`);
}

/**
 * Commits only the files the cut wrote (version file, changelog, spec.json),
 * so the tag carries the version and the changelog of the release. Other
 * staged or modified files of the person are left out of the commit.
 */
function commitRelease(root: string, files: readonly string[], version: string, tag: string): string {
  const paths = [...new Set(files.map((file) => (isAbsolute(file) ? file : join(root, file))).filter((file) => existsSync(file)).map((file) => relative(root, file)))];
  const add = git(root, ["add", "--", ...paths]);
  if (add.code !== 0) throw new AppError(ExitCode.GENERIC_ERROR, `git add failed before the tag ${tag}: ${add.stderr || add.stdout}. The release files are written; commit them and create the tag yourself.`);
  const commit = git(root, ["commit", "--only", "-m", `release: ${version}`, "--", ...paths]);
  if (commit.code !== 0) throw new AppError(ExitCode.GENERIC_ERROR, `git commit of the release failed before the tag ${tag}: ${commit.stderr || commit.stdout}. The release files are written; commit them and create the tag yourself.`);
  return git(root, ["rev-parse", "HEAD"]).stdout;
}

// ---------------------------------------------------------------- cut and target

/** Input of `cutRelease`. */
export interface CutInput {
  version?: unknown;
  tag?: unknown;
  summary?: unknown;
  date?: unknown;
}

/** Result of `cutRelease`. */
export interface CutResult {
  release: ReleaseView;
  suggested: VersionSuggestion;
  version_file: { path: string; previous: string | null };
  specs_updated: string[];
  specs_missing: string[];
  tag: string | null;
  /** Commit `release: <version>` created before the tag, or `null` without `--tag`. */
  commit: string | null;
  json: string;
  markdown: string;
}

function today(): string {
  return nowIso().slice(0, 10);
}

/**
 * Cuts a release: unreleased items move to the version with the date, the
 * version file is written, `release` is recorded in the specs that shipped
 * and, with `tag`, the local tag `<prefix><version>` is created on HEAD.
 * Used by `POST /releases/cut`.
 */
export async function cutRelease(root: string, input: CutInput = {}, settings: ReleaseSettings = releaseSettings()): Promise<CutResult> {
  const loaded = await readChangelog(root);
  if (loaded.readOnly) throw error.usage(`${loaded.path} uses a newer schema than this binary knows; update specsfy.`);
  const unreleased = unreleasedOf(loaded.data);
  if (!unreleased.items.length) throw error.usage("Nothing to release: the unreleased block has no items. Add items with changelog add.");
  const latest = releasedOf(loaded.data)[0]?.version ?? null;
  const suggested = suggestVersion(latest, unreleased.items, await breakingSpecs(root, unreleased.items));
  const version = input.version ? assertSemver(input.version) : suggested.version;
  if (loaded.data.releases.some((release) => release.status === "released" && release.version === version)) throw error.usage(`Version ${version} was already released.`);
  if (latest && compareSemver(version, latest) <= 0) throw error.usage(`Version ${version} must be greater than the latest release ${latest}.`);
  const date = input.date ? String(input.date) : today();
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(date) || !Number.isFinite(Date.parse(date))) throw error.usage(`--date must be YYYY-MM-DD; got "${date}".`);
  const wantTag = input.tag === true || input.tag === "true";
  const tag = wantTag ? `${settings.tagPrefix}${version}` : null;
  if (tag) assertTagPossible(root, tag);

  const plannedIndex = loaded.data.releases.findIndex((release) => release.status === "planned" && release.version === version);
  const planned = plannedIndex >= 0 ? loaded.data.releases.splice(plannedIndex, 1)[0]! : null;
  const milestones = [...new Set([...(planned?.milestones ?? []), ...unreleased.milestones, ...unreleased.items.map((item) => item.milestone).filter((value): value is string => Boolean(value))])].sort();
  const summary = typeof input.summary === "string" && input.summary.trim() ? input.summary.trim() : planned?.summary ?? unreleased.summary ?? null;
  const release: ChangelogRelease = {
    ...(planned ?? {}),
    version,
    status: "released",
    date,
    target: planned?.target ?? null,
    summary,
    milestones,
    items: unreleased.items,
    tag,
    cutAt: nowIso(),
  };
  unreleased.items = [];
  unreleased.milestones = [];
  unreleased.summary = null;
  loaded.data.releases.push(release);

  const versionFile = await writeProjectVersion(root, loaded.data, version, settings);
  const written: string[] = [versionFile.path];
  const updated: string[] = [];
  const missing: string[] = [];
  for (const spec of specsOfItems(release.items)) {
    const path = await specPathOf(root, spec);
    if (!path) {
      missing.push(spec);
      continue;
    }
    const file = await readSpecFile(path);
    file.data.release = version;
    await writeSpecFile(file);
    written.push(file.path);
    updated.push(spec);
  }
  const paths = await writeChangelog(root, loaded);
  let commit: string | null = null;
  if (tag) {
    commit = commitRelease(root, [...written, paths.json, paths.markdown], version, tag);
    const run = git(root, ["tag", tag, commit]);
    if (run.code !== 0) throw new AppError(ExitCode.GENERIC_ERROR, `git tag ${tag} failed: ${run.stderr || run.stdout}`);
  }
  return { release: await viewOf(root, release), suggested, version_file: versionFile, specs_updated: updated, specs_missing: missing, tag, commit, ...paths };
}

/**
 * Links milestones to a future version (`planned`), with an optional target
 * day and summary. The timeline (spec 0041) shows the date only when it was
 * set here.
 */
export async function targetRelease(root: string, version: unknown, input: { milestones?: unknown; date?: unknown; summary?: unknown; clear?: unknown } = {}): Promise<{ release: ChangelogRelease; json: string; markdown: string }> {
  const wanted = assertSemver(version);
  const loaded = await readChangelog(root);
  const existing = loaded.data.releases.find((release) => release.version === wanted);
  if (existing?.status === "released") throw error.usage(`Version ${wanted} was already released; a target is only for a future version.`);
  const latest = releasedOf(loaded.data)[0]?.version ?? null;
  if (latest && compareSemver(wanted, latest) <= 0) throw error.usage(`Version ${wanted} must be greater than the latest release ${latest}.`);
  const release: ChangelogRelease = existing ?? { version: wanted, status: "planned", date: null, target: null, summary: null, milestones: [], items: [] };
  if (!existing) loaded.data.releases.push(release);
  const milestones = (Array.isArray(input.milestones) ? input.milestones.map(String) : typeof input.milestones === "string" ? input.milestones.split(",") : [])
    .map((item) => item.trim().toUpperCase())
    .filter(Boolean);
  for (const milestone of milestones) {
    if (!/^M\d{2,}(?:-[A-Z0-9-]+)?$/u.test(milestone)) throw error.usage(`Invalid milestone: ${milestone}. Use M01.`);
  }
  if (input.clear === true || input.clear === "true") release.milestones = [];
  release.milestones = [...new Set([...release.milestones, ...milestones])].sort();
  if (typeof input.date === "string" && input.date) {
    if (input.date === "none") release.target = null;
    else {
      if (!/^\d{4}-\d{2}-\d{2}$/u.test(input.date) || !Number.isFinite(Date.parse(input.date))) throw error.usage(`--date must be YYYY-MM-DD or none; got "${input.date}".`);
      release.target = input.date;
    }
  }
  if (typeof input.summary === "string" && input.summary.trim()) release.summary = input.summary.trim();
  return { release, ...(await writeChangelog(root, loaded)) };
}
