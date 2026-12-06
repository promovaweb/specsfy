/**
 * Spec 0041: numbered MVP items, the links written by `milestones
 * import-mvp`, the trace map with each kind of loose link, and the CLI and
 * MCP surface of specs 0040 and 0041.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describeServer } from "../../src/mcp/server.ts";
import { addChangelogItem } from "../../src/domain/v2/changelog.ts";
import { cutRelease } from "../../src/domain/v2/releases.ts";
import { backlogMvpIds, linkImportedMvp, mvpIdForTitle, parseMvpItems, setBacklogMvp } from "../../src/domain/v2/mvp-items.ts";
import { traceMap } from "../../src/domain/v2/trace-map.ts";
import { runCli } from "../lifecycle/helpers.ts";
import { isolate, json, makeProject, text } from "./helpers.ts";

let project: ReturnType<typeof makeProject>;
let restore: () => void;
beforeEach(() => { project = makeProject(); restore = isolate(project.home); });
afterEach(() => { restore(); project.cleanup(); });

const BACKLOG = "# Backlog: Pedidos\n\n| Metainformação | Valor |\n| --- | --- |\n| ID | BACKLOG-0001 |\n| Status | Promoted |\n| Spec promovida | `specs/in-progress/0007-orders/spec.md` |\n";

describe("MVP items", () => {
  test("parses MVP-NNN from headings and list items, first occurrence wins", () => {
    const items = parseMvpItems("# MVP\n\n## MVP-001 Cadastro de clientes\n\n- MVP-002: Pedidos com **filtro**\n1. MVP-003 — Estoque\n\nTexto citando MVP-009 fora de item.\n\n### MVP-001 repetido\n");
    expect(items).toEqual([
      { id: "MVP-001", title: "Cadastro de clientes", line: 3 },
      { id: "MVP-002", title: "Pedidos com filtro", line: 5 },
      { id: "MVP-003", title: "Estoque", line: 6 },
    ]);
    expect(mvpIdForTitle("MVP-002 Pedidos", items)).toBe("MVP-002");
    expect(mvpIdForTitle("Estoque", items)).toBe("MVP-003");
    expect(mvpIdForTitle("Outra coisa", items)).toBeNull();
  });

  test("the backlog row is added after Status and read back", () => {
    const next = setBacklogMvp(BACKLOG, ["MVP-001"]);
    expect(next).toContain("| Status | Promoted |\n| MVP | MVP-001 |\n");
    expect(backlogMvpIds(setBacklogMvp(next, ["MVP-001", "MVP-002"]))).toEqual(["MVP-001", "MVP-002"]);
  });

  test("linkImportedMvp records the number in the backlog item and in spec.json", async () => {
    writeFileSync(join(project.root, "MVP.md"), "# MVP\n\n## MVP-012 Pedidos\n");
    mkdirSync(join(project.root, "specs", "backlog"), { recursive: true });
    writeFileSync(join(project.root, "specs", "backlog", "0001-pedidos.md"), BACKLOG);
    const links = await linkImportedMvp(project.root, [
      { title: "MVP-012 Pedidos", backlog: "specs/backlog/0001-pedidos.md", spec: "specs/in-progress/0007-orders/spec.md" },
      { title: "Sem número", backlog: null, spec: null },
    ]);
    expect(links.map((link) => link.mvp)).toEqual(["MVP-012", null]);
    expect(text(join(project.root, "specs", "backlog", "0001-pedidos.md"))).toContain("| MVP | MVP-012 |");
    expect(json(join(dirname(project.spec), "spec.json")).mvp).toEqual(["MVP-012"]);
  });
});

describe("trace map", () => {
  test("reports each kind of loose link", async () => {
    writeFileSync(join(project.root, "MVP.md"), "# MVP\n\n## MVP-001 Pedidos\n\n## MVP-002 Estoque\n");
    mkdirSync(join(project.root, "specs", "backlog"), { recursive: true });
    writeFileSync(join(project.root, "specs", "backlog", "0001-pedidos.md"), setBacklogMvp(BACKLOG, ["MVP-001"]));
    const done = join(project.root, "specs", "completed", "0001-clientes");
    mkdirSync(done, { recursive: true });
    writeFileSync(join(done, "spec.md"), "# 0001 Clientes\n\n| Campo | Valor |\n| --- | --- |\n| Status | Complete |\n| Milestones | M01 |\n");
    await addChangelogItem(project.root, { type: "fixed", text: "Sem spec." });
    await cutRelease(project.root, { version: "0.1.0" });

    const map = await traceMap(project.root);
    expect(map.ok).toBe(false);
    expect(map.problems.map((problem) => [problem.kind, problem.ref])).toEqual([
      ["mvp.no_spec", "MVP-002"],
      ["spec.no_release", "0001"],
      ["spec.no_milestone", "0007"],
      ["release.no_spec", "0.1.0"],
    ]);
    expect(map.mvp[0]).toMatchObject({ id: "MVP-001", backlog: ["BACKLOG-0001"], specs: ["0007"] });
    expect(map.specs.find((spec) => spec.spec === "0007")).toMatchObject({ mvp: ["MVP-001"], backlog: ["BACKLOG-0001"], tasks: { total: 3, done: 1 } });
  });

  test("a v1 project without changelog.json or MVP.md reports only specs without milestone", async () => {
    const map = await traceMap(project.root);
    expect(map.problems.map((problem) => problem.kind)).toEqual(["spec.no_milestone"]);
  });
});

describe("surface", () => {
  test("MCP registers the tools of specs 0040 and 0041", () => {
    const names = describeServer().tools.map((tool) => tool.name);
    expect(names).toEqual(expect.arrayContaining(["changelog_show", "changelog_add", "changelog_check", "release_plan", "release_cut", "release_list", "timeline", "trace_map"]));
  });

  test("CLI: changelog add, changelog check, release plan, timeline and trace map --check", async () => {
    const p = ["--project", project.root, "--json"];
    const added = await runCli(["changelog", "add", "--type", "added", "--text", "Pedidos.", "--spec", "0007", ...p], project.home);
    expect(added.code).toBe(0);
    expect(added.json.data.item.id).toBe("i-0007-01");
    expect((await runCli(["changelog", "check", ...p], project.home)).code).toBe(0);
    writeFileSync(join(project.root, "CHANGELOG.md"), text(join(project.root, "CHANGELOG.md")).replace("- Pedidos.", "- Pedidos!"));
    expect((await runCli(["changelog", "check", ...p], project.home)).code).toBe(10);
    expect((await runCli(["release", "plan", ...p], project.home)).json.data.suggestion.version).toBe("0.1.0");
    const timeline = await runCli(["timeline", "--zone", "now", ...p], project.home);
    expect(timeline.json.data.now[0]).toMatchObject({ type: "spec.active", spec: "0007" });
    expect((await runCli(["trace", "map", ...p], project.home)).code).toBe(0);
    expect((await runCli(["trace", "map", "--check", ...p], project.home)).code).toBe(10);
  });
});
