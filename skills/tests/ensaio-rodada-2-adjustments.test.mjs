/** Cobre os ajustes da segunda rodada do ensaio v2 no framework (Lote J). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { ROOT, read, temporary, put, node } from '../../tests/helpers.mjs';
import { projectLocalTime } from '../specsfy-setup/scripts/local_time.mjs';

const captureInbox = join(ROOT, 'skills/specsfy-01-inbox/scripts/capturar_inbox.mjs');
const startBacklog = join(ROOT, 'skills/specsfy-02-backlog/scripts/iniciar_backlog.mjs');
const startSpec = join(ROOT, 'skills/specsfy-03-specify/scripts/iniciar_spec.mjs');
const checkTrace = join(ROOT, 'skills/specsfy-06-implement/scripts/check_traceability.mjs');
const validateTasks = join(ROOT, 'skills/specsfy-05-tasks/scripts/validate_tasks.mjs');
const verifyEvidence = join(ROOT, 'skills/specsfy-06-implement/scripts/verify_evidence.mjs');
const buildDocs = join(ROOT, 'skills/specsfy-documentator/scripts/build_documentation.mjs');

const CHECKLIST_OPEN = [
  '  - [ ] **PREP**: Confirmar baseline.',
  '  - [ ] **EXECUTE**: Produzir artefato.',
  '  - [ ] **VERIFY**: Executar validação.',
  '  - [ ] **VISUAL**: Não aplicável porque não há interface.',
  '  - [ ] **EVIDENCE**: Registrar resultado.',
  '  - [ ] **IMPROVE**: Revisar processo.',
].join('\n');

const CHECKLIST_DONE = CHECKLIST_OPEN.replaceAll('[ ]', '[x]');

test('item 1: scripts de criação respeitam time.timezone de .specsfy/settings.json e mantêm Capturada em em UTC', async (t) => {
  const fixedUtc = new Date('2026-12-08T01:40:49Z');

  const spRoot = temporary(t);
  put(spRoot, '.specsfy/settings.json', JSON.stringify({ time: { timezone: 'America/Sao_Paulo' } }));
  const sp = await projectLocalTime(spRoot, fixedUtc);
  assert.equal(sp.date, '2026-12-07');
  assert.equal(sp.stamp, '2026-12-07-224049');
  assert.equal(sp.isoUtc, '2026-12-08T01:40:49Z');

  const jpRoot = temporary(t);
  put(jpRoot, '.specsfy/settings.json', JSON.stringify({ time: { timezone: 'Asia/Tokyo' } }));
  const jp = await projectLocalTime(jpRoot, fixedUtc);
  assert.equal(jp.date, '2026-12-08');
  assert.equal(jp.stamp, '2026-12-08-104049');
  assert.equal(jp.isoUtc, '2026-12-08T01:40:49Z');

  const fallbackRoot = temporary(t);
  put(fallbackRoot, '.specsfy/settings.json', JSON.stringify({ time: { timezone: 'Fuso/Invalido' } }));
  const fallback = await projectLocalTime(fallbackRoot, fixedUtc);
  assert.match(fallback.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(fallback.isoUtc, '2026-12-08T01:40:49Z');

  // Pacific/Kiritimati (UTC+14) e Pacific/Niue (UTC-11) estão 25h distantes: sempre em datas diferentes.
  const eastRoot = temporary(t);
  const westRoot = temporary(t);
  put(eastRoot, '.specsfy/settings.json', JSON.stringify({ time: { timezone: 'Pacific/Kiritimati' } }));
  put(westRoot, '.specsfy/settings.json', JSON.stringify({ time: { timezone: 'Pacific/Niue' } }));

  const eastExpected = (await projectLocalTime(eastRoot)).date;
  const westExpected = (await projectLocalTime(westRoot)).date;
  assert.notEqual(eastExpected, westExpected);

  for (const [root, expectedDate] of [[eastRoot, eastExpected], [westRoot, westExpected]]) {
    const inboxRun = node(captureInbox, ['--root', root, '--title', 'Conversor CLI', '--input', 'Criar CLI de temperaturas']);
    assert.equal(inboxRun.status, 0, inboxRun.stdout + inboxRun.stderr);
    const inboxPath = inboxRun.stdout.trim();
    assert.ok(basename(inboxPath).startsWith(`${expectedDate}-`), `${basename(inboxPath)} deveria começar com ${expectedDate}-`);
    const inboxContent = readFileSync(inboxPath, 'utf8');
    assert.match(inboxContent, /\|\s*Capturada em\s*\|\s*\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\s*\|/);

    const backlogRun = node(startBacklog, [
      '--root', root,
      '--title', 'Conversor CLI',
      '--idea', 'Criar CLI',
      '--problem', 'Conversão manual',
      '--person', 'Pessoa desenvolvedora',
      '--result', 'Conversão rápida',
      '--context', 'Terminal Node',
    ]);
    assert.equal(backlogRun.status, 0, backlogRun.stdout + backlogRun.stderr);
    const backlogContent = readFileSync(backlogRun.stdout.trim(), 'utf8');
    assert.match(backlogContent, new RegExp(`\\|\\s*Criado em\\s*\\|\\s*${expectedDate}\\s*\\|`));

    const specRun = node(startSpec, ['--root', root, '--title', 'Conversor CLI']);
    assert.equal(specRun.status, 0, specRun.stdout + specRun.stderr);
    const specContent = readFileSync(specRun.stdout.trim(), 'utf8');
    assert.match(specContent, new RegExp(`\\|\\s*Effort updated at\\s*\\|\\s*${expectedDate}\\s*\\|`));
    assert.match(specContent, new RegExp(`\\|\\s*Atualizada em\\s*\\|\\s*${expectedDate}\\s*\\|`));
  }
});

test('item 2: check_traceability deriva cobertura de FR, NFR e US a partir de **Cobre** nos ACs e reprova quando faltam casos', (t) => {
  const makeSpec = (extraFr = '') => [
    '#### US-001 — Converter temperaturas',
    '- **FR-001**: Converter entre C, F e K.',
    ...(extraFr ? [extraFr] : []),
    '- **NFR-001**: Rodar sem dependências.',
    '',
    '#### AC-001 — Celsius para Fahrenheit',
    '**Cobre**: US-001, FR-001, NFR-001',
    '',
    '#### AC-002 — Celsius para Kelvin',
    '**Cobre**: US-001, FR-001, NFR-001',
    '',
    '#### AC-003 — Erro de unidade inválida',
    '**Cobre**: US-001, FR-001, NFR-001',
    '',
    '### 14. Tarefas',
    '- [x] T001 [TEST] [TDD] [US-001] Testes em tests/cli.test.mjs — Refs: AC-001, AC-002, AC-003, US-001, FR-001, NFR-001 — Depends: none',
  ].join('\n');

  const okRoot = temporary(t);
  const okSpec = put(okRoot, 'specs/in-progress/0001-cli/spec.md', makeSpec());
  put(okRoot, 'tests/cli.test.mjs', [
    '// SPECSFY: AC-001',
    'test("c->f", () => {});',
    '// SPECSFY: AC-002 FR-001',
    'test("c->k", () => {});',
    '// SPECSFY: AC-003',
    'test("erro", () => {});',
  ].join('\n'));

  const okRun = node(checkTrace, [okSpec, okRoot, '--json']);
  assert.equal(okRun.status, 0, okRun.stdout + okRun.stderr);
  const okPayload = JSON.parse(okRun.stdout);
  assert.equal(okPayload.case_counts['FR-001'], 3);
  assert.equal(okPayload.case_counts['NFR-001'], 3);
  assert.equal(okPayload.case_counts['US-001'], 3);
  assert.deepEqual(okPayload.insufficient_cases, {});

  const failRoot = temporary(t);
  const failSpec = put(failRoot, 'specs/in-progress/0001-cli/spec.md', makeSpec('- **FR-002**: Validar faixa térmica.'));
  put(failRoot, 'tests/cli.test.mjs', [
    '// SPECSFY: AC-001',
    '// SPECSFY: AC-002',
    '// SPECSFY: AC-003',
  ].join('\n'));

  const failRun = node(checkTrace, [failSpec, failRoot, '--json']);
  assert.equal(failRun.status, 1, failRun.stdout + failRun.stderr);
  const failPayload = JSON.parse(failRun.stdout);
  assert.equal(failPayload.case_counts['FR-002'], 0);
  assert.equal(failPayload.insufficient_cases['FR-002'], 3);
});

test('item 3: validate_tasks avisa em --allow-draft quando arquivo de teste agrupado ainda não existe e reprova fora do draft', (t) => {
  const makeSpec = (planGate, t001Done = false) => [
    '| Campo | Valor |',
    '| --- | --- |',
    '| Formato | Specsfy/2.0 |',
    '| Status | Defined |',
    '| Definition Gate | Passed |',
    `| Plan Gate | ${planGate} |`,
    '',
    '#### US-001 — Conversão',
    '#### AC-001 — C para F',
    '#### AC-002 — C para K',
    '#### AC-003 — Entrada inválida',
    '- **FR-001**: Converter temperaturas.',
    '- **NFR-001**: Sem dependências.',
    '',
    '### 14. Tarefas',
    `- [${t001Done ? 'x' : ' '}] T001 [TEST] [TDD] [US-001] Derivar os ACs em tests/conversor.test.mjs — Refs: AC-001, AC-002, AC-003, US-001, FR-001, NFR-001 — Depends: none`,
    t001Done ? CHECKLIST_DONE : CHECKLIST_OPEN,
    '',
    '- [ ] T002 [CODE] [US-001] Implementar em src/conversor.mjs — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: T001',
    CHECKLIST_OPEN,
  ].join('\n');

  const draftRoot = temporary(t);
  const draftSpec = put(draftRoot, 'specs/defined/0001-cli/spec.md', makeSpec('Pending', false));
  const draftRun = node(validateTasks, [draftSpec, '--allow-draft', '--project', draftRoot, '--json']);
  assert.equal(draftRun.status, 0, draftRun.stdout + draftRun.stderr);
  const draftPayload = JSON.parse(draftRun.stdout);
  assert.deepEqual(draftPayload.errors, []);
  assert.ok(
    draftPayload.warnings.some((w) => w.includes('tests/conversor.test.mjs') && /secundários/i.test(w) && /marcadores/i.test(w)),
    JSON.stringify(draftPayload.warnings),
  );

  const strictRoot = temporary(t);
  const strictSpec = put(strictRoot, 'specs/defined/0001-cli/spec.md', makeSpec('Passed', true));
  const strictRun = node(validateTasks, [strictSpec, '--project', strictRoot, '--json']);
  assert.equal(strictRun.status, 1, strictRun.stdout + strictRun.stderr);
  const strictPayload = JSON.parse(strictRun.stdout);
  assert.ok(
    strictPayload.errors.some((e) => e.includes('tests/conversor.test.mjs') && /secundários/i.test(e) && /marcadores/i.test(e)),
    JSON.stringify(strictPayload.errors),
  );
});

test('item 4: verify_evidence aceita expect inteiro igual a exit e reprova com mensagem exit <n> diferente do esperado <m>', (t) => {
  const runCase = (commands) => {
    const root = temporary(t);
    put(root, 'src/cli.js', 'console.log("ok");\n');
    const spec = put(root, 'specs/in-progress/0001-cli/spec.md', [
      '| Campo | Valor |',
      '| --- | --- |',
      '| Formato | Specsfy/2.0 |',
      '| Status | Implementing |',
      '| Definition Gate | Passed |',
      '| Plan Gate | Passed |',
      '| Evidence Contract | 1 |',
      '',
      '#### US-001 — CLI',
      '#### AC-001 — Erro de entrada',
      '- **FR-001**: Validar entrada.',
      '',
      '### 14. Tarefas',
      '- [x] T001 [CODE] [US-001] Implementar em src/cli.js — Refs: US-001, FR-001, AC-001 — Depends: none',
      CHECKLIST_DONE,
      `<!-- specsfy:evidence ${JSON.stringify({ task: 'T001', refs: ['US-001', 'FR-001', 'AC-001'], files: ['src/cli.js'], commands })} -->`,
    ].join('\n'));
    const res = node(verifyEvidence, [spec, root, '--json']);
    return { status: res.status, payload: JSON.parse(res.stdout) };
  };

  const ok = runCase([
    { run: 'node --test', exit: 0 },
    { run: 'node src/cli.js abc C F', exit: 2, expect: 2 },
  ]);
  assert.equal(ok.status, 0, JSON.stringify(ok.payload));
  assert.deepEqual(ok.payload.errors, []);

  const wrongExpected = runCase([
    { run: 'node src/cli.js abc C F', exit: 1, expect: 2 },
  ]);
  assert.equal(wrongExpected.status, 1);
  assert.ok(
    wrongExpected.payload.errors.some((e) => e.includes('exit 1 diferente do esperado 2')),
    JSON.stringify(wrongExpected.payload.errors),
  );

  const wrongDefault = runCase([
    { run: 'node --test', exit: 1 },
  ]);
  assert.equal(wrongDefault.status, 1);
  assert.ok(
    wrongDefault.payload.errors.some((e) => e.includes('exit 1 diferente do esperado 0')),
    JSON.stringify(wrongDefault.payload.errors),
  );

  const invalidExpect = runCase([
    { run: 'node --test', exit: 0, expect: '0' },
  ]);
  assert.equal(invalidExpect.status, 1);
});

test('item 5: catálogo preserva sinais da família interface; regra de filtragem por cabeçalho pertence ao binário', () => {
  const catalog = JSON.parse(read('specialists/catalog.json'));
  const iface = catalog.skills.find((entry) => entry.name === 'specsfy-specialist-interface');
  assert.ok(iface, 'specsfy-specialist-interface presente no catálogo');
  const modes = new Set((iface.triggers ?? []).map((trigger) => trigger.mode));
  for (const mode of ['ui', 'ux', 'accessibility']) {
    assert.ok(modes.has(mode), `modo ${mode} presente no catálogo`);
  }
});

test('item 6: build_documentation não duplica # Pacotes e bibliotecas em PACKAGES.md quando o título existe fora do bloco', (t) => {
  const root = temporary(t);
  put(root, 'package.json', JSON.stringify({ name: 'demo', version: '1.0.0' }));

  const first = node(buildDocs, ['--project', root]);
  assert.equal(first.status, 0, first.stdout + first.stderr);
  const generated = readFileSync(join(root, '.specsfy/PACKAGES.md'), 'utf8');
  assert.equal((generated.match(/^# Pacotes e bibliotecas$/gm) ?? []).length, 1, generated);

  // Simula arquivo antigo com título duplicado fora e dentro do bloco.
  put(root, '.specsfy/PACKAGES.md', [
    '# Pacotes e bibliotecas',
    '',
    '<!-- specsfy:documentator:start -->',
    '# Pacotes e bibliotecas',
    '',
    '| Gerenciador | Escopo | Pacote | Versão | Finalidade | Fonte |',
    '<!-- specsfy:documentator:end -->',
    '',
    '## Nota humana',
    'Manter esta observação.',
  ].join('\n'));
  const cleaned = node(buildDocs, ['--project', root]);
  assert.equal(cleaned.status, 0, cleaned.stdout + cleaned.stderr);
  const afterClean = readFileSync(join(root, '.specsfy/PACKAGES.md'), 'utf8');
  assert.equal((afterClean.match(/^# Pacotes e bibliotecas$/gm) ?? []).length, 1, afterClean);
  assert.ok(afterClean.includes('Manter esta observação.'));
  assert.equal(node(buildDocs, ['--project', root, '--check']).status, 0);

  // Sem título fora do bloco, mantém um único título dentro do bloco gerenciado.
  const noOuterRoot = temporary(t);
  put(noOuterRoot, 'package.json', JSON.stringify({ name: 'demo', version: '1.0.0' }));
  put(noOuterRoot, '.specsfy/PACKAGES.md', '<!-- specsfy:documentator:start -->\nantigo\n<!-- specsfy:documentator:end -->\n');
  assert.equal(node(buildDocs, ['--project', noOuterRoot]).status, 0);
  const withInnerTitle = readFileSync(join(noOuterRoot, '.specsfy/PACKAGES.md'), 'utf8');
  assert.equal((withInnerTitle.match(/^# Pacotes e bibliotecas$/gm) ?? []).length, 1, withInnerTitle);
});

test('item 7: textos das skills refletem runner Node em scripts.test, núcleo com aceite, caracterização e evidência com US e expect', () => {
  for (const path of [
    'skills/Spec.md',
    'skills/templates/Spec.md',
    'skills/specsfy-04-validate/SKILL.md',
    'skills/specsfy-05-tasks/SKILL.md',
    'skills/specsfy-06-implement/references/tests.md',
  ]) {
    const content = read(path);
    assert.match(content, /scripts\.test/, `${path} deve citar scripts.test`);
    assert.doesNotMatch(content, /exige um script\s+`test:tdd`|materializada em `test:tdd`|expuser o script `test:tdd`/i, `${path} não deve exigir test:tdd`);
  }

  const setupRef = read('skills/specsfy-setup/references/setup.md');
  assert.doesNotMatch(setupRef, /em todo setup/i);
  assert.match(setupRef, /aceite da pessoa/i);

  const testsRef = read('skills/specsfy-06-implement/references/tests.md');
  assert.match(testsRef, /teste de caracteriza[çc][ãa]o/i);

  const implementRef = read('skills/specsfy-06-implement/references/implement.md');
  assert.match(implementRef, /specsfy specs gate <id> delivery "In Progress"/);
  assert.match(implementRef, /--command "<run>=<exit>!<esperado>"/);
  assert.match(implementRef, /--refs[^.\n]*\bUS\b/);
});
