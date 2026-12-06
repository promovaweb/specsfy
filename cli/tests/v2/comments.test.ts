/**
 * Spec 0039 (data part): comments, anchors, review tasks R and the gates.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { AppError } from "../../src/app/errors.ts";
import { ExitCode } from "../../src/app/exit-codes.ts";
import { parseReviewTasks, scanSpecs } from "../../src/domain/progress.ts";
import { addComment, commentsFilePath, fileTarget, listComments, replyComment, setComment, specTarget, suggestionReviewTask } from "../../src/domain/v2/comments.ts";
import { setStatus } from "../../src/domain/v2/task-status.ts";
import { initProject } from "../../src/domain/v2/project-file.ts";
import { definitionCommentsPolicy, deliveryReviewPolicy } from "../../src/domain/v2/policies.ts";
import { isolate, json, makeProject, text } from "./helpers.ts";

let project: ReturnType<typeof makeProject>;
let restore: () => void;
beforeEach(() => { project = makeProject(); restore = isolate(project.home, "claude-code"); });
afterEach(() => { restore(); project.cleanup(); });

const QUOTE = "o cliente pode cancelar até 24 horas antes";

async function comment(extra: Record<string, string> = {}) {
  return addComment(project.root, specTarget(project.spec), { quote: QUOTE, text: "No plano básico o prazo é de 48 horas.", ...extra });
}

describe("anchors", () => {
  test("a selection is found again after editing another paragraph", async () => {
    const created = await comment();
    expect(created.anchor).toMatchObject({ type: "selection", heading: "5. Regras de negócio", quote: QUOTE, prefix: "No plano básico, " });
    writeFileSync(project.spec, text(project.spec).replace("Outro parágrafo sobre faturamento.", "Parágrafo reescrito.\n\nMais um parágrafo novo."));
    expect((await listComments(project.root))[0]!.detached).toBe(false);
  });

  test("a deleted passage marks the comment detached and keeps the quote", async () => {
    await comment();
    writeFileSync(project.spec, text(project.spec).replace(QUOTE, "o cliente cancela quando quiser"));
    const [found] = await listComments(project.root);
    expect(found).toMatchObject({ detached: true, anchor: { quote: QUOTE } });
    await replyComment(project.root, found!.id, { text: "Vou rever." });
    expect(json(join(dirname(project.spec), "spec.json")).comments[0].detached).toBe(true);
  });

  test("section, task and document anchors; unknown quote is refused", async () => {
    const target = specTarget(project.spec);
    expect((await addComment(project.root, target, { heading: "Regras de negócio", text: "a" })).anchor).toMatchObject({ type: "section", heading: "5. Regras de negócio" });
    expect((await addComment(project.root, target, { task: "T2", text: "b" })).anchor).toMatchObject({ type: "task", task: "T002" });
    expect((await addComment(project.root, target, { text: "c" })).anchor.type).toBe("document");
    try {
      await addComment(project.root, target, { quote: "texto que não existe", text: "d" });
      throw new Error("accepted");
    } catch (e) {
      expect((e as AppError).code).toBe(ExitCode.USAGE);
    }
  });

  test("documents outside the specs keep comments in .specsfy/comments/", async () => {
    writeFileSync(join(project.root, "MVP.md"), "# MVP\n\n## Público\n\nPequenas lojas.\n");
    await addComment(project.root, await fileTarget(project.root, "MVP.md"), { heading: "Público", text: "Falta o B2B." });
    expect(json(commentsFilePath(project.root, "MVP.md"))).toMatchObject({ schema: "specsfy.comments/1", file: "MVP.md", comments: [{ status: "open" }] });
    expect((await listComments(project.root)).map((item) => item.target.kind)).toEqual(["file"]);
  });
});

describe("review tasks", () => {
  test("a comment creates the R line; closing the line applies the comment; review total is separate", async () => {
    const created = await comment();
    expect(created.review_task).toBe("R001");
    const content = text(project.spec);
    expect(content).toContain("## 15. Comentários e revisão\n\n- [ ] R001 [comentário ");
    expect(parseReviewTasks(content)[0]).toMatchObject({ id: "R001", status: "open", ref: { type: "comment", id: created.id } });
    let [spec] = await scanSpecs(project.root);
    expect(spec!.review).toEqual({ total: 1, open: 1, in_progress: 0, done: 0, error: 0 });
    expect(spec!.total_tasks).toBe(3);
    await setStatus(project.root, project.spec, "R001", "in_progress", { noTime: true });
    expect((await listComments(project.root))[0]!.status).toBe("planned");
    await setStatus(project.root, project.spec, "R001", "done", { noTime: true });
    expect((await listComments(project.root))[0]!.status).toBe("applied");
    [spec] = await scanSpecs(project.root);
    expect(spec!.review.done).toBe(1);
    expect(spec!.completed_tasks).toBe(1);
  });

  test("changing the comment changes the line, including dismissal", async () => {
    const created = await comment();
    await addComment(project.root, specTarget(project.spec), { text: "Segundo comentário" });
    await setComment(project.root, created.id, { status: "planned" });
    expect(text(project.spec)).toContain("- [~] R001");
    try {
      await setComment(project.root, created.id, { status: "dismissed" });
      throw new Error("accepted");
    } catch (e) {
      expect((e as AppError).code).toBe(ExitCode.USAGE);
    }
    await setComment(project.root, created.id, { status: "dismissed", resolution: "regra já correta" });
    expect(text(project.spec)).toMatch(/- \[x\] R001 .* \(descartado: regra já correta\)\n- \[ \] R002/u);
    await setComment(project.root, created.id, { status: "open" });
    expect(text(project.spec)).toMatch(/- \[ \] R001 \[comentário [^\]]+\] No plano básico o prazo é de 48 horas\.\n/u);
  });

  test("a mockup suggestion becomes a review task and follows it both ways", async () => {
    writeFileSync(join(dirname(project.spec), "feedback.json"), JSON.stringify({ schema: "specsfy.feedback/1", items: [
      { id: "f-20261206-131500-k3", status: "open", route: "/customers", viewport: { name: "phone", width: 390, height: 844 }, text: "Os cartões estão colados na borda no celular." },
    ] }));
    const created = await suggestionReviewTask(project.spec, "f-20261206-131500-k3");
    expect(created).toMatchObject({ task: "R001", created: true, status: "open" });
    expect(text(project.spec)).toContain("- [ ] R001 [sugestão f-20261206-131500-k3] Os cartões estão colados na borda no celular. — rota /customers, phone 390x844");
    expect((await suggestionReviewTask(project.spec, "f-20261206-131500-k3")).created).toBe(false);
    await setStatus(project.root, project.spec, "R001", "done", { noTime: true, dismiss: "fora do escopo" });
    expect(json(join(dirname(project.spec), "feedback.json")).items[0]).toMatchObject({ status: "dismissed", resolution: "fora do escopo", reviewTask: "R001" });
  });

  test("the delivery gate fails with an open review task", async () => {
    await comment();
    expect((await deliveryReviewPolicy(project.root, { spec: "0007" }, true))?.fail).toBe(true);
    expect(await deliveryReviewPolicy(project.root, { spec: "0007" }, false)).toBeNull();
    await setStatus(project.root, project.spec, "R001", "done", { noTime: true });
    expect(await deliveryReviewPolicy(project.root, { spec: "0007" }, true)).toBeNull();
  });
});

describe("definition gate", () => {
  test("open comment warns in classic and fails in mockup-first", async () => {
    const created = await comment();
    const classic = await definitionCommentsPolicy(project.root, { spec: "0007" });
    expect(classic).toMatchObject({ rule: "open-comments", fail: false });
    await initProject(project.root, { flow: "mockup-first" });
    expect((await definitionCommentsPolicy(project.root, { spec: "0007" }))?.fail).toBe(true);
    await setComment(project.root, created.id, { status: "applied", resolution: "RN-04 ajustada" });
    expect(await definitionCommentsPolicy(project.root, { spec: "0007" })).toBeNull();
    expect(existsSync(join(dirname(project.spec), "spec.json"))).toBe(true);
  });
});
