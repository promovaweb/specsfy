/** Cobre os ajustes do lote K2 (achados do ensaio 4 em Laravel). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read, temporary, put, node } from '../../tests/helpers.mjs';

const validateSpec = join(ROOT, 'skills/specsfy-04-validate/scripts/validate_spec.mjs');
const validateTasks = join(ROOT, 'skills/specsfy-05-tasks/scripts/validate_tasks.mjs');
const captureScript = join(ROOT, 'skills/specsfy-design-review/scripts/capture.mjs');

const CHECKLIST_BASE = [
  '  - [ ] **PREP**: Ler a spec e confirmar dependências.',
  '  - [ ] **EXECUTE**: Implementar a entrega no caminho declarado.',
  '  - [ ] **VERIFY**: Rodar os testes focais.',
  '  - [ ] **VISUAL**: Não aplicável porque a tarefa não altera interface.',
  '  - [ ] **EVIDENCE**: Registrar comando e saída.',
  '  - [ ] **IMPROVE**: Registrar melhoria ou ausência justificada.',
].join('\n');

const MINIMAL_INTERFACE = (crudBlock, tasksBlock = '') => `| Formato | Specsfy/2.0 |
| Slug | 0001-emprestimos |
| Status | Draft |
| Definition Gate | Pending |
| Plan Gate | Pending |
| Delivery Gate | Pending |
| Interface para pessoas | Sim |

### 10. Interfaces e contratos

#### Interface para pessoas

- Há interface web para pessoas.

#### Stack e convenções de interface

- React 19, Inertia 3 e Tailwind 4.
- PageHeader: \`Heading\` (\`resources/js/components/heading.tsx\`).

#### Telas e responsabilidades

- Cadastro de empréstimos em \`/emprestimos/novo\`.

#### Fluxo de informação e navegação

- Acesso pelo menu lateral.

#### Menus e navegação principal

- Menu lateral com item Empréstimos apontando para \`/emprestimos/novo\`.

#### Formulários e ações

- Formulário de empréstimo envia \`POST /emprestimos\`.

#### Composição e disposição

- Cabeçalho seguido de formulário em coluna única.

#### Blocos React e componentes selecionados

- \`Heading\` (reaproveitado do starter kit) e \`LoanForm\`.

#### Estados e acessibilidade

- Estados default, empty e error com foco visível.

#### Revisão visual durante o desenvolvimento

- Conferir bordas, espaçamentos, margens, padding e tipografia em 360 px e 1280 px.

#### Contrato CRUD

${crudBlock}

### 14. Tarefas

${tasksBlock}
`;

test('P9: Contrato CRUD aceita o componente de cabeçalho do projeto declarado na spec', (t) => {
  const root = temporary(t);
  const okSpec = put(root, 'ok.md', MINIMAL_INTERFACE(
    [
      'As telas compartilham o `Heading` reutilizável.',
      '',
      '- **Operações**: criar',
      '- **criar**: formulário para cadastrar empréstimo — Tarefa: T005',
    ].join('\n'),
  ));
  const okRun = node(validateSpec, [okSpec, '--allow-draft', '--json']);
  const okErrors = JSON.parse(okRun.stdout).errors.filter((e) => e.includes('Contrato CRUD'));
  assert.deepEqual(okErrors, [], okErrors.join('\n'));

  // Sem declarar PageHeader nem componente de cabeçalho equivalente, continua reprovando.
  const badSpec = put(root, 'bad.md', MINIMAL_INTERFACE(
    [
      '- **Operações**: criar',
      '- **criar**: formulário para cadastrar empréstimo — Tarefa: T005',
    ].join('\n'),
  ).replace('- PageHeader: `Heading` (`resources/js/components/heading.tsx`).\n', ''));
  const badRun = node(validateSpec, [badSpec, '--allow-draft', '--json']);
  const badErrors = JSON.parse(badRun.stdout).errors.filter((e) => e.includes('Contrato CRUD'));
  assert.ok(badErrors.some((e) => e.includes('PageHeader')), badErrors.join('\n'));

  // Negar o cabeçalho não declara um componente.
  for (const denied of ['As telas ficam sem PageHeader e DataGrid.', '- PageHeader: Não']) {
    const spec = put(root, 'denied.md', MINIMAL_INTERFACE(
      [denied, '', '- **Operações**: criar', '- **criar**: formulário para cadastrar empréstimo — Tarefa: T005'].join('\n'),
    ).replace('- PageHeader: `Heading` (`resources/js/components/heading.tsx`).\n', ''));
    const errors = JSON.parse(node(validateSpec, [spec, '--allow-draft', '--json']).stdout).errors.filter((e) => e.includes('Contrato CRUD'));
    assert.ok(errors.some((e) => e.includes('PageHeader')), `${denied} -> ${errors.join('\n')}`);
  }
});

test('P18: Contrato CRUD criar reconhece cadastro/cadastrar na tarefa [CODE]', (t) => {
  const root = temporary(t);
  const specText = MINIMAL_INTERFACE(
    [
      'As telas compartilham o `Heading` reutilizável.',
      '',
      '- **Operações**: criar',
      '- **criar**: formulário para cadastrar empréstimo — Tarefa: T007',
    ].join('\n'),
    [
      '- [ ] T007 [CODE] Implementar o cadastro com app/Models/Loan.php e app/Http/Controllers/LoanController.php — Refs: FR-001 — Depends: T002',
      CHECKLIST_BASE,
    ].join('\n'),
  )
    .replace('| Status | Draft |', '| Status | Planned |')
    .replace('| Definition Gate | Pending |', '| Definition Gate | Passed |')
    .replace('| Plan Gate | Pending |', '| Plan Gate | Passed |');
  const okRun = node(validateSpec, [put(root, 'ok.md', specText), '--json']);
  const okErrors = JSON.parse(okRun.stdout).errors.filter((e) => e.includes('Contrato CRUD'));
  assert.deepEqual(okErrors, [], okErrors.join('\n'));

  // Tarefa vaga sem cadastro/cadastrar nem formulário/ação/botão continua reprovando.
  const vagueText = specText.replace('Implementar o cadastro com app/Models/Loan.php', 'Implementar app/Models/Loan.php');
  const badRun = node(validateSpec, [put(root, 'bad.md', vagueText), '--json']);
  const badErrors = JSON.parse(badRun.stdout).errors.filter((e) => e.includes('Contrato CRUD'));
  assert.ok(badErrors.some((e) => e.includes('T007')), badErrors.join('\n'));
});

test('P18: validate_tasks aceita VISUAL que cita larguras e capturas do mockup sem repetir os 5 termos', (t) => {
  const root = temporary(t);
  const makeSpec = (visualLine) => `| Formato | Specsfy/2.0 |
| Status | Defined |
| Definition Gate | Passed |
| Plan Gate | Pending |

#### US-001 — Cadastrar empréstimo
- **FR-001**: Cadastrar empréstimo.
- **NFR-001**: Responder em menos de 300ms.
#### AC-001 — Caminho feliz
#### AC-002 — Erro de validação
#### AC-003 — Acesso negado

### 14. Tarefas

- [ ] T001 [TEST] [TDD] [US-001] Testar AC-001 em tests/Feature/LoanTest.php — Refs: US-001, FR-001, NFR-001, AC-001 — Depends: none
${CHECKLIST_BASE}
- [ ] T002 [TEST] [TDD] [US-001] Testar AC-002 em tests/Feature/LoanTest.php — Refs: US-001, FR-001, NFR-001, AC-002 — Depends: none
${CHECKLIST_BASE}
- [ ] T003 [TEST] [TDD] [US-001] Testar AC-003 em tests/Feature/LoanTest.php — Refs: US-001, FR-001, NFR-001, AC-003 — Depends: none
${CHECKLIST_BASE}
- [ ] T004 [CODE] [US-001] Implementar cadastro em app/Http/Controllers/LoanController.php — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003
  - [ ] **PREP**: Confirmar REDs.
  - [ ] **EXECUTE**: Implementar controller.
  - [ ] **VERIFY**: Rodar testes.
  - [ ] **VISUAL**: ${visualLine}
  - [ ] **EVIDENCE**: Registrar saída.
  - [ ] **IMPROVE**: Registrar aprendizado.
`;

  const okRun = node(validateTasks, [put(root, 'ok.md', makeSpec('Conferir a tela real em 360 px e 1280 px contra as capturas do mockup.')), '--allow-draft', '--json']);
  const okErrors = JSON.parse(okRun.stdout).errors;
  assert.deepEqual(okErrors, [], okErrors.join('\n'));

  // Sem capturas do mockup ou sem larguras, continua exigindo os 5 termos.
  for (const weak of ['Conferir a tela real.', 'Conferir a tela em 360 px.', 'Conferir contra o mockup.']) {
    const badRun = node(validateTasks, [put(root, 'bad.md', makeSpec(weak)), '--allow-draft', '--json']);
    const badErrors = JSON.parse(badRun.stdout).errors;
    assert.ok(badErrors.some((e) => e.includes('T004 deve conferir')), `esperava erro para "${weak}", veio: ${badErrors.join('\n')}`);
  }
});

test('P23: mensagem de tabela já aplicada cita o comentário SPEC-NNNN na migration e Tasks.md lembra o comentário', (t) => {
  const root = temporary(t);
  const cache = {
    schema: 'specsfy.database/1',
    tables: [{
      name: 'loans',
      state: 'applied',
      indexes: [],
      columns: [{ name: 'id', origins: [{ kind: 'migration', path: 'database/migrations/2026_12_28_create_loans.php', spec: null }] }],
      origins: [{ kind: 'migration', path: 'database/migrations/2026_12_28_create_loans.php', spec: null }],
    }],
  };
  put(root, '.specsfy/database.json', JSON.stringify(cache));
  put(root, 'database/migrations/2026_12_28_create_loans.php', '<?php // sem comentario da spec\n');
  const specFile = put(root, 'specs/draft/0001-emprestimos/spec.md', `| Formato | Specsfy/2.0 |
| Slug | 0001-emprestimos |
| Status | Draft |

### 9. Modelo de dados

#### Entidades

| Entidade | Identidade | Atributos e regras | Relações |
| --- | --- | --- | --- |
| Empréstimo | \`loans.id\` | item | de um usuário |

#### Banco de dados

| Tabela | Campo | Tipo | Nulo | Padrão | Chave | Ação |
| --- | --- | --- | --- | --- | --- | --- |
| loans | id | id | não | — | pk | Criar |

### 10. Interfaces e contratos
`);
  const run = node(validateSpec, [specFile, '--allow-draft', '--json']);
  const dbErrors = JSON.parse(run.stdout).errors.filter((e) => e.startsWith('Banco de dados'));
  assert.ok(dbErrors.some((e) => e.includes('SPEC-0001')), `esperava citar SPEC-0001, veio: ${dbErrors.join('\n')}`);

  const tasksTemplate = read('skills/templates/Tasks.md');
  assert.match(tasksTemplate, /MIGRATION[\s\S]*SPEC-NNNN/);
});

test('P16: capture.mjs sai com código diferente de zero sem Playwright (inclusive via symlink)', (t) => {
  const root = temporary(t);
  put(root, 'package.json', JSON.stringify({ name: 'sem-playwright' }));
  const direct = node(captureScript, ['http://127.0.0.1:1', '--project', root]);
  assert.equal(direct.status, 3, direct.stderr);
  assert.match(direct.stderr, /Playwright is not installed/);

  const link = join(root, 'capture-link.mjs');
  symlinkSync(captureScript, link);
  const viaLink = node(link, ['http://127.0.0.1:1', '--project', root]);
  assert.equal(viaLink.status, 3, viaLink.stderr);
  assert.match(viaLink.stderr, /Playwright is not installed/);
});

test('P29: o catálogo mantém as palavras que mostram uso real; quem ignora VISUAL, IMPROVE e rotas é o binário', () => {
  const byName = new Map(JSON.parse(read('specialists/catalog.json')).skills.map((s) => [s.name, s]));
  assert.ok(byName.get('specsfy-specialist-testing').triggers.find((tr) => tr.mode === 'playwright').keywords.includes('playwright'));
  assert.ok(byName.get('specsfy-specialist-vite').triggers[0].keywords.includes('vite'));
  assert.ok(byName.get('specsfy-specialist-application-security').triggers[0].keywords.includes('login'));
});

test('P19, P12/P15/P17, P16, P20/P22, P4/P5: skills e guia documentam os contratos do ensaio', () => {
  // P19
  const tasksSkill = read('skills/specsfy-05-tasks/SKILL.md');
  assert.match(tasksSkill, /DB_DATABASE=:memory:[\s\S]*sem exigir a suíte inteira verde/i);

  // P12, P15, P17
  for (const file of [
    'skills/specsfy-03-specify/references/mockup-first.md',
    'skills/specsfy-06-implement/references/mockup.md',
    'specialists/specsfy-specialist-mockup-data/SKILL.md',
    'specialists/specsfy-specialist-mockup-data/references/variants-routes.md',
  ]) {
    const content = read(file);
    assert.ok(content.includes('flash'), `${file} deve explicar flash`);
    assert.ok(content.includes('usePage().props.errors'), `${file} deve explicar usePage().props.errors`);
    assert.ok(content.includes('app.tsx') && content.includes('layout'), `${file} deve explicar layout em app.tsx`);
  }
  const updateSpec = read('skills/specsfy-update-spec/SKILL.md');
  assert.match(updateSpec, /specsfy specs change --mode impact[\s\S]*Ato II[\s\S]*Ato I/);

  // P16
  const designReview = read('skills/specsfy-design-review/SKILL.md');
  assert.match(designReview, /explicit consent|aceite da pessoa/i);

  // P20, P22
  for (const file of [
    'skills/specsfy-06-implement/references/servidor.md',
    'skills/specsfy-06-implement/references/implement.md',
  ]) {
    const content = read(file);
    assert.match(content, /npm run build[\s\S]*manifest/i, `${file} deve orientar build antes do teste HTTP`);
    assert.match(content, /pessoa de teste[\s\S]*app-cookie/i, `${file} deve orientar sessão autenticada para compare`);
  }

  // P4, P5
  for (const file of ['docs/user/theme.md', 'skills/specsfy-design-system/SKILL.md']) {
    const content = read(file);
    assert.match(content, /starter[- ]kit/i, `${file} deve avisar sobre starter kit`);
    assert.match(content, /logo/i, `${file} deve avisar sobre logo do starter kit`);
    assert.match(content, /:root[\s\S]*\.dark/i, `${file} deve explicar cascata de :root e .dark`);
  }
});

test('P21: monitor_context mantém --acknowledge-project-no-change quando só mudam arquivos fora de app', (t) => {
  const root = temporary(t);
  const monitor = join(ROOT, 'skills/specsfy-setup/scripts/monitor_context.mjs');
  const first = node(monitor, [
    '--project', root, '--check', '--json',
    '--acknowledge-project-no-change', '--acknowledge-docs-no-change',
    '--paths', 'app/Http/Controllers/LoanController.php',
  ]);
  assert.equal(first.status, 0, first.stdout + first.stderr);

  const second = node(monitor, [
    '--project', root, '--check', '--json',
    '--paths', 'app/Http/Controllers/LoanController.php', 'tests/Feature/LoanTest.php', 'specs/in-progress/0001-emprestimos/spec.md',
  ]);
  assert.equal(second.status, 0, second.stdout + second.stderr);
  assert.equal(JSON.parse(second.stdout).status, 'current');
});

