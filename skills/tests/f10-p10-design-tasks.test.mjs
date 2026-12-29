import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "../..");
const validateTasks = resolve(root, "skills/specsfy-05-tasks/scripts/validate_tasks.mjs");
const validateInterface = resolve(root, "skills/specsfy-05-tasks/scripts/validate_interface_tasks.mjs");

function makeSpec({ planGate = "Pending", tasksBlock }) {
  return `# Especificação integrada: Cadastrar empréstimo

| Campo | Valor |
| --- | --- |
| Formato | Specsfy/2.0 |
| ID | SPEC-0001 |
| Slug | 0001-cadastrar-emprestimo |
| Status | Defined |
| Definition Gate | Passed |
| Mockup Gate | Passed |
| Plan Gate | ${planGate} |
| Delivery Gate | Pending |
| Interface para pessoas | Sim |

### 5. Histórias de usuário

#### US-001 — Cadastrar novo empréstimo (P1)

### 6. Cenários BDD de aceite

#### AC-001 — Cadastro válido
#### AC-002 — Validação de campos
#### AC-003 — Acesso protegido

### 7. Requisitos

- **FR-001**: Formulário de cadastro.

### 10. Interfaces e contratos

#### Stack e convenções de interface

- Inertia.js v3 + React 19 + TypeScript + Tailwind CSS v4.

#### Telas e responsabilidades

- **Cadastrar empréstimo** — rota \`/loans/create\`.

#### Blocos React e componentes selecionados

| Tela | Bloco React | Responsabilidade | Arquivo previsto | Componente ou composição | Origem | Reuso ou extensão |
| --- | --- | --- | --- | --- | --- | --- |
| Cadastrar empréstimo | \`CreateLoan\` | Formulário | \`resources/js/pages/loans/create.tsx\` | \`PageHeader\` | próprio | Novo |

### 14. Tarefas

${tasksBlock}

### 15. Ordem de execução

- Act II -> Act III.
`;
}

function runValidator(script, specPath, projectDir, extraArgs = []) {
  return spawnSync("node", [script, specPath, "--project", projectDir, ...extraArgs], {
    encoding: "utf8",
  });
}

describe("F10 / P10: [DESIGN] tasks vs [CODE] tasks in validate_tasks and validate_interface_tasks", () => {
  it("allows completed [DESIGN] task without TDD predecessor alongside open Act III server tests, then passes Plan Gate", () => {
    const dir = mkdtempSync(join(tmpdir(), "specsfy-f10-p10-"));
    try {
      mkdirSync(join(dir, ".specsfy"), { recursive: true });
      const specPath = join(dir, "spec.md");
      const draftTasks = `#### Fase de interface

- [x] T005 [DESIGN] [US-001] Implementar tela em resources/js/pages/loans/create.tsx e atualizar INTERFACE.md — Refs: US-001, FR-001, AC-001 — Depends: none
  - Especialista: specsfy-specialist-ui-components (components)
  - [x] **PREP**: Confirmar seção 10.
  - [x] **EXECUTE**: Criar página e atualizar INTERFACE.md.
  - [x] **VERIFY**: Rodar specsfy gate mockup 0001.
  - [x] **VISUAL**: Conferir bordas, espaçamentos, margens, padding e tipografia em mobile e desktop.
  - [x] **EVIDENCE**: Mockup aprovado.
  - [x] **IMPROVE**: Sem pendências.

#### Fase de servidor

- [ ] T001 [TEST] [TDD] [US-001] Teste AC-001 em tests/Feature/Loans/StoreLoanTest.php — Refs: US-001, FR-001, AC-001 — Depends: none
  - [ ] **PREP**: Ler AC-001.
  - [ ] **EXECUTE**: Escrever teste Pest.
  - [ ] **VERIFY**: Observar RED.
  - [ ] **VISUAL**: Não aplicável porque é teste automatizado.
  - [ ] **EVIDENCE**: Registrar RED.
  - [ ] **IMPROVE**: Revisar cobertura.
- [ ] T002 [TEST] [TDD] [US-001] Teste AC-002 em tests/Feature/Loans/StoreLoanTest.php — Refs: US-001, FR-001, AC-002 — Depends: none
  - [ ] **PREP**: Ler AC-002.
  - [ ] **EXECUTE**: Escrever teste Pest.
  - [ ] **VERIFY**: Observar RED.
  - [ ] **VISUAL**: Não aplicável porque é teste automatizado.
  - [ ] **EVIDENCE**: Registrar RED.
  - [ ] **IMPROVE**: Revisar cobertura.
- [ ] T003 [TEST] [TDD] [US-001] Teste AC-003 em tests/Feature/Loans/StoreLoanTest.php — Refs: US-001, FR-001, AC-003 — Depends: none
  - [ ] **PREP**: Ler AC-003.
  - [ ] **EXECUTE**: Escrever teste Pest.
  - [ ] **VERIFY**: Observar RED.
  - [ ] **VISUAL**: Não aplicável porque é teste automatizado.
  - [ ] **EVIDENCE**: Registrar RED.
  - [ ] **IMPROVE**: Revisar cobertura.
- [ ] T006 [CODE] [US-001] Implementar controller em app/Http/Controllers/LoanController.php — Refs: US-001, FR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003
  - [ ] **PREP**: Conferir RED.
  - [ ] **EXECUTE**: Criar controller.
  - [ ] **VERIFY**: Rodar specsfy test.
  - [ ] **VISUAL**: Não aplicável porque é código de servidor.
  - [ ] **EVIDENCE**: Registrar GREEN.
  - [ ] **IMPROVE**: Revisar validação.`;

      writeFileSync(specPath, makeSpec({ planGate: "Pending", tasksBlock: draftTasks }));
      const draftRun = runValidator(validateTasks, specPath, dir, ["--allow-draft", "--json"]);
      assert.equal(draftRun.status, 0, `Expected draft validate_tasks to pass:\n${draftRun.stdout}\n${draftRun.stderr}`);

      const ifaceRun = runValidator(validateInterface, specPath, dir);
      assert.equal(ifaceRun.status, 0, `Expected validate_interface_tasks to pass:\n${ifaceRun.stdout}\n${ifaceRun.stderr}`);

      // Strict Plan Gate after RED TDD tasks are completed:
      const closedTddTasks = draftTasks
        .replace(/- \[ \] T001/g, "- [x] T001")
        .replace(/- \[ \] T002/g, "- [x] T002")
        .replace(/- \[ \] T003/g, "- [x] T003")
        .replaceAll("  - [ ] **PREP**: Ler AC-", "  - [x] **PREP**: Ler AC-")
        .replaceAll("  - [ ] **EXECUTE**: Escrever teste Pest.", "  - [x] **EXECUTE**: Escrever teste Pest.")
        .replaceAll("  - [ ] **VERIFY**: Observar RED.", "  - [x] **VERIFY**: Observar RED.")
        .replaceAll("  - [ ] **VISUAL**: Não aplicável porque é teste automatizado.", "  - [x] **VISUAL**: Não aplicável porque é teste automatizado.")
        .replaceAll("  - [ ] **EVIDENCE**: Registrar RED.", "  - [x] **EVIDENCE**: Registrar RED.")
        .replaceAll("  - [ ] **IMPROVE**: Revisar cobertura.", "  - [x] **IMPROVE**: Revisar cobertura.");
      writeFileSync(specPath, makeSpec({ planGate: "Passed", tasksBlock: closedTddTasks }));
      const strictRun = runValidator(validateTasks, specPath, dir, ["--json"]);
      assert.equal(strictRun.status, 0, `Expected strict Plan Gate to pass:\n${strictRun.stdout}\n${strictRun.stderr}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses [DESIGN] tasks that cite server paths (app/, routes/, database/)", () => {
    const dir = mkdtempSync(join(tmpdir(), "specsfy-f10-p10-srv-"));
    try {
      mkdirSync(join(dir, ".specsfy"), { recursive: true });
      const specPath = join(dir, "spec.md");
      for (const serverPath of [
        "app/Http/Controllers/LoanController.php",
        "routes/web.php",
        "database/migrations/2026_12_28_create_loans_table.php",
      ]) {
        const tasksBlock = `#### Fase de interface

- [x] T005 [DESIGN] [US-001] Alterar ${serverPath} e resources/js/pages/loans/create.tsx — Refs: US-001, FR-001, AC-001 — Depends: none
  - [x] **PREP**: Ler spec.
  - [x] **EXECUTE**: Alterar arquivo.
  - [x] **VERIFY**: Conferir.
  - [x] **VISUAL**: Conferir bordas, espaçamentos, margens, padding e tipografia.
  - [x] **EVIDENCE**: Registrado.
  - [x] **IMPROVE**: Revisado.`;
        writeFileSync(specPath, makeSpec({ planGate: "Pending", tasksBlock }));
        const run = runValidator(validateTasks, specPath, dir, ["--allow-draft", "--json"]);
        assert.notEqual(run.status, 0, `Expected [DESIGN] citing ${serverPath} to fail`);
        const payload = JSON.parse(run.stdout);
        assert.ok(
          payload.errors.some((msg) => /DESIGN/i.test(msg) && /servidor|TDD/i.test(msg)),
          `Expected server-path error for ${serverPath}, got: ${JSON.stringify(payload.errors)}`,
        );
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("accepts [DESIGN] tasks in resources/js/routes/ and notes that name a server folder", () => {
    const dir = mkdtempSync(join(tmpdir(), "specsfy-f10-p10-front-"));
    try {
      mkdirSync(join(dir, ".specsfy"), { recursive: true });
      const specPath = join(dir, "spec.md");
      const tasksBlock = `#### Fase de interface

- [x] T005 [DESIGN] [US-001] Usar resources/js/routes/loans.ts em resources/js/pages/loans/create.tsx — Refs: US-001, FR-001, AC-001 — Depends: none
  - [x] **PREP**: Ler spec, sem criar nada em routes/ nem em database/.
  - [x] **EXECUTE**: Montar a página.
  - [x] **VERIFY**: Conferir.
  - [x] **VISUAL**: Conferir bordas, espaçamentos, margens, padding e tipografia.
  - [x] **EVIDENCE**: Registrado.
  - [x] **IMPROVE**: Revisado.`;
      writeFileSync(specPath, makeSpec({ planGate: "Pending", tasksBlock }));
      const run = runValidator(validateTasks, specPath, dir, ["--allow-draft", "--json"]);
      assert.equal(run.status, 0, run.stdout);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("still requires RED TDD predecessor for [CODE] tasks, including [CODE] [UI]", () => {
    const dir = mkdtempSync(join(tmpdir(), "specsfy-f10-p10-code-"));
    try {
      mkdirSync(join(dir, ".specsfy"), { recursive: true });
      const specPath = join(dir, "spec.md");
      const tasksBlock = `#### Fase de interface

- [x] T005 [CODE] [UI] [US-001] Implementar tela em resources/js/pages/loans/create.tsx — Refs: US-001, FR-001, AC-001 — Depends: none
  - [x] **PREP**: Ler spec.
  - [x] **EXECUTE**: Criar página.
  - [x] **VERIFY**: Conferir.
  - [x] **VISUAL**: Conferir bordas, espaçamentos, margens, padding e tipografia.
  - [x] **EVIDENCE**: Registrado.
  - [x] **IMPROVE**: Revisado.`;
      writeFileSync(specPath, makeSpec({ planGate: "Pending", tasksBlock }));
      const run = runValidator(validateTasks, specPath, dir, ["--allow-draft", "--json"]);
      assert.notEqual(run.status, 0);
      const payload = JSON.parse(run.stdout);
      assert.ok(
        payload.errors.some((msg) => msg.includes("T005 é CODE sem predecessor TDD")),
        `Expected CODE without TDD error, got: ${JSON.stringify(payload.errors)}`,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
