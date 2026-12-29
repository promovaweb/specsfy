/** Testes do lote F6: validações tolerantes sem abrir brechas, mensagens com exemplo e seção 13 do template. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { ROOT, read, temporary, put, node } from '../../tests/helpers.mjs';

const validateSpec = join(ROOT, 'skills/specsfy-04-validate/scripts/validate_spec.mjs');
const validateTasks = join(ROOT, 'skills/specsfy-05-tasks/scripts/validate_tasks.mjs');
const validateInterface = join(ROOT, 'skills/specsfy-05-tasks/scripts/validate_interface_tasks.mjs');
const interfaceFixtures = JSON.parse(read('tests/fixtures/interface-contract.json'));

const CHECKLIST_NA = [
  '  - [ ] **PREP**: Confirmar escopo.',
  '  - [ ] **EXECUTE**: Produzir artefato.',
  '  - [ ] **VERIFY**: Executar testes.',
  '  - [ ] **VISUAL**: Não aplicável porque não há interface.',
  '  - [ ] **EVIDENCE**: Registrar evidência.',
  '  - [ ] **IMPROVE**: Revisar processo.',
].join('\n');

function buildSpec({
  entities = '| Não aplicável | — | Sem persistência em banco. | — |',
  requirements = '- **FR-001**: O sistema deve exibir saudação pública.\n- **NFR-001**: Escapar HTML.',
  screens = '- **Boas-vindas** (`/boas-vindas`): exibe saudação ao visitante.',
  forms = '- Não há formulário nesta entrega; acesso somente leitura.',
  crudBlock = '- **Contrato CRUD**: Não aplicável — página pública somente leitura, sem gerenciamento de registros.',
  visualReview = '- A revisão visual confere bordas, espaçamentos, margens, padding e tipografia nos viewports mobile e desktop.',
  tasks = [
    '- [ ] T001 [TEST] [TDD] [US-001] Criar caso AC-001 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-001 — Depends: none',
    CHECKLIST_NA,
    '- [ ] T002 [TEST] [TDD] [US-001] Criar caso AC-002 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-002 — Depends: none',
    CHECKLIST_NA,
    '- [ ] T003 [TEST] [TDD] [US-001] Criar caso AC-003 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-003 — Depends: none',
    CHECKLIST_NA,
    '- [ ] T004 [CODE] [US-001] Implementar página pública em resources/js/pages/boas-vindas.tsx e atualizar INTERFACE.md — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003',
    '  - [ ] **PREP**: Ler contrato.',
    '  - [ ] **EXECUTE**: Criar página pública.',
    '  - [ ] **VERIFY**: Rodar testes.',
    '  - [ ] **VISUAL**: Conferir bordas, espaçamentos, margens, padding e tipografia.',
    '  - [ ] **EVIDENCE**: Registrar saída.',
    '  - [ ] **IMPROVE**: Revisar processo.',
  ].join('\n'),
} = {}) {
  return [
    '# Especificação integrada: Página pública',
    '',
    '| Campo | Valor |',
    '| --- | --- |',
    '| Formato | Specsfy/2.0 |',
    '| ID | SPEC-0001 |',
    '| Slug | 0001-pagina-publica |',
    '| Status | Defined |',
    '| Definition Gate | Passed |',
    '| Plan Gate | Pending |',
    '| Delivery Gate | Pending |',
    '| Interface para pessoas | Sim |',
    '',
    '### 1. Problema e resultado',
    'Problema real.',
    '### 2. Research e esclarecimentos',
    'Local.',
    '### 3. Escopo e atores',
    '#### Incluído',
    '- Página pública somente leitura.',
    '#### Fora de escopo',
    '- Formulário para criar, editar ou apagar registros.',
    '### 4. Princípios e restrições do projeto',
    '- **PR-001**: Não criar tabelas.',
    '### 5. Histórias de usuário',
    '#### US-001 — Ver página pública (P1)',
    'Como visitante, quero abrir a página pública.',
    '### 6. Cenários BDD de aceite',
    '#### AC-001 — Caso 1',
    '**Cobre**: US-001, FR-001, NFR-001',
    '#### AC-002 — Caso 2',
    '**Cobre**: US-001, FR-001, NFR-001',
    '#### AC-003 — Caso 3',
    '**Cobre**: US-001, FR-001, NFR-001',
    '### 7. Requisitos',
    '#### Funcionais',
    requirements,
    '### 8. Plano técnico',
    'Controller e página Inertia.',
    '### 9. Modelo de dados',
    '#### Entidades',
    '| Entidade | Identidade | Atributos e regras | Relações |',
    '| --- | --- | --- | --- |',
    entities,
    '#### Banco de dados',
    '- Não aplicável: sem tabelas.',
    '### 10. Interfaces e contratos',
    '#### Interface para pessoas',
    '- **Há interface para pessoas**: Sim — página pública.',
    '#### Stack e convenções de interface',
    '- Inertia React, Tailwind CSS 4 e base shadcn/ui (components.json).',
    '#### Telas e responsabilidades',
    screens,
    '#### Fluxo de informação e navegação',
    '- Acesso direto pela URL.',
    '#### Menus e navegação principal',
    '- Não há menu principal; a navegação direta pela URL é suficiente.',
    '#### Formulários e ações',
    forms,
    '#### Composição e disposição',
    '- Cartão centralizado com PageHeader simples.',
    '#### Blocos React e componentes selecionados',
    '| Tela | Bloco React | Arquivo previsto | Componente ou composição | Origem |',
    '| --- | --- | --- | --- | --- |',
    '| Boas-vindas | BoasVindas | resources/js/pages/boas-vindas.tsx | Página Inertia própria | próprio |',
    '#### Estados e acessibilidade',
    '- Estado padrão e foco visível.',
    '#### Contrato CRUD',
    crudBlock,
    '#### Revisão visual durante o desenvolvimento',
    visualReview,
    '### 11. Estratégia TDD',
    'Pest.',
    '### 12. Plano de testes e rastreabilidade',
    'Tabela.',
    '### 13. Validações',
    'Pendente.',
    '### 14. Tarefas',
    '#### Fase de interface',
    tasks,
    '### 15. Ordem de execução',
    'T001 -> T004.',
    '### 16. Dependências, riscos e suposições',
    'Nenhuma.',
    '### 17. Decisões',
    '- **DEC-001**: Página pública.',
    '### 18. Definition of Done',
    '- [ ] Gates.',
  ].join('\n');
}

function runSpecJson(root, text) {
  const spec = put(root, 'spec.md', text);
  const res = node(validateSpec, [spec, '--allow-draft', '--json']);
  assert.ok(res.stdout.trim(), res.stderr);
  return JSON.parse(res.stdout);
}

function runTasksJson(root, text) {
  const spec = put(root, 'spec.md', text);
  const res = node(validateTasks, [spec, '--allow-draft', '--json']);
  assert.ok(res.stdout.trim(), res.stderr);
  return JSON.parse(res.stdout);
}

test('F6-1: Contrato CRUD aceita Não aplicável com motivo em tela somente leitura', (t) => {
  const root = temporary(t);
  const specResult = runSpecJson(root, buildSpec());
  assert.deepEqual(specResult.errors, []);

  const tasksResult = runTasksJson(root, buildSpec());
  assert.deepEqual(tasksResult.errors, []);
});

test('F6-1: Contrato CRUD recusa Não aplicável sem motivo, com entidade CRUD ou com tarefa de criar/editar/apagar', (t) => {
  const root = temporary(t);

  const withoutReason = runSpecJson(root, buildSpec({
    crudBlock: '- **Contrato CRUD**: Não aplicável.',
  }));
  assert.ok(
    withoutReason.errors.some((e) => e.includes('Contrato CRUD') && e.includes('motivo') && e.includes('Exemplo:')),
    withoutReason.errors.join('\n'),
  );

  const withEntityCrud = runSpecJson(root, buildSpec({
    entities: '| Cliente | clients.id | nome, email | — |',
    requirements: '- **FR-001**: O sistema deve permitir criar e editar clientes.\n- **NFR-001**: Responder rápido.',
    forms: '- Formulário para criar e editar clientes.',
  }));
  assert.ok(
    withEntityCrud.errors.some((e) => e.includes('Contrato CRUD') && e.includes('Não aplicável') && e.includes('Exemplo:')),
    withEntityCrud.errors.join('\n'),
  );

  const withCrudTask = runSpecJson(root, buildSpec({
    tasks: [
      '- [ ] T001 [TEST] [TDD] [US-001] Criar caso AC-001 em tests/Feature/ClientesTest.php — Refs: US-001, FR-001, NFR-001, AC-001 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T002 [TEST] [TDD] [US-001] Criar caso AC-002 em tests/Feature/ClientesTest.php — Refs: US-001, FR-001, NFR-001, AC-002 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T003 [TEST] [TDD] [US-001] Criar caso AC-003 em tests/Feature/ClientesTest.php — Refs: US-001, FR-001, NFR-001, AC-003 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T004 [CODE] [US-001] Implementar formulário de criação e botão de exclusão de clientes em resources/js/pages/clientes.tsx — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003',
      CHECKLIST_NA,
    ].join('\n'),
  }));
  assert.ok(
    withCrudTask.errors.some((e) => e.includes('Contrato CRUD') && e.includes('Não aplicável') && e.includes('Exemplo:')),
    withCrudTask.errors.join('\n'),
  );
});

function codeTaskSpec(description, extra = {}) {
  const test = (id, ac) => `- [ ] ${id} [TEST] [TDD] [US-001] Criar caso ${ac} em tests/Feature/ClientesTest.php — Refs: US-001, FR-001, NFR-001, ${ac} — Depends: none`;
  return buildSpec({
    ...extra,
    tasks: [
      test('T001', 'AC-001'), CHECKLIST_NA,
      test('T002', 'AC-002'), CHECKLIST_NA,
      test('T003', 'AC-003'), CHECKLIST_NA,
      `- [ ] T004 [CODE] [US-001] ${description} — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003`,
      CHECKLIST_NA,
    ].join('\n'),
  });
}
const crudOf = (result) => result.errors.filter((e) => e.includes('Contrato CRUD'));

test('F6-1: Não aplicável é recusado quando a tarefa grava registro com outro verbo', (t) => {
  const root = temporary(t);
  for (const description of [
    'Registrar empréstimo e marcar devolução em app/Http/Controllers/LoanController.php',
    'Salvar novo empréstimo pelo formulário em resources/js/pages/loans.tsx',
  ]) {
    assert.ok(crudOf(runSpecJson(root, codeTaskSpec(description))).length, description);
  }
});

test('F6-1: trabalho técnico com registrar ou adicionar não conta como cadastro', (t) => {
  const root = temporary(t);
  for (const description of [
    'Registrar a rota pública em routes/web.php',
    'Consolidar página pública de boas-vindas em resources/js/pages/boas-vindas.tsx e registrar em INTERFACE.md',
    'Adicionar link para a página em resources/js/pages/welcome.tsx',
  ]) {
    assert.deepEqual(crudOf(runSpecJson(root, codeTaskSpec(description))), [], description);
  }
});

test('F6-1: citar Não aplicável dentro de um contrato com operações não dispensa o contrato', (t) => {
  const root = temporary(t);
  const result = runSpecJson(root, buildSpec({
    crudBlock: '- **Operações**: listar, criar\n- Não aplicável: apagar fica fora desta entrega.',
  }));
  assert.ok(crudOf(result).length, result.errors.join('\n'));
});

test('F6-2: revisão visual aceita singular/plural, com e sem acento, em qualquer ordem, e reprova quando falta algum dos cinco assuntos', (t) => {
  const root = temporary(t);

  const validSpec = runSpecJson(root, buildSpec({
    visualReview: '- A revisão confere tipografia, padding, margem, espacamento e borda em mobile e desktop.',
  }));
  assert.deepEqual(validSpec.errors, []);

  const missingInSpec = runSpecJson(root, buildSpec({
    visualReview: '- A revisão confere borda, espacamento e tipografia.',
  }));
  assert.ok(
    missingInSpec.errors.some((e) =>
      e.includes('Revisão visual durante o desenvolvimento') &&
      e.includes('margens') &&
      e.includes('padding') &&
      e.includes('Exemplo:'),
    ),
    missingInSpec.errors.join('\n'),
  );

  const validTask = runTasksJson(root, buildSpec({
    tasks: [
      '- [ ] T001 [TEST] [TDD] [US-001] Criar caso AC-001 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-001 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T002 [TEST] [TDD] [US-001] Criar caso AC-002 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-002 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T003 [TEST] [TDD] [US-001] Criar caso AC-003 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-003 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T004 [CODE] [US-001] Implementar página em resources/js/pages/boas-vindas.tsx — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003',
      '  - [ ] **PREP**: Ler contrato.',
      '  - [ ] **EXECUTE**: Criar página.',
      '  - [ ] **VERIFY**: Rodar testes.',
      '  - [ ] **VISUAL**: Conferir tipografia, padding, margem, espacamento e borda.',
      '  - [ ] **EVIDENCE**: Registrar saída.',
      '  - [ ] **IMPROVE**: Revisar processo.',
    ].join('\n'),
  }));
  assert.deepEqual(validTask.errors, []);

  const missingInTask = runTasksJson(root, buildSpec({
    tasks: [
      '- [ ] T001 [TEST] [TDD] [US-001] Criar caso AC-001 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-001 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T002 [TEST] [TDD] [US-001] Criar caso AC-002 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-002 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T003 [TEST] [TDD] [US-001] Criar caso AC-003 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-003 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T004 [CODE] [US-001] Implementar página em resources/js/pages/boas-vindas.tsx — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003',
      '  - [ ] **PREP**: Ler contrato.',
      '  - [ ] **EXECUTE**: Criar página.',
      '  - [ ] **VERIFY**: Rodar testes.',
      '  - [ ] **VISUAL**: Conferir borda, espacamento e tipografia.',
      '  - [ ] **EVIDENCE**: Registrar saída.',
      '  - [ ] **IMPROVE**: Revisar processo.',
    ].join('\n'),
  }));
  assert.ok(
    missingInTask.errors.some((e) =>
      e.includes('T004') &&
      e.includes('margens') &&
      e.includes('padding') &&
      e.includes('Exemplo:'),
    ),
    missingInTask.errors.join('\n'),
  );
});

test('F6-3: tarefa [TEST] sem conferência de aparência dispensa os cinco assuntos; [TEST] de aparência continua exigindo', (t) => {
  const root = temporary(t);

  const nonVisualTest = runTasksJson(root, buildSpec({
    tasks: [
      '- [ ] T001 [TEST] [TDD] [US-001] Criar caso AC-001 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-001 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T002 [TEST] [TDD] [US-001] Criar caso AC-002 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-002 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T003 [TEST] [TDD] [US-001] Criar caso AC-003 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-003 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T004 [CODE] [US-001] Implementar página em resources/js/pages/boas-vindas.tsx — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003',
      '  - [ ] **PREP**: Ler contrato.',
      '  - [ ] **EXECUTE**: Criar página.',
      '  - [ ] **VERIFY**: Rodar testes.',
      '  - [ ] **VISUAL**: Conferir bordas, espaçamentos, margens, padding e tipografia.',
      '  - [ ] **EVIDENCE**: Registrar saída.',
      '  - [ ] **IMPROVE**: Revisar processo.',
      '- [ ] T005 [TEST] [US-001] Executar regressão Pest e rastreabilidade em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: T004',
      '  - [ ] **PREP**: Identificar suítes.',
      '  - [ ] **EXECUTE**: Rodar Pest e rastreabilidade.',
      '  - [ ] **VERIFY**: Confirmar zero falhas.',
      '  - [ ] **VISUAL**: Somente testes HTTP automatizados; a conferência visual já foi registrada na T004.',
      '  - [ ] **EVIDENCE**: Registrar saída.',
      '  - [ ] **IMPROVE**: Retrospectiva.',
    ].join('\n'),
  }));
  assert.deepEqual(nonVisualTest.errors, []);

  const visualTestMissingTopics = runTasksJson(root, buildSpec({
    tasks: [
      '- [ ] T001 [TEST] [TDD] [US-001] Criar caso AC-001 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-001 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T002 [TEST] [TDD] [US-001] Criar caso AC-002 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-002 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T003 [TEST] [TDD] [US-001] Criar caso AC-003 em tests/Feature/BoasVindasTest.php — Refs: US-001, FR-001, NFR-001, AC-003 — Depends: none',
      CHECKLIST_NA,
      '- [ ] T004 [CODE] [US-001] Implementar página em resources/js/pages/boas-vindas.tsx — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003',
      '  - [ ] **PREP**: Ler contrato.',
      '  - [ ] **EXECUTE**: Criar página.',
      '  - [ ] **VERIFY**: Rodar testes.',
      '  - [ ] **VISUAL**: Conferir bordas, espaçamentos, margens, padding e tipografia.',
      '  - [ ] **EVIDENCE**: Registrar saída.',
      '  - [ ] **IMPROVE**: Revisar processo.',
      '- [ ] T005 [TEST] [US-001] Conferir aparência e capturas mobile e desktop em tests/e2e/boas-vindas.spec.ts — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: T004',
      '  - [ ] **PREP**: Preparar navegador.',
      '  - [ ] **EXECUTE**: Rodar captura visual Playwright.',
      '  - [ ] **VERIFY**: Confirmar layout sem quebra.',
      '  - [ ] **VISUAL**: Conferir aparência e layout no mobile e desktop.',
      '  - [ ] **EVIDENCE**: Registrar capturas.',
      '  - [ ] **IMPROVE**: Retrospectiva.',
    ].join('\n'),
  }));
  assert.ok(
    visualTestMissingTopics.errors.some((e) => e.includes('T005') && e.includes('bordas') && e.includes('Exemplo:')),
    visualTestMissingTopics.errors.join('\n'),
  );
});

test('F6-4: tela React sem o especialista de componentes é recusada com exemplo do que escrever', (t) => {
  const root = temporary(t);
  const spec = buildSpec();
  const blocked = node(validateInterface, [put(root, 'sem.md', spec)]);
  assert.equal(blocked.status, 1, blocked.stdout);
  assert.ok(blocked.stderr.includes('T004') && blocked.stderr.includes('Exemplo:'), blocked.stderr);

  const declared = spec.replace(/^(- \[ \] T004 .*)$/mu, '$1\n  - Especialista: specsfy-specialist-ui-components (components)');
  const passed = node(validateInterface, [put(root, 'com.md', declared)]);
  assert.equal(passed.status, 0, passed.stdout + passed.stderr);
});

test('F6-6: seção 13 de skills/templates/Spec.md usa specsfy gate em vez dos scripts legados', () => {
  const template = read('skills/templates/Spec.md');
  const start = template.indexOf('### 13. Validações');
  const end = template.indexOf('### 14. Tarefas');
  assert.ok(start >= 0 && end > start, 'Seção 13 não encontrada no template');
  const section13 = template.slice(start, end);
  assert.doesNotMatch(section13, /node\s+\.agents\/skills\//);
  assert.ok(section13.includes('specsfy gate spec '), section13);
  assert.ok(section13.includes('specsfy gate tasks '), section13);
  assert.ok(section13.includes('specsfy gate trace '), section13);
});
