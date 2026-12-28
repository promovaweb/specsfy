/** Contrato do design system do Specsfy: template, exemplo, validador e skills. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read, node, temporary, put } from '../../tests/helpers.mjs';
import { checkDesignSystem, parseDesignSystem, REQUIRED_SECTIONS, THEME_FIELDS } from '../specsfy-setup/scripts/check_design_system.mjs';

const validator = join(ROOT, 'skills/specsfy-setup/scripts/check_design_system.mjs');
const template = read('skills/templates/DESIGNSYSTEM.MD');
const example = read('skills/examples/DESIGNSYSTEM.MD');
const includes = (text, terms) => { for (const term of terms) assert.ok(text.includes(term), term); };

test('template traz as seções obrigatórias, o sumário e o bloco de tema por preencher', () => {
  const { sections } = parseDesignSystem(template);
  for (const name of REQUIRED_SECTIONS) assert.ok(sections.has(name), name);
  includes(template, ['## Sumário', 'Designfy', 'https://github.com/promovaweb/designfy', 'Base do Specsfy', 'Designfy de referência']);
  const result = checkDesignSystem(template);
  assert.equal(result.status, 'FAIL');
  assert.deepEqual(result.errors, THEME_FIELDS.map((field) => `tema: campo sem valor: ${field}`));
});

test('template cita as skills e o catálogo do Designfy em vez de copiá-los', () => {
  includes(template, ['## Conhecimento no Designfy', 'npx skills add promovaweb/designfy']);
  for (const skill of ['designfy-design-system', 'designfy-components', 'designfy-webapps', 'designfy-websites', 'designfy-motion', 'designfy-responsive', 'designfy-content', 'designfy-accessibility', 'designfy-review', 'designfy-viewspec']) includes(template, [`\`${skill}\``]);
  for (const pair of [['designfy catalog search', 'catalog_search'], ['designfy catalog show', 'catalog_show'], ['designfy components list', 'components_list'], ['designfy palette generate', 'palette_generate'], ['designfy theme check', 'theme_check']]) includes(template, pair);
  const adopted = parseDesignSystem(template).sections.get('Componentes e exemplos adotados').join('\n');
  for (const id of ['page-header', 'data-table', 'description-list', 'form-layout', 'confirm-dialog', 'empty-state', 'stat-card']) includes(adopted, [`\`${id}\``]);
  for (const copied of ['## Fundamentos', '## Componentes base', '## Padrões de tela de aplicação', '## Responsivo', '## Acessibilidade', '### Lista com filtro']) assert.ok(!template.includes(copied), `conteúdo copiado do Designfy: ${copied}`);
  assert.ok(!/—/u.test(template.replace(/^#+ .*$/gmu, '')), 'sem travessão como pontuação');
});

test('exemplos citados no template e no exemplo existem no registro do Designfy', (t) => {
  const designfy = join(ROOT, '..', 'designfy', 'registry');
  if (!existsSync(designfy)) { t.skip('Designfy fora do workspace'); return; }
  for (const text of [template, example]) {
    for (const [, path] of text.matchAll(/`(registry\/(?:react|astro)\/[a-z-]+)`/gu)) assert.ok(existsSync(join(designfy, '..', path)), path);
  }
});

test('template preserva os blocos lidos por skills e validadores', () => {
  includes(template, ['## Política de direção', '## Revisão visual obrigatória', '## Exceções da entrega', '## Cenários canônicos', '## Dashboard canônico', 'TableRowAction', 'data-row-link', 'grid-cols-2']);
});

test('exemplo da Clínica Bem Viver passa no validador e só difere no que o projeto preenche', () => {
  const result = checkDesignSystem(example, { template });
  assert.equal(result.status, 'PASS', result.errors.join('\n'));
  assert.equal(result.reconcile, false);
  assert.deepEqual(result.warnings, []);
  assert.equal(result.theme.Marca, 'Clínica Bem Viver');
  includes(result.theme['Cor base'], ['oklch(0.52 0.11 185)']);
  assert.deepEqual([...parseDesignSystem(template).sections.keys()].filter((name) => !parseDesignSystem(example).sections.has(name)), []);
});

test('validador acusa reconciliação para um design system da base anterior', (t) => {
  const root = temporary(t);
  put(root, '.specsfy/templates/DESIGNSYSTEM.MD', template);
  put(root, 'DESIGNSYSTEM.MD', '# Design system do produto\n\n## Classificação\n\n| Campo | Valor |\n| --- | --- |\n| Versão | 1.0.0 |\n\n## Política de direção\n\nTexto.\n');
  const run = node(validator, ['--project', root, '--json']);
  assert.equal(run.status, 1, run.stderr);
  const result = JSON.parse(run.stdout);
  assert.equal(result.reconcile, true);
  assert.ok(result.errors.includes('seção ausente: Tema do projeto'));
  assert.ok(result.missingFromTemplate.includes('Componentes e exemplos adotados'));
});

test('validador passa no exemplo instalado e recusa uso inválido', (t) => {
  const root = temporary(t);
  put(root, '.specsfy/templates/DESIGNSYSTEM.MD', template);
  put(root, 'DESIGNSYSTEM.MD', example);
  const run = node(validator, ['--project', root]);
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /^PASS /u);
  assert.equal(node(validator, ['--project']).status, 2);
  assert.equal(node(validator, ['--project', join(root, 'ausente')]).status, 1);
});

test('skills, contrato e guia citam o design system e o validador', () => {
  includes(read('skills/specsfy-setup/SKILL.md'), ['check_design_system.mjs', 'Tema do projeto', 'npx skills add promovaweb/designfy']);
  includes(read('skills/specsfy-setup/references/setup.md'), ['## Tema do design system', 'check_design_system.mjs', 'RECONCILE', 'linguagem cotidiana', 'Exceções da entrega', 'designfy doctor', 'npx skills add promovaweb/designfy']);
  includes(read('skills/specsfy-00-mvp/SKILL.md'), ['**shadcn/ui**', '**ReUI**', '**Kokonut', 'licença permissiva e origem registrada', 'adaptados ao\n   tema do projeto']);
  // No 2.0 a família `specsfy-design*` substitui o Designfy externo nas skills do ciclo.
  includes(read('skills/specsfy-03-specify/SKILL.md'), ['`specsfy-design` / `specsfy-design-viewspec`', '.specsfy/theme.json', 'look for an existing component in these systems and adapt it to the project theme', 'license and origin recorded']);
  includes(read('skills/specsfy-05-tasks/SKILL.md'), ['`specsfy-design*` skills', 'recording origin & license', 'specsfy theme show']);
  includes(read('skills/specsfy-06-implement/SKILL.md'), ['Reuse and adapt components from free React + Tailwind systems', '`specsfy theme show`', '`specsfy-design-review`']);
  includes(read('skills/specsfy-update-spec/SKILL.md'), ['Componentes e exemplos do Designfy']);
  includes(read('skills/specsfy-mockup-review/references/aprovacao.md'), ['## Revisão contra o design system', 'check_design_system.mjs', 'designfy-review']);
  includes(read('skills/templates/Spec.md'), ['#### Componentes e exemplos do Designfy', '| Tela | Item do catálogo | Exemplo no Designfy | Por que serve |']);
  includes(read('skills/Spec.md'), ['Tema do projeto', 'check_design_system.mjs', '.specsfy/examples/DESIGNSYSTEM.MD', 'https://github.com/promovaweb/designfy']);
  includes(read('docs/user/design-system.md'), ['https://github.com/promovaweb/designfy', 'Tema do projeto', 'check_design_system.mjs', 'npx skills add promovaweb/designfy']);
  includes(read('docs/develop/context/design/README.md'), ['## Relação com o Designfy', 'Atualizar quando o Designfy mudar', 'catalog_search']);
  includes(read('scripts/sync-example.mjs'), ['.specsfy/examples/DESIGNSYSTEM.MD']);
});
