/** Reproduz os achados do terceiro ensaio nas instruções e nos scripts das skills. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = resolve(import.meta.dirname, '../..');
const read = (file) => readFileSync(join(root, file), 'utf8');
const capture = join(root, 'skills/specsfy-design-review/scripts/capture.mjs');
const verify = join(root, 'skills/specsfy-06-implement/scripts/verify_evidence.mjs');
/** Cria uma raiz isolada e remove todos os arquivos ao terminar o caso. */
function temporary(t) {
  const dir = mkdtempSync(join(tmpdir(), 'specsfy-f12-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
function put(dir, file, value) {
  const path = join(dir, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value);
  return path;
}
function run(script, args, env = {}) {
  return spawnSync(process.execPath, [script, ...args], {
    encoding: 'utf8', env: { ...process.env, PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH: '', ...env },
  });
}

test('B-1/B-2/B-6: guia prepara MVP, chave, build e pacotes antes de testar e comparar', () => {
  // Desde 29/12/2026 o primeiro projeto vale para qualquer stack: os passos do
  // Laravel (chave, build, servidor) ficam na página da stack, que o guia cita.
  const guide = read('docs/user/getting-started.md');
  const laravel = read('docs/user/laravel.md');
  assert.match(guide, /specsfy project init --mvp skipped/);
  assert.match(guide, /\]\(laravel\.md\)/);
  assert.match(guide, /specsfy gate database --project \.[\s\S]*specsfy test --project/);
  assert.match(guide, /specsfy mockup init --project \.\n npm install|specsfy mockup init --project \.\nnpm install/);
  assert.match(guide, /specsfy compare --route \/boas-vindas[\s\S]*Delivery Gate: Passed/);
  assert.match(laravel, /APP_ENV=testing[\s\S]*APP_KEY=[\s\S]*DB_CONNECTION=sqlite[\s\S]*DB_DATABASE=:memory:/);
  assert.match(laravel, /php artisan key:generate --env=testing[\s\S]*npm run build[\s\S]*specsfy test --project/);
  assert.match(laravel, /specsfy mockup init --project \.\n *npm install/);
  assert.match(laravel, /php artisan serve[\s\S]*specsfy compare --route \/boas-vindas[\s\S]*Delivery Gate: Passed/);
  assert.ok(guide.split('\n').length <= 401);
  assert.match(read('docs/user/laravel.md'), /public\/build\/manifest\.json[\s\S]*npm run build[\s\S]*specsfy test --project/);
  assert.match(read('docs/user/method.md'), /specsfy project init --mvp skipped/);
});

test('A-P01: setup exige manifest do Vite antes do primeiro teste', () => {
  for (const file of ['SKILL.md', 'references/setup.md']) {
    assert.match(read(`skills/specsfy-setup/${file}`), /public\/build\/manifest\.json[\s\S]*npm run build[\s\S]*specsfy test/);
  }
});

test('A-P07: ambas as skills orientam a prova de migration no SQLite em memória', () => {
  for (const name of ['specsfy-05-tasks', 'specsfy-06-implement']) {
    assert.match(read(`skills/${name}/SKILL.md`), /\.env\.testing[\s\S]*DB_CONNECTION=sqlite[\s\S]*DB_DATABASE=:memory:[\s\S]*specsfy test[\s\S]*RefreshDatabase[\s\S]*DatabaseMigrations/);
  }
});

test('B-3: diagnóstico de migration explica o teste no mesmo processo só para SQLite em memória', (t) => {
  const dir = temporary(t);
  const migration = 'database/migrations/2026_12_28_create_loans.php';
  const phpTest = 'tests/Feature/LoanTest.php';
  put(dir, migration, '<?php // SPEC-0001\n');
  put(dir, phpTest, '<?php use Illuminate\\Foundation\\Testing\\RefreshDatabase;\n');
  const env = put(dir, '.env.testing', 'APP_ENV=testing\nDB_CONNECTION=sqlite\nDB_DATABASE=:memory:\n');
  function check(commands) {
    const spec = put(dir, 'spec.md', [
      '| Evidence Contract | 1 |',
      'FR-001',
      '- [x] T001 [OPS] [MIGRATION] Aplicar migration — Refs: FR-001 — Depends: none',
      `<!-- specsfy:evidence ${JSON.stringify({ task: 'T001', refs: ['FR-001'], files: [migration, phpTest], commands })} -->`,
    ].join('\n'));
    const result = run(verify, [spec, dir, '--json']);
    return { ...result, payload: JSON.parse(result.stdout) };
  }
  const absent = check([{ run: 'php artisan migrate --env=testing', exit: 0 }]);
  assert.equal(absent.status, 1);
  assert.match(absent.payload.errors.join('\n'), /conferência.*SQLite.*:memory:.*specsfy test.*RefreshDatabase.*DatabaseMigrations/);
  assert.equal(check([{ run: 'specsfy test', exit: 0 }]).status, 0);
  assert.equal(check([{ run: 'specsfy test', exit: 1 }]).status, 1);
  put(dir, phpTest, '<?php // sem trait\n');
  assert.equal(check([{ run: 'specsfy test', exit: 0 }]).status, 1);
  writeFileSync(env, 'APP_ENV=testing\nDB_CONNECTION=pgsql\nDB_DATABASE=testing\n');
  const persistent = check([{ run: 'php artisan migrate --env=testing', exit: 0 }]);
  assert.ok(persistent.payload.errors.includes('T001: comando de conferência da migration ausente'));
  assert.doesNotMatch(persistent.payload.errors.join('\n'), /:memory:/);
  assert.equal(check([{ run: 'php artisan migrate --env=testing', exit: 0 }, { run: 'php artisan migrate:status --env=testing', exit: 0 }]).status, 0);
});

test('A-P02: entidades documentam listas de textos e exemplo válido', () => {
  const reference = read('skills/specsfy-mvp-document/references/mvp-json.md');
  assert.match(reference, /entities\[\]\.fields/);
  assert.match(reference, /listas de textos|arrays of strings/);
  const examples = [...reference.matchAll(/```json\n([\s\S]*?)\n```/g)].map((match) => JSON.parse(match[1]));
  const entity = examples.find((value) => value.fields && value.relations && value.states);
  assert.ok(entity, 'exemplo de entidade completo');
  for (const field of ['fields', 'relations', 'states']) assert.ok(entity[field].every((value) => typeof value === 'string'));
});

test('A-P03: captura usa caminho explícito, variável e precedência sem procurar navegador', (t) => {
  const dir = temporary(t);
  const binary = put(dir, 'chromium', 'fixture');
  const alternate = put(dir, 'other-chromium', 'fixture');
  put(dir, 'package.json', '{}');
  put(dir, 'node_modules/playwright/index.js', `exports.chromium = { launch: async (options) => { require('node:fs').writeFileSync(${JSON.stringify(join(dir, 'launch.json'))}, JSON.stringify(options ?? {})); throw new Error('browser fixture unavailable'); } };`);
  const args = ['http://localhost:5173', '--project', dir];
  const explicit = run(capture, [...args, '--executable-path', binary], { PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH: alternate });
  assert.equal(explicit.status, 3, explicit.stderr);
  assert.equal(JSON.parse(readFileSync(join(dir, 'launch.json'))).executablePath, binary);
  const variable = run(capture, args, { PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH: alternate });
  assert.equal(variable.status, 3, variable.stderr);
  assert.equal(JSON.parse(readFileSync(join(dir, 'launch.json'))).executablePath, alternate);
  const defaultRun = run(capture, args);
  assert.equal(defaultRun.status, 3);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'launch.json'))), {});
  assert.match(defaultRun.stderr, /playwright install chromium/);
  assert.match(defaultRun.stderr, /--executable-path/);
  assert.match(defaultRun.stderr, /PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH/);
});

test('A-P03: captura recusa caminho inexistente ou pasta com mensagem clara', (t) => {
  const dir = temporary(t);
  for (const path of [join(dir, 'missing-browser'), dir]) {
    for (const source of ['flag', 'env']) {
      const result = run(capture, ['http://localhost:5173', '--project', dir, ...(source === 'flag' ? ['--executable-path', path] : [])], source === 'env' ? { PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH: path } : {});
      assert.equal(result.status, 2, result.stderr);
      assert.match(result.stderr, /browser executable.*file/i);
      assert.ok(result.stderr.includes(path));
    }
  }
});

test('A-P08: template usa motor nativo e skills distinguem argumento de Status', () => {
  assert.doesNotMatch(read('skills/templates/DESIGNSYSTEM.MD'), /Designfy 0\.3\.1/);
  for (const name of ['specsfy-05-tasks', 'specsfy-06-implement']) {
    const skill = read(`skills/${name}/SKILL.md`);
    assert.match(skill, /specsfy specs transition <id> in-progress/);
    assert.match(skill, /Status: Implementing/);
  }
});

test('A-P04: exemplo completo separa DESIGN, aprovação, RED e CODE com Contrato CRUD', () => {
  const skill = read('skills/specsfy-05-tasks/SKILL.md');
  const example = skill.slice(skill.indexOf('## Exemplo completo'));
  assert.match(example, /T001 \[DESIGN\][^\n]+Depends: none/);
  assert.match(example, /specsfy mockup approve --spec 0001[\s\S]*RED[\s\S]*T005 \[CODE\]/);
  assert.match(example, /T005 \[CODE\][^\n]+Depends: T002, T003, T004/);
  assert.match(example, /Contrato CRUD[\s\S]*T005/);
  for (const step of ['PREP', 'EXECUTE', 'VERIFY', 'VISUAL', 'EVIDENCE', 'IMPROVE']) {
    assert.equal((example.match(new RegExp(`\\*\\*${step}\\*\\*`, 'g')) ?? []).length, 5);
  }
});
