import { readFile } from 'node:fs/promises';
/**
 * Gate do banco e D1 (lote H3, P30): no `cf`, `--local` é `false` por padrão
 * e o comando sem ele vai para o banco publicado. O gate recusa todo comando
 * de D1 que escreve sem `--local` explícito, em qualquer forma de chamada. No
 * Wrangler vale a mesma exigência, sem depender do padrão da ferramenta.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { ROOT, node, put, temporary } from '../../tests/helpers.mjs';

const script = join(ROOT, 'skills/specsfy-setup/scripts/check_database_safety.mjs');
const verifier = join(ROOT, 'skills/specsfy-06-implement/scripts/verify_evidence.mjs');
const ID = '00000000-0000-4000-8000-000000000005';

function workers(t, scripts = {}) {
  const root = temporary(t);
  put(root, 'cloudflare.config.ts', `export default { worker: { name: "app", bindings: { DB: { type: "d1", id: "${ID}" } } } };\n`);
  put(root, 'package.json', JSON.stringify({ scripts, dependencies: { hono: '5', react: '19' }, devDependencies: { cf: '1.4.0', '@cloudflare/vitest-plugin': '2' } }));
  put(root, 'migrations/0001_init.sql', 'CREATE TABLE links (id INTEGER);');
  return root;
}

function gate(root, command) {
  const env = { ...process.env };
  delete env.DATABASE_URL;
  const result = node(script, ['--project', root, '--json', '--command', command], { env });
  return { code: result.status, ...JSON.parse(result.stdout) };
}

const REFUSED = [
  `npx cf d1 migrations apply ${ID}`,
  `cf d1 migrations apply ${ID} --dir migrations`,
  `pnpm dlx cf d1 migrations apply ${ID}`,
  `bunx cf d1 migrations apply ${ID}`,
  `bun x cf d1 query ${ID} --sql "SELECT 1"`,
  `yarn dlx cf d1 raw ${ID} --sql "SELECT 1"`,
  `npm exec -- cf d1 migrations apply ${ID}`,
  `./node_modules/.bin/cf d1 migrations apply ${ID}`,
  `node_modules/.bin/cf d1 migrations apply ${ID}`,
  `node node_modules/cf/bin/cf.mjs d1 migrations apply ${ID}`,
  `npx cf@1.4.0 d1 migrations apply ${ID}`,
  `CF_PROFILE=dev npx cf d1 migrations apply ${ID}`,
  `env NO_COLOR=1 cf d1 migrations apply ${ID}`,
  `$CF d1 migrations apply ${ID}`,
  `sh -c "npx cf d1 migrations apply ${ID}"`,
  `bash -lc 'cf d1 query ${ID} --sql "SELECT 1"'`,
  `npx cf d1 migrations list ${ID} --local && npx cf d1 migrations apply ${ID}`,
  `npx cf d1 migrations apply ${ID} --local; npx cf d1 query ${ID} --sql "SELECT 1"`,
  `npx cf d1 migrations apply ${ID} --local=false`,
  `npx cf d1 migrations apply ${ID} --no-local`,
  `npx cf d1 migrations apply ${ID} --local false`,
  `npx cf d1 migrations apply ${ID} --local --no-local`,
  `npx cf d1 migrations apply ${ID} --local --remote`,
  `npx cf d1 query ${ID} --sql --local`,
  `npx cf d1 edit ${ID} --read-replication-mode auto`,
  `npx cf d1 time-travel restore ${ID} --bookmark x`,
  `npx cf d1 create --local`,
  `npx cf d1 undelete ${ID}`,
  `npx cf --profile dev d1 migrations apply ${ID}`,
  'npx wrangler d1 migrations apply loja',
  'npx wrangler d1 execute loja --command "SELECT 1"',
  'npx wrangler d1 execute loja --local --preview --command "SELECT 1"',
  'bunx wrangler@4 d1 migrations apply loja --remote',
  'npx wrangler d1 time-travel restore loja --timestamp 1',
  'npx wrangler d1 create loja',
];

test('P30: comando de D1 que escreve sem --local explícito é recusado em toda forma de chamada', t => {
  const root = workers(t);
  for (const command of REFUSED) {
    const result = gate(root, command);
    assert.equal(result.code, 3, `${command}\n${JSON.stringify(result)}`);
    assert.equal(result.status, 'ignored', command);
  }
});

test('P30: --local explícito e leituras seguem aceitos', t => {
  const root = workers(t);
  for (const command of [
    `npx cf d1 migrations apply ${ID} --local --dir migrations`,
    `npx cf d1 migrations apply ${ID} --local=true`,
    `npx cf --local d1 query ${ID} --sql "SELECT 1"`,
    `npx cf d1 migrations list ${ID} --local`,
    `npx cf d1 migrations list ${ID}`,
    'npx cf d1 migrations create add_links',
    'npx cf d1 list',
    'npx wrangler d1 migrations apply loja --local',
    'npx wrangler d1 execute loja --local --command "SELECT 1"',
    'npm test',
  ]) {
    const result = gate(root, command);
    assert.notEqual(result.code, 3, `${command}\n${JSON.stringify(result)}`);
  }
});

test('P30: script do package.json que chama D1 sem --local é recusado, também encadeado', t => {
  const root = workers(t, {
    'db:migrate': `cf d1 migrations apply ${ID}`,
    'db:local': `cf d1 migrations apply ${ID} --local`,
    setup: 'npm run db:migrate',
    test: `vitest run && cf d1 query ${ID} --sql "DELETE FROM links"`,
  });
  assert.equal(gate(root, 'npm run db:migrate').code, 3);
  assert.equal(gate(root, 'pnpm db:migrate').code, 3);
  assert.equal(gate(root, 'bun run setup').code, 3);
  assert.equal(gate(root, 'npm test').code, 3);
  assert.notEqual(gate(root, 'npm run db:local').code, 3);
});

test('P46: o Evidence Contract reconhece cf e wrangler com --local e recusa sem ele', t => {
  const check = (commands) => {
    const root = temporary(t);
    put(root, 'migrations/0001_init.sql', 'CREATE TABLE itens (id INT);');
    const evidence = { task: 'T001', refs: ['FR-001'], files: ['migrations/0001_init.sql'], commands: commands.map(run => ({ run, exit: 0 })) };
    put(root, 'spec.md', '| Evidence Contract | 1 |\n- **FR-001**: Persistir.\n- [x] T001 [CODE] [MIGRATION] Criar migrations/0001_init.sql — Refs: FR-001 — Depends: none\n<!-- specsfy:evidence ' + JSON.stringify(evidence) + ' -->\n');
    return node(verifier, [join(root, 'spec.md'), root, '--json']);
  };
  assert.equal(check([`npx cf d1 migrations apply ${ID} --local`, `npx cf d1 migrations list ${ID} --local`]).status, 0);
  assert.equal(check(['npx wrangler d1 migrations apply loja --local', 'npx wrangler d1 migrations list loja --local']).status, 0);
  assert.equal(check([`npx cf d1 migrations apply ${ID}`, `npx cf d1 migrations list ${ID} --local`]).status, 1);
  assert.equal(check(['npx wrangler d1 migrations apply loja', 'npx wrangler d1 migrations list loja --local']).status, 1);
});

test('P32: migration fora do Laravel vale pelos scripts de migration do package.json', t => {
  const check = (scripts, commands, file = 'db/migrations/0001_init.sql') => {
    const root = temporary(t);
    put(root, file, 'CREATE TABLE teachers (id INTEGER PRIMARY KEY);');
    put(root, 'package.json', JSON.stringify({ name: 'next5', scripts }));
    const evidence = { task: 'T001', refs: ['FR-001'], files: [file], commands: commands.map(run => ({ run, exit: 0 })) };
    put(root, 'spec.md', '| Evidence Contract | 1 |\n- **FR-001**: Persistir.\n- [x] T001 [CODE] [MIGRATION] Criar a migration — Refs: FR-001 — Depends: none\n<!-- specsfy:evidence ' + JSON.stringify(evidence) + ' -->\n');
    return node(verifier, [join(root, 'spec.md'), root, '--json']);
  };
  const scripts = { 'db:migrate': 'node scripts/migrate.mjs', 'db:status': 'node scripts/migrate.mjs --status', test: 'vitest run' };
  assert.equal(check(scripts, ['npm run db:migrate', 'npm run db:status']).status, 0);
  assert.equal(check(scripts, ['pnpm db:migrate', 'bun run db:status']).status, 0);
  assert.equal(check({ migrate: 'node migrate.mjs', 'migrate:status': 'node migrate.mjs status' }, ['node --run migrate', 'yarn migrate:status']).status, 0);
  // Script que não existe, nome que não é de migration e script destrutivo não contam.
  assert.equal(check(scripts, ['npm run db:migrate', 'npm test']).status, 1);
  assert.equal(check(scripts, ['npm run db:up', 'npm run db:status']).status, 1);
  assert.equal(check({ 'db:migrate': 'node scripts/migrate.mjs', 'db:status': 'node scripts/migrate.mjs --status', 'db:migrate:fresh': 'rm -f data/dev.db && npm run db:migrate' }, ['npm run db:migrate:fresh', 'npm run db:status']).status, 1);
  assert.equal(check({}, ['npm run db:migrate', 'npm run db:status']).status, 1);
});

test('P32: nome de script com caractere especial é escapado (db:migrate.v2)', async () => {
  const source = await readFile(verifier, 'utf8');
  const body = source.slice(source.indexOf('function runsProjectScript'), source.indexOf('/** Normaliza as pastas'));
  assert.doesNotMatch(body, /Normaliza|\/\*\*/u, 'a função não pode conter texto colado por um replace');
  const runsProjectScript = new Function(`${body}; return runsProjectScript;`)();
  assert.equal(runsProjectScript('npm run db:migrate.v2', ['db:migrate.v2']), true);
  assert.equal(runsProjectScript('npm run db:migrateXv2', ['db:migrate.v2']), false);
  assert.equal(runsProjectScript('pnpm db:migrate+(1)', ['db:migrate+(1)']), true);
  assert.equal(runsProjectScript('pnpm db:migrateee(1)', ['db:migrate+(1)']), false);
});

test("P30: --local dentro do texto do SQL não vale como opção", async () => {
  const { d1CommandProblems } = await import("../specsfy-setup/scripts/database_stacks.mjs");
  const refused = [
    `cf d1 query ${ID} --sql "DELETE FROM a -- --local"`,
    `cf d1 query ${ID} --sql='DELETE FROM a WHERE b = "x --local y"'`,
    `sh -c "npx cf d1 query ${ID} --sql 'DROP TABLE a; -- --local'"`,
    `sh -c "npx cf d1 query ${ID} --sql \\"DROP TABLE a -- --local\\""`,
    `wrangler d1 execute loja --command "SELECT 1; DELETE FROM a -- --local"`,
  ];
  for (const command of refused) assert.ok(d1CommandProblems(command).length > 0, command);
  assert.deepEqual(d1CommandProblems(`cf d1 query ${ID} --sql "DELETE FROM a; SELECT 1" --local`), []);
  assert.deepEqual(d1CommandProblems(`cf d1 query ${ID} --local --sql "DELETE FROM a -- --remote"`), []);
});
