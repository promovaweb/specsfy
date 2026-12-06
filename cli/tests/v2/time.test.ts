/**
 * Spec 0028: time entries, automatic tracking, gaps and timesheet.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { utimesSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { addEntry, buildTarget, fixEntry, isoWeek, listEntries, startEntry, stopEntry, timeGaps, timesheet } from "../../src/domain/v2/time.ts";
import { setStatus } from "../../src/domain/v2/task-status.ts";
import { isolate, json, makeProject, writeSettings } from "./helpers.ts";

let project: ReturnType<typeof makeProject>;
let restore: () => void;
beforeEach(() => { project = makeProject(); restore = isolate(project.home); });
afterEach(() => { restore(); project.cleanup(); });

const UTC = { timezone: "UTC", maxEntryHours: 8, autoTrack: true };

function git(date: string, ...args: string[]) {
  const run = Bun.spawnSync(["git", "-C", project.root, ...args], { stdout: "pipe", stderr: "pipe", env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com", GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } });
  if (run.exitCode !== 0) throw new Error(run.stderr.toString());
}

describe("entries", () => {
  test("two sessions on the same task sum and stay two entries", async () => {
    const target = await buildTarget(project.root, { specPath: project.spec, task: "T001" });
    await startEntry(project.root, target, {}, "2026-12-06T10:00:00Z");
    await stopEntry(project.root, target, {}, "2026-12-06T10:30:00Z");
    await startEntry(project.root, target, {}, "2026-12-06T14:00:00Z");
    await stopEntry(project.root, target, {}, "2026-12-06T14:45:00Z");
    const record = json(join(dirname(project.spec), "spec.json")).tasks.T001;
    expect(record.time).toHaveLength(2);
    expect(record.time[0]).toMatchObject({ agent: "claude-code", role: "interface", source: "recorded" });
    const sheet = await timesheet(project.root, { group: "task" }, UTC);
    expect(sheet.groups).toEqual([{ key: "0007/T001", seconds: 4500, entries: 2, agents: { "claude-code": 4500 } }]);
  });

  test("starting a new target closes the open entry of the same agent", async () => {
    const t1 = await buildTarget(project.root, { specPath: project.spec, task: "T001" });
    const stage = await buildTarget(project.root, { specPath: project.spec, stage: "specify" });
    await startEntry(project.root, t1, {}, "2026-12-06T10:00:00Z");
    const second = await startEntry(project.root, stage, {}, "2026-12-06T11:00:00Z");
    expect(second.closed.map((item) => item.key)).toEqual(["0007/T001"]);
    expect((await listEntries(project.root, { open: true })).map((item) => item.key)).toEqual(["0007/stage:specify"]);
  });

  test("tasks status opens and closes the entry; --no-time skips it", async () => {
    await setStatus(project.root, project.spec, "T001", "in_progress");
    expect(await listEntries(project.root, { open: true })).toHaveLength(1);
    await setStatus(project.root, project.spec, "T001", "done");
    expect(await listEntries(project.root, { open: true })).toHaveLength(0);
    await setStatus(project.root, project.spec, "T002", "in_progress", { noTime: true });
    expect(await listEntries(project.root)).toHaveLength(1);
  });

  test("time.autoTrack false disables the automatic entries", async () => {
    writeSettings(project.home, { time: { autoTrack: false } });
    await setStatus(project.root, project.spec, "T001", "in_progress");
    expect(await listEntries(project.root)).toHaveLength(0);
  });

  test("work outside a spec goes to .specsfy/time.json with its scope", async () => {
    const target = await buildTarget(project.root, { scope: "mvp" });
    await addEntry(project.root, target, "2026-12-06T08:00:00Z", "2026-12-06T09:00:00Z");
    expect(json(join(project.root, ".specsfy", "time.json"))).toMatchObject({ schema: "specsfy.time/1", entries: [{ scope: "mvp", source: "manual" }] });
  });
});

describe("timesheet", () => {
  test("an entry that crosses midnight appears in two days", async () => {
    const target = await buildTarget(project.root, { specPath: project.spec, task: "T002" });
    await addEntry(project.root, target, "2026-12-06T23:00:00Z", "2026-12-07T01:30:00Z");
    const sheet = await timesheet(project.root, { group: "day" }, UTC);
    expect(sheet.groups.map((group) => [group.key, group.seconds])).toEqual([["2026-12-06", 3600], ["2026-12-07", 5400]]);
    const local = await timesheet(project.root, { group: "day", timezone: "America/Sao_Paulo" }, UTC);
    expect(local.groups.map((group) => [group.key, group.seconds])).toEqual([["2026-12-06", 9000]]);
    const ranged = await timesheet(project.root, { group: "day", from: "2026-12-07", to: "2026-12-07" }, UTC);
    expect(ranged.totals.seconds).toBe(5400);
  });

  test("overlap of the same agent counts once in the agent total", async () => {
    const t1 = await buildTarget(project.root, { specPath: project.spec, task: "T001" });
    const t2 = await buildTarget(project.root, { specPath: project.spec, task: "T002" });
    await addEntry(project.root, t1, "2026-12-06T10:00:00Z", "2026-12-06T11:00:00Z");
    await addEntry(project.root, t2, "2026-12-06T10:30:00Z", "2026-12-06T11:30:00Z");
    await addEntry(project.root, t2, "2026-12-06T10:30:00Z", "2026-12-06T11:00:00Z", { agent: "codex" });
    const sheet = await timesheet(project.root, { group: "agent" }, UTC);
    expect(sheet.totals.agents).toEqual({ "claude-code": 5400, codex: 1800 });
    expect(sheet.totals.raw_seconds).toBe(9000);
    expect(sheet.totals.overlap_seconds).toBe(1800);
    expect(sheet.entries.filter((entry) => entry.overlap)).toHaveLength(2);
    expect(isoWeek("2026-12-06")).toBe("2026-W49");
  });
});

describe("gaps", () => {
  test("suggests the end from the next dated commit and accepts it with time fix", async () => {
    git("2026-12-06 09:00:00 +0000", "init", "-q");
    git("2026-12-06 09:00:00 +0000", "add", ".");
    git("2026-12-06 09:00:00 +0000", "commit", "-q", "-m", "base");
    const target = await buildTarget(project.root, { specPath: project.spec, task: "T001" });
    const { entry } = await startEntry(project.root, target, {}, "2026-12-06T10:00:00Z");
    writeFileSync(project.spec, `${await Bun.file(project.spec).text()}\n`);
    git("2026-12-06 11:15:00 +0000", "add", ".");
    git("2026-12-06 11:15:00 +0000", "commit", "-q", "-m", "T001 page");
    const [gap] = await timeGaps(project.root, UTC, "2026-12-06T20:00:00Z");
    expect(gap!.suggestion).toEqual({ end: "2026-12-06T11:15:00Z", basis: "git-commit", capped: false });
    const fixed = await fixEntry(project.root, target, entry.id, gap!.suggestion.end, "suggested");
    expect(fixed.entry).toMatchObject({ end: "2026-12-06T11:15:00Z", source: "suggested" });
  });

  test("falls back to file changes, then the next entry, never past maxEntryHours", async () => {
    const t1 = await buildTarget(project.root, { specPath: project.spec, task: "T001" });
    await startEntry(project.root, t1, {}, "2026-12-06T10:00:00Z");
    const touched = new Date("2026-12-06T10:40:00Z");
    utimesSync(project.spec, touched, touched);
    let [gap] = await timeGaps(project.root, UTC, "2026-12-07T00:00:00Z");
    expect(gap!.suggestion).toMatchObject({ end: "2026-12-06T10:40:00Z", basis: "file-mtime" });
    const old = new Date("2026-12-06T09:00:00Z");
    utimesSync(project.spec, old, old);
    await addEntry(project.root, await buildTarget(project.root, { specPath: project.spec, task: "T002" }), "2026-12-06T12:00:00Z", "2026-12-06T12:30:00Z");
    [gap] = await timeGaps(project.root, UTC, "2026-12-07T00:00:00Z");
    expect(gap!.suggestion).toMatchObject({ end: "2026-12-06T12:00:00Z", basis: "next-entry" });
    [gap] = await timeGaps(project.root, { ...UTC, maxEntryHours: 1 }, "2026-12-07T00:00:00Z");
    expect(gap!.suggestion).toMatchObject({ end: "2026-12-06T11:00:00Z", capped: true });
  });
});
