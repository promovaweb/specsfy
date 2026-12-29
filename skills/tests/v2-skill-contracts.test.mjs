/**
 * Contratos de texto das skills da v2 (specs 0026, 0029, 0032, 0034, 0036,
 * 0039 e 0040): o que antes só estava escrito na skill passa a ser conferido
 * aqui, para as specs do CLI poderem fechar.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read } from '../../tests/helpers.mjs';

/** SKILL.md e todas as referências da skill, num só texto. */
const skillText = name => {
  const base = join(ROOT, 'skills', name);
  const parts = [read(`skills/${name}/SKILL.md`)];
  const references = join(base, 'references');
  if (existsSync(references)) for (const file of readdirSync(references).filter(item => item.endsWith('.md')).sort()) parts.push(read(`skills/${name}/references/${file}`));
  return parts.join('\n');
};
const includes = (name, terms) => { const text = skillText(name); for (const term of terms) assert.ok(text.includes(term), `${name}: ${term}`); };
const matches = (name, pattern, label) => assert.match(skillText(name), pattern, `${name}: ${label}`);

test('specsfy-setup pergunta a origem, roda project init e agents roles init e encaminha para specsfy-00-mvp (0026, 0032)', () => {
  includes('specsfy-setup', ['se o\n   sistema começa do zero ou já tem código', '--origin new', '--origin existing', 'specsfy project init', 'specsfy agents roles init', 'skill `specsfy-00-mvp`']);
  const skill = read('skills/specsfy-setup/SKILL.md');
  assert.ok(skill.indexOf('specsfy project init') < skill.indexOf('specsfy-00-mvp`. O passo'), 'o encaminhamento vem depois de gravar o fluxo');
});

const executors = ['specsfy-06-implement', 'specsfy-update-spec', 'specsfy-mockup-review'];
const stages = { 'specsfy-03-specify': 'specify', 'specsfy-04-validate': 'validate', 'specsfy-05-tasks': 'tasks' };
const timeRecord = /specsfy time start|tool `time_start`|entrada de tempo/;

test('toda skill que executa tarefas cita agents roles resolve, tasks status e o registro de tempo (0029, 0036)', () => {
  for (const name of executors) {
    includes(name, ['agents roles resolve', 'tasks status']);
    matches(name, timeRecord, 'registro de tempo');
  }
});

test('as skills de etapa abrem e fecham o tempo da etapa e consultam agents roles resolve (0029, 0036)', () => {
  for (const [name, stage] of Object.entries(stages)) includes(name, [`specsfy time start <spec> --stage ${stage}`, `specsfy time stop <spec> --stage ${stage}`, 'agents roles resolve']);
  includes('specsfy-00-mvp', ['specsfy time start --scope mvp', 'specsfy time stop --scope mvp']);
});

test('specsfy-05-tasks e specsfy-06-implement trazem a rotina de stories com storybook scaffold e gate storybook (0034)', () => {
  for (const name of ['specsfy-05-tasks', 'specsfy-06-implement']) includes(name, ['specsfy storybook scaffold', 'specsfy gate storybook', '.stories.tsx']);
});

test('specsfy-update-spec trata comentários com comments reply e comments set (0039)', () => {
  includes('specsfy-update-spec', ['specsfy comments list', 'specsfy comments reply <id>', 'comments_reply', 'specsfy comments set <id> --status applied', 'Nenhum comentário fecha sem resposta']);
});

test('specsfy-06-implement chama specsfy-changelog no fim da entrega (0040)', () => {
  const skill = read('skills/specsfy-06-implement/SKILL.md');
  assert.match(skill, /end of the delivery[^]*?`specsfy-changelog`/u);
  assert.ok(skill.includes('`specsfy-changelog` (`registrar` mode)'));
  assert.ok(existsSync(join(ROOT, 'skills', 'specsfy-changelog', 'SKILL.md')));
});

test('specsfy-setup leva projeto da v1 para o migrador, com o plano antes de aplicar (0043)', () => {
  includes('specsfy-setup', ['specsfy migrate v2 --check --project <raiz>', 'specsfy migrate v2 --yes --project <raiz>', 'migrate_v2', 'no\n   lugar do `specsfy project init`', 'Ele não instala skills', '`specsfy update`']);
  const reference = read('skills/specsfy-setup/references/setup.md');
  assert.ok(reference.indexOf('specsfy migrate v2 --check') < reference.indexOf('specsfy migrate v2 --yes'), 'o plano vem antes de aplicar');
  assert.ok(reference.indexOf('specsfy migrate v2 --yes') < reference.indexOf('specsfy project init --flow'), 'a migração vem antes do project init');
});

test('specsfy-setup usa specsfy agents roles show para papéis de projeto (P05)', () => {
  const setupRef = read('skills/specsfy-setup/references/setup.md');
  assert.ok(setupRef.includes('specsfy agents roles show --project <raiz>'), 'setup.md deve citar specsfy agents roles show --project <raiz>');
  assert.ok(setupRef.includes('tool `agents_show`'), 'setup.md deve manter a tool MCP agents_show');
  assert.ok(!setupRef.includes('specsfy agents show --project'), 'setup.md não deve citar specsfy agents show --project');
});

test('skills de marca usam specsfy brand manual build --pdf e caminho instalado de fonts.json (P08)', () => {
  const brandSkills = ['specsfy-brand', 'specsfy-brand-manual', 'specsfy-brand-identity', 'specsfy-brand-audit'];
  for (const name of brandSkills) {
    const text = skillText(name);
    assert.ok(!text.includes('specsfy brand manual --pdf'), `${name}: não deve usar specsfy brand manual --pdf sem subcomando build`);
    assert.ok(!text.includes('specsfy/skills/specsfy-design-system/data/fonts.json'), `${name}: não deve usar caminho de monorepo para fonts.json`);
  }
  includes('specsfy-brand', ['specsfy brand manual build --pdf', '.agents/skills/specsfy-design-system/data/fonts.json']);
  includes('specsfy-brand-manual', ['specsfy brand manual build --pdf', '.agents/skills/specsfy-design-system/data/fonts.json']);
  includes('specsfy-brand-identity', ['.agents/skills/specsfy-design-system/data/fonts.json']);
  includes('specsfy-brand-audit', ['.agents/skills/specsfy-design-system/data/fonts.json']);
  assert.ok(!read('skills/specsfy-brand-manual/agents/openai.yaml').includes('specsfy brand manual --pdf'));
  assert.ok(!read('skills/specsfy-brand-identity/agents/openai.yaml').includes('specsfy/skills/specsfy-design-system/data/fonts.json'));
});

const CANONICAL_MVP_SECTIONS = new Set([
  'executive-summary', 'company-context', 'saas-business', 'problem', 'proof-and-hypotheses',
  'audience', 'buying-roles', 'personas', 'value-and-positioning', 'brand', 'main-journey',
  'account-model', 'onboarding', 'scope', 'modules', 'permissions', 'subscription',
  'support-retention', 'manual-processes', 'out-of-mvp', 'market', 'commercial', 'economics',
  'technology', 'infrastructure', 'ai', 'website', 'marketing', 'sales', 'metrics',
  'threats-and-validation', 'execution', 'confirmed-choices', 'hypotheses-and-gaps',
  'sources', 'requirements-analysis', 'requirements-specification',
]);

test('skills specsfy-mvp-* usam apenas IDs canônicos com hífen e brand em .specsfy/mvp.json (P09)', () => {
  const mvpSkills = readdirSync(join(ROOT, 'skills')).filter(name => name.startsWith('specsfy-mvp-') || name === 'specsfy-00-mvp').sort();
  for (const name of mvpSkills) {
    const text = skillText(name);
    assert.ok(!text.includes('identity_in_words'), `${name}: não deve citar identity_in_words`);
    assert.ok(!text.includes('out_of_mvp'), `${name}: não deve citar out_of_mvp`);
    for (const [, id] of text.matchAll(/sections\.([a-z0-9_-]+)/gu)) {
      assert.ok(CANONICAL_MVP_SECTIONS.has(id), `${name}: sections.${id} não é um ID canônico de specsfy mvp set`);
    }
  }
  includes('specsfy-mvp-product', ['sections.value-and-positioning', 'sections.brand', 'sections.main-journey', 'sections.out-of-mvp']);
});
