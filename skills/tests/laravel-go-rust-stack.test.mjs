/** Cobre a descoberta de stack e interface dos esqueletos Laravel Go e Rust. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, node, put, temporary } from '../../tests/helpers.mjs';

/** Executa um script do setup com a raiz da fixture. */
function run(script, root) {
  const result = node(join(ROOT, 'skills/specsfy-setup/scripts', script + '.mjs'), ['--project', root]);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

test('setup e atualização registram a mesma stack para cada raiz de manifest', t => {
  const root = temporary(t);
  cpSync(join(ROOT, 'skills/tests/fixtures/laravel-go'), join(root, 'services/web'), { recursive: true });
  cpSync(join(ROOT, 'skills/tests/fixtures/laravel-rust'), join(root, 'services/api'), { recursive: true });
  put(root, 'tools/go.mod', 'module go.laravel.com\n// require go.laravel.com v0.1.0\n');
  put(root, 'tools/Cargo.toml', '[package]\nname = "laravel-rust"\n');
  put(root, 'services/api/target/example/go.mod', 'require go.laravel.com v0.1.0\n');
  put(root, 'services/api/target/example/Cargo.toml', '[dependencies]\nlaravel-rust = "0.1"\n');
  const expected = [
    '| Linguagem | Go | services/web/go.mod |',
    '| Framework | Laravel for Go | `services/web/go.mod` (`go.laravel.com`) |',
    '| Testes | go test | `services/web/go.mod` (`go.laravel.com`) |',
    '| Linguagem | Rust | services/api/Cargo.toml |',
    '| Framework | Laravel for Rust | `services/api/Cargo.toml` (`laravel-rust`) |',
    '| Testes | cargo test | `services/api/Cargo.toml` (`laravel-rust`) |',
    '| Linguagem | Go | tools/go.mod |',
    '| Linguagem | Rust | tools/Cargo.toml |',
    // Go e Rust sem Laravel também registram o runner de teste da linguagem.
    '| Testes | go test | `tools/go.mod` |',
    '| Testes | cargo test | `tools/Cargo.toml` |',
  ].sort();
  const stack = join(root, '.specsfy', 'STACK.md');
  /** Lê apenas as linhas de tecnologias geradas na fixture. */
  const rows = () => readFileSync(stack, 'utf8').split('\n').filter(line => /^\| (Linguagem|Framework|Testes) \|/u.test(line)).sort();

  run('setup_context', root);
  assert.deepEqual(rows(), expected);
  run('update_stack', root);
  assert.deepEqual(rows(), expected);
});

for (const [fixture, framework, route] of [
  ['laravel-go', 'go.laravel.com', 'routes/web.go'],
  ['laravel-rust', 'laravel-rust', 'src/routes/web.rs'],
]) {
  test('interface identifica ' + framework + ', rotas, páginas e componentes', t => {
    const root = temporary(t);
    cpSync(join(ROOT, 'skills/tests/fixtures', fixture), root, { recursive: true });
    put(root, 'resources/js/pages/Home.tsx', 'export default function Home() {}');
    put(root, 'resources/js/components/Card.tsx', 'export function Card() {}');
    const report = JSON.parse(run('inspect_interface', root));
    assert.deepEqual(report.frameworks, [framework]);
    assert.deepEqual(report.routing, [route]);
    assert.ok(report.current_routes.includes('resources/js/pages/Home.tsx'));
    assert.ok(report.current_components.includes('resources/js/components/Card.tsx'));
  });
}

test('Laravel for Go: stack com Inertia, Tailwind, Vite Plus, Storybook, Faker e driver do banco; database lê as migrations Go', t => {
  const root = temporary(t);
  put(root, 'go.mod', 'module example.com/clinica\n\nrequire go.laravel.com v0.2.0\n');
  put(root, 'bootstrap/app.go', 'package bootstrap\n\nimport (\n\t"go.laravel.com/db"\n\t"go.laravel.com/db/sqlite"\n)\n');
  put(root, 'package.json', JSON.stringify({ dependencies: { '@inertiajs/react': '3', react: '19', tailwindcss: '4' }, devDependencies: { 'vite-plus': '1', storybook: '9', '@faker-js/faker': '9' } }));
  put(root, '.env.example', 'APP_NAME=Clinica\nDATABASE_URL=sqlite:storage/database.sqlite\n');
  put(root, 'database/migrations/2026_12_06_120000_create_clinic_tables.go', [
    'package migrations', '',
    'func createClinicTables(ctx context.Context) error {',
    '\terr := schema.Create(ctx, "patients", func(table *schema.Blueprint) {',
    '\t\ttable.ID()', '\t\ttable.String("name").Index()', '\t\ttable.Date("birth_date")', '\t\ttable.Timestamps()', '\t})',
    '\tif err != nil {', '\t\treturn err', '\t}',
    '\treturn schema.Create(ctx, "appointments", func(table *schema.Blueprint) {',
    '\t\ttable.ID()', '\t\ttable.ForeignID("patient_id").Constrained()', '\t\ttable.Timestamp("starts_at").Index()', '\t\ttable.Index("patient_id", "starts_at")', '\t})',
    '}', '',
  ].join('\n'));
  for (const script of ['setup_context', 'update_stack']) {
    run(script, root);
    const stack = readFileSync(join(root, '.specsfy', 'STACK.md'), 'utf8');
    for (const row of ['| Front-end | Inertia |', '| Estilo | Tailwind CSS |', '| Build | Vite Plus |', '| Componentes | Storybook |', '| Dados falsos | Faker |', '| Banco | SQLite | `bootstrap/app.go` (`go.laravel.com/db/sqlite`) |']) {
      assert.ok(stack.includes(row), `${script}: ${row}\n${stack}`);
    }
  }
  run('update_database', root);
  const database = readFileSync(join(root, '.specsfy', 'DATABASE.md'), 'utf8');
  assert.ok(database.includes('| Principal | SQLite | `.env.example` (`DATABASE_URL`) |'), database);
  assert.ok(database.includes('| patients | Tabela | id:ID, name:String, birth_date:Date, created_at:Timestamp, updated_at:Timestamp | Não detectadas |'), database);
  assert.ok(database.includes('| appointments | Tabela | id:ID, patient_id:ForeignID, starts_at:Timestamp | patient_id |'), database);
  assert.ok(!database.includes('Nenhuma estrutura reconhecida'), database);
});
