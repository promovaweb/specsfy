/**
 * Spec 0041: `history` in `spec.json`, the Git estimate for old specs and
 * the timeline zones (done, now, next) without invented dates.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { transitionSpec } from "../../src/domain/lifecycle.ts";
import { addChangelogItem } from "../../src/domain/v2/changelog.ts";
import { cutRelease, targetRelease } from "../../src/domain/v2/releases.ts";
import { buildTimeline } from "../../src/domain/v2/timeline.ts";
import { isolate, json, makeProject } from "./helpers.ts";

let project: ReturnType<typeof makeProject>;
let restore: () => void;
beforeEach(() => { project = makeProject(); restore = isolate(project.home); });
afterEach(() => { restore(); project.cleanup(); });

/** Writes `specs/<folder>/<id>/spec.md` (and `spec.json` when given). */
function addSpec(folder: string, id: string, title: string, options: { milestones?: string; tasks?: string; json?: Record<string, unknown> } = {}): string {
  const status = { draft: "Draft", defined: "Defined", planned: "Planned", "in-progress": "Implementing", review: "Reviewing", completed: "Complete" }[folder];
  const directory = join(project.root, "specs", folder, id);
  mkdirSync(directory, { recursive: true });
  const path = join(directory, "spec.md");
  writeFileSync(path, `# ${title}\n\n| Campo | Valor |\n| --- | --- |\n| Status | ${status} |\n${options.milestones ? `| Milestones | ${options.milestones} |\n` : ""}\n## 14. Tarefas\n\n${options.tasks ?? "- [ ] T001 [CODE] Fazer — Depends: none\n"}`);
  if (options.json) writeFileSync(join(directory, "spec.json"), JSON.stringify({ schema: "specsfy.spec/1", spec: id.slice(0, 4), tasks: {}, stages: {}, reviews: [], ...options.json }));
  return path;
}

function git(date: string, ...args: string[]) {
  const run = Bun.spawnSync(["git", "-C", project.root, ...args], { stdout: "pipe", stderr: "pipe", env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com", GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } });
  if (run.exitCode !== 0) throw new Error(run.stderr.toString());
}

describe("history", () => {
  test("a transition appends { at, from, to, by } when the spec has spec.json", async () => {
    writeFileSync(join(dirname(project.spec), "spec.json"), JSON.stringify({ schema: "specsfy.spec/1", spec: "0007", tasks: {}, stages: {}, reviews: [] }));
    await transitionSpec(project.root, "0007", "review");
    const data = json(join(project.root, "specs", "review", "0007-orders", "spec.json"));
    expect(data.history).toHaveLength(1);
    expect(data.history[0]).toMatchObject({ from: "in-progress", to: "review", by: "claude-code" });
    expect(data.history[0].at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/u);
  });

  test("a v1 project gains no spec.json on transition", async () => {
    await transitionSpec(project.root, "0007", "review");
    expect(await Bun.file(join(project.root, "specs", "review", "0007-orders", "spec.json")).exists()).toBe(false);
  });

  test("with .specsfy/project.json the first transition creates spec.json with history", async () => {
    writeFileSync(join(project.root, ".specsfy", "project.json"), JSON.stringify({ schema: "specsfy.project/1", flow: "mockup-first", phase: "backend", history: [] }));
    await transitionSpec(project.root, "0007", "review");
    expect(json(join(project.root, "specs", "review", "0007-orders", "spec.json")).history[0]).toMatchObject({ to: "review" });
  });
});

describe("timeline", () => {
  test("released version, spec in progress and backlog give the three zones in order", async () => {
    addSpec("completed", "0001-clientes", "0001 Cadastro de clientes", {
      milestones: "M01",
      tasks: "- [x] T001 [CODE] Fazer — Depends: none\n",
      json: { mvp: ["MVP-001"], history: [{ at: "2026-11-01T10:00:00Z", from: "draft", to: "defined", by: "codex" }, { at: "2026-11-20T10:00:00Z", from: "review", to: "completed", by: "codex" }], tasks: { T001: { status: "done", updatedAt: "2026-11-19T10:00:00Z", time: [{ id: "t1", start: "2026-11-19T08:00:00Z", end: "2026-11-19T10:00:00Z", agent: "codex" }] } } },
    });
    addSpec("draft", "0009-relatorios", "0009 Relatórios", { milestones: "M02" });
    writeFileSync(project.spec, `${await Bun.file(project.spec).text()}`.replace("| Status | Implementing |", "| Status | Implementing |\n| Milestones | M01 |"));
    writeFileSync(join(dirname(project.spec), "spec.json"), JSON.stringify({ schema: "specsfy.spec/1", spec: "0007", stages: {}, reviews: [], history: [{ at: "2026-12-01T09:00:00Z", from: "planned", to: "in-progress", by: "codex" }], tasks: { T001: { status: "in_progress", updatedAt: "2026-12-06T09:00:00Z", time: [{ id: "t2", start: "2026-12-06T09:00:00Z", end: null, agent: "codex" }] } } }));
    mkdirSync(join(project.root, "specs", "backlog"), { recursive: true });
    writeFileSync(join(project.root, "specs", "backlog", "0003-estoque.md"), "# Backlog: Estoque\n\n| Metainformação | Valor |\n| --- | --- |\n| ID | BACKLOG-0003 |\n| Status | Captured |\n| MVP | MVP-003 |\n| Spec promovida | Nenhuma |\n");
    writeFileSync(join(project.root, "MVP.md"), "# MVP\n\n## MVP-001 Cadastro de clientes\n\n## MVP-002 Pedidos\n\n## MVP-003 Estoque\n\n## MVP-004 Faturamento\n");
    writeFileSync(join(project.root, ".specsfy", "project.json"), JSON.stringify({ schema: "specsfy.project/1", flow: "mockup-first", phase: "backend", mockup: { approvedAt: "2026-11-25T12:00:00Z", approvedBy: "luiz", note: null }, history: [{ at: "2026-11-10T12:00:00Z", from: "specification", to: "mockup", by: "codex", forced: false, reason: null }] }));
    await addChangelogItem(project.root, { type: "added", text: "Cadastro de clientes.", spec: "0001" });
    await cutRelease(project.root, { version: "0.1.0", date: "2026-11-21" });
    await targetRelease(project.root, "0.2.0", { milestones: "M02" });

    const timeline = await buildTimeline(project.root);
    const doneTypes = timeline.done.map((item) => item.type);
    expect(doneTypes).toEqual(expect.arrayContaining(["spec.delivered", "task.done", "phase", "mockup.approved", "release", "spec.state"]));
    const ats = timeline.done.map((item) => item.at!);
    expect([...ats].sort()).toEqual(ats);
    expect(timeline.done.find((item) => item.type === "spec.delivered")).toMatchObject({ spec: "0001", at: "2026-11-20T10:00:00Z", estimated: false, seconds: 7200, release: "0.1.0", mvp: ["MVP-001"] });
    expect(timeline.now.map((item) => item.type)).toEqual(["spec.active", "task.active"]);
    expect(timeline.now[1]).toMatchObject({ running: true, ref: "T001", spec: "0007" });
    // The task ID appears once in the title of task events.
    for (const item of [...timeline.done, ...timeline.now].filter((event) => event.type.startsWith("task."))) {
      expect(item.title.startsWith(`${item.ref} ${item.ref} `)).toBe(false);
      expect(item.title.startsWith(`${item.ref} `)).toBe(true);
    }
    expect(timeline.next.map((item) => [item.type, item.milestone])).toEqual([
      ["milestone.planned", "M02"],
      ["spec.planned", "M02"],
      ["release.planned", "M02"],
      ["backlog", null],
      ["mvp.pending", null],
      ["mvp.pending", null],
    ]);
    expect(timeline.next.filter((item) => item.type === "mvp.pending").map((item) => item.mvp[0])).toEqual(["MVP-002", "MVP-004"]);
    expect(timeline.summary).toMatchObject({ phase: "backend", mvp: { total: 4, delivered: 1, percent: 25 }, milestone: { id: "M01", specs: 2, done: 1 }, next_release: { version: "0.2.0", status: "planned", target: null, remaining: { specs: 1, tasks: 1 } } });
  });

  test("nothing in next has a date without a target; the target date shows", async () => {
    addSpec("draft", "0009-relatorios", "0009 Relatórios", { milestones: "M02" });
    await targetRelease(project.root, "0.2.0", { milestones: "M02" });
    let timeline = await buildTimeline(project.root, { zone: "next" });
    expect(timeline.next.length).toBeGreaterThan(0);
    expect(timeline.next.every((item) => item.at === null)).toBe(true);
    expect(timeline.done).toEqual([]);
    await targetRelease(project.root, "0.2.0", { date: "2027-02-01" });
    timeline = await buildTimeline(project.root, { zone: "next" });
    expect(timeline.next.filter((item) => item.at).map((item) => [item.type, item.at])).toEqual([["milestone.planned", "2027-02-01T00:00:00Z"], ["release.planned", "2027-02-01T00:00:00Z"]]);
    expect(timeline.next.find((item) => item.type === "spec.planned")!.at).toBeNull();
  });

  test("a spec without history is estimated from Git", async () => {
    addSpec("completed", "0001-clientes", "0001 Cadastro de clientes", { tasks: "- [x] T001 [CODE] Fazer — Depends: none\n" });
    git("2026-10-05T12:00:00Z", "init", "-q");
    git("2026-10-05T12:00:00Z", "add", ".");
    git("2026-10-05T12:00:00Z", "commit", "-qm", "init");
    const delivered = (await buildTimeline(project.root)).done.find((item) => item.type === "spec.delivered")!;
    expect(delivered).toMatchObject({ spec: "0001", estimated: true, at: "2026-10-05T12:00:00Z" });
  });

  test("a milestone cited only by a released version is done, not planned", async () => {
    await addChangelogItem(project.root, { type: "added", text: "x", milestone: "M01" });
    await cutRelease(project.root, { version: "0.1.0" });
    const timeline = await buildTimeline(project.root);
    expect(timeline.done.find((item) => item.type === "milestone.done")).toMatchObject({ milestone: "M01", release: "0.1.0", estimated: false });
    expect(timeline.next.some((item) => item.type === "milestone.planned")).toBe(false);
    expect(timeline.summary.milestone).toBeNull();
  });

  test("filters by zone, milestone and release; an unknown zone is USAGE", async () => {
    addSpec("draft", "0009-relatorios", "0009 Relatórios", { milestones: "M02" });
    addSpec("draft", "0010-painel", "0010 Painel", { milestones: "M03" });
    const timeline = await buildTimeline(project.root, { milestone: "m03" });
    expect(timeline.next.map((item) => item.spec ?? item.milestone)).toEqual(["M03", "0010"]);
    expect((await buildTimeline(project.root, { zone: "now" })).next).toEqual([]);
    await expect(buildTimeline(project.root, { zone: "later" })).rejects.toThrow(/Invalid zone/);
  });
});
