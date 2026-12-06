/**
 * Contrato da spec 0036: os especialistas de stack Laravel (PHP, Go e Rust)
 * seguem o caminho da v2 com a referência mockup-first e o exemplo completo
 * de um recurso, e o ui-components cobre shadcn/ui, ReUI e Kokonut UI.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read } from '../../tests/helpers.mjs';

const base = join(ROOT, 'specialists');
const catalog = JSON.parse(read('specialists/catalog.json')).skills;

/** Os seis arquivos do recurso: página, componente, story, dados, controller e teste. */
const front = {
  página: 'resources/js/pages/customers/index.tsx',
  componente: 'resources/js/components/customer-card.tsx',
  story: 'resources/js/components/customer-card.stories.tsx',
  dados: 'mockup/data/customers.ts',
};

const stacks = {
  'specsfy-specialist-laravel': {
    controller: 'app/Http/Controllers/CustomerController.php',
    teste: 'tests/Feature/CustomerTest.php',
    render: "Inertia::render('customers/index'",
  },
  'specsfy-specialist-laravel-go': {
    controller: 'handlers/customers/customers.go',
    teste: 'tests/feature/customers_test.go',
    render: 'inertia.Render("customers/index"',
  },
  'specsfy-specialist-laravel-rust': {
    controller: 'src/http/handlers/customers.rs',
    teste: 'tests/customers.rs',
    render: 'inertia::render(',
  },
};

test('cada especialista de stack traz os seis arquivos do recurso em examples/', () => {
  for (const [name, config] of Object.entries(stacks)) {
    const files = { ...front, controller: config.controller, teste: config.teste };
    for (const [role, rel] of Object.entries(files)) {
      assert.ok(existsSync(join(base, name, 'examples', rel)), `${name}: ${role} ausente em examples/${rel}`);
    }
    const handler = read(`specialists/${name}/examples/${config.controller}`);
    assert.ok(handler.includes(config.render), `${name}: o servidor deve renderizar a página do mockup`);
    assert.ok(handler.includes('customers/index'), `${name}: mesma página do mockup`);
    const story = read(`specialists/${name}/examples/${front.story}`);
    for (const state of ['Default', 'Empty', 'Loading', 'Error']) {
      assert.match(story, new RegExp(`export const ${state}\\b`), `${name}: story ${state}`);
    }
    const data = read(`specialists/${name}/examples/${front.dados}`);
    for (const variant of ['default', 'empty', 'error', 'loading']) {
      assert.ok(data.includes(`'${variant}'`), `${name}: variação ${variant} nos dados`);
    }
    const routes = JSON.parse(read(`specialists/${name}/examples/mockup/routes.json`));
    assert.equal(routes.schema, 'specsfy.mockup/1');
    assert.equal(routes.routes[0].page, 'customers/index');
  }
});

test('cada especialista de stack publica a referência mockup-first com o campo v2 do catálogo', () => {
  for (const name of Object.keys(stacks)) {
    const skill = read(`specialists/${name}/SKILL.md`);
    const reference = read(`specialists/${name}/references/mockup-first.md`);
    const v2 = catalog.find(item => item.name === name).v2;
    assert.ok(v2, `${name}: campo v2 no catálogo`);
    assert.ok(skill.includes('references/mockup-first.md'), `${name}: SKILL.md deve linkar a referência`);
    for (const term of ['specsfy backend contract', 'specsfy compare', 'examples/']) {
      assert.ok(skill.includes(term), `${name}: SKILL.md deve citar ${term}`);
      assert.ok(reference.includes(term), `${name}: referência deve citar ${term}`);
    }
    for (const field of ['server', 'test', 'pages']) {
      assert.ok(reference.includes(v2[field]), `${name}: referência deve trazer v2.${field} (${v2[field]})`);
    }
    assert.match(reference, /https:\/\//, `${name}: referência deve citar fonte oficial`);
  }
  for (const name of ['specsfy-specialist-laravel-go', 'specsfy-specialist-laravel-rust']) {
    assert.match(read(`specialists/${name}/references/mockup-first.md`), /## O que difere do Laravel em PHP/, `${name}: registrar o que falta`);
  }
});

test('ui-components cobre shadcn/ui, ReUI e Kokonut UI com um único tema', () => {
  const name = 'specsfy-specialist-ui-components';
  const entry = catalog.find(item => item.name === name);
  assert.ok(entry.modes.some(mode => mode.name === 'kokonut'), 'modo kokonut no catálogo');
  const skill = read(`specialists/${name}/SKILL.md`);
  assert.ok(skill.includes('references/three-kits.md'), 'SKILL.md deve linkar three-kits.md');
  const reference = read(`specialists/${name}/references/three-kits.md`);
  for (const term of [
    '## Quando escolher cada um',
    '## Um único tema Tailwind',
    'npx shadcn@latest init',
    '"@reui": "https://reui.io/r/{style}/{name}.json"',
    '"@kokonutui": "https://kokonutui.com/r/{name}.json"',
    'npx shadcn@latest add @kokonutui/',
    'https://kokonutui.com/docs/installation',
  ]) {
    assert.ok(reference.includes(term), `three-kits.md deve cobrir ${term}`);
  }
  for (const rel of ['three-kits/highlight-card.tsx', 'three-kits/highlight-card.stories.tsx']) {
    assert.ok(existsSync(join(base, name, 'examples', rel)), `exemplo ausente em examples/${rel}`);
  }
});

test('textos novos dos especialistas de stack e do ui-components evitam travessão', () => {
  for (const name of [...Object.keys(stacks), 'specsfy-specialist-ui-components']) {
    assert.ok(!read(`specialists/${name}/SKILL.md`).includes('—'), `${name}/SKILL.md`);
    for (const file of readdirSync(join(base, name, 'references')).filter(item => item.endsWith('.md'))) {
      if (!['mockup-first.md', 'three-kits.md'].includes(file)) continue;
      assert.ok(!read(`specialists/${name}/references/${file}`).includes('—'), `${name}/references/${file}`);
    }
  }
});
