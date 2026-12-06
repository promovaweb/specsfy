/**
 * Project changelog (spec 0040).
 *
 * `.specsfy/changelog.json` is the structured source; the `CHANGELOG.md` at
 * the project root is rendered from it in the Keep a Changelog format, in
 * Portuguese, newest version first. The rendered part sits between the
 * `specsfy:changelog:start` and `specsfy:changelog:end` markers, so text
 * written by hand outside them (title, introduction, footer, link
 * references) is preserved. Rendering is deterministic: same JSON, same
 * Markdown. Both files change in the same operation; `checkChangelog`
 * reports any divergence and `importChangelog` builds the JSON from a
 * `CHANGELOG.md` that already existed.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { error } from "../../app/errors.ts";
import { readHeaderField } from "../spec-header.ts";
import { writeTextAtomic } from "../filesystem.ts";
import { resolveSpecPath } from "../spec-paths.ts";
import { nowIso, readJsonFile, writeJsonFile, type LoadedJson } from "./json-file.ts";
import { normalizeMvpId } from "./mvp-items.ts";
import { readSpecFile, specNumber } from "./spec-file.ts";

/** Schema name and version written by this binary. */
export const CHANGELOG_SCHEMA = "specsfy.changelog/1";
/** Accepted item types, in rendering order. */
export const ITEM_TYPES = ["added", "changed", "removed", "fixed", "security"] as const;
/** Accepted release statuses. */
export const RELEASE_STATUSES = ["unreleased", "planned", "released"] as const;
/** Marker that opens the rendered block of `CHANGELOG.md`. */
export const CHANGELOG_START = "<!-- specsfy:changelog:start -->";
/** Marker that closes the rendered block of `CHANGELOG.md`. */
export const CHANGELOG_END = "<!-- specsfy:changelog:end -->";

export type ItemType = (typeof ITEM_TYPES)[number];
export type ReleaseStatus = (typeof RELEASE_STATUSES)[number];

/** Portuguese section titles of each type. */
export const TYPE_TITLES: Record<ItemType, string> = {
  added: "Adicionado",
  changed: "Alterado",
  removed: "Removido",
  fixed: "Corrigido",
  security: "Segurança",
};

/** Default introduction of a `CHANGELOG.md` created by the binary. */
export const DEFAULT_PREAMBLE = [
  "# Changelog",
  "",
  "Todas as mudanças relevantes deste projeto ficam neste arquivo.",
  "",
  "O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/)",
  "e o projeto usa o [Versionamento Semântico](https://semver.org/lang/pt-BR/).",
  "",
  "",
].join("\n");

/** One changelog item. */
export interface ChangelogItem {
  id: string;
  type: ItemType;
  text: string;
  spec: string | null;
  milestone: string | null;
  mvp: string[];
  at: string;
  /** Incompatible change declared for this item; asks for a major version. */
  breaking?: boolean;
  [key: string]: unknown;
}

/** One release: the unreleased block, a planned version or a released one. */
export interface ChangelogRelease {
  version: string | null;
  status: ReleaseStatus;
  /** Release day, `YYYY-MM-DD`. */
  date: string | null;
  /** Target day set by the person, `YYYY-MM-DD`. */
  target: string | null;
  summary: string | null;
  milestones: string[];
  items: ChangelogItem[];
  tag?: string | null;
  /** Instant of the cut, ISO 8601 UTC. */
  cutAt?: string | null;
  [key: string]: unknown;
}

/** Content of `.specsfy/changelog.json`. */
export interface ChangelogFile {
  schema: string;
  versionFile: string | null;
  releases: ChangelogRelease[];
  [key: string]: unknown;
}

/** Path of `.specsfy/changelog.json`. */
export function changelogJsonPath(root: string): string {
  return join(root, ".specsfy", "changelog.json");
}

/** Path of the root `CHANGELOG.md`. */
export function changelogMarkdownPath(root: string): string {
  return join(root, "CHANGELOG.md");
}

// ---------------------------------------------------------------- SemVer

const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/u;

/** Parsed SemVer, or `null`. A leading `v` is accepted. */
export function parseSemver(value: string): { major: number; minor: number; patch: number; pre: string | null } | null {
  const match = SEMVER.exec(value.trim().replace(/^v/u, ""));
  return match ? { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]), pre: match[4] ?? null } : null;
}

/** Normalizes a version (`v1.2.0` → `1.2.0`); USAGE when it is not SemVer. */
export function assertSemver(value: unknown): string {
  const text = String(value ?? "").trim().replace(/^v/u, "");
  if (!parseSemver(text)) throw error.usage(`Invalid version: ${String(value)}. Use SemVer, such as 1.4.0.`);
  return text;
}

/** Compares two SemVer strings; pre-releases sort before the release. */
export function compareSemver(a: string, b: string): number {
  const x = parseSemver(a);
  const y = parseSemver(b);
  if (!x || !y) return a.localeCompare(b);
  for (const key of ["major", "minor", "patch"] as const) if (x[key] !== y[key]) return x[key] - y[key];
  if (x.pre === y.pre) return 0;
  if (x.pre === null) return 1;
  if (y.pre === null) return -1;
  return x.pre.localeCompare(y.pre, "en", { numeric: true });
}

// ---------------------------------------------------------------- read and write

function emptyUnreleased(): ChangelogRelease {
  return { version: null, status: "unreleased", date: null, target: null, summary: null, milestones: [], items: [] };
}

function normalizeRelease(raw: Partial<ChangelogRelease>): ChangelogRelease {
  const release = raw as ChangelogRelease;
  if (!Array.isArray(release.items)) release.items = [];
  if (!Array.isArray(release.milestones)) release.milestones = [];
  release.version ??= null;
  release.status = (RELEASE_STATUSES as readonly string[]).includes(release.status) ? release.status : release.version ? "released" : "unreleased";
  release.date ??= null;
  release.target ??= null;
  release.summary ??= null;
  for (const item of release.items) {
    if (!Array.isArray(item.mvp)) item.mvp = [];
    item.spec ??= null;
    item.milestone ??= null;
    if (!(ITEM_TYPES as readonly string[]).includes(item.type)) item.type = "changed";
  }
  return release;
}

/** Orders releases: unreleased, then planned and released, newest version first. */
export function sortReleases(releases: ChangelogRelease[]): ChangelogRelease[] {
  const rank = (release: ChangelogRelease) => (release.status === "unreleased" ? 0 : 1);
  return [...releases].sort((a, b) => rank(a) - rank(b) || compareSemver(b.version ?? "0.0.0", a.version ?? "0.0.0"));
}

/**
 * Reads `.specsfy/changelog.json`. A missing file yields an empty document;
 * the unreleased block always exists in the returned data.
 */
export async function readChangelog(root: string): Promise<LoadedJson<ChangelogFile>> {
  const loaded = await readJsonFile<ChangelogFile>(changelogJsonPath(root), CHANGELOG_SCHEMA, () => ({ schema: CHANGELOG_SCHEMA, versionFile: null, releases: [] }));
  const data = loaded.data;
  if (!Array.isArray(data.releases)) data.releases = [];
  data.releases = data.releases.filter((release) => release && typeof release === "object").map(normalizeRelease);
  if (!data.releases.some((release) => release.status === "unreleased")) data.releases.unshift(emptyUnreleased());
  data.versionFile ??= null;
  return loaded;
}

/** The unreleased block of a changelog document. */
export function unreleasedOf(file: ChangelogFile): ChangelogRelease {
  let found = file.releases.find((release) => release.status === "unreleased");
  if (!found) {
    found = emptyUnreleased();
    file.releases.unshift(found);
  }
  return found;
}

/** Released versions, newest first. */
export function releasedOf(file: ChangelogFile): ChangelogRelease[] {
  return sortReleases(file.releases.filter((release) => release.status === "released"));
}

/** Reads `CHANGELOG.md`, or `null` when absent. */
async function readMarkdown(root: string): Promise<string | null> {
  try {
    return await readFile(changelogMarkdownPath(root), "utf8");
  } catch (e) {
    if ((e as { code?: string }).code === "ENOENT") return null;
    throw e;
  }
}

/**
 * Writes both files in the same operation: the JSON (releases sorted) and
 * `CHANGELOG.md` rendered from it, keeping hand-written text outside the
 * markers.
 */
export async function writeChangelog(root: string, loaded: LoadedJson<ChangelogFile>): Promise<{ json: string; markdown: string }> {
  loaded.data.releases = sortReleases(loaded.data.releases);
  const markdown = renderChangelogMarkdown(loaded.data, await readMarkdown(root));
  await writeJsonFile(loaded);
  await writeTextAtomic(changelogMarkdownPath(root), markdown);
  return { json: loaded.path, markdown: changelogMarkdownPath(root) };
}

// ---------------------------------------------------------------- rendering

function renderItem(item: ChangelogItem): string {
  const [first = "", ...rest] = item.text.trim().split(/\r?\n/u);
  return [`- ${first.trim()}`, ...rest.map((line) => (line.trim() ? `  ${line.trim()}` : ""))].join("\n");
}

function renderRelease(release: ChangelogRelease): string[] {
  const heading = release.status === "unreleased" ? "## [Não lançado]" : `## [${release.version}]${release.date ? ` - ${release.date}` : ""}`;
  const lines = [heading, ""];
  if (release.summary?.trim()) lines.push(release.summary.trim(), "");
  for (const type of ITEM_TYPES) {
    const items = release.items.filter((item) => item.type === type);
    if (!items.length) continue;
    lines.push(`### ${TYPE_TITLES[type]}`, "", ...items.map(renderItem), "");
  }
  return lines;
}

/** The block between the markers, markers included, for a document. */
export function renderChangelogBlock(file: ChangelogFile): string {
  const releases = sortReleases(file.releases.filter((release) => release.status !== "planned"));
  const body = releases.flatMap(renderRelease);
  while (body.length && body[body.length - 1] === "") body.pop();
  return [CHANGELOG_START, ...body, CHANGELOG_END].join("\n");
}

/** Region of the version sections in a `CHANGELOG.md` without markers. */
function unmarkedRegion(content: string): { before: string; sections: string; after: string } {
  const lines = content.split("\n");
  const start = lines.findIndex((line) => /^##\s+/u.test(line) && releaseHeading(line.replace(/^##\s+/u, "")) !== undefined);
  if (start < 0) return { before: content, sections: "", after: "" };
  let end = lines.length;
  while (end > start && (lines[end - 1]!.trim() === "" || /^\[[^\]]+\]:\s*\S/u.test(lines[end - 1]!))) end--;
  // Only trailing link references are footer; plain trailing blank lines stay in the sections.
  if (!lines.slice(end).some((line) => line.trim())) end = lines.length;
  return {
    before: lines.slice(0, start).join("\n"),
    sections: lines.slice(start, end).join("\n"),
    after: lines.slice(end).join("\n"),
  };
}

/**
 * Renders the whole `CHANGELOG.md`. With markers in `current`, only the text
 * between them changes; without markers, the version sections are replaced
 * by the marked block and the rest is kept; without a file, the default
 * introduction is used.
 */
export function renderChangelogMarkdown(file: ChangelogFile, current: string | null): string {
  const block = renderChangelogBlock(file);
  if (current === null) return `${DEFAULT_PREAMBLE}${block}\n`;
  const begin = current.indexOf(CHANGELOG_START);
  const finish = current.indexOf(CHANGELOG_END);
  if (begin >= 0 && finish > begin) return `${current.slice(0, begin)}${block}${current.slice(finish + CHANGELOG_END.length)}`;
  const region = unmarkedRegion(current);
  if (!region.sections) {
    const separator = current.endsWith("\n\n") ? "" : current.endsWith("\n") ? "\n" : current ? "\n\n" : "";
    return `${current}${separator}${block}\n`;
  }
  const before = region.before && !region.before.endsWith("\n") ? `${region.before}\n` : region.before;
  const footer = region.after.replace(/^\n+/u, "").replace(/\n*$/u, "");
  return `${before}${block}\n${footer ? `\n${footer}\n` : ""}`;
}

// ---------------------------------------------------------------- check

/** One difference between the expected and the found block. */
export interface ChangelogDifference {
  line: number;
  expected: string | null;
  found: string | null;
}

/** Result of `checkChangelog`. */
export interface ChangelogCheck {
  ok: boolean;
  json_exists: boolean;
  markdown_exists: boolean;
  markers: boolean;
  problems: string[];
  differences: ChangelogDifference[];
}

/**
 * Compares `CHANGELOG.md` with the rendering of `.specsfy/changelog.json`.
 * A project with neither file is in sync. Up to ten differing lines are
 * returned.
 */
export async function checkChangelog(root: string): Promise<ChangelogCheck> {
  const loaded = await readChangelog(root);
  const markdown = await readMarkdown(root);
  const result: ChangelogCheck = { ok: true, json_exists: loaded.exists, markdown_exists: markdown !== null, markers: false, problems: [], differences: [] };
  if (!loaded.exists && markdown === null) return result;
  if (!loaded.exists) {
    result.ok = false;
    result.problems.push("CHANGELOG.md exists but .specsfy/changelog.json does not; run changelog import.");
    return result;
  }
  if (markdown === null) {
    result.ok = false;
    result.problems.push(".specsfy/changelog.json exists but CHANGELOG.md does not; run changelog build.");
    return result;
  }
  const begin = markdown.indexOf(CHANGELOG_START);
  const finish = markdown.indexOf(CHANGELOG_END);
  result.markers = begin >= 0 && finish > begin;
  if (!result.markers) {
    result.ok = false;
    result.problems.push("CHANGELOG.md has no specsfy:changelog markers; run changelog build.");
    return result;
  }
  const expected = renderChangelogBlock(loaded.data).split("\n");
  const found = markdown.slice(begin, finish + CHANGELOG_END.length).split("\n");
  for (let index = 0; index < Math.max(expected.length, found.length) && result.differences.length < 10; index++) {
    if (expected[index] !== found[index]) result.differences.push({ line: index + 1, expected: expected[index] ?? null, found: found[index] ?? null });
  }
  if (result.differences.length) {
    result.ok = false;
    result.problems.push("CHANGELOG.md was edited inside the specsfy:changelog block; edit .specsfy/changelog.json (changelog add/remove) and run changelog build.");
  }
  return result;
}

// ---------------------------------------------------------------- import

const TYPE_NAMES: Array<[RegExp, ItemType]> = [
  [/^(adicionad[oa]s?|novo|novos|novidades?|added|features?)$/u, "added"],
  [/^(removid[oa]s?|removed)$/u, "removed"],
  [/^(corrigid[oa]s?|corre[cç][oõ]es|fixed|fixes)$/u, "fixed"],
  [/^(seguran[cç]a|security)$/u, "security"],
  [/^(alterad[oa]s?|mudan[cç]as|modificad[oa]s?|changed|obsoleto|descontinuad[oa]s?|deprecated)$/u, "changed"],
];

function typeOfHeading(title: string): ItemType {
  const text = title.trim().toLowerCase().replace(/[`*_]/gu, "");
  return TYPE_NAMES.find(([pattern]) => pattern.test(text))?.[1] ?? "changed";
}

/** Version and date of a `##` heading; `null` version for the unreleased block; `undefined` when not a release. */
function releaseHeading(title: string): { version: string | null; date: string | null } | undefined {
  const text = title.replace(/[[\]]/gu, "").trim();
  if (/^(n[aã]o lan[cç]ado|unreleased|pr[oó]xim[ao]s?|em desenvolvimento)\b/iu.test(text)) return { version: null, date: null };
  const version = /\bv?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/u.exec(text)?.[1];
  if (!version) return undefined;
  return { version, date: /(\d{4}-\d{2}-\d{2})/u.exec(text)?.[1] ?? null };
}

/** Next free item id for a spec: `i-0004-01`; `i-0000-NN` without a spec. */
export function nextItemId(file: ChangelogFile, spec: string | null): string {
  const prefix = `i-${spec ?? "0000"}-`;
  let max = 0;
  for (const release of file.releases) for (const item of release.items) {
    if (item.id.startsWith(prefix)) max = Math.max(max, Number(item.id.slice(prefix.length)) || 0);
  }
  return `${prefix}${String(max + 1).padStart(2, "0")}`;
}

/**
 * Parses the version sections of a Keep a Changelog document. Text that
 * cannot be classified becomes a `changed` item; the text before the first
 * `###` of a version becomes its summary.
 */
export function parseChangelogMarkdown(content: string, at: string = nowIso()): ChangelogRelease[] {
  const begin = content.indexOf(CHANGELOG_START);
  const finish = content.indexOf(CHANGELOG_END);
  const region = begin >= 0 && finish > begin ? content.slice(begin + CHANGELOG_START.length, finish) : unmarkedRegion(content).sections;
  const releases: ChangelogRelease[] = [];
  const file: ChangelogFile = { schema: CHANGELOG_SCHEMA, versionFile: null, releases };
  let release: ChangelogRelease | null = null;
  let type: ItemType | null = null;
  let item: ChangelogItem | null = null;
  let summary: string[] = [];
  const closeSummary = () => {
    if (release && summary.length) release.summary = [release.summary, summary.join(" ").trim()].filter(Boolean).join("\n\n");
    summary = [];
  };
  const newItem = (text: string, kind: ItemType) => {
    item = { id: nextItemId(file, null), type: kind, text, spec: null, milestone: null, mvp: [], at };
    release!.items.push(item);
  };
  for (const raw of region.split(/\r?\n/u)) {
    const line = raw.replace(/\s+$/u, "");
    const h2 = /^##\s+(.*)$/u.exec(line);
    if (h2) {
      closeSummary();
      const parsed = releaseHeading(h2[1]!);
      if (parsed) {
        release = { version: parsed.version, status: parsed.version ? "released" : "unreleased", date: parsed.date, target: null, summary: null, milestones: [], items: [] };
        if (parsed.version) release.tag = null;
        releases.push(release);
        type = null;
        item = null;
        continue;
      }
      if (release) newItem(h2[1]!.trim(), "changed");
      item = null;
      continue;
    }
    if (!release) continue;
    const h3 = /^#{3,6}\s+(.*)$/u.exec(line);
    if (h3) {
      closeSummary();
      type = typeOfHeading(h3[1]!);
      item = null;
      continue;
    }
    if (!line.trim()) {
      if (type === null) closeSummary();
      item = null;
      continue;
    }
    const bullet = /^\s{0,3}[-*+]\s+(.*)$/u.exec(line);
    if (bullet) {
      closeSummary();
      newItem(bullet[1]!.trim(), type ?? "changed");
      continue;
    }
    if (item && /^\s+/u.test(raw)) {
      (item as ChangelogItem).text += `\n${line.trim()}`;
      continue;
    }
    if (type === null) {
      summary.push(line.trim());
      continue;
    }
    if (item) (item as ChangelogItem).text += `\n${line.trim()}`;
    else newItem(line.trim(), type);
  }
  closeSummary();
  return releases;
}

/**
 * Builds `.specsfy/changelog.json` from the existing `CHANGELOG.md` and
 * rewrites the Markdown with the markers, keeping the text outside the
 * version sections. Refuses to replace an existing JSON without `force`.
 */
export async function importChangelog(root: string, options: { force?: boolean } = {}): Promise<{ releases: number; items: number; json: string; markdown: string }> {
  const markdown = await readMarkdown(root);
  if (markdown === null) throw error.notFound(`CHANGELOG.md not found in ${root}.`);
  const loaded = await readChangelog(root);
  if (loaded.exists && !options.force) throw error.usage(".specsfy/changelog.json already exists. Use --force to rebuild it from CHANGELOG.md.");
  const releases = parseChangelogMarkdown(markdown);
  loaded.data.releases = [...loaded.data.releases.filter((release) => release.status === "planned"), ...releases];
  unreleasedOf(loaded.data);
  const paths = await writeChangelog(root, loaded);
  return { releases: releases.filter((release) => release.status === "released").length, items: releases.reduce((sum, release) => sum + release.items.length, 0), ...paths };
}

// ---------------------------------------------------------------- add, remove, show

/** Milestones declared in the header of a spec (`| Milestones | M01, M02 |`). */
export function specMilestones(content: string): string[] {
  const value = readHeaderField(content, "Milestones") ?? readHeaderField(content, "Milestone") ?? "";
  return [...new Set(value.split(/[;,]/u).map((item) => item.trim().toUpperCase()).filter((item) => /^M\d{2,}(?:-[A-Z0-9-]+)?$/u.test(item)))];
}

/** Input of `addChangelogItem`. */
export interface ChangelogItemInput {
  type?: unknown;
  text?: unknown;
  spec?: unknown;
  milestone?: unknown;
  mvp?: unknown;
  breaking?: unknown;
}

function listOf(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).map((item) => item.trim()).filter(Boolean);
  if (typeof value === "string") return value.split(",").map((item) => item.trim()).filter(Boolean);
  return [];
}

/**
 * Adds an item to the unreleased block. With a spec, the milestone and the
 * MVP items default to the ones the spec declares.
 */
export async function addChangelogItem(root: string, input: ChangelogItemInput): Promise<{ item: ChangelogItem; json: string; markdown: string }> {
  const type = String(input.type ?? "");
  if (!(ITEM_TYPES as readonly string[]).includes(type)) throw error.usage(`Invalid item type: ${type || "(none)"}. Accepted: ${ITEM_TYPES.join(", ")}.`, { accepted: [...ITEM_TYPES] });
  const text = String(input.text ?? "").trim();
  if (!text) throw error.usage("Missing required option: --text");
  let spec: string | null = null;
  let milestone = typeof input.milestone === "string" && input.milestone.trim() ? input.milestone.trim().toUpperCase() : null;
  let mvp = listOf(input.mvp).map((value) => {
    const id = normalizeMvpId(value);
    if (!id) throw error.usage(`Invalid MVP item: ${value}. Use MVP-001.`);
    return id;
  });
  if (typeof input.spec === "string" && input.spec.trim()) {
    const specPath = await resolveSpecPath(root, input.spec);
    spec = specNumber(specPath);
    milestone ??= specMilestones(await readFile(specPath, "utf8"))[0] ?? null;
    if (!mvp.length) {
      const declared = (await readSpecFile(specPath)).data.mvp;
      mvp = Array.isArray(declared) ? declared.map(String) : [];
    }
  }
  const loaded = await readChangelog(root);
  const unreleased = unreleasedOf(loaded.data);
  const item: ChangelogItem = { id: nextItemId(loaded.data, spec), type: type as ItemType, text, spec, milestone, mvp, at: nowIso() };
  if (input.breaking === true || input.breaking === "true") item.breaking = true;
  unreleased.items.push(item);
  if (milestone && !unreleased.milestones.includes(milestone)) unreleased.milestones.push(milestone);
  return { item, ...(await writeChangelog(root, loaded)) };
}

/** Removes an item of the unreleased block; items of released versions are history and stay. */
export async function removeChangelogItem(root: string, id: string): Promise<{ removed: ChangelogItem; json: string; markdown: string }> {
  const loaded = await readChangelog(root);
  const unreleased = unreleasedOf(loaded.data);
  const index = unreleased.items.findIndex((item) => item.id === id);
  if (index < 0) {
    const released = loaded.data.releases.find((release) => release.items.some((item) => item.id === id));
    if (released) throw error.usage(`Item ${id} belongs to version ${released.version}; released items are history and are not removed.`);
    throw error.notFound(`Changelog item not found: ${id}`, { items: unreleased.items.map((item) => item.id) });
  }
  const [removed] = unreleased.items.splice(index, 1);
  return { removed: removed!, ...(await writeChangelog(root, loaded)) };
}

/** Rebuilds `CHANGELOG.md` from the JSON (the JSON is rewritten sorted). */
export async function buildChangelog(root: string): Promise<{ json: string; markdown: string; created_json: boolean }> {
  const loaded = await readChangelog(root);
  const created = !loaded.exists;
  return { ...(await writeChangelog(root, loaded)), created_json: created };
}

/** Changelog data for `changelog show`, the MCP tool and `GET /changelog`. */
export async function showChangelog(root: string, version?: string | null): Promise<{ exists: boolean; json: string; markdown: string; in_sync: boolean; versionFile: string | null; releases: ChangelogRelease[] }> {
  const loaded = await readChangelog(root);
  let releases = sortReleases(loaded.data.releases);
  if (version) {
    const wanted = version === "unreleased" ? null : assertSemver(version);
    releases = releases.filter((release) => release.version === wanted);
    if (!releases.length) throw error.notFound(`Version not found in the changelog: ${version}`);
  }
  return {
    exists: loaded.exists,
    json: loaded.path,
    markdown: changelogMarkdownPath(root),
    in_sync: (await checkChangelog(root)).ok,
    versionFile: loaded.data.versionFile,
    releases,
  };
}
