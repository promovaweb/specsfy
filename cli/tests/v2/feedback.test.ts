/**
 * Spec 0033: mockup suggestions in feedback.json, review tasks R, states,
 * the mockup approval and the move from mockup to backend.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ExitCode } from "../../src/app/exit-codes.ts";
import { AppError } from "../../src/app/errors.ts";
import { addFeedback, listFeedback, openFeedback, setFeedback } from "../../src/domain/v2/feedback.ts";
import { approveMockup, specOfRoute } from "../../src/domain/v2/mockup.ts";
import { changePhase, initProject, readProjectFile } from "../../src/domain/v2/project-file.ts";
import { isolate, json, makeProject, text } from "./helpers.ts";

let project: ReturnType<typeof makeProject>;
let restore: () => void;

beforeEach(() => {
  project = makeProject();
  restore = isolate(project.home);
  mkdirSync(join(project.root, "mockup"), { recursive: true });
  writeFileSync(join(project.root, "mockup", "routes.json"), JSON.stringify({ schema: "specsfy.mockup/1", seed: 1, routes: [
    { path: "/orders/:id", page: "orders/show", data: "orders.show", variants: ["default", "empty", "error"], spec: "0007" },
    { path: "/about", page: "about", data: "about.index", variants: ["default"] },
  ] }));
});
afterEach(() => {
  restore();
  project.cleanup();
});

async function code(run: () => Promise<unknown>): Promise<number> {
  try {
    await run();
    return 0;
  } catch (e) {
    return e instanceof AppError ? e.code : -1;
  }
}

const routeSpec = (route: string) => specOfRoute(project.root, route);

describe("suggestions", () => {
  test("a suggestion of a spec route goes to its feedback.json and creates the review task", async () => {
    const created = await addFeedback(project.root, {
      route: "/orders/:id",
      text: "Os cartões estão colados na borda no celular.",
      kind: "spacing",
      viewport: { name: "phone", width: 390, height: 844 },
      target: { component: "OrderCard", file: "resources/js/components/order-card.tsx", selector: "main > ul > li", rect: { x: 0, y: 1, width: 390, height: 96 } },
    }, routeSpec);
    expect(created).toMatchObject({ spec: "0007", status: "open", kind: "spacing", review_task: "R001", source: "mockup" });
    expect(created.id).toMatch(/^f-\d{8}-\d{6}-[0-9a-f]{2}$/u);
    const file = json(join(dirname(project.spec), "feedback.json"));
    expect(file.schema).toBe("specsfy.feedback/1");
    expect(file.items[0]).toMatchObject({ id: created.id, reviewTask: "R001", target: { component: "OrderCard" } });
    expect(text(project.spec)).toContain(`- [ ] R001 [sugestão ${created.id}] Os cartões estão colados na borda no celular. — rota /orders/:id, phone 390x844`);
  });

  test("a route without spec goes to .specsfy/feedback.json without review task", async () => {
    const created = await addFeedback(project.root, { route: "/about", text: "Título maior" }, routeSpec);
    expect(created).toMatchObject({ spec: null, review_task: null, file: ".specsfy/feedback.json" });
    expect(json(join(project.root, ".specsfy", "feedback.json")).items).toHaveLength(1);
  });

  test("states follow the review task and require a resolution", async () => {
    const created = await addFeedback(project.root, { route: "/orders/1", text: "Cor do botão" }, routeSpec);
    expect(created.spec).toBe("0007");
    await setFeedback(project.root, created.id, { status: "planned" });
    expect(text(project.spec)).toContain("- [~] R001");
    expect(await code(() => setFeedback(project.root, created.id, { status: "applied" }))).toBe(ExitCode.USAGE);
    await setFeedback(project.root, created.id, { status: "applied", task: "T001", resolution: "Botão primário" });
    expect(text(project.spec)).toContain("- [x] R001");
    expect((await listFeedback(project.root, { status: "applied" }))[0]).toMatchObject({ task: "T001", resolution: "Botão primário" });
    await setFeedback(project.root, created.id, { status: "dismissed", resolution: "fora do escopo" });
    expect(text(project.spec)).toMatch(/- \[x\] R001 .*\(descartado: fora do escopo\)/u);
    expect(await openFeedback(project.root)).toHaveLength(0);
  });

  test("invalid kind and route are usage errors", async () => {
    expect(await code(() => addFeedback(project.root, { route: "/about", text: "x", kind: "smell" }))).toBe(ExitCode.USAGE);
    expect(await code(() => addFeedback(project.root, { route: "about", text: "x" }))).toBe(ExitCode.USAGE);
  });
});

describe("mockup approval", () => {
  test("refused without project.json, with an open suggestion or an open interface task", async () => {
    expect(await code(() => approveMockup(project.root))).toBe(ExitCode.USAGE);
    await initProject(project.root, { flow: "mockup-first", mvp: "skipped" });
    const created = await addFeedback(project.root, { route: "/orders/1", text: "Espaçamento" }, routeSpec);
    let failure: AppError | null = null;
    try {
      await approveMockup(project.root);
    } catch (e) {
      failure = e as AppError;
    }
    expect(failure?.code).toBe(ExitCode.GATE_FAILED);
    expect(failure?.message).toContain(created.id);
    expect(failure?.message).toContain("0007 T001");
    await setFeedback(project.root, created.id, { status: "applied", resolution: "ok" });
    writeFileSync(project.spec, text(project.spec).replace("- [ ] T001 [UI]", "- [x] T001 [UI]"));
    const approved = await approveMockup(project.root, { by: "luiz", note: "ok" });
    expect(approved).toMatchObject({ approvedBy: "luiz", note: "ok" });
    expect((await readProjectFile(project.root)).data.mockup).toMatchObject({ approvedBy: "luiz", note: "ok" });
  });

  test("the move from mockup to backend checks the open suggestions", async () => {
    await initProject(project.root, { flow: "mockup-first", mvp: "skipped" });
    await changePhase(project.root, "mockup", {});
    const loaded = await readProjectFile(project.root);
    loaded.data.mockup.approvedAt = "2026-12-06T12:00:00Z";
    writeFileSync(loaded.path, JSON.stringify(loaded.data));
    const created = await addFeedback(project.root, { route: "/about", text: "Rodapé" }, routeSpec);
    expect(await code(() => changePhase(project.root, "backend", {}))).toBe(ExitCode.GATE_FAILED);
    await setFeedback(project.root, created.id, { status: "dismissed", resolution: "não muda" });
    expect((await changePhase(project.root, "backend", {})).forced).toBe(false);
    expect(existsSync(join(project.root, ".specsfy", "feedback.json"))).toBe(true);
  });
});
