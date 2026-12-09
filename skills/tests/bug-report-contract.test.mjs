/** Contrato do padrão do bug report: template, exemplo, validador e skills. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, read, node } from '../../tests/helpers.mjs';
import { checkBug, parseBug, REPORT_SECTIONS, TRIAGE_SECTIONS } from '../specsfy-bug-report/scripts/validate_bug.mjs';

const validator = join(ROOT, 'skills/specsfy-bug-report/scripts/validate_bug.mjs');
const SECTIONS = ['Descrição', 'Passos para reproduzir', 'Esperado', 'Obtido', 'Frequência', 'Impacto', 'Ambiente', 'Evidências', 'Hipótese de causa', 'Área suspeita', 'Critério de correção', 'Anexos'];
const TOKENS = ['{{DESCRIPTION}}', '{{STEPS}}', '{{EXPECTED}}', '{{ACTUAL}}', '{{FREQUENCY}}', '{{IMPACT}}', '{{ENVIRONMENT}}', '{{EVIDENCE}}', '{{CAUSE}}', '{{AREA}}', '{{FIX_CRITERION}}', '{{ATTACHMENTS}}'];

function project(t, text, attachments = []) {
  const root = mkdtempSync(join(tmpdir(), 'specsfy-bug-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'specs/bugs/BUG-0001-agenda');
  mkdirSync(join(dir, 'attachments'), { recursive: true });
  writeFileSync(join(dir, 'bug.md'), text);
  for (const name of attachments) writeFileSync(join(dir, 'attachments', name), 'x');
  return root;
}

test('template Bug.md traz o H1 e as seções do padrão, na ordem, com um token cada', () => {
  const template = read('skills/templates/Bug.md');
  assert.match(template, /^# \{\{BUG_ID\}\} — \{\{TITLE\}\}\n/u);
  const { sections } = parseBug(template);
  assert.deepEqual([...sections.keys()], SECTIONS);
  assert.deepEqual([...sections.values()], TOKENS);
  for (const name of ['Descrição', 'Passos para reproduzir', 'Esperado', 'Obtido']) assert.ok(SECTIONS.includes(name), `compatível com o binário: ${name}`);
});

test('exemplo Bug.md segue o padrão completo, sem tokens', () => {
  const example = read('skills/examples/Bug.md');
  assert.ok(!example.includes('{{'));
  assert.deepEqual([...parseBug(example).sections.keys()], SECTIONS);
  const result = checkBug(example, { stage: 'triage', attachments: ['agenda.png', 'erro.log'] });
  assert.equal(result.status, 'passed', result.errors.join('\n'));
  assert.deepEqual(result.warnings, []);
});

test('validador cobra as seções do reporte e, na triagem, hipótese e área', () => {
  const example = read('skills/examples/Bug.md');
  const noCause = example.replace(/## Hipótese de causa\n\n[^#]+/u, '## Hipótese de causa\n\n_Não informado._\n\n');
  assert.equal(checkBug(noCause, { stage: 'report' }).status, 'passed');
  assert.ok(checkBug(noCause, { stage: 'triage' }).errors.includes('seção vazia: ## Hipótese de causa'));
  for (const name of REPORT_SECTIONS) {
    const without = example.replace(new RegExp(`## ${name}\\n\\n[^#]+`, 'u'), '');
    assert.ok(checkBug(without).errors.includes(`seção ausente: ## ${name}`), name);
  }
  assert.deepEqual(TRIAGE_SECTIONS, ['Hipótese de causa', 'Área suspeita']);
});

test('validador reprova passos sem lista numerada, frequência fora do padrão e H1 sem id', () => {
  const example = read('skills/examples/Bug.md');
  const loose = example.replace(/1\. Entrar/u, '- Entrar').replace(/\n2\. /u, '\n- ').replace(/\n3\. /u, '\n- ').replace(/\n4\. /u, '\n- ');
  assert.ok(checkBug(loose).errors.some(e => e.includes('lista numerada')));
  assert.ok(checkBug(example.replace('Sempre: todo dia', 'Frequente: todo dia')).errors.some(e => e.includes('frequência')));
  assert.ok(checkBug(example.replace('# BUG-0001 — ', '# ')).errors.some(e => e.includes('H1')));
  assert.equal(checkBug(example.replace('Sempre: todo dia', 'Às vezes: dois em cada cinco dias')).status, 'passed');
});

test('validate_bug.mjs resolve o bug por número e acusa anexo citado sem arquivo', t => {
  const root = project(t, read('skills/examples/Bug.md'), ['agenda.png']);
  const result = node(validator, ['1', '--project', root, '--json']);
  assert.equal(result.status, 1, result.stderr);
  const payload = JSON.parse(result.stdout);
  assert.equal(payload.bug, 'BUG-0001-agenda');
  assert.ok(payload.errors.includes('anexo citado sem arquivo em attachments/: erro.log'));
  writeFileSync(join(root, 'specs/bugs/BUG-0001-agenda/attachments/erro.log'), 'x');
  assert.equal(node(validator, ['BUG-0001', '--project', root, '--stage', 'triage']).status, 0);
  assert.equal(node(validator, ['9', '--project', root]).status, 2);
});

test('skills de bug report e correção trazem command e tool lado a lado e se referenciam', () => {
  const report = read('skills/specsfy-bug-report/SKILL.md');
  const fix = read('skills/specsfy-bug-fix/SKILL.md');
  const implement = read('skills/specsfy-06-implement/SKILL.md');
  for (const pair of [['bugs new', 'bugs_new'], ['bugs attach', 'bugs_attach'], ['bugs list', 'bugs_list'], ['bugs update', 'bugs_update'], ['bugs assign', 'bugs_assign'], ['bugs close', 'bugs_close'], ['bugs lint', 'bugs_lint']]) {
    assert.ok(report.includes(pair[0]) && report.includes(pair[1]), pair.join(' / '));
  }
  for (const term of ['triaged', 'duplicate', 'wontfix', '--stage triage', 'specsfy-03-specify', 'Nunca proponha spec em `completed/`', 'references/padrao.md']) assert.ok(report.includes(term), term);
  for (const term of ['tasks status <spec> RNNN done', '--dismiss', 'bugs comment', 'specsfy-update-spec', 'RED', 'Critério de correção'.toLowerCase()]) assert.ok(fix.toLowerCase().includes(term.toLowerCase()), term);
  assert.ok(fix.includes('specsfy-06-implement'));
  assert.ok(implement.includes('`specsfy-bug-fix`'));
  assert.ok(!implement.includes('logs e prints guiam o RED'), 'o texto da correção vive só na bug-fix');
  const padrao = read('skills/specsfy-bug-report/references/padrao.md');
  for (const term of ['`critical`', '`high`', '`medium`', '`low`', '`Sempre`', '`Às vezes`', '`Uma vez`']) assert.ok(padrao.includes(term), term);
});

test('skills de bug ficam no inventário, no catálogo do verify_repo e no contrato central', () => {
  const inventory = JSON.parse(read('skills/inventory.json'));
  assert.equal(inventory.skills['specsfy-bug-report'], 'base');
  assert.equal(inventory.skills['specsfy-bug-fix'], 'base');
  const verify = read('skills/specsfy-04-validate/scripts/verify_repo.mjs');
  assert.ok(verify.includes('"specsfy-bug-report", "specsfy-bug-fix"'));
  const spec = read('skills/Spec.md');
  for (const term of ['template `Bug.md`', '`specsfy-bug-report`', '`specsfy-bug-fix`', '`bugs_lint`', '.specsfy/examples/Bug.md']) assert.ok(spec.includes(term), term);
});

test('a linha Tags: fica logo abaixo do H1 no template e no exemplo e o validador confere o formato', () => {
  const template = read('skills/templates/Bug.md');
  assert.match(template, /^# \{\{BUG_ID\}\} — \{\{TITLE\}\}\n\nTags: \{\{TAGS\}\}\n\n## Descrição/u);
  const example = read('skills/examples/Bug.md');
  assert.deepEqual(parseBug(example).tags, [{ value: 'agenda, recepção', beforeTitle: false }]);
  assert.equal(checkBug(example).status, 'passed');
  assert.equal(checkBug(example.replace('Tags: agenda, recepção\n\n', '')).status, 'passed', 'bug sem tags não tem a linha');
  assert.ok(checkBug(example.replace('Tags: agenda, recepção', 'Tags:')).errors.some(e => e.includes('está vazia')));
  assert.ok(checkBug(example.replace('Tags: agenda, recepção', 'Tags: agenda, , recepção')).errors.some(e => e.includes('tag vazia')));
  assert.ok(checkBug(example.replace('Tags: agenda, recepção', 'Tags: agenda, Agenda')).errors.some(e => e.includes('tag repetida')));
  assert.ok(checkBug(example.replace('Tags: agenda, recepção', 'Tags: agenda\nTags: fuso')).errors.some(e => e.includes('mais de uma vez')));
  assert.ok(checkBug(`Tags: agenda\n\n${example.replace('Tags: agenda, recepção\n\n', '')}`).errors.some(e => e.includes('logo abaixo do H1')));
  assert.equal(checkBug(example.replace('## Descrição\n\n', '## Descrição\n\nTags: texto da descrição, não é a linha\n\n')).status, 'passed', 'Tags: dentro de uma seção é texto');
});

test('skills de bug falam em tags, não em rótulos', () => {
  for (const file of ['skills/specsfy-bug-report/SKILL.md', 'skills/specsfy-bug-report/references/triagem.md', 'skills/specsfy-bug-report/references/padrao.md', 'skills/specsfy-bug-fix/SKILL.md']) {
    const text = read(file);
    assert.ok(!/rótulo|--label\b/iu.test(text), `${file} ainda fala em rótulos`);
  }
  const report = read('skills/specsfy-bug-report/SKILL.md');
  for (const term of ['--tags', 'Tags:', 'bugs list', '--tag']) assert.ok(report.includes(term), term);
});
