/** Cobre os ajustes do ensaio v2 no framework (spec 0048, FR-005 e FR-008). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read, temporary, put, node } from '../../tests/helpers.mjs';

const verifyEvidence = join(ROOT, 'skills/specsfy-06-implement/scripts/verify_evidence.mjs');
const verifyAcceptance = join(ROOT, 'skills/specsfy-06-implement/scripts/verify_acceptance.mjs');
const renderDelivery = join(ROOT, 'skills/specsfy-06-implement/scripts/render_delivery.mjs');
const buildDocs = join(ROOT, 'skills/specsfy-documentator/scripts/build_documentation.mjs');
const updateStack = join(ROOT, 'skills/specsfy-setup/scripts/update_stack.mjs');
const validateTasks = join(ROOT, 'skills/specsfy-05-tasks/scripts/validate_tasks.mjs');

const CHECKLIST_OPEN = [
  '  - [ ] **PREP**: Confirmar baseline.',
  '  - [ ] **EXECUTE**: Produzir artefato.',
  '  - [ ] **VERIFY**: Executar validação.',
  '  - [ ] **VISUAL**: Não aplicável porque não há interface.',
  '  - [ ] **EVIDENCE**: Registrar resultado.',
  '  - [ ] **IMPROVE**: Revisar processo.',
].join('\n');

const CHECKLIST_DONE = CHECKLIST_OPEN.replaceAll('[ ]', '[x]');

test('verify_evidence informa modo declared sem execução e contagem de comandos', t => {
  const root = temporary(t);
  put(root, 'src/app.js', 'export const app = 1;\n');
  const spec = put(root, 'specs/in-progress/0001-demo/spec.md', [
    '| Campo | Valor |',
    '| --- | --- |',
    '| Formato | Specsfy/2.0 |',
    '| Status | Implementing |',
    '| Definition Gate | Passed |',
    '| Plan Gate | Passed |',
    '| Evidence Contract | 1 |',
    '',
    '#### US-001 — Lista',
    '#### AC-001 — Lista básica',
    '- **FR-001**: Listar itens.',
    '',
    '### 14. Tarefas',
    '- [x] T001 [CODE] [US-001] Implementar em src/app.js — Refs: US-001, FR-001, AC-001 — Depends: none',
    CHECKLIST_DONE,
    '<!-- specsfy:evidence {"task":"T001","refs":["FR-001","AC-001"],"files":["src/app.js"],"commands":[{"run":"npm test","exit":0},{"run":"npm run lint","exit":0}]} -->',
  ].join('\n'));

  const jsonRun = node(verifyEvidence, [spec, root, '--json']);
  assert.equal(jsonRun.status, 0, jsonRun.stdout + jsonRun.stderr);
  const payload = JSON.parse(jsonRun.stdout);
  assert.equal(payload.commands_mode, 'declared');
  assert.equal(payload.commands_declared, 2);

  const textRun = node(verifyEvidence, [spec, root]);
  assert.equal(textRun.status, 0, textRun.stdout + textRun.stderr);
  assert.match(textRun.stdout, /sem execu[çc][ãa]o/i);
  assert.match(textRun.stdout, /\b2\b/);
});

test('verify_acceptance aceita Passed, Passou e Aprovado e lista as três palavras na dica', t => {
  const makeSpec = (cells) => [
    '#### AC-001 — Um',
    '#### AC-002 — Dois',
    '#### AC-003 — Três',
    '',
    '### 12. Plano de testes e rastreabilidade',
    '| Requisito | Cenário BDD | Nível | Arquivo/comando esperado | Evidência |',
    '| --- | --- | --- | --- | --- |',
    ...cells.map((cell, index) => `| FR-001 | AC-00${index + 1} | Integração | node --test | ${cell} |`),
    '',
    '### 13. Critérios de pronto',
  ].join('\n');

  for (const cells of [
    ['passed — node --test', 'Passou — node --test', 'Aprovado — node --test'],
    ['PASSOU com node --test', 'aprovado em node --test', 'Passed: node --test'],
  ]) {
    const root = temporary(t);
    const spec = put(root, 'spec.md', makeSpec(cells));
    const run = node(verifyAcceptance, [spec, root, '--json']);
    assert.equal(run.status, 0, run.stdout + run.stderr);
    assert.deepEqual(JSON.parse(run.stdout).missing, []);
  }

  for (const bad of ['', 'Pending']) {
    const root = temporary(t);
    const spec = put(root, 'spec.md', makeSpec([bad, 'Passed — ok', 'Passed — ok']));
    const run = node(verifyAcceptance, [spec, root, '--json']);
    assert.equal(run.status, 1, run.stdout + run.stderr);
    const payload = JSON.parse(run.stdout);
    assert.deepEqual(payload.missing, ['AC-001']);
    const hint = payload.hints.join('\n');
    for (const word of ['Passed', 'Passou', 'Aprovado']) {
      assert.ok(hint.includes(word), `dica sem ${word}: ${hint}`);
    }
  }
});

test('render_delivery separa ID e tag com espaço na linha da tarefa', t => {
  const root = temporary(t);
  const spec = put(root, 'spec.md', [
    '| Campo | Valor |',
    '| --- | --- |',
    '| Status | Implementing |',
    '| Definition Gate | Passed |',
    '| Plan Gate | Passed |',
    '| Delivery Gate | Pending |',
    '',
    '### 14. Tarefas',
    '- [x] T001 [TEST] [TDD] [US-001] Teste em tests/a.test.mjs — Refs: US-001, FR-001, AC-001 — Depends: none',
    CHECKLIST_DONE,
  ].join('\n'));
  const run = node(renderDelivery, [spec, '--preview']);
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.ok(run.stdout.includes('T001 [TEST]'), run.stdout);
  assert.ok(!run.stdout.includes('T001[TEST]'), run.stdout);
});

test('build_documentation lista arquivos gravados, relata quando nada mudou e confirma --check', t => {
  const root = temporary(t);
  put(root, 'package.json', JSON.stringify({ name: 'demo', version: '1.0.0', scripts: { test: 'node --test' } }, null, 2));

  const first = node(buildDocs, ['--project', root]);
  assert.equal(first.status, 0, first.stdout + first.stderr);
  assert.match(first.stdout, /docs\/[\w.-]+\.md/);

  const second = node(buildDocs, ['--project', root]);
  assert.equal(second.status, 0, second.stdout + second.stderr);
  assert.match(second.stdout, /nada mudou|nenhuma mudança|nothing changed/i);

  const check = node(buildDocs, ['--project', root, '--check']);
  assert.equal(check.status, 0, check.stdout + check.stderr);
  assert.notEqual(check.stdout.trim(), '');
});

test('update_stack registra o runner de teste de package.json e scripts.test no bloco gerenciado', t => {
  const root = temporary(t);
  put(root, 'package.json', JSON.stringify({ name: 'demo', version: '1.0.0', scripts: { test: 'node --test' } }, null, 2));
  const run = node(updateStack, ['--project', root]);
  assert.equal(run.status, 0, run.stdout + run.stderr);
  const stack = readFileSync(join(root, '.specsfy/STACK.md'), 'utf8');
  assert.ok(stack.includes('node --test'), stack);
  assert.match(stack, /scripts\.test/);
});

test('validate_tasks aceita uma tarefa TDD por requisito com um marcador SPECSFY por AC e recusa marcador compartilhado', t => {
  const specText = [
    '| Campo | Valor |',
    '| --- | --- |',
    '| Formato | Specsfy/2.0 |',
    '| Status | Defined |',
    '| Definition Gate | Passed |',
    '| Plan Gate | Pending |',
    '',
    '#### US-001 — Lista',
    '#### AC-001 — Lista cheia',
    '#### AC-002 — Lista vazia',
    '#### AC-003 — Erro de leitura',
    '- **FR-001**: Listar itens.',
    '- **NFR-001**: Responder rápido. **Verificação**: node --test.',
    '',
    '### 14. Tarefas',
    '- [ ] T001 [TEST] [TDD] [US-001] Derivar os AC-001, AC-002 e AC-003 em tests/lista.test.mjs — Refs: AC-001, AC-002, AC-003, US-001, FR-001, NFR-001 — Depends: none',
    CHECKLIST_OPEN,
    '',
    '- [ ] T002 [CODE] [US-001] Implementar a listagem em src/lista.mjs — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: T001',
    CHECKLIST_OPEN,
  ].join('\n');

  const okRoot = temporary(t);
  const okSpec = put(okRoot, 'specs/defined/0001-demo/spec.md', specText);
  put(okRoot, 'tests/lista.test.mjs', ['// SPECSFY: AC-001', '// SPECSFY: AC-002', '// SPECSFY: AC-003', ''].join('\n'));
  const okRun = node(validateTasks, [okSpec, '--allow-draft', '--project', okRoot, '--json']);
  assert.equal(okRun.status, 0, okRun.stdout + okRun.stderr);
  assert.deepEqual(JSON.parse(okRun.stdout).errors, []);

  const sharedRoot = temporary(t);
  const sharedSpec = put(sharedRoot, 'specs/defined/0001-demo/spec.md', specText);
  put(sharedRoot, 'tests/lista.test.mjs', '// SPECSFY: AC-001 AC-002 AC-003\n');
  const sharedRun = node(validateTasks, [sharedSpec, '--allow-draft', '--project', sharedRoot, '--json']);
  assert.equal(sharedRun.status, 1, sharedRun.stdout + sharedRun.stderr);
  const sharedErrors = JSON.parse(sharedRun.stdout).errors;
  assert.ok(sharedErrors.includes('AC-002 não possui tarefa TDD informada pelo BDD da spec.'), sharedErrors.join('\n'));
});

test('Spec.md explica seção 19 criada pelo binário e skills 04 e 05 não repetem comando equivalente', () => {
  const contract = read('skills/Spec.md');
  assert.match(contract, /pelo binário no primeiro comentário/i);

  const skill05 = read('skills/specsfy-05-tasks/SKILL.md');
  assert.match(skill05, /may group ACs of the same requirement \(`US`\/`FR`\/`NFR`\)/);
  assert.match(skill05, /Headless slices may group/);

  const selfEquivalent = /`([^`]+)`,?\s+equivalente a\s+`\1`/u;
  for (const path of ['skills/specsfy-04-validate/SKILL.md', 'skills/specsfy-05-tasks/SKILL.md']) {
    assert.equal(read(path).match(selfEquivalent), null, `frase auto-equivalente em ${path}`);
  }
});
