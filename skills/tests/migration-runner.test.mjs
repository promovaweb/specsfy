/** Exercita runners declarados pelo projeto sem executar comandos de migrations. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const verifier = fileURLToPath(new URL('../specsfy-06-implement/scripts/verify_evidence.mjs', import.meta.url));
const custom = {
  apply: ['^node scripts/migrate\\.mjs apply$'],
  status: ['^node scripts/migrate\\.mjs status$'],
};

/** Monta um consumidor isolado e devolve a resposta pública do validador. */
function verify(t, config, commands, { missingFile = false, exit = 0 } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'specsfy-migration-runner-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'migrations'));
  if (!missingFile) writeFileSync(join(root, 'migrations/001.sql'), 'CREATE TABLE exemplo (id INT);');
  if (config !== undefined) {
    mkdirSync(join(root, '.specsfy'));
    writeFileSync(join(root, '.specsfy/migrations.json'), typeof config === 'string' ? config : JSON.stringify(config));
  }
  const evidence = { task: 'T001', refs: ['FR-001'], files: ['migrations/001.sql'], commands: commands.map(run => ({ run, exit })) };
  const spec = join(root, 'spec.md');
  writeFileSync(spec, '| Evidence Contract | 1 |\n- **FR-001**: Persistir cadastro.\n- [x] T001 [CODE] [MIGRATION] Criar migrations/001.sql — Refs: FR-001 — Depends: none\n<!-- specsfy:evidence ' + JSON.stringify(evidence) + ' -->\n');
  const result = spawnSync(process.execPath, [verifier, spec, root, '--json'], { encoding: 'utf8', cwd: root });
  assert.equal(result.stderr, '');
  return { code: result.status, ...JSON.parse(result.stdout) };
}

const customCommands = ['node scripts/migrate.mjs apply', 'node scripts/migrate.mjs status'];
const defaults = ['php artisan migrate --env=testing', 'php artisan migrate:status --env=testing'];

test('#52: aceita aplicação e consulta declaradas pelo consumidor', t => {
  const result = verify(t, custom, customCommands);
  assert.equal(result.code, 0, JSON.stringify(result));
});

test('#52: sem configuração, runner desconhecido continua recusado', t => {
  const result = verify(t, undefined, customCommands);
  assert.equal(result.code, 1);
  assert.ok(result.errors.some(error => error.includes('aplicação da migration ausente')));
  assert.ok(result.errors.some(error => error.includes('conferência da migration ausente')));
});

for (const config of [undefined, custom]) {
  test('#52: preserva comandos nativos ' + (config ? 'com configuração' : 'sem configuração'), t => {
    assert.equal(verify(t, config, defaults).code, 0);
  });
}

for (const commands of [[customCommands[0]], [customCommands[1]]]) {
  test('#52: exige aplicação e consulta separadamente: ' + commands[0], t => {
    assert.equal(verify(t, custom, commands).code, 1);
  });
}

for (const config of ['{', null, [], {}, { apply: ['['], status: ['status'] }, { apply: [''], status: ['status'] }, { apply: ['apply'], status: [] }, { apply: [42], status: ['status'] }]) {
  test('#52: configuração inválida falha com diagnóstico: ' + JSON.stringify(config), t => {
    const result = verify(t, config, defaults);
    assert.equal(result.code, 1, JSON.stringify(result));
    assert.ok(result.errors.some(error => error.includes('.specsfy/migrations.json')), JSON.stringify(result));
  });
}

for (const options of [{ missingFile: true }, { exit: 1 }]) {
  test('#52: runner configurado preserva arquivo existente e exit zero: ' + JSON.stringify(options), t => {
    assert.equal(verify(t, custom, customCommands, options).code, 1);
  });
}

test('#52: stack registra a configuração do runner e preserva seu conteúdo', t => {
  const root = mkdtempSync(join(tmpdir(), 'specsfy-migration-stack-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, '.specsfy'));
  const source = JSON.stringify(custom, null, 2) + '\n';
  writeFileSync(join(root, '.specsfy/migrations.json'), source);
  const updater = fileURLToPath(new URL('../specsfy-setup/scripts/update_stack.mjs', import.meta.url));
  const first = spawnSync(process.execPath, [updater, '--project', root], { encoding: 'utf8' });
  assert.equal(first.status, 0, first.stderr);
  assert.match(readFileSync(join(root, '.specsfy/STACK.md'), 'utf8'), /Runner próprio.*\.specsfy\/migrations\.json/);
  assert.equal(readFileSync(join(root, '.specsfy/migrations.json'), 'utf8'), source);
  const second = spawnSync(process.execPath, [updater, '--project', root], { encoding: 'utf8' });
  assert.equal(second.status, 0, second.stderr);
  assert.equal(second.stdout, '');
});

const validator = fileURLToPath(new URL('../specsfy-05-tasks/scripts/validate_tasks.mjs', import.meta.url));

/** Roda o validador de tarefas e o de evidência sobre a mesma migration. */
function migrationProject(t, file, commands, config) {
  const root = mkdtempSync(join(tmpdir(), 'specsfy-migration-paths-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, '.specsfy'));
  mkdirSync(join(root, file, '..'), { recursive: true });
  writeFileSync(join(root, file), 'conteúdo');
  if (config) writeFileSync(join(root, '.specsfy/migrations.json'), JSON.stringify(config));
  const evidence = { task: 'T001', refs: ['FR-001'], files: [file], commands: commands.map(run => ({ run, exit: 0 })) };
  const spec = join(root, 'spec.md');
  writeFileSync(spec, '| Evidence Contract | 1 |\n- **FR-001**: Persistir cadastro.\n### 14. Tarefas\n- [x] T001 [CODE] [MIGRATION] Criar ' + file + ' — Refs: FR-001 — Depends: none\n<!-- specsfy:evidence ' + JSON.stringify(evidence) + ' -->\n');
  const run = (script, args) => JSON.parse(spawnSync(process.execPath, [script, ...args, '--json'], { encoding: 'utf8', cwd: root }).stdout).errors;
  return { tasks: run(validator, [spec, '--allow-draft', '--project', root]).filter(error => /diretório de migrations|migrations\.json/.test(error)), evidence: run(verifier, [spec, root]) };
}

test('#57: paths declara a pasta das migrations nos dois validadores', t => {
  const file = 'banco/migracoes/001_exemplo.sql';
  const config = { paths: ['./banco/migracoes/'], ...custom };
  assert.deepEqual(migrationProject(t, file, customCommands, config), { tasks: [], evidence: [] });
  assert.deepEqual(migrationProject(t, file, defaults, { paths: ['banco/migracoes'] }), { tasks: [], evidence: [] });
  const without = migrationProject(t, file, customCommands, custom);
  assert.equal(without.tasks.length, 1);
  assert.ok(without.evidence.some(error => error.includes('migration não aparece')));
  const other = migrationProject(t, 'banco/migracoes-antigas/001.sql', customCommands, config);
  assert.equal(other.tasks.length, 1);
  assert.ok(other.evidence.some(error => error.includes('migration não aparece')));
});

test('SQLite :memory: no .env.testing aceita comando de teste com RefreshDatabase ou DatabaseMigrations', t => {
  const runCase = ({ envTesting, commands, testContent, testInOtherTask = false, exit = 0 }) => {
    const root = mkdtempSync(join(tmpdir(), 'specsfy-migration-memory-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    mkdirSync(join(root, 'database/migrations'), { recursive: true });
    mkdirSync(join(root, 'tests/Feature'), { recursive: true });
    writeFileSync(join(root, 'database/migrations/2026_12_28_000001_create_visits_table.php'), '<?php return new class {};\n');
    writeFileSync(join(root, 'tests/Feature/VisitsTest.php'), testContent);
    if (envTesting !== null) writeFileSync(join(root, '.env.testing'), envTesting);
    const migFiles = testInOtherTask
      ? ['database/migrations/2026_12_28_000001_create_visits_table.php']
      : ['database/migrations/2026_12_28_000001_create_visits_table.php', 'tests/Feature/VisitsTest.php'];
    const migEvidence = { task: 'T001', refs: ['FR-001'], files: migFiles, commands: commands.map(run => ({ run, exit })) };
    const extraTask = testInOtherTask
      ? `- [x] T002 [CODE] Testar comando — Refs: FR-001 — Depends: T001\n<!-- specsfy:evidence ${JSON.stringify({ task: 'T002', refs: ['FR-001'], files: ['tests/Feature/VisitsTest.php'], commands: [{ run: 'php artisan test', exit: 0 }] })} -->\n`
      : '';
    const spec = join(root, 'spec.md');
    writeFileSync(
      spec,
      `| Evidence Contract | 1 |\n- **FR-001**: Criar tabela visits.\n- [x] T001 [CODE] [MIGRATION] Criar database/migrations/2026_12_28_000001_create_visits_table.php — Refs: FR-001 — Depends: none\n<!-- specsfy:evidence ${JSON.stringify(migEvidence)} -->\n${extraTask}`,
    );
    const result = spawnSync(process.execPath, [verifier, spec, root, '--json'], { encoding: 'utf8', cwd: root });
    assert.equal(result.stderr, '');
    return { code: result.status, ...JSON.parse(result.stdout) };
  };

  const memoryEnv = 'APP_ENV=testing\nDB_CONNECTION=sqlite\nDB_DATABASE=:memory:\n';
  for (const cmd of ['php artisan test', 'vendor/bin/pest', 'vendor/bin/phpunit', 'specsfy test']) {
    const ok = runCase({ envTesting: memoryEnv, commands: [cmd], testContent: '<?php use Illuminate\\Foundation\\Testing\\RefreshDatabase;\nuses(RefreshDatabase::class);\n' });
    assert.equal(ok.code, 0, `${cmd}: ${JSON.stringify(ok)}`);
  }

  const fromSpecFile = runCase({
    envTesting: memoryEnv,
    commands: ['php artisan test --filter=VisitsTest'],
    testContent: '<?php use Illuminate\\Foundation\\Testing\\DatabaseMigrations;\nclass VisitsTest { use DatabaseMigrations; }\n',
    testInOtherTask: true,
  });
  assert.equal(fromSpecFile.code, 0, JSON.stringify(fromSpecFile));

  const withoutTrait = runCase({ envTesting: memoryEnv, commands: ['php artisan test'], testContent: '<?php test("ok", fn () => expect(true)->toBeTrue());\n' });
  assert.equal(withoutTrait.code, 1, JSON.stringify(withoutTrait));

  const withFileSqlite = runCase({
    envTesting: 'APP_ENV=testing\nDB_CONNECTION=sqlite\nDB_DATABASE=database/testing.sqlite\n',
    commands: ['php artisan test'],
    testContent: '<?php use Illuminate\\Foundation\\Testing\\RefreshDatabase;\n',
  });
  assert.equal(withFileSqlite.code, 1, JSON.stringify(withFileSqlite));

  const withPgsql = runCase({
    envTesting: 'APP_ENV=testing\nDB_CONNECTION=pgsql\nDB_DATABASE=app_test\n',
    commands: ['php artisan test'],
    testContent: '<?php use Illuminate\\Foundation\\Testing\\RefreshDatabase;\n',
  });
  assert.equal(withPgsql.code, 1, JSON.stringify(withPgsql));

  const nonZeroExit = runCase({
    envTesting: memoryEnv,
    commands: ['php artisan test'],
    testContent: '<?php use Illuminate\\Foundation\\Testing\\RefreshDatabase;\n',
    exit: 1,
  });
  assert.equal(nonZeroExit.code, 1, JSON.stringify(nonZeroExit));
});

for (const paths of [[], 'banco', [''], ['/etc'], ['../fora'], ['.'], [42]]) {
  test('#57: paths inválido falha com diagnóstico: ' + JSON.stringify(paths), t => {
    const result = verify(t, { paths, ...custom }, customCommands);
    assert.equal(result.code, 1);
    assert.ok(result.errors.some(error => error.includes('.specsfy/migrations.json')));
  });
}

for (const [name, file, commands] of [
  ['#58: Rails', 'db/migrate/20261127000001_create_exemplo.rb', ['RAILS_ENV=test bin/rails db:migrate', 'RAILS_ENV=test bin/rails db:migrate:status']],
  ['#58: Rails com bundle exec', 'db/migrate/20261127000001_create_exemplo.rb', ['bundle exec rails db:migrate', 'bundle exec rails db:migrate:status']],
  ['PR #60: Alembic', 'alembic/versions/001_exemplo.py', ['alembic -c alembic.ini upgrade head', 'alembic current']],
]) {
  test(name + ' funciona sem configuração', t => {
    assert.deepEqual(migrationProject(t, file, commands), { tasks: [], evidence: [] });
  });
  test(name + ' exige aplicação e consulta', t => {
    assert.ok(migrationProject(t, file, [commands[0]]).evidence.some(error => error.includes('conferência')));
    assert.ok(migrationProject(t, file, [commands[1]]).evidence.some(error => error.includes('aplicação')));
  });
}
