/**
 * Lote H1 (ensaio 5, Go e Rails): o `inspect_project` lê manifests, código e
 * testes de todas as stacks conhecidas, e `composer_packages` só aparece
 * quando o projeto tem Composer.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, node, put, temporary } from '../../tests/helpers.mjs';

const script = join(ROOT, 'skills/specsfy-setup/scripts/inspect_project.mjs');

function inspect(root) {
  const result = node(script, ['--project', root]);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('Go com React em web/: go.mod, código Go e testes Go entram nos grupos', (t) => {
  const root = temporary(t);
  put(root, 'go.mod', 'module example.com/go5\n\ngo 1.27\n');
  put(root, 'main.go', 'package main\nfunc main() {}\n');
  put(root, 'main_test.go', 'package main\n');
  put(root, 'internal/db/db.go', 'package db\n');
  put(root, 'web/package.json', '{"dependencies":{"react":"^19.3.0"}}');
  put(root, 'web/src/App.tsx', 'export default function App() { return null }\n');
  const result = inspect(root);
  assert.deepEqual(result.source_groups.manifests, ['go.mod', 'web/package.json']);
  assert.ok(result.source_groups.application.includes('main.go'));
  assert.ok(result.source_groups.application.includes('internal/db/db.go'));
  assert.ok(!result.source_groups.application.includes('main_test.go'));
  assert.deepEqual(result.source_groups.tests, ['main_test.go']);
  assert.equal('composer_packages' in result, false);
});

test('Rust, Rails, Python, .NET e Java: manifests e testes de cada stack', (t) => {
  const root = temporary(t);
  put(root, 'Cargo.toml', '[package]\nname = "x"\n');
  put(root, 'src/main.rs', 'fn main() {}\n');
  put(root, 'tests/api.rs', '#[test] fn ok() {}\n');
  put(root, 'Gemfile', 'gem "rails"\n');
  put(root, 'test/models/customer_test.rb', 'class CustomerTest; end\n');
  put(root, 'spec/models/customer_spec.rb', 'describe Customer do; end\n');
  put(root, 'requirements.txt', 'fastapi\n');
  put(root, 'tests/test_api.py', 'def test_ok(): pass\n');
  put(root, 'App/App.csproj', '<Project />\n');
  put(root, 'pom.xml', '<project />\n');
  put(root, 'src/test/java/AppTest.java', 'class AppTest {}\n');
  const result = inspect(root);
  for (const manifest of ['Cargo.toml', 'Gemfile', 'requirements.txt', 'App/App.csproj', 'pom.xml']) assert.ok(result.source_groups.manifests.includes(manifest), manifest);
  for (const file of ['tests/api.rs', 'test/models/customer_test.rb', 'spec/models/customer_spec.rb', 'tests/test_api.py', 'src/test/java/AppTest.java']) assert.ok(result.source_groups.tests.includes(file), file);
  assert.ok(result.source_groups.application.includes('src/main.rs'));
});

test('Laravel continua com composer_packages', (t) => {
  const root = temporary(t);
  put(root, 'composer.json', '{"require":{"laravel/framework":"^13.0"}}');
  assert.deepEqual(inspect(root).composer_packages, ['laravel/framework']);
});

test('Rails: stacks.mjs lê o sourceCodeDir de config/vite.json', async (t) => {
  const { resolveStack } = await import('../specsfy-setup/scripts/stacks.mjs');
  const root = temporary(t);
  put(root, 'Gemfile', 'gem "rails"\ngem "inertia_rails"\n');
  assert.deepEqual((await resolveStack(root)).paths, { pages: 'app/frontend/pages', components: 'app/frontend/components', alias: 'app/frontend' });
  put(root, 'config/vite.json', JSON.stringify({ all: { sourceCodeDir: 'app/javascript' } }));
  assert.deepEqual((await resolveStack(root)).paths, {
    pages: 'app/javascript/pages', components: 'app/javascript/components', css: 'app/javascript/entrypoints/application.css',
    entry: 'app/javascript/entrypoints/inertia.tsx', alias: 'app/javascript',
  });
});

test('Rails: current_routes só com páginas e arquivos de rota, sem models nem controllers', (t) => {
  const root = temporary(t);
  put(root, 'Gemfile', 'gem "rails"\ngem "inertia_rails"\n');
  put(root, 'config/vite.json', JSON.stringify({ all: { sourceCodeDir: 'app/javascript' } }));
  put(root, 'config/routes.rb', 'Rails.application.routes.draw do\nend\n');
  put(root, 'app/models/customer.rb', 'class Customer; end\n');
  put(root, 'app/controllers/customers_controller.rb', 'class CustomersController; end\n');
  put(root, 'app/assets/stylesheets/application.css', '');
  put(root, 'app/javascript/pages/customers/index.tsx', 'export default function Index() { return null }\n');
  put(root, 'app/javascript/pages/customers/index.test.tsx', '');
  put(root, 'app/javascript/components/CustomerCard.tsx', 'export function CustomerCard() { return null }\n');
  const result = node(join(ROOT, 'skills/specsfy-setup/scripts/inspect_interface.mjs'), ['--project', root]);
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  assert.deepEqual(output.current_routes, ['config/routes.rb', 'app/javascript/pages/customers/index.tsx']);
  assert.deepEqual(output.current_components, ['app/javascript/components/CustomerCard.tsx']);
});

test('Next.js: as páginas de app/ seguem em current_routes', (t) => {
  const root = temporary(t);
  put(root, 'package.json', JSON.stringify({ dependencies: { next: '^16.0.0', react: '^19.3.0' } }));
  put(root, 'app/page.tsx', '');
  put(root, 'app/clientes/page.tsx', '');
  put(root, 'app/globals.css', '');
  const output = JSON.parse(node(join(ROOT, 'skills/specsfy-setup/scripts/inspect_interface.mjs'), ['--project', root]).stdout);
  assert.deepEqual(output.current_routes.sort(), ['app/clientes/page.tsx', 'app/page.tsx']);
});

test('context database: SQL aplicado na ordem, com RENAME, DROP TABLE e REFERENCES (ensaio Next.js)', (t) => {
  const root = temporary(t);
  put(root, 'package.json', JSON.stringify({ dependencies: { next: '^16.0.0' } }));
  put(root, 'db/migrations/0001_teachers_sessions.sql', [
    'CREATE TABLE teachers (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  name VARCHAR(80) NOT NULL,\n  created_at TEXT NOT NULL DEFAULT (strftime(\'%Y-%m-%dT%H:%M:%fZ\', \'now\'))\n);',
    'CREATE TABLE sessions (\n  id VARCHAR(64) PRIMARY KEY,\n  teacher_id INTEGER NOT NULL REFERENCES teachers (id) ON DELETE CASCADE\n);',
  ].join('\n'));
  put(root, 'db/migrations/0002_teachers_name_40.sql', [
    'CREATE TABLE teachers_new (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  name VARCHAR(40) NOT NULL,\n  created_at TEXT NOT NULL\n);',
    'CREATE TABLE sessions_new (\n  id VARCHAR(64) PRIMARY KEY,\n  teacher_id INTEGER NOT NULL REFERENCES teachers_new (id) ON DELETE CASCADE\n);',
    'DROP TABLE sessions;', 'DROP TABLE teachers;',
    'ALTER TABLE teachers_new RENAME TO teachers;', 'ALTER TABLE sessions_new RENAME TO sessions;',
    'ALTER TABLE teachers ADD COLUMN email VARCHAR(255);',
  ].join('\n'));
  const result = node(join(ROOT, 'skills/specsfy-setup/scripts/update_database.mjs'), ['--project', root]);
  assert.equal(result.status, 0, result.stderr);
  const markdown = readFileSync(join(root, '.specsfy/DATABASE.md'), 'utf8');
  const rows = markdown.split('\n').filter((line) => /^\| (teachers|sessions|teachers_new|sessions_new) \|/.test(line));
  assert.equal(rows.length, 2, rows.join('\n'));
  const teachers = rows.find((line) => line.startsWith('| teachers |'));
  assert.match(teachers, /name:VARCHAR\(40\)/);
  assert.doesNotMatch(teachers, /VARCHAR\(80\)/);
  assert.match(teachers, /email:VARCHAR\(255\)/);
  assert.match(teachers, /`db\/migrations\/0002_teachers_name_40\.sql`/);
  const sessions = rows.find((line) => line.startsWith('| sessions |'));
  assert.match(sessions, /teacher_id → teachers\.id/);
});

test('context inspect: rotas do App Router e arquivos de rota, sem css nem ico', (t) => {
  const root = temporary(t);
  put(root, 'package.json', JSON.stringify({ dependencies: { next: '^16.0.0', react: '^19.3.0' } }));
  put(root, 'app/page.tsx', '');
  put(root, 'app/layout.tsx', '');
  put(root, 'app/globals.css', '');
  put(root, 'app/favicon.ico', '');
  put(root, 'app/api/health/route.ts', '');
  put(root, 'app/professores/[id]/page.tsx', '');
  put(root, 'app/professores/teacher-card.tsx', '');
  const routes = inspect(root).source_groups.routes;
  assert.deepEqual(routes, ['app/api/health/route.ts', 'app/layout.tsx', 'app/page.tsx', 'app/professores/[id]/page.tsx']);
});
