/** Verifica os contratos de deploy de Laravel Go e Laravel Rust em projetos descartáveis. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { ROOT, temporary, put, node } from '../../tests/helpers.mjs';

const scaffold = join(ROOT, 'specialists/specsfy-specialist-delivery/scripts/scaffold.mjs');
const goManifest = 'module app\n\ngo 1.27\n\nrequire go.laravel.com v0.1.1\n';
const rustManifest = '[package]\nname = "meu-app"\nrust-version = "1.99"\n\n[dependencies]\nlaravel-rust = { version = "0.1" }\n';

function project(t, files = {}) {
  const root = temporary(t);
  put(root, 'SEMVER', '1.2.3\n');
  for (const [path, contents] of Object.entries(files)) put(root, path, contents);
  return root;
}

function run(root, ...args) {
  return node(scaffold, ['--project', root, '--image', 'example/app', ...args]);
}

function generated(root, ...args) {
  const result = run(root, ...args);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return path => readFileSync(join(root, path), 'utf8');
}

test('detecta require direto e em bloco no go.mod e dependências no Cargo.toml', t => {
  const cases = [
    [{ 'go.mod': goManifest }, /go build -o app \./],
    [{ 'go.mod': 'module app\nrequire (\n go.laravel.com v0.1.1 // indirect\n)\n' }, /go build -o app \./],
    [{ 'Cargo.toml': rustManifest }, /cargo build --release/],
    [{ 'Cargo.toml': '[package]\nname = "alternativo"\n[target.\'cfg(unix)\'.dependencies.framework]\npackage = "laravel-rust"\nversion = "0.1"\n' }, /target\/release\/alternativo/],
    [{ 'Cargo.toml': '[package]\nname = \'aspas-simples\'\n[dependencies."laravel-rust"]\nversion = "0.1"\n' }, /target\/release\/aspas-simples/],
  ];
  for (const [markers, compiler] of cases) {
    assert.match(generated(project(t, markers))('Dockerfile'), compiler);
  }
});

test('usa precedência artisan, Go, Rust e ignora ocorrências fora das dependências', t => {
  const markers = { 'go.mod': goManifest, 'Cargo.toml': rustManifest };
  assert.match(generated(project(t, markers))('Dockerfile'), /go build -o app \./);
  assert.match(generated(project(t, { ...markers, artisan: '' }))('Dockerfile'), /octane:start/);
  const unrelated = {
    'go.mod': 'module example.com/app\n// require go.laravel.com v0.1.1\nrequire example.com/go.laravel.com v0.1.0\nreplace go.laravel.com => ../laravel\n',
    'Cargo.toml': '[package]\nname = "laravel-rust"\n[package.metadata]\nlaravel-rust = "0.1"\n[dependencies]\n# laravel-rust = "0.1"\nother = { version = "0.1", path = "../laravel-rust" }\n',
  };
  assert.match(generated(project(t, unrelated))('Dockerfile'), /octane:start/);
});

test('--stack prevalece sobre a detecção e recusa valor ausente ou inválido antes de gravar', t => {
  const markers = { artisan: '', 'go.mod': goManifest, 'Cargo.toml': rustManifest };
  assert.match(generated(project(t, markers), '--stack', 'go')('Dockerfile'), /go build -o app \./);
  assert.match(generated(project(t, markers), '--stack', 'rust')('Dockerfile'), /cargo build --release/);
  const detectedPhp = generated(project(t, markers), '--pipeline');
  const explicitPhp = generated(project(t, { 'go.mod': goManifest }), '--stack', 'php', '--pipeline');
  for (const path of ['Dockerfile', 'compose.yaml', 'stack.yaml', '.github/workflows/deploy.yml']) {
    assert.equal(explicitPhp(path), detectedPhp(path), path);
  }
  for (const args of [['--stack', 'python'], ['--stack'], ['--stack', '--pipeline']]) {
    const root = project(t);
    const result = run(root, ...args);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /--stack.*php.*go.*rust/);
    assert.deepEqual(readdirSync(root), ['SEMVER']);
  }
  const withoutName = run(project(t, { 'Cargo.toml': '[dependencies]\nlaravel-rust = "0.1"\n' }));
  assert.notEqual(withoutName.status, 0);
  assert.match(withoutName.stderr, /\[package\].*Cargo\.toml/);
});

for (const [stack, markers, image, build, binary] of [
  ['go', { 'go.mod': goManifest }, 'golang:1.27-bookworm', 'RUN go build -o app .', './app'],
  ['rust', { 'Cargo.toml': rustManifest }, 'rust:1.99-bookworm', 'RUN cargo build --release', './meu-app'],
]) {
  test(`${stack}: gera os mesmos caminhos do PHP e o Dockerfile para o binário e os assets`, t => {
    const php = project(t);
    generated(php, '--pipeline');
    const root = project(t, markers);
    const read = generated(root, '--pipeline');
    const outputPaths = dir => readdirSync(dir, { recursive: true }).filter(path => !Object.hasOwn(markers, path)).sort();
    assert.deepEqual(outputPaths(root), outputPaths(php));

    const dockerfile = read('Dockerfile');
    assert.ok(dockerfile.includes('RUN npm ci\nRUN npm run build'));
    assert.ok(dockerfile.includes(`FROM ${image} AS compiler`));
    assert.ok(dockerfile.includes(build));
    assert.match(dockerfile, /FROM debian:bookworm-slim AS runtime/);
    assert.match(dockerfile, /^USER app$/m);
    assert.match(dockerfile, /^EXPOSE 8000$/m);
    assert.ok(dockerfile.includes('COPY --from=frontend --chown=app:app /app/public ./public'));
    assert.ok(dockerfile.includes('COPY --from=compiler --chown=app:app /app/storage ./storage'));
    assert.equal(dockerfile.includes('/app/resources ./resources'), stack === 'rust');
    assert.ok(dockerfile.includes(stack === 'rust' ? '/app/target/release/meu-app ./meu-app' : '/app/app ./app'));
    assert.match(dockerfile, /ENTRYPOINT \["\.\/docker\/entrypoint\.sh"\]/);
    assert.ok(dockerfile.includes(`CMD ["${binary}"]`));
    assert.ok(read('.dockerignore').split('\n').includes('.env'));
    assert.ok(read('docker/entrypoint.sh').includes('exec "$@"'));
  });

  test(`${stack}: configura web, fila e agendador no Compose e nas duas stacks`, t => {
    const root = project(t, markers);
    const read = generated(root);
    for (const optional of ['.github/workflows/deploy.yml', 'ansible/stack-deploy.yml', 'ansible/stack-verify.yml']) {
      assert.ok(!existsSync(join(root, optional)), optional);
    }
    const compose = parse(read('compose.yaml'));
    assert.deepEqual(Object.keys(compose.services), ['app', 'worker', 'scheduler']);
    assert.deepEqual(compose.services.app.ports, ['8000:8000']);
    assert.equal(compose.services.app.build, '.');
    for (const service of Object.values(compose.services)) {
      assert.deepEqual(service.env_file, ['.env']);
      assert.equal(service.image, 'example/app:1.2.3');
    }
    for (const path of ['compose.yaml', 'stack.yaml', 'ansible/templates/stack.yaml.j2']) {
      const { services } = parse(read(path));
      assert.deepEqual(services.app.command, [binary], path);
      assert.deepEqual(services.worker.command, [binary, 'queue:work'], path);
      assert.deepEqual(services.scheduler.command, [binary, 'schedule:work'], path);
      assert.equal(services.app.environment.SERVER_HOST, '0.0.0.0', path);
      assert.equal(services.app.environment.SERVER_PORT, '8000', path);
      assert.ok(services.app.healthcheck.test.join(' ').includes('http://127.0.0.1:8000/up'), path);
      assert.equal(services.worker.healthcheck, undefined, path);
      assert.equal(services.scheduler.healthcheck, undefined, path);
      if (path === 'compose.yaml') continue;
      for (const name of ['app', 'worker', 'scheduler']) {
        const service = services[name];
        assert.deepEqual(service.secrets, ['app_key', 'database_url']);
        assert.deepEqual(service.networks, ['app']);
        assert.equal(service.environment.APP_ENV, 'production');
        assert.equal(service.environment.APP_DEBUG, 'false');
        assert.ok(service.environment.APP_URL);
        assert.equal(service.image, services.app.image);
      }
      assert.equal(services.app.deploy.replicas, 2);
      assert.equal(services.scheduler.deploy.replicas, 1);
      assert.equal(services.scheduler.deploy.update_config.order, 'stop-first');
      assert.deepEqual(services.cloudflared.secrets, ['cloudflare_tunnel_token']);
    }
  });

  test(`${stack}: passa secrets e executa uma migration antes dos rollouts manual e do pipeline`, t => {
    const read = generated(project(t, markers), '--proxy', 'external', '--pipeline');
    const fields = read('ansible/vault-fields.txt').trim().split('\n');
    assert.deepEqual(fields, ['vault_app_key', 'vault_database_url']);
    assert.deepEqual(parse(read('ansible/group_vars/all.yml')).app_secret_names, ['app_key', 'database_url']);
    const stackFile = parse(read('stack.yaml'));
    assert.deepEqual(Object.keys(stackFile.secrets), ['app_key', 'database_url']);
    assert.ok(!Object.hasOwn(stackFile.services, 'cloudflared'));

    const manual = parse(read('ansible/deploy.yml')).at(-1);
    assert.equal(manual.hosts, 'swarm_managers[0]');
    const manualMigration = manual.tasks.findIndex(task => task['ansible.builtin.command']?.argv.includes('migrate'));
    const manualDeploy = manual.tasks.findIndex(task => task['community.docker.docker_stack']);
    assert.ok(manualMigration > 0 && manualMigration < manualDeploy);
    const pipeline = parse(read('ansible/stack-deploy.yml')).at(-1);
    const tasks = pipeline.tasks.find(task => task.block).block;
    const pipelineMigration = tasks.findIndex(task => task['ansible.builtin.command']?.argv.includes('migrate'));
    const pipelineSecrets = tasks.findIndex(task => task['ansible.builtin.import_tasks'] === 'secrets.yml');
    assert.ok(pipelineMigration > pipelineSecrets && pipelineSecrets >= 0);
    assert.ok(pipelineMigration < tasks.findIndex(task => task.rescue));
    assert.equal(tasks[pipelineMigration].when, 'pipeline_migration_tasks is not defined');
    assert.ok(tasks.some(task => task['ansible.builtin.include_tasks'] === '{{ pipeline_migration_tasks }}'));
    for (const task of [manual.tasks[manualMigration], tasks[pipelineMigration]]) {
      const { argv } = task['ansible.builtin.command'];
      assert.deepEqual(argv.slice(-3), [binary, 'migrate', '--force']);
      assert.ok(argv.includes('APP_KEY'));
      assert.ok(argv.includes('DATABASE_URL'));
      assert.ok(argv.includes('--rm'));
      assert.equal(task.environment.APP_KEY, '{{ vault_app_key }}');
      assert.equal(task.environment.DATABASE_URL, '{{ vault_database_url }}');
      assert.equal(task.no_log, true);
    }

    const workflowSource = read('.github/workflows/deploy.yml');
    const { jobs } = parse(workflowSource);
    assert.doesNotMatch(workflowSource, /setup-php|composer install|php artisan/);
    assert.ok(jobs.test.steps.some(step => step.run === 'docker build .' && step.if === "github.event_name == 'pull_request'"));
    assert.ok(jobs.image.steps.some(step => step.uses?.startsWith('docker/build-push-action@')));
    assert.equal(jobs.image.needs, 'test');
    assert.equal(jobs.promote.needs, 'test');
  });
}
