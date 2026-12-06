/**
 * Lote R: `specs rename` gives a spec folder a new slug, keeps its number,
 * moves the backlog item and updates every text file that cites the old
 * folder name (milestone, specs.md, other specs, JSON of .specsfy/), with a
 * dry run that writes nothing.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { renameSpec } from "../../src/domain/v2/spec-rename.ts";
import { specsRenameDef } from "../../src/cli/commands/lifecycle.ts";
import { ExitCode } from "../../src/app/exit-codes.ts";
import { isolate, makeProject } from "./helpers.ts";

const OLD = "0007-orders";
const OTHER = "0007-orders-archive";

describe("specs rename (lote R)", () => {
  let project: ReturnType<typeof makeProject>;
  let restore: () => void;
  beforeEach(() => {
    project = makeProject();
    restore = isolate(project.home);
    const root = project.root;
    writeFileSync(project.spec, `${readFileSync(project.spec, "utf8")}\n| Slug | ${OLD} |\n`);
    writeFileSync(join(root, "specs", "in-progress", OLD, "spec.json"), JSON.stringify({ schema: "specsfy.spec/1", spec: "0007", mvp: ["MVP-007"] }));
    mkdirSync(join(root, "specs", "backlog"), { recursive: true });
    writeFileSync(join(root, "specs", "backlog", `${OLD}.md`), `# Backlog: Pedidos\n\n| Spec promovida | \`specs/in-progress/${OLD}/spec.md\` |\n`);
    mkdirSync(join(root, "specs", "milestones"), { recursive: true });
    writeFileSync(join(root, "specs", "milestones", "M01.md"), `- ${OLD} — Pedidos\n- ${OTHER} — outra spec com prefixo igual\n`);
    writeFileSync(join(root, "specs.md"), `| 01 | ${OLD} | Implementing | M01 |\n`);
    writeFileSync(join(root, ".specsfy", "trace.json"), JSON.stringify({ links: [{ spec: `specs/in-progress/${OLD}/spec.md` }] }));
  });
  afterEach(() => {
    restore();
    project.cleanup();
  });

  test("moves the folder and the backlog item and rewrites every citation", async () => {
    const result = await renameSpec(project.root, "0007", "pedidos-do-cliente");
    const root = project.root;
    const to = "0007-pedidos-do-cliente";
    expect(result).toMatchObject({ from: OLD, to, state: "in-progress", backlog: { to: `specs/backlog/${to}.md` }, dryRun: false });
    expect(existsSync(join(root, "specs", "in-progress", OLD))).toBe(false);
    expect(readFileSync(join(root, "specs", "in-progress", to, "spec.md"), "utf8")).toContain(`| Slug | ${to} |`);
    expect(JSON.parse(readFileSync(join(root, "specs", "in-progress", to, "spec.json"), "utf8")).spec).toBe("0007");
    expect(readFileSync(join(root, "specs", "backlog", `${to}.md`), "utf8")).toContain(`specs/in-progress/${to}/spec.md`);
    const milestone = readFileSync(join(root, "specs", "milestones", "M01.md"), "utf8");
    expect(milestone).toContain(`- ${to} — Pedidos`);
    expect(milestone).toContain(`- ${OTHER} —`);
    expect(readFileSync(join(root, "specs.md"), "utf8")).toContain(`| ${to} |`);
    expect(readFileSync(join(root, ".specsfy", "trace.json"), "utf8")).toContain(`${to}/spec.md`);
    expect(result.updated).toEqual([".specsfy/trace.json", "specs.md", `specs/backlog/${to}.md`, `specs/in-progress/${to}/spec.md`, "specs/milestones/M01.md"]);
  });

  test("--dry-run lists the plan and writes nothing", async () => {
    const run = await specsRenameDef.execute(project.root, { spec: "0007", slug: "pedidos", "dry-run": true });
    expect(run.data).toMatchObject({ dryRun: true, to: "0007-pedidos" });
    expect(existsSync(join(project.root, "specs", "in-progress", OLD, "spec.md"))).toBe(true);
    expect(readFileSync(join(project.root, "specs.md"), "utf8")).toContain(OLD);
  });

  test("an invalid, unchanged or taken slug exits with USAGE", async () => {
    await expect(renameSpec(project.root, "0007", "Pedidos Novos")).rejects.toMatchObject({ code: ExitCode.USAGE });
    await expect(renameSpec(project.root, "0007", "orders")).rejects.toMatchObject({ code: ExitCode.USAGE });
    mkdirSync(join(project.root, "specs", "in-progress", "0007-pedidos"), { recursive: true });
    await expect(renameSpec(project.root, "0007", "pedidos")).rejects.toMatchObject({ code: ExitCode.USAGE });
    await expect(renameSpec(project.root, "0099", "pedidos")).rejects.toMatchObject({ code: ExitCode.NOT_FOUND });
  });
});
