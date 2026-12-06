/** Contratos específicos dos especialistas novos da v2 (Inertia, Storybook e Mockup Data). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read } from '../../tests/helpers.mjs';

const base = join(ROOT, 'specialists');
const catalog = JSON.parse(read('specialists/catalog.json')).skills;
const entry = name => catalog.find(item => item.name === name);

const specs = {
  'specsfy-specialist-inertia': {
    dependencies: ['@inertiajs/react'],
    requires: ['specsfy-specialist-react'],
    references: [
      'standards.md',
      'protocol.md',
      'pages-layouts.md',
      'forms-partial.md',
      'mockup-server.md',
    ],
    examples: [
      'types/customers.ts',
      'layouts/app-layout.tsx',
      'pages/customers/index.tsx',
      'pages/customers/form.tsx',
    ],
    terms: ['X-Inertia', '303', 'resources/js/pages/', 'useForm', 'mockup/routes.json'],
  },
  'specsfy-specialist-storybook': {
    dependencies: ['storybook', '@storybook/react-vite'],
    requires: ['specsfy-specialist-react'],
    references: [
      'standards.md',
      'setup-vite-tailwind.md',
      'stories-states.md',
      'interaction-a11y.md',
      'specsfy-approval.md',
    ],
    examples: [
      '.storybook/main.ts',
      '.storybook/preview.tsx',
      'customer-card.tsx',
      'customer-card.stories.tsx',
    ],
    terms: ['preview', 'play', 'specsfy storybook scan', 'scaffold', 'approve', 'gate storybook'],
  },
  'specsfy-specialist-mockup-data': {
    dependencies: ['@faker-js/faker'],
    requires: [],
    references: [
      'standards.md',
      'faker-determinism.md',
      'variants-routes.md',
      'shared-coherence.md',
      'types-contract.md',
    ],
    examples: [
      'mockup/routes.json',
      'mockup/shared.ts',
      'mockup/data/customers.ts',
    ],
    terms: ['@faker-js/faker', 'mockup/data/', 'mockup/shared.ts', 'default', 'empty', 'many', 'error'],
  },
};

test('especialistas novos da v2 registram detecção, dependências e aliases no catálogo', () => {
  for (const [name, config] of Object.entries(specs)) {
    const item = entry(name);
    assert.ok(item, `${name} deve estar em specialists/catalog.json`);
    assert.equal(item.stack, true, `${name}: stack deve ser true`);
    assert.ok(item.aliases?.length, `${name}: aliases ausentes`);
    assert.ok(item.triggers?.length, `${name}: triggers ausentes`);
    for (const dep of config.dependencies) {
      assert.ok(item.detect.dependencies.includes(dep), `${name}: detect.dependencies deve incluir ${dep}`);
    }
    assert.deepEqual([...(item.requires ?? [])].sort(), [...config.requires].sort(), `${name}: requires`);
  }
});

test('especialistas novos da v2 publicam referências por assunto sem arquivos órfãos', () => {
  for (const [name, config] of Object.entries(specs)) {
    const skillText = read(`specialists/${name}/SKILL.md`);
    const refDir = join(base, name, 'references');
    const files = readdirSync(refDir).filter(file => file.endsWith('.md')).sort();
    assert.ok(files.length >= 5, `${name}: esperado ao menos standards.md + 4 referências`);
    assert.deepEqual(files, [...config.references].sort(), `${name}: lista de referências`);
    for (const file of files) {
      assert.ok(skillText.includes(`references/${file}`), `${name}: SKILL.md deve linkar references/${file}`);
      assert.match(read(`specialists/${name}/references/${file}`), /https:\/\//, `${name}/references/${file} deve citar fonte oficial`);
    }
    for (const term of config.terms) {
      assert.ok(skillText.includes(term), `${name}: SKILL.md deve cobrir ${term}`);
    }
  }
});

test('especialistas novos da v2 incluem exemplos completos do recurso Customers', () => {
  for (const [name, config] of Object.entries(specs)) {
    for (const rel of config.examples) {
      const full = join(base, name, 'examples', rel);
      assert.ok(existsSync(full), `${name}: exemplo ausente em examples/${rel}`);
    }
  }

  const routes = JSON.parse(read('specialists/specsfy-specialist-mockup-data/examples/mockup/routes.json'));
  assert.equal(routes.schema, 'specsfy.mockup/1');
  assert.equal(typeof routes.seed, 'number');
  const customersIndex = routes.routes.find(route => route.path === '/customers');
  assert.ok(customersIndex, 'routes.json deve declarar /customers');
  for (const variant of ['default', 'empty', 'many', 'error']) {
    assert.ok(customersIndex.variants.includes(variant), `/customers deve incluir variação ${variant}`);
  }
});

test('especialistas novos da v2 evitam travessão em textos', () => {
  for (const name of Object.keys(specs)) {
    const skillText = read(`specialists/${name}/SKILL.md`);
    assert.ok(!skillText.includes('\u2014'), `${name}/SKILL.md não deve usar travessão`);
    const refDir = join(base, name, 'references');
    for (const file of readdirSync(refDir).filter(item => item.endsWith('.md'))) {
      const text = read(`specialists/${name}/references/${file}`);
      assert.ok(!text.includes('\u2014'), `${name}/references/${file} não deve usar travessão`);
    }
  }
});
