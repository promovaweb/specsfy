/**
 * Spec 0032: `milestones import-mvp` with a structured `MVP.md` (the format
 * of `specsfy-00-mvp`): screens, entities and adopted patterns are read,
 * `existente` features create no backlog nor spec, `[negócio]` items stay in
 * `MVP.md`, and in the `mockup-first` flow each spec separates the interface
 * phase from the server phase. An unstructured `MVP.md` keeps the v1 script.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { featureSlug, featureTitle, importStructuredMvp, isStructuredMvp, parseFeatures, parseStructuredMvp } from "../../src/domain/v2/mvp-import.ts";
import { milestonesImportMvpDef } from "../../src/cli/commands/milestones.ts";
import { isolate, makeProject } from "./helpers.ts";

const MVP = `# MVP: Agenda Clara

## Problema

Clínicas pequenas marcam consultas por telefone e caderno.

## Público e papéis

| Papel | Quem é | O que precisa conseguir |
| --- | --- | --- |
| recepção | quem atende o telefone | cadastrar clientes |
| administrador | dono da clínica | ver a ocupação |

## Funcionalidades

- MVP-001 \`existente\` O dono entra com e-mail e senha.
  Fonte: \`routes/web.php:12\`.
- MVP-002 \`parcial\` A recepção cadastra um cliente com nome, telefone e
  e-mail e o encontra depois pela busca. Fonte: \`routes/web.php:30\`.
- MVP-003 **Agenda da semana**: a recepção vê a agenda da semana e marca um
  horário livre.
- MVP-004 O sistema envia o lembrete um dia antes, por e-mail.
- \`[negócio]\` Definir o preço do plano pago.

## Padrões adotados

| Assunto | Padrão | Motivo | Situação |
| --- | --- | --- | --- |
| Entrada | e-mail e senha | funciona sem serviço externo | encontrado no código |
| Listagens | busca, filtro e paginação | lista cresce depressa | adotado |

## Mapa de telas

| Tela | Rota | Papel | Funcionalidades | Variações |
| --- | --- | --- | --- | --- |
| Entrar | \`/login\` | todos | MVP-001 | padrão, erro |
| Lista de clientes | \`/customers\` | recepção | MVP-002 | padrão, vazia, erro |
| Cadastro de cliente | \`/customers/create\` | recepção | MVP-002 | padrão, erro de validação |
| Agenda da semana | \`/schedule\` | recepção | MVP-003 | padrão, vazia |

## Mapa de entidades

| Entidade | Campos principais | Relações | Estados |
| --- | --- | --- | --- |
| Cliente | nome, telefone, e-mail | pertence a Conta | ativo, inativo |
| Agendamento | início, duração | de um Cliente | marcado, cancelado |
`;

describe("structured MVP.md (spec 0032)", () => {
  let project: ReturnType<typeof makeProject>;
  let restore: () => void;

  beforeEach(() => {
    project = makeProject();
    restore = isolate(project.home);
    writeFileSync(join(project.root, "MVP.md"), MVP);
  });
  afterEach(() => {
    restore();
    project.cleanup();
  });

  test("parses features with situation, business mark and sources, and the three maps", () => {
    const mvp = parseStructuredMvp(MVP);
    expect(mvp.features.map((feature) => [feature.id, feature.situation, feature.business])).toEqual([
      ["MVP-001", "existente", false],
      ["MVP-002", "parcial", false],
      ["MVP-003", "planejada", false],
      ["MVP-004", "planejada", false],
      [null, "planejada", true],
    ]);
    expect(mvp.features[1]!.text).toBe("A recepção cadastra um cliente com nome, telefone e e-mail e o encontra depois pela busca.");
    expect(mvp.features[1]!.sources).toEqual(["routes/web.php:30"]);
    expect(mvp.screens.map((screen) => screen.route)).toEqual(["/login", "/customers", "/customers/create", "/schedule"]);
    expect(mvp.screens[1]!.variants).toEqual(["padrão", "vazia", "erro"]);
    expect(mvp.entities.map((entity) => entity.name)).toEqual(["Cliente", "Agendamento"]);
    expect(mvp.patterns.map((pattern) => pattern.subject)).toEqual(["Entrada", "Listagens"]);
    expect(mvp.features[2]!.short).toBe("Agenda da semana");
    expect(mvp.features[2]!.text).toBe("A recepção vê a agenda da semana e marca um horário livre.");
    expect(featureTitle(mvp.features[2]!)).toBe("Agenda da semana");
    expect(featureSlug(mvp.features[2]!)).toBe("agenda-da-semana");
    expect(featureTitle(mvp.features[1]!)).toBe("A recepção cadastra um cliente com nome, telefone e e-mail");
    expect(featureSlug(mvp.features[1]!)).toBe("recepcao-cadastra-um-cliente");
    expect(featureSlug(parseFeatures("- MVP-001 A recepção cadastra um paciente com nome, data de nascimento, telefone, e-mail e convênio.\n")[0]!)).toBe("recepcao-cadastra-um-paciente");
    expect(featureSlug(parseFeatures("- MVP-007 `parcial` **Cadastro de pacientes** — a recepção cadastra.\n")[0]!)).toBe("cadastro-de-pacientes");
    expect(isStructuredMvp(MVP)).toBe(true);
    expect(isStructuredMvp("# MVP\n\n## MVP-001 Pedidos\n\n## MVP-002 Estoque\n")).toBe(false);
    expect(parseFeatures("- MVP-009 `planejada` Algo.\n")[0]!.situation).toBe("planejada");
  });

  test("existente creates nothing, parcial and planejada create backlog and spec, negócio stays in MVP.md", async () => {
    const result = await importStructuredMvp(project.root);
    expect(result.items.map((item) => item.mvp)).toEqual(["MVP-002", "MVP-003", "MVP-004"]);
    expect(result.skipped.map((item) => item.mvp)).toEqual(["MVP-001"]);
    expect(result.business).toEqual(["Definir o preço do plano pago."]);
    expect(result.phases).toBe(false);
    const backlog = readdirSync(join(project.root, "specs", "backlog"));
    expect(backlog).toHaveLength(3);
    expect(backlog.some((name) => name.includes("mvp-001"))).toBe(false);
    expect(backlog.sort()).toEqual(["0001-recepcao-cadastra-um-cliente.md", "0002-agenda-da-semana.md", "0003-sistema-envia-o-lembrete.md"]);
    expect(result.items.map((entry) => entry.spec.split("/").slice(-2, -1)[0])).toEqual(["0008-recepcao-cadastra-um-cliente", "0009-agenda-da-semana", "0010-sistema-envia-o-lembrete"]);
    expect(result.items[1]!.title).toBe("Agenda da semana");
    const milestone = readFileSync(join(project.root, result.milestone), "utf8");
    expect(milestone).toContain("Funcionalidades importadas: 3 (MVP-002, MVP-003, MVP-004)");
    expect(milestone).toContain("sem backlog nem spec de construção: MVP-001");
    const item = result.items[0]!;
    expect(item.screens).toEqual(["/customers", "/customers/create"]);
    expect(item.entities).toEqual(["Cliente"]);
    const spec = readFileSync(join(project.root, item.spec), "utf8");
    expect(spec).toContain("rota `/customers/create`");
    expect(spec).toContain("**Cliente** (Mapa de entidades do `MVP.md`)");
    expect(spec).toContain("**Listagens**: busca, filtro e paginação");
    expect(spec).toContain("está `parcial` no `MVP.md`");
    expect(spec).not.toContain("Fases do fluxo mockup-first");
    const backlogItem = readFileSync(join(project.root, item.backlog), "utf8");
    expect(backlogItem).toContain("| MVP | MVP-002 |");
    expect(backlogItem).toContain("| Status | Promoted |");
    expect(backlogItem).toContain("Telas: Lista de clientes (`/customers`)");
    const json = JSON.parse(readFileSync(join(project.root, item.spec.replace(/spec\.md$/u, "spec.json")), "utf8"));
    expect(json.mvp).toEqual(["MVP-002"]);
    expect(json.screens.map((screen: { route: string }) => screen.route)).toEqual(["/customers", "/customers/create"]);
    expect(json.phases).toBeUndefined();
    expect(readFileSync(join(project.root, "MVP.md"), "utf8")).toBe(MVP);
  });

  test("mockup-first splits the interface phase from the server phase in spec.md and spec.json", async () => {
    writeFileSync(join(project.root, ".specsfy", "project.json"), JSON.stringify({ schema: "specsfy.project/1", flow: "mockup-first", phase: "mvp" }));
    const result = await importStructuredMvp(project.root);
    expect(result.phases).toBe(true);
    const schedule = result.items.find((item) => item.mvp === "MVP-003")!;
    const spec = readFileSync(join(project.root, schedule.spec), "utf8");
    expect(spec).toContain("#### Fases do fluxo mockup-first");
    expect(spec).toContain("**Fase de interface (`mockup`)**: páginas Inertia, componentes, stories e dados falsos das telas `/schedule`");
    expect(spec).toContain("**Fase de servidor (`backend`)**");
    const json = JSON.parse(readFileSync(join(project.root, schedule.spec.replace(/spec\.md$/u, "spec.json")), "utf8"));
    expect(json.phases).toEqual({ interface: { phase: "mockup", routes: ["/schedule"] }, backend: { phase: "backend", requires: "mockup.approvedAt" } });
  });

  test("the command uses the native import, returns mvp_links and refuses a second import", async () => {
    const first = await milestonesImportMvpDef.execute(project.root, {});
    const data = first.data as { script: string; mvp_links: Array<{ mvp: string }>; mvp_import: { counts: { screens: number } } };
    expect(data.script).toBe("native:mvp-import");
    expect(data.mvp_links.map((link) => link.mvp)).toEqual(["MVP-002", "MVP-003", "MVP-004"]);
    expect(data.mvp_import.counts.screens).toBe(4);
    await expect(milestonesImportMvpDef.execute(project.root, {})).rejects.toThrow("M01.md already exists");
  });

  test("an unstructured MVP.md keeps the v1 script", async () => {
    writeFileSync(join(project.root, "MVP.md"), "# MVP\n\n## Cadastro de pedidos\n\nO sistema deve permitir cadastrar pedidos.\n");
    const result = await milestonesImportMvpDef.execute(project.root, {});
    expect((result.data as { script: string }).script).toBe("specsfy-milestones/scripts/importar_mvp.mjs");
    expect(existsSync(join(project.root, "specs", "milestones", "M01.md"))).toBe(true);
  });
});
