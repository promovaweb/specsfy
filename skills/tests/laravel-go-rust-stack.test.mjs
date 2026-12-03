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
  cpSync(join(ROOT, 'cli/tests/fixtures/laravel-go'), join(root, 'services/web'), { recursive: true });
  cpSync(join(ROOT, 'cli/tests/fixtures/laravel-rust'), join(root, 'services/api'), { recursive: true });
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
    cpSync(join(ROOT, 'cli/tests/fixtures', fixture), root, { recursive: true });
    put(root, 'resources/js/pages/Home.tsx', 'export default function Home() {}');
    put(root, 'resources/js/components/Card.tsx', 'export function Card() {}');
    const report = JSON.parse(run('inspect_interface', root));
    assert.deepEqual(report.frameworks, [framework]);
    assert.deepEqual(report.routing, [route]);
    assert.ok(report.current_routes.includes('resources/js/pages/Home.tsx'));
    assert.ok(report.current_components.includes('resources/js/components/Card.tsx'));
  });
}
