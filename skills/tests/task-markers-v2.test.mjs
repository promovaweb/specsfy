/**
 * Marcadores da v2 nos scripts embutidos (spec 0036): `[~]` e `[!]` contam
 * como tarefas não concluídas, a seção `15. Comentários e revisão` guarda as
 * tarefas R num total próprio, e uma spec só com `[ ]` e `[x]` mantém a saída
 * da v1.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { ROOT, read, temporary, put, node } from '../../tests/helpers.mjs';
import { parseTasks, parseReviewTasks, parseGateTasks } from '../specsfy-05-tasks/scripts/parse_tasks.mjs';

const script = (skill, name) => join(ROOT, 'skills', skill, 'scripts', `${name}.mjs`);
const checklist = done => ['PREP', 'EXECUTE', 'VERIFY', 'VISUAL', 'EVIDENCE', 'IMPROVE']
  .map((key, index) => `  - [${index < done ? 'x' : ' '}] **${key}**: Passo ${key}.`).join('\n');

function spec({ first = 'x', second = ' ', third = ' ', review = '' } = {}) {
  const header = read('skills/templates/Spec.md');
  const top = header.slice(0, header.indexOf('## Ato I'))
    .replace('| Status | Draft |', '| Status | Implementing |')
    .replaceAll('Gate | Pending |', 'Gate | Passed |')
    .replace('| Delivery Gate | Passed |', '| Delivery Gate | Pending |');
  return [
    top,
    '### 14. Tarefas', '',
    `- [${first}] T001 [TEST] [TDD] Teste em tests/Feature/ATest.php — Refs: AC-001 — Depends: none`, checklist(first === 'x' ? 6 : 2),
    `- [${second}] T002 [CODE] Código em app/A.php — Refs: AC-001 — Depends: T001`, checklist(second === 'x' ? 6 : second === ' ' ? 0 : 3),
    `- [${third}] T003 [DOC] Documento em docs/a.md — Refs: AC-001 — Depends: T002`, checklist(third === 'x' ? 6 : 0),
    '', '### 15. Ordem de execução', '', 'T001, T002, T003.', '',
    review,
  ].join('\n');
}

const reviewSection = [
  '### 15. Comentários e revisão', '',
  '- [ ] R001 [comentário c-20261206-150200-p9] Prazo de 48 horas',
  '- [~] R002 [sugestão f-20261206-131500-k3] Cartões colados na borda — rota /customers, phone 390x844',
  '- [x] R003 [comentário c-20261206-151000-a1] Texto do botão',
  '- [x] R004 [sugestão f-20261206-132000-b2] Cor do cabeçalho (descartado: repetida de R002)',
  '',
].join('\n');

test('parseTasks trata [~] e [!] como tarefas abertas', () => {
  const { tasks } = parseTasks(spec({ second: '~', third: '!' }));
  assert.deepEqual(tasks.map(task => [task.id, task.complete, task.status]), [
    ['T001', true, 'done'], ['T002', false, 'in_progress'], ['T003', false, 'error'],
  ]);
  const gate = parseGateTasks(spec({ second: '~', third: '!' }));
  assert.deepEqual(gate.map(task => task.complete), [true, false, false]);
});

test('parseReviewTasks lê a seção 15. Comentários e revisão', () => {
  const reviews = parseReviewTasks(spec({ review: reviewSection }));
  assert.deepEqual(reviews.map(item => [item.id, item.status, item.ref?.type, item.dismissed]), [
    ['R001', 'open', 'comment', null],
    ['R002', 'in_progress', 'suggestion', null],
    ['R003', 'done', 'comment', null],
    ['R004', 'done', 'suggestion', 'repetida de R002'],
  ]);
  assert.deepEqual(parseReviewTasks(spec()), []);
  const { others } = parseTasks(spec({ review: reviewSection }));
  assert.equal(others.length, 0, 'tarefas R não entram em outros checkboxes');
});

test('next_task retoma a tarefa [~] e mantém a saída da v1 sem marcadores novos', t => {
  const root = temporary(t);
  const v1 = node(script('specsfy-06-implement', 'next_task'), [put(root, 'v1/spec.md', spec()), '--json']);
  assert.equal(v1.status, 0, v1.stderr);
  const plain = JSON.parse(v1.stdout);
  assert.equal(plain.ready[0].id, 'T002');
  assert.deepEqual(Object.keys(plain).sort(), ['blocked', 'complete_count', 'ready', 'state', 'total_count']);
  assert.ok(!('status' in plain.ready[0]));

  const v2 = node(script('specsfy-06-implement', 'next_task'), [put(root, 'v2/spec.md', spec({ second: '~', review: reviewSection })), '--json']);
  assert.equal(v2.status, 0, v2.stderr);
  const payload = JSON.parse(v2.stdout);
  assert.equal(payload.ready[0].id, 'T002');
  assert.equal(payload.ready[0].status, 'in_progress');
  assert.equal(payload.complete_count, 1);
  assert.deepEqual(payload.review, { open: 1, in_progress: 1, done: 2, error: 0, total: 4 });
});

test('progress conta as tarefas R num total próprio só quando a seção existe', t => {
  const root = temporary(t);
  put(root, 'specs/in-progress/0001-a/spec.md', spec({ second: '!', review: reviewSection }));
  put(root, 'specs/in-progress/0002-b/spec.md', spec());
  const result = node(script('specsfy-05-tasks', 'progress'), [root, '--json']);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  const [a, b] = report.specs;
  assert.deepEqual(a.tasks, { complete: 1, total: 3, percent: 33.3 });
  assert.deepEqual(a.review, { complete: 2, total: 4, percent: 50 });
  assert.deepEqual(a.task_status, { open: 1, in_progress: 0, done: 1, error: 1 });
  assert.ok(!('review' in b) && !('task_status' in b), 'spec da v1 mantém o formato');
  assert.deepEqual(report.summary.review, { complete: 2, total: 4, percent: 50 });
  assert.equal(a.other_checkboxes.total, b.other_checkboxes.total);
});

test('validate_interface_tasks conta tarefas [~] e [!] na fase de interface', () => {
  const source = read('skills/specsfy-05-tasks/scripts/validate_interface_tasks.mjs');
  assert.ok(source.includes('[ xX~!]'));
});

test('scripts de entrega reconhecem os quatro marcadores', () => {
  for (const [skill, name] of [['specsfy-06-implement', 'verify_evidence'], ['specsfy-06-implement', 'render_delivery'], ['specsfy-06-implement', 'check_traceability'], ['specsfy-06-implement', 'next_task']]) {
    assert.ok(read(`skills/${skill}/scripts/${name}.mjs`).includes('[ xX~!]'), name);
  }
});

test('render_delivery acusa tarefa de revisão aberta fora do preview', t => {
  const root = temporary(t);
  const allDone = spec({ second: 'x', third: 'x', review: reviewSection })
    .replace('| Status | Implementing |', '| Status | Reviewing |')
    .replace('| Delivery Gate | Pending |', '| Delivery Gate | Passed |');
  const path = put(root, 'spec.md', allDone);
  const result = node(script('specsfy-06-implement', 'render_delivery'), [path, '--format', 'json']);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr + result.stdout, /R001/);
  const preview = node(script('specsfy-06-implement', 'render_delivery'), [path, '--format', 'json', '--preview']);
  assert.equal(preview.status, 0, preview.stderr);
});

test('verify_evidence --delivery acusa tarefa de revisão aberta', t => {
  const root = temporary(t);
  const text = '| Evidence Contract | 1 |\n' + spec({ second: 'x', third: 'x', review: reviewSection });
  const path = put(root, 'specs/review/0001-a/spec.md', text);
  const result = node(script('specsfy-06-implement', 'verify_evidence'), [path, root, '--delivery', '--json']);
  const payload = JSON.parse(result.stdout);
  assert.ok(payload.errors.some(error => error.includes('tarefas de revisão abertas (Comentários e revisão ou Rodada de bugs): R001, R002')), payload.errors.join('\n'));
  const clean = put(root, 'specs/review/0002-b/spec.md', '| Evidence Contract | 1 |\n' + spec({ second: 'x', third: 'x' }));
  const plain = JSON.parse(node(script('specsfy-06-implement', 'verify_evidence'), [clean, root, '--delivery', '--json']).stdout);
  assert.ok(!plain.errors.some(error => error.includes('revisão')));
});

/** Seção escrita pelo `specsfy bugs assign` (spec 0062 do binário), depois de `Comentários e revisão`. */
const bugRound = (mark = ' ') => [
  '### 16. Rodada de bugs', '',
  `- [${mark}] R005 [bug BUG-0003] Botão salvar não responde — severidade alta`,
  '- [x] R006 [bug BUG-0004] Data em UTC (descartado: comportamento esperado)',
  '',
].join('\n');

test('parseReviewTasks lê a Rodada de bugs com a numeração de Comentários e revisão', () => {
  const reviews = parseReviewTasks(spec({ review: reviewSection + '\n' + bugRound('~') }));
  assert.deepEqual(reviews.slice(4).map(item => [item.id, item.status, item.ref?.type, item.ref?.id, item.dismissed]), [
    ['R005', 'in_progress', 'bug', 'BUG-0003', null],
    ['R006', 'done', 'bug', 'BUG-0004', 'comportamento esperado'],
  ]);
  const only = parseReviewTasks(spec({ review: bugRound() }));
  assert.deepEqual(only.map(item => item.id), ['R005', 'R006']);
  const { others } = parseTasks(spec({ review: bugRound() }));
  assert.equal(others.length, 0, 'tarefas da rodada não entram em outros checkboxes');
});

test('tarefa R aberta da Rodada de bugs reprova o Delivery Gate', t => {
  const root = temporary(t);
  const open = put(root, 'specs/review/0001-a/spec.md', '| Evidence Contract | 1 |\n' + spec({ second: 'x', third: 'x', review: bugRound() }));
  const payload = JSON.parse(node(script('specsfy-06-implement', 'verify_evidence'), [open, root, '--delivery', '--json']).stdout);
  assert.ok(payload.errors.some(error => error.endsWith('Rodada de bugs): R005')), payload.errors.join('\n'));
  const closed = put(root, 'specs/review/0002-b/spec.md', '| Evidence Contract | 1 |\n' + spec({ second: 'x', third: 'x', review: bugRound('x') }));
  const clean = JSON.parse(node(script('specsfy-06-implement', 'verify_evidence'), [closed, root, '--delivery', '--json']).stdout);
  assert.ok(!clean.errors.some(error => error.includes('revisão')), clean.errors.join('\n'));

  const reviewing = spec({ second: 'x', third: 'x', review: bugRound() })
    .replace('| Status | Implementing |', '| Status | Reviewing |')
    .replace('| Delivery Gate | Pending |', '| Delivery Gate | Passed |');
  const rendered = node(script('specsfy-06-implement', 'render_delivery'), [put(root, 'r/spec.md', reviewing), '--format', 'json']);
  assert.notEqual(rendered.status, 0);
  assert.match(rendered.stderr + rendered.stdout, /R005/);
});
