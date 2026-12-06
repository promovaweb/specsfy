/**
 * Spec 0040: `.specsfy/changelog.json`, the rendered `CHANGELOG.md`, the
 * divergence check and the import of an existing changelog.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  addChangelogItem,
  buildChangelog,
  CHANGELOG_END,
  CHANGELOG_START,
  checkChangelog,
  importChangelog,
  readChangelog,
  removeChangelogItem,
  renderChangelogMarkdown,
  showChangelog,
} from "../../src/domain/v2/changelog.ts";
import { cutRelease } from "../../src/domain/v2/releases.ts";
import { isolate, json, makeProject, text } from "./helpers.ts";

let project: ReturnType<typeof makeProject>;
let restore: () => void;
beforeEach(() => { project = makeProject(); restore = isolate(project.home); });
afterEach(() => { restore(); project.cleanup(); });

const md = () => text(join(project.root, "CHANGELOG.md"));

describe("changelog.json and CHANGELOG.md", () => {
  test("a project without either file is in sync and add creates both", async () => {
    expect((await checkChangelog(project.root)).ok).toBe(true);
    const { item } = await addChangelogItem(project.root, { type: "added", text: "Cadastro de pedidos com filtro.", spec: "0007" });
    expect(item).toMatchObject({ id: "i-0007-01", type: "added", spec: "0007", milestone: null, mvp: [] });
    const data = json(join(project.root, ".specsfy", "changelog.json"));
    expect(data.schema).toBe("specsfy.changelog/1");
    expect(data.releases[0]).toMatchObject({ version: null, status: "unreleased" });
    expect(md()).toContain("# Changelog");
    expect(md()).toContain("## [Não lançado]\n\n### Adicionado\n\n- Cadastro de pedidos com filtro.");
    expect((await checkChangelog(project.root)).ok).toBe(true);
  });

  test("rendering is deterministic and follows the Keep a Changelog order", async () => {
    await addChangelogItem(project.root, { type: "fixed", text: "Corrige o total." });
    await addChangelogItem(project.root, { type: "added", text: "Exporta pedidos." });
    await addChangelogItem(project.root, { type: "security", text: "Limita tentativas de login." });
    const file = (await readChangelog(project.root)).data;
    const first = renderChangelogMarkdown(file, md());
    expect(renderChangelogMarkdown(file, first)).toBe(first);
    const block = first.slice(first.indexOf(CHANGELOG_START), first.indexOf(CHANGELOG_END));
    expect(block.indexOf("### Adicionado")).toBeLessThan(block.indexOf("### Corrigido"));
    expect(block.indexOf("### Corrigido")).toBeLessThan(block.indexOf("### Segurança"));
  });

  test("a manual edit inside the block is reported; text outside is kept", async () => {
    await addChangelogItem(project.root, { type: "added", text: "Exporta pedidos." });
    writeFileSync(join(project.root, "CHANGELOG.md"), md().replace("# Changelog", "# Histórico do sistema\n\nTexto escrito à mão.") + "\nRodapé à mão.\n");
    expect((await checkChangelog(project.root)).ok).toBe(true);
    writeFileSync(join(project.root, "CHANGELOG.md"), md().replace("- Exporta pedidos.", "- Exporta pedidos em CSV."));
    const check = await checkChangelog(project.root);
    expect(check.ok).toBe(false);
    expect(check.differences[0]).toMatchObject({ expected: "- Exporta pedidos.", found: "- Exporta pedidos em CSV." });
    await buildChangelog(project.root);
    expect((await checkChangelog(project.root)).ok).toBe(true);
    expect(md()).toContain("Texto escrito à mão.");
    expect(md()).toContain("Rodapé à mão.");
    expect(md()).toContain("- Exporta pedidos.");
  });

  test("a missing CHANGELOG.md or missing markers diverge", async () => {
    await addChangelogItem(project.root, { type: "added", text: "Exporta pedidos." });
    writeFileSync(join(project.root, "CHANGELOG.md"), "# Changelog\n");
    expect((await checkChangelog(project.root)).problems[0]).toContain("markers");
  });

  test("remove works on unreleased items and refuses released ones", async () => {
    const a = (await addChangelogItem(project.root, { type: "added", text: "A" })).item;
    const b = (await addChangelogItem(project.root, { type: "fixed", text: "B" })).item;
    await removeChangelogItem(project.root, b.id);
    expect((await showChangelog(project.root)).releases[0]!.items.map((item) => item.id)).toEqual([a.id]);
    await cutRelease(project.root, { version: "0.1.0" });
    await expect(removeChangelogItem(project.root, a.id)).rejects.toThrow(/history/);
    await expect(removeChangelogItem(project.root, "i-9999-01")).rejects.toThrow(/not found/);
  });

  test("add validates the type and the MVP numbers", async () => {
    await expect(addChangelogItem(project.root, { type: "deprecated", text: "x" })).rejects.toThrow(/Invalid item type/);
    await expect(addChangelogItem(project.root, { type: "added", text: "x", mvp: "12" })).rejects.toThrow(/Invalid MVP item/);
    const { item } = await addChangelogItem(project.root, { type: "added", text: "x", mvp: "mvp-12", milestone: "m02" });
    expect(item).toMatchObject({ mvp: ["MVP-012"], milestone: "M02" });
  });
});

describe("import", () => {
  const EXISTING = `# Changelog

Introdução escrita pela equipe.

## [Unreleased]

### Added

- Busca por cliente.

## [1.1.0] - 2026-11-20

Versão de novembro.

### Fixed

- Corrige a paginação
  quando há filtro.

### Notas

- Item sem tipo conhecido.

## 1.0.0 (2026-10-01)

- Primeira versão.

[1.1.0]: https://example.com/compare/v1.0.0...v1.1.0
`;

  test("builds the JSON, keeps the text and leaves both in sync", async () => {
    writeFileSync(join(project.root, "CHANGELOG.md"), EXISTING);
    const result = await importChangelog(project.root);
    expect(result).toMatchObject({ releases: 2, items: 4 });
    const file = (await readChangelog(project.root)).data;
    expect(file.releases.map((release) => release.version)).toEqual([null, "1.1.0", "1.0.0"]);
    const v110 = file.releases[1]!;
    expect(v110).toMatchObject({ status: "released", date: "2026-11-20", summary: "Versão de novembro." });
    expect(v110.items.map((item) => [item.type, item.text])).toEqual([["fixed", "Corrige a paginação\nquando há filtro."], ["changed", "Item sem tipo conhecido."]]);
    expect(file.releases[2]!.items[0]).toMatchObject({ type: "changed", text: "Primeira versão." });
    expect(file.releases[0]!.items[0]).toMatchObject({ type: "added", text: "Busca por cliente." });
    expect(md()).toContain("Introdução escrita pela equipe.");
    expect(md()).toContain("[1.1.0]: https://example.com/compare/v1.0.0...v1.1.0");
    expect(md()).toContain("## [1.0.0] - 2026-10-01");
    expect((await checkChangelog(project.root)).ok).toBe(true);
  });

  test("refuses to replace an existing JSON without --force", async () => {
    writeFileSync(join(project.root, "CHANGELOG.md"), EXISTING);
    await importChangelog(project.root);
    await expect(importChangelog(project.root)).rejects.toThrow(/--force/);
    expect((await importChangelog(project.root, { force: true })).releases).toBe(2);
  });

  test("without CHANGELOG.md the import is NOT_FOUND", async () => {
    await expect(importChangelog(project.root)).rejects.toThrow(/CHANGELOG.md not found/);
  });
});
