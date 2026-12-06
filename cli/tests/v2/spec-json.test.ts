/**
 * Spec 0027: four task markers, spec.json, flag, reviews and repair.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { AppError } from "../../src/app/errors.ts";
import { ExitCode } from "../../src/app/exit-codes.ts";
import { parseTasks, scanSpecs, setTaskCheck, summarizeSpecs } from "../../src/domain/progress.ts";
import { transitionSpec } from "../../src/domain/lifecycle.ts";
import { addReview, listReviews, repairSpec, setTaskFlag } from "../../src/domain/v2/spec-file.ts";
import { setStatus } from "../../src/domain/v2/task-status.ts";
import { specDetail } from "../../src/core/overview.ts";
import { isolate, json, makeProject, text } from "./helpers.ts";

const V1 = `# Spec

| Status | Implementing |

### 13. Validações

- [ ] item fora das tarefas

### 14. Tarefas

- [ ] T001 First — Depends: none
  - [ ] **PREP**: prepare
  - [x] **EXECUTE**: run
- [x] T002 Second — Depends: T001
  - [x] **PREP**: prepare
`;

async function code(fn: () => Promise<unknown>): Promise<number | undefined> {
  try { await fn(); } catch (e) { return e instanceof AppError ? e.code : -1; }
  return undefined;
}

let project: ReturnType<typeof makeProject>;
let restore: () => void;
beforeEach(() => { project = makeProject(); restore = isolate(project.home); });
afterEach(() => { restore(); project.cleanup(); });

describe("v1 compatibility", () => {
  test("a v1 spec keeps the same counters and gets the four totals", async () => {
    writeFileSync(project.spec, V1);
    const [spec] = await scanSpecs(project.root);
    expect(spec!.completed_tasks).toBe(1);
    expect(spec!.total_tasks).toBe(2);
    expect(spec!.total_items).toBe(6);
    expect(spec!.completed_items).toBe(3);
    expect(spec!.completed_task_items).toBe(3);
    expect(spec!.total_task_items).toBe(5);
    expect(spec!.percent).toBe(60);
    expect(spec!.task_status).toEqual({ total: 2, open: 1, in_progress: 0, done: 1, error: 0 });
    expect(spec!.review).toEqual({ total: 0, open: 0, in_progress: 0, done: 0, error: 0 });
    expect(existsSync(join(dirname(project.spec), "spec.json"))).toBe(false);
  });

  test("checked is kept on TaskEntry and mirrors done", () => {
    const tasks = parseTasks(V1.replace("- [ ] T001", "- [~] T001"));
    expect(tasks.map((task) => [task.id, task.status, task.checked])).toEqual([["T001", "in_progress", false], ["T002", "done", true]]);
  });

  test("~ and ! outside a task line are not checklist items", async () => {
    writeFileSync(project.spec, V1.replace("- [ ] item fora", "- [~] item fora"));
    expect((await scanSpecs(project.root))[0]!.total_items).toBe(5);
  });

  test("tasks check marks a task in progress as done", () => {
    const result = setTaskCheck(V1.replace("- [ ] T001", "- [~] T001"), "T001", undefined, true);
    expect(result.content).toContain("- [x] T001 First");
  });
});

describe("tasks status", () => {
  test("each change reflects in the Markdown and in spec.json", async () => {
    const steps: Array<[string, string, string]> = [["in_progress", "~", "in_progress"], ["error", "!", "error"], ["done", "x", "done"], ["open", " ", "open"]];
    for (const [status, mark, stored] of steps) {
      await setStatus(project.root, project.spec, "T001", status, { flag: status === "error" ? "Waiting for the story" : undefined, noTime: true });
      expect(text(project.spec)).toContain(`- [${mark}] T001 [UI]`);
      expect(json(join(dirname(project.spec), "spec.json")).tasks.T001.status).toBe(stored);
    }
  });

  test("error without a flag is refused; the flag allows it", async () => {
    expect(await code(() => setStatus(project.root, project.spec, "T001", "error", { noTime: true }))).toBe(ExitCode.USAGE);
    await setTaskFlag(project.spec, "T001", "Blocked by the API");
    const result = await setStatus(project.root, project.spec, "T001", "error", { noTime: true });
    expect(result.flag).toBe("Blocked by the API");
    expect(await code(() => setTaskFlag(project.spec, "T001", null))).toBe(ExitCode.USAGE);
  });

  test("a flag longer than 160 characters is refused", async () => {
    expect(await code(() => setTaskFlag(project.spec, "T001", "x".repeat(161)))).toBe(ExitCode.USAGE);
  });

  test("one task in progress per spec and agent unless --parallel", async () => {
    await setStatus(project.root, project.spec, "T001", "in_progress", { noTime: true });
    expect(await code(() => setStatus(project.root, project.spec, "T002", "in_progress", { noTime: true }))).toBe(ExitCode.USAGE);
    await setStatus(project.root, project.spec, "T002", "in_progress", { noTime: true, agent: "codex" });
    await setStatus(project.root, project.spec, "T003", "in_progress", { noTime: true, parallel: true });
    const [spec] = await scanSpecs(project.root);
    expect(spec!.task_status.in_progress).toBe(3);
    expect(spec!.completed_tasks).toBe(0);
  });

  test("progress counts in_progress and error as not done and sums the four totals", async () => {
    await setStatus(project.root, project.spec, "T001", "in_progress", { noTime: true });
    await setStatus(project.root, project.spec, "T002", "error", { noTime: true, flag: "Server task", agent: "codex" });
    const summary = summarizeSpecs(await scanSpecs(project.root));
    expect(summary.task_status).toEqual({ total: 3, open: 0, in_progress: 1, done: 1, error: 1 });
    expect(summary.completed_tasks).toBe(1);
  });

  test("specs show returns status and flag of each task", async () => {
    await setStatus(project.root, project.spec, "T002", "error", { noTime: true, flag: "Server task" });
    const detail = await specDetail(project.root, "0007");
    expect(detail.tasks.find((task) => task.id === "T002")).toMatchObject({ status: "error", flag: "Server task", checked: false });
  });
});

describe("repair and transitions", () => {
  test("repair aligns a divergence between the marker and spec.json", async () => {
    writeFileSync(join(dirname(project.spec), "spec.json"), JSON.stringify({ schema: "specsfy.spec/1", spec: "0007", tasks: { T001: { status: "in_progress" }, T003: { status: "open" } }, extra: { kept: true } }));
    const result = await repairSpec(project.spec);
    expect(result.changes.map((change) => [change.task, change.status])).toEqual([["T001", "in_progress"], ["T003", "done"]]);
    expect(text(project.spec)).toContain("- [~] T001");
    const file = json(join(dirname(project.spec), "spec.json"));
    expect(file.tasks.T003.status).toBe("done");
    expect(file.extra).toEqual({ kept: true });
    expect((await repairSpec(project.spec)).changes).toEqual([]);
  });

  test("spec.json moves with the folder in a transition", async () => {
    await setTaskFlag(project.spec, "T001", "kept");
    const moved = await transitionSpec(project.root, "0007", "review");
    expect(json(join(dirname(moved.path), "spec.json")).tasks.T001.flag).toBe("kept");
  });

  test("a newer schema is read but never rewritten", async () => {
    writeFileSync(join(dirname(project.spec), "spec.json"), JSON.stringify({ schema: "specsfy.spec/9", tasks: {} }));
    expect(await code(() => setTaskFlag(project.spec, "T001", "x"))).toBe(ExitCode.USAGE);
  });
});

describe("reviews", () => {
  test("records reviews with known kind and result", async () => {
    await addReview(project.spec, { by: "codex", kind: "code", result: "changes", summary: "Missing empty state", task: "T1" });
    expect(await listReviews(project.spec)).toMatchObject([{ by: "codex", kind: "code", result: "changes", task: "T001" }]);
    expect(await code(() => addReview(project.spec, { by: "codex", kind: "style", result: "changes", summary: "x" }))).toBe(ExitCode.USAGE);
  });
});
