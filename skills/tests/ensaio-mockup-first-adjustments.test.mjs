/** Cobre os ajustes do ensaio mockup-first no framework (Lote F). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { ROOT, read, temporary, put, node } from '../../tests/helpers.mjs';

const validateSpec = join(ROOT, 'skills/specsfy-04-validate/scripts/validate_spec.mjs');
const validateTasks = join(ROOT, 'skills/specsfy-05-tasks/scripts/validate_tasks.mjs');
const validateInterface = join(ROOT, 'skills/specsfy-05-tasks/scripts/validate_interface_tasks.mjs');
const checkDatabase = join(ROOT, 'skills/specsfy-setup/scripts/check_database_safety.mjs');
const interfaceFixtures = JSON.parse(read('tests/fixtures/interface-contract.json'));

const CHECKLIST_OPEN = [
  '  - [ ] **PREP**: Confirmar baseline.',
  '  - [ ] **EXECUTE**: Produzir artefato.',
  '  - [ ] **VERIFY**: Executar validação.',
  '  - [ ] **VISUAL**: Não aplicável porque não há interface.',
  '  - [ ] **EVIDENCE**: Registrar resultado.',
  '  - [ ] **IMPROVE**: Revisar processo.',
].join('\n');

function crudSpec({ status = 'Defined', planGate = 'Pending', operations, controls, tasks = [], rawTasks = null, decisions = '' }) {
  const renderedTasks = rawTasks ?? tasks.map((description, index) =>
    `- [ ] T00${index + 1} [CODE] ${description} em resources/js/pages/Books.tsx — Refs: FR-001 — Depends: none`);
  return [
    `| Status | ${status} |`,
    `| Plan Gate | ${planGate} |`,
    '| Interface para pessoas | Sim |',
    '',
    '### 10. Interfaces e contratos',
    '',
    '#### Interface para pessoas',
    '',
    '- Há uma interface para pessoas.',
    '',
    interfaceFixtures.complete,
    '',
    '#### Contrato CRUD',
    '',
    `- **Operações**: ${operations}`,
    controls,
    '',
    '### 14. Tarefas',
    '',
    '#### Fase de interface',
    '',
    ...renderedTasks,
    '',
    '### 17. Decisões',
    '',
    decisions,
  ].join('\n');
}

function crudErrors(root, options) {
  const spec = put(root, 'spec.md', crudSpec(options));
  const result = node(validateSpec, [spec, '--allow-draft', '--json']);
  assert.ok(result.stdout.trim(), result.stderr);
  return JSON.parse(result.stdout).errors.filter((error) => error.includes('Contrato CRUD'));
}

test('Contrato CRUD aceita listagem adequada ao produto, exige DataGrid com coluna ID quando adotado e cobra tarefa [CODE] correspondente no Ato III', (t) => {
  const root = temporary(t);

  const vagueListing = crudErrors(root, {
    operations: 'listar, editar',
    controls: [
      'PageHeader.',
      '- **listar**: Exibição simples de livros — Tarefa: T001',
      '- **editar**: Tela de alteração — Tarefa: T002',
    ].join('\n'),
    tasks: [
      'Implementar exibição de livros',
      'Implementar alteração de livros',
    ],
  });
  const listError = vagueListing.find((error) => error.includes('listar'));
  const editError = vagueListing.find((error) => error.includes('editar'));
  assert.ok(listError && listError.includes('DataGrid') && listError.includes('quadro'), vagueListing.join('\n'));
  assert.ok(editError && editError.includes('edição'), vagueListing.join('\n'));

  // DataGrid continua exigindo coluna ID.
  const gridWithoutId = crudErrors(root, {
    operations: 'listar',
    controls: 'PageHeader.\n- **listar**: DataGrid de livros — Tarefa: T001',
    tasks: ['Implementar DataGrid de livros'],
  });
  assert.ok(gridWithoutId.some((error) => error.includes('coluna ID')), gridWithoutId.join('\n'));

  // Formatos adequados ao produto (tabela, cartões, lista, quadro) passam quando a tarefa [CODE] no Ato III corresponde.
  for (const [listing, taskDesc] of [
    ['Tabela de livros', 'Implementar tabela de livros'],
    ['Cartões de recados', 'Implementar cartões de recados'],
    ['Lista de tarefas', 'Implementar lista de tarefas'],
    ['Quadro de recados', 'Implementar quadro de recados'],
  ]) {
    assert.deepEqual(crudErrors(root, {
      operations: 'listar',
      controls: `PageHeader.\n- **listar**: ${listing} — Tarefa: T001`,
      tasks: [taskDesc],
    }), [], listing);
  }

  // Proteção mantida: a tarefa [CODE] precisa implementar a listagem declarada na spec.
  const mismatchedTask = crudErrors(root, {
    operations: 'listar',
    controls: 'PageHeader.\n- **listar**: Quadro de recados — Tarefa: T001',
    tasks: ['Implementar endpoint GET /api/notes'],
  });
  assert.ok(mismatchedTask.some((error) => error.includes('T001') && error.includes('quadro')), mismatchedTask.join('\n'));

  // Componente alternativo via DEC continua aceito quando a tarefa o implementa.
  const withDec = crudErrors(root, {
    operations: 'listar, editar',
    controls: [
      'PageHeader.',
      '- **listar**: TimelineFeed de eventos — Tarefa: T001',
      '- **editar**: Formulário de edição — Tarefa: T002',
    ].join('\n'),
    tasks: [
      'Implementar componente TimelineFeed de eventos',
      'Implementar formulário de edição de evento',
    ],
    decisions: '- **DEC-002**: No Contrato CRUD, substituir `DataGrid` por `TimelineFeed` para manter a linha do tempo.',
  });
  assert.deepEqual(withDec, []);

  // Ato I (Draft com --allow-draft) não exige tarefa [CODE] nem referência Tarefa: TNNN, mesmo com tarefa [DESIGN].
  const actOneDraft = crudErrors(root, {
    status: 'Draft',
    operations: 'listar, criar',
    controls: [
      'PageHeader.',
      '- **listar**: Quadro de recados',
      '- **criar**: Formulário para criar recado',
    ].join('\n'),
    rawTasks: [
      '- [ ] T001 [DESIGN] [US-001] Criar mockup do quadro de recados em web/src/pages/NotesBoardPage.tsx — Refs: FR-001 — Depends: none',
    ],
  });
  assert.deepEqual(actOneDraft, []);
});

test('validate_tasks não aciona regra de [MIGRATION] para coluna ID em componente de interface, mas aciona para contexto de banco', (t) => {
  const base = [
    '| Formato | Specsfy/2.0 |',
    '| Status | Defined |',
    '| Definition Gate | Passed |',
    '| Plan Gate | Pending |',
    '#### US-001 — Lista de livros',
    '#### AC-001 — Lista',
    '#### AC-002 — Vazio',
    '#### AC-003 — Erro',
    '- **FR-001**: Listar livros.',
    '- **NFR-001**: Responder rápido.',
    '### 14. Tarefas',
  ].join('\n');

  const checkMigrationError = (description) => {
    const root = temporary(t);
    const spec = put(
      root,
      'spec.md',
      `${base}\n- [ ] T004 ${description} — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: none\n${CHECKLIST_OPEN}\n`,
    );
    const run = node(validateTasks, [spec, '--allow-draft', '--json']);
    const errors = JSON.parse(run.stdout).errors;
    return errors.some((error) => error.includes('sem uma tarefa [MIGRATION]'));
  };

  assert.equal(
    checkMigrationError('[CODE] [US-001] Criar componente BooksTable com coluna ID em resources/js/components/BooksTable.tsx'),
    false,
  );
  assert.equal(
    checkMigrationError('[CODE] [US-001] Adicionar coluna rating no model Book em app/Models/Book.php'),
    true,
  );
  assert.equal(
    checkMigrationError('[CODE] [US-001] Alterar coluna status em database/schema.sql'),
    true,
  );
  assert.equal(
    checkMigrationError('[CODE] [US-001] Criar tabela books em app/Repositories/BookRepository.php'),
    true,
  );
});

test('validate_interface_tasks preserva subtítulos ##### na Fase de interface e avisa especialista não instalado sem reprovar', (t) => {
  const baseWithSubheadings = [
    '| Interface para pessoas | Sim |',
    '### 10. Interfaces e contratos',
    '#### Stack e convenções de interface',
    'Inertia com React e Tailwind.',
    '#### Telas e responsabilidades',
    '- Lista de livros.',
    '#### Blocos React e componentes selecionados',
    '- BooksTable em resources/js/components/BooksTable.tsx.',
    '### 14. Tarefas',
    '#### Fase de interface',
    '##### Componentes',
    '- [ ] T001 [CODE] Criar componente BooksTable em resources/js/components/BooksTable.tsx — Refs: FR-001 — Depends: none',
    '  - Especialista: specsfy-specialist-ui-components (components)',
    '##### Telas e registro',
    '- [ ] T002 [CODE] Criar tela de livros em resources/js/pages/Books.tsx e atualizar INTERFACE.md — Refs: FR-001 — Depends: T001',
    '  - Especialista: specsfy-specialist-ui-components (components)',
    '#### Fase de servidor',
    '- [ ] T003 [CODE] Criar controller em app/Http/Controllers/BookController.php — Refs: FR-001 — Depends: T002',
    '### 15. Ordem de execução',
  ].join('\n');

  const missingSkillRoot = temporary(t);
  const spec1 = put(missingSkillRoot, 'specs/defined/0001-livros/spec.md', baseWithSubheadings);
  const runMissing = node(validateInterface, [spec1]);
  assert.equal(runMissing.status, 0, runMissing.stdout + runMissing.stderr);
  assert.match(runMissing.stdout, /declarado e não instalado/i);
  assert.match(runMissing.stdout, /npx skills add https:\/\/github\.com\/promovaweb\/specsfy --skill specsfy-specialist-ui-components/);

  const installedSkillRoot = temporary(t);
  put(installedSkillRoot, '.agents/skills/specsfy-specialist-ui-components/SKILL.md', '# ui-components\n');
  const spec2 = put(installedSkillRoot, 'specs/defined/0001-livros/spec.md', baseWithSubheadings);
  const runInstalled = node(validateInterface, [spec2]);
  assert.equal(runInstalled.status, 0, runInstalled.stdout + runInstalled.stderr);
  assert.doesNotMatch(runInstalled.stdout, /declarado e não instalado/i);

  const cutByH4Root = temporary(t);
  const cutSpec = put(
    cutByH4Root,
    'specs/defined/0001-livros/spec.md',
    baseWithSubheadings.replace('##### Telas e registro', '#### Outra seção'),
  );
  const runCut = node(validateInterface, [cutSpec]);
  assert.equal(runCut.status, 1, runCut.stdout + runCut.stderr);
  assert.match(runCut.stderr, /INTERFACE\.md/);
});

test('check_database_safety leva a PENDING com arquivo e linha quando tests/ em Laravel PHP usa RefreshDatabase ou DatabaseMigrations', (t) => {
  const makeLaravelProject = () => {
    const root = temporary(t);
    put(root, 'artisan', '<?php\n');
    put(root, '.env', 'APP_ENV=local\nDB_CONNECTION=sqlite\nDB_DATABASE=database/database.sqlite\n');
    put(root, '.env.testing', 'APP_ENV=testing\nDB_CONNECTION=sqlite\nDB_DATABASE=database/testing.sqlite\n');
    return root;
  };

  const pestRoot = makeLaravelProject();
  put(pestRoot, 'tests/Pest.php', [
    '<?php',
    'pest()->extend(Tests\\TestCase::class)',
    '    ->use(Illuminate\\Foundation\\Testing\\RefreshDatabase::class)',
    "    ->in('Feature');",
  ].join('\n'));

  const pestJson = node(checkDatabase, ['--project', pestRoot, '--json']);
  assert.equal(pestJson.status, 1, pestJson.stdout + pestJson.stderr);
  const pestPayload = JSON.parse(pestJson.stdout);
  assert.equal(pestPayload.status, 'pending');
  assert.ok(pestPayload.errors.some((message) => message.includes('tests/Pest.php:3') && message.includes('RefreshDatabase')), pestJson.stdout);
  assert.deepEqual(pestPayload.findings, [{ file: 'tests/Pest.php', line: 3, trait: 'RefreshDatabase' }]);

  const pestText = node(checkDatabase, ['--project', pestRoot]);
  assert.equal(pestText.status, 1, pestText.stdout + pestText.stderr);
  assert.match(pestText.stdout, /Proteção do banco: PENDING/);
  assert.match(pestText.stdout, /tests\/Pest\.php:3/);

  const featureRoot = makeLaravelProject();
  put(featureRoot, 'tests/Feature/BooksTest.php', [
    '<?php',
    'namespace Tests\\Feature;',
    'use Illuminate\\Foundation\\Testing\\DatabaseMigrations;',
    'class BooksTest {}',
  ].join('\n'));
  const featureJson = node(checkDatabase, ['--project', featureRoot, '--json']);
  assert.equal(featureJson.status, 1, featureJson.stdout + featureJson.stderr);
  const featurePayload = JSON.parse(featureJson.stdout);
  assert.equal(featurePayload.status, 'pending');
  assert.deepEqual(featurePayload.findings, [{ file: 'tests/Feature/BooksTest.php', line: 3, trait: 'DatabaseMigrations' }]);

  const safeRoot = makeLaravelProject();
  put(safeRoot, 'tests/Pest.php', [
    '<?php',
    '// Não usar RefreshDatabase nem DatabaseMigrations.',
    'pest()->extend(Tests\\TestCase::class)',
    '    ->use(Illuminate\\Foundation\\Testing\\DatabaseTransactions::class)',
    "    ->in('Feature');",
  ].join('\n'));
  const safeJson = node(checkDatabase, ['--project', safeRoot, '--json']);
  assert.equal(safeJson.status, 0, safeJson.stdout + safeJson.stderr);
  const safePayload = JSON.parse(safeJson.stdout);
  assert.equal(safePayload.status, 'safe');
  assert.deepEqual(safePayload.findings, []);
});

test('skills atualizadas documentam feedback_add, viewports, reabertura direta, tasks evidence e import-mvp', () => {
  const reviewSkill = read('skills/specsfy-mockup-review/SKILL.md');
  assert.match(reviewSkill, /feedback_add/);
  for (const viewport of ['full-hd', 'notebook', 'tablet', 'foldable-open', 'foldable-closed', 'phone']) {
    assert.ok(reviewSkill.includes(viewport), `viewport ausente: ${viewport}`);
  }
  assert.match(reviewSkill, /feedback_set <id> --status planned[\s\S]{0,120}without starting it/i);

  const tasksSkill = read('skills/specsfy-05-tasks/SKILL.md');
  assert.match(tasksSkill, /already-planned spec via `specsfy specs transition <id> defined`[\s\S]{0,120}reset `Plan Gate` and `Delivery Gate` to `Pending`/i);
  assert.match(tasksSkill, /specsfy tasks evidence <spec> <task> --refs \.\.\. --files \.\.\. --command "<run>=<exit>"/);
  assert.match(tasksSkill, /tasks_evidence/);

  const implementRef = read('skills/specsfy-06-implement/references/implement.md');
  assert.match(implementRef, /specsfy tasks evidence <spec> <tarefa> --refs \.\.\. --files \.\.\. --command "<run>=<exit>"/);
  assert.match(implementRef, /tasks_evidence/);

  const mvpSkill = read('skills/specsfy-00-mvp/SKILL.md');
  assert.match(mvpSkill, /Importe: `specsfy milestones import-mvp[\s\S]*a etapa termina na\s+importação da `M01`/i);
  assert.match(mvpSkill, /specsfy project phase specification[\s\S]{0,160}não use `--force` sem\s+pedido explícito/i);
});
