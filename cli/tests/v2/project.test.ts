/**
 * Spec 0026: .specsfy/project.json, phase changes and the mockup phase rule.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { AppError } from "../../src/app/errors.ts";
import { ExitCode } from "../../src/app/exit-codes.ts";
import { changePhase, initProject, readProjectFile, serverTaskViolations, showProject } from "../../src/domain/v2/project-file.ts";
import { definitionCommentsPolicy, deliveryReviewPolicy, mockupPhasePolicy } from "../../src/domain/v2/policies.ts";
import { isolate, json, makeProject, SPEC } from "./helpers.ts";

async function code(fn: () => Promise<unknown>): Promise<number | undefined> {
  try { await fn(); } catch (e) { return e instanceof AppError ? e.code : -1; }
  return undefined;
}

let project: ReturnType<typeof makeProject>;
let restore: () => void;
beforeEach(() => { project = makeProject(); restore = isolate(project.home); });
afterEach(() => { restore(); project.cleanup(); });

describe("classic flow", () => {
  test("without project.json the project is classic and no policy applies", async () => {
    const view = await showProject(project.root);
    expect(view).toMatchObject({ exists: false, flow: "classic", phase: null, next: { phase: null } });
    expect(await mockupPhasePolicy(project.root, { spec: "0007" })).toBeNull();
    expect(await definitionCommentsPolicy(project.root, { spec: "0007" })).toBeNull();
    expect(await deliveryReviewPolicy(project.root, { spec: "0007" }, true)).toBeNull();
    expect(existsSync(join(project.root, ".specsfy", "project.json"))).toBe(false);
  });

  test("the classic flow has no phases", async () => {
    expect(await code(() => changePhase(project.root, "mockup", {}))).toBe(ExitCode.USAGE);
  });
});

describe("mockup-first flow", () => {
  test("init writes the schema, the stack and the first phase", async () => {
    await initProject(project.root, { flow: "mockup-first", backend: "laravel-go" });
    const file = json(join(project.root, ".specsfy", "project.json"));
    expect(file).toMatchObject({ schema: "specsfy.project/1", flow: "mockup-first", phase: "mvp", origin: "new", stack: { backend: "laravel-go", frontend: "inertia-react" } });
    expect(await code(() => initProject(project.root, {}))).toBe(ExitCode.USAGE);
  });

  test("a phase change without its conditions is refused and accepted with --force, with the reason in history", async () => {
    await initProject(project.root, { flow: "mockup-first" });
    expect(await code(() => changePhase(project.root, "specification", {}))).toBe(ExitCode.GATE_FAILED);
    expect(await code(() => changePhase(project.root, "specification", { force: true }))).toBe(ExitCode.USAGE);
    const forced = await changePhase(project.root, "specification", { force: true, reason: "MVP done on paper" });
    expect(forced).toMatchObject({ from: "mvp", to: "specification", forced: true });
    const file = (await readProjectFile(project.root)).data;
    expect(file.history.at(-1)).toMatchObject({ from: "mvp", to: "specification", forced: true, reason: "MVP done on paper", by: "claude-code" });
  });

  test("conditions pass one step at a time: defined spec, approved mockup", async () => {
    await initProject(project.root, { flow: "mockup-first", mvp: "skipped" });
    expect((await showProject(project.root)).next).toMatchObject({ phase: "mockup", ready: true });
    await changePhase(project.root, "mockup", {});
    expect(await code(() => changePhase(project.root, "backend", {}))).toBe(ExitCode.GATE_FAILED);
    const loaded = await readProjectFile(project.root);
    loaded.data.mockup.approvedAt = "2026-12-06T12:00:00Z";
    writeFileSync(loaded.path, JSON.stringify(loaded.data));
    expect((await changePhase(project.root, "backend", {})).forced).toBe(false);
    expect(await code(() => changePhase(project.root, "mvp", {}))).toBe(ExitCode.GATE_FAILED);
  });

  test("the task gate fails a server task in the mockup phase", async () => {
    await initProject(project.root, { flow: "mockup-first", mvp: "skipped" });
    expect(await mockupPhasePolicy(project.root, { spec: "0007" })).toBeNull();
    await changePhase(project.root, "mockup", {});
    const policy = await mockupPhasePolicy(project.root, { spec: "0007" });
    expect(policy?.fail).toBe(true);
    expect((policy?.details?.violations as Array<{ task: string }>).map((item) => item.task)).toEqual(["T002"]);
  });

  test("server tasks: migrations, models, controllers, routes and queues; interface tasks pass", () => {
    const tasks = [
      "- [ ] T001 [UI] Página Inertia de pedidos — Depends: none",
      "- [ ] T002 [CODE] Criar o model Order — Depends: none",
      "- [ ] T003 [CODE] Controller de pedidos — Depends: none",
      "- [ ] T004 [CODE] Rota de servidor para exportar — Depends: none",
      "- [ ] T005 [CODE] Job na fila de e-mails — Depends: none",
      "- [x] T006 [CODE] Migration antiga, já concluída — Depends: none",
      "- [ ] T007 [UI] Story do componente com dados falsos — Depends: none",
    ].join("\n");
    expect(serverTaskViolations(`## 14. Tarefas\n\n${tasks}\n`).map((item) => item.task)).toEqual(["T002", "T003", "T004", "T005"]);
    expect(SPEC).toContain("T002");
  });
});
