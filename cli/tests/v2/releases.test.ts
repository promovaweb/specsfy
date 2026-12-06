/**
 * Spec 0040: version suggestion, release cut (date, version file, `release`
 * in the specs, local tag), list, show and target.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { addChangelogItem, readChangelog, type ChangelogItem } from "../../src/domain/v2/changelog.ts";
import { cutRelease, listReleases, planRelease, setVersionInContent, showRelease, suggestVersion, targetRelease } from "../../src/domain/v2/releases.ts";
import { isolate, json, makeProject, text, writeSettings } from "./helpers.ts";

let project: ReturnType<typeof makeProject>;
let restore: () => void;
beforeEach(() => { project = makeProject(); restore = isolate(project.home); });
afterEach(() => { restore(); project.cleanup(); });

function item(type: ChangelogItem["type"], extra: Partial<ChangelogItem> = {}): ChangelogItem {
  return { id: `i-${type}`, type, text: type, spec: null, milestone: null, mvp: [], at: "2026-12-06T12:00:00Z", ...extra };
}

function git(...args: string[]) {
  const run = Bun.spawnSync(["git", "-C", project.root, ...args], { stdout: "pipe", stderr: "pipe", env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com" } });
  if (run.exitCode !== 0) throw new Error(run.stderr.toString());
  return run.stdout.toString().trim();
}

describe("suggested version", () => {
  test.each([
    [["fixed"], "1.2.4", "patch"],
    [["changed", "security"], "1.2.4", "patch"],
    [["added", "fixed"], "1.3.0", "minor"],
    [["removed"], "1.3.0", "minor"],
    [["added", "removed"], "1.3.0", "minor"],
  ] as const)("%p from 1.2.3 → %s", (types, version, bump) => {
    expect(suggestVersion("1.2.3", types.map((type) => item(type)))).toMatchObject({ version, bump });
  });

  test("a removed item asks for major only when marked breaking", () => {
    expect(suggestVersion(null, [item("removed")])).toMatchObject({ version: "0.1.0", bump: "minor", cause: "removed" });
    expect(suggestVersion(null, [item("removed", { breaking: true })])).toMatchObject({ version: "1.0.0", bump: "major", cause: "breaking" });
  });

  test("a declared incompatible change asks for major, on the item or in the spec", () => {
    expect(suggestVersion("1.2.3", [item("fixed", { breaking: true })]).version).toBe("2.0.0");
    expect(suggestVersion("1.2.3", [item("fixed", { spec: "0007" })], new Set(["0007"])).version).toBe("2.0.0");
  });

  test("without a release the base is 0.0.0", () => {
    expect(suggestVersion(null, [item("added")]).version).toBe("0.1.0");
  });

  test("plan reads breaking: true from spec.json", async () => {
    writeFileSync(join(dirname(project.spec), "spec.json"), JSON.stringify({ schema: "specsfy.spec/1", spec: "0007", tasks: {}, stages: {}, reviews: [], breaking: true }));
    await addChangelogItem(project.root, { type: "fixed", text: "x", spec: "0007" });
    expect((await planRelease(project.root)).suggestion).toMatchObject({ version: "1.0.0", bump: "major" });
  });
});

describe("cut", () => {
  test("moves the items with the date, writes composer.json and records release in the spec", async () => {
    writeFileSync(join(project.root, "composer.json"), JSON.stringify({ name: "acme/app", type: "project", require: {} }, null, 4) + "\n");
    writeFileSync(join(project.root, "package.json"), JSON.stringify({ name: "app", version: "0.0.0" }));
    await addChangelogItem(project.root, { type: "added", text: "Cadastro de pedidos.", spec: "0007" });
    const result = await cutRelease(project.root, { date: "2026-12-06", summary: "Primeira versão." });
    expect(result.release).toMatchObject({ version: "0.1.0", status: "released", date: "2026-12-06", summary: "Primeira versão." });
    expect(result.version_file).toEqual({ path: "composer.json", previous: null });
    const composer = text(join(project.root, "composer.json"));
    expect(Object.keys(JSON.parse(composer))).toEqual(["name", "version", "type", "require"]);
    expect(composer).toContain('\n    "version": "0.1.0"');
    expect(json(join(project.root, "package.json")).version).toBe("0.0.0");
    expect(json(join(dirname(project.spec), "spec.json")).release).toBe("0.1.0");
    const file = (await readChangelog(project.root)).data;
    expect(file.releases[0]).toMatchObject({ status: "unreleased", items: [] });
    expect(text(join(project.root, "CHANGELOG.md"))).toContain("## [0.1.0] - 2026-12-06\n\nPrimeira versão.\n\n### Adicionado\n\n- Cadastro de pedidos.");
    expect(result.specs_updated).toEqual(["0007"]);
  });

  test("writes package.json, Cargo.toml or VERSION when that is the version file", async () => {
    writeFileSync(join(project.root, "Cargo.toml"), '[package]\nname = "app"\nversion = "0.1.0"\n\n[dependencies]\nserde = { version = "1" }\n');
    await addChangelogItem(project.root, { type: "fixed", text: "x" });
    expect((await cutRelease(project.root)).version_file).toEqual({ path: "Cargo.toml", previous: "0.1.0" });
    expect(text(join(project.root, "Cargo.toml"))).toBe('[package]\nname = "app"\nversion = "0.0.1"\n\n[dependencies]\nserde = { version = "1" }\n');
    expect(setVersionInContent("package.json", '{\n  "name": "x",\n  "version": "1.0.0"\n}\n', "1.1.0")).toBe('{\n  "name": "x",\n  "version": "1.1.0"\n}\n');
  });

  test("creates VERSION when no version file exists; versionFile of the changelog and the setting win", async () => {
    await addChangelogItem(project.root, { type: "added", text: "x" });
    await cutRelease(project.root);
    expect(text(join(project.root, "VERSION"))).toBe("0.1.0\n");
    writeSettings(project.home, { release: { versionFile: "app/version.txt" } });
    await addChangelogItem(project.root, { type: "added", text: "y" });
    expect((await cutRelease(project.root)).version_file.path).toBe(join("app", "version.txt"));
    const loaded = json(join(project.root, ".specsfy", "changelog.json"));
    loaded.versionFile = "VERSION";
    writeFileSync(join(project.root, ".specsfy", "changelog.json"), JSON.stringify(loaded));
    await addChangelogItem(project.root, { type: "added", text: "z" });
    await cutRelease(project.root);
    expect(text(join(project.root, "VERSION"))).toBe("0.3.0\n");
  });

  test("refuses an empty unreleased block, a repeated or lower version", async () => {
    await expect(cutRelease(project.root)).rejects.toThrow(/Nothing to release/);
    await addChangelogItem(project.root, { type: "added", text: "x" });
    await cutRelease(project.root, { version: "1.0.0" });
    await addChangelogItem(project.root, { type: "added", text: "y" });
    await expect(cutRelease(project.root, { version: "1.0.0" })).rejects.toThrow(/already released/);
    await expect(cutRelease(project.root, { version: "0.9.0" })).rejects.toThrow(/greater/);
    await expect(cutRelease(project.root, { version: "banana" })).rejects.toThrow(/SemVer/);
  });

  test("--tag creates the local tag; outside Git it is refused before any write", async () => {
    await addChangelogItem(project.root, { type: "added", text: "x" });
    await expect(cutRelease(project.root, { tag: true })).rejects.toThrow(/Git repository/);
    expect((await readChangelog(project.root)).data.releases.some((release) => release.status === "released")).toBe(false);
    expect(existsSync(join(project.root, "VERSION"))).toBe(false);
    git("init", "-q");
    git("add", ".");
    git("commit", "-qm", "init");
    Object.assign(process.env, { GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com" });
    writeFileSync(join(project.root, "other.txt"), "work in progress");
    git("add", "other.txt");
    const result = await cutRelease(project.root, { tag: true });
    expect(result.tag).toBe("v0.1.0");
    expect(git("tag", "--list")).toBe("v0.1.0");
    // The tag carries the version file and the changelog of the release, and
    // the person's other staged work stays out of the release commit.
    expect(git("log", "-1", "--format=%s", "v0.1.0")).toBe("release: 0.1.0");
    expect(git("show", "v0.1.0:VERSION").trim()).toBe("0.1.0");
    expect(git("show", "--name-only", "--format=", "v0.1.0")).not.toContain("other.txt");
    expect(git("diff", "--cached", "--name-only")).toBe("other.txt");
    writeSettings(project.home, { release: { tagPrefix: "release-" } });
    await addChangelogItem(project.root, { type: "fixed", text: "y" });
    expect((await cutRelease(project.root, { tag: true })).tag).toBe("release-0.1.1");
  });
});

describe("list, show and target", () => {
  test("target plans a version, cut merges it, list and show report time", async () => {
    const planned = await targetRelease(project.root, "0.2.0", { milestones: "M01,m02", date: "2027-01-15" });
    expect(planned.release).toMatchObject({ version: "0.2.0", status: "planned", target: "2027-01-15", milestones: ["M01", "M02"] });
    await expect(targetRelease(project.root, "0.2.0", { date: "15/01" })).rejects.toThrow(/YYYY-MM-DD/);
    writeFileSync(join(dirname(project.spec), "spec.json"), JSON.stringify({ schema: "specsfy.spec/1", spec: "0007", tasks: { T001: { time: [{ id: "t1", start: "2026-12-06T10:00:00Z", end: "2026-12-06T11:30:00Z", agent: "codex" }] } }, stages: {}, reviews: [] }));
    await addChangelogItem(project.root, { type: "added", text: "x", spec: "0007" });
    expect((await planRelease(project.root)).planned.map((release) => release.version)).toEqual(["0.2.0"]);
    await cutRelease(project.root, { version: "0.2.0" });
    const releases = await listReleases(project.root);
    expect(releases.map((release) => [release.version, release.status])).toEqual([[null, "unreleased"], ["0.2.0", "released"]]);
    const shown = await showRelease(project.root, "0.2.0");
    expect(shown).toMatchObject({ target: "2027-01-15", milestones: ["M01", "M02"], seconds: 5400 });
    expect(shown.specs[0]).toMatchObject({ spec: "0007", folder: "in-progress", seconds: 5400 });
    await expect(showRelease(project.root, "9.9.9")).rejects.toThrow(/not found/);
    await expect(targetRelease(project.root, "0.2.0", {})).rejects.toThrow(/already released/);
  });
});
