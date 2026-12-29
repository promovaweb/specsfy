/** Preserva os cenários de isolamento e recusa de operações destrutivas do banco. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read, temporary, put, node } from '../../tests/helpers.mjs';

function fixture(t, testing) {
  const root = temporary(t);
  put(root, 'artisan', '<?php\n');
  put(root, '.env', 'APP_ENV=local\nDB_CONNECTION=mysql\nDB_HOST=127.0.0.1\nDB_PORT=3306\nDB_DATABASE=produto_dev\nDB_USERNAME=dev\nDB_PASSWORD=segredo-dev\n');
  if (testing !== undefined) put(root, '.env.testing', testing);
  return root;
}
function check(root, command, databaseUrl) {
  const env = { ...process.env };
  if (databaseUrl === undefined) delete env.DATABASE_URL;
  else env.DATABASE_URL = databaseUrl;
  const result = node(join(ROOT, 'skills/specsfy-setup/scripts/check_database_safety.mjs'), ['--project', root, '--json', ...(command ? ['--command', command] : [])], { env });
  return { ...result, payload: JSON.parse(result.stdout) };
}
const separate = 'APP_ENV=testing\nDB_CONNECTION=mysql\nDB_HOST=127.0.0.1\nDB_PORT=3306\nDB_DATABASE=produto_test\n';

test('Laravel exige .env.testing e não expõe a senha', t => {
  const result = check(fixture(t));
  assert.equal(result.status, 1);
  assert.equal(result.payload.status, 'pending');
  assert.match(result.payload.errors.join(' '), /\.env.testing/);
  assert.ok(!result.stdout.includes('segredo-dev'));
});
for (const testing of [separate.replace('produto_test', 'produto_dev'), 'APP_ENV=testing\nDB_DATABASE=produto_dev\n']) {
  test('recusa destino de desenvolvimento mesmo com conexão herdada: ' + testing, t => {
    const result = check(fixture(t, testing));
    assert.equal(result.status, 1);
    assert.match(result.stdout, /banco de desenvolvimento/);
  });
}
for (const testing of [
  'APP_ENV=testing\nDB_URL=mysql://root:outra-senha@127.0.0.1:3306/produto_dev\n',
  'APP_ENV=testing\nDB_CONNECTION=mariadb\nDB_HOST=localhost\nDB_DATABASE=produto_dev\n',
  'APP_ENV=testing\nDB_URL=mysql://root:outra-senha@127.0.0.1/produto_test?database=produto_dev\n',
]) {
  test('PR #55: recusa o banco de desenvolvimento escrito de outra forma: ' + testing, t => {
    const result = check(fixture(t, testing));
    assert.equal(result.status, 1);
    assert.match(result.stdout, /banco de desenvolvimento/);
    assert.ok(!result.stdout.includes('outra-senha'));
  });
}
test('PR #55: aceita DB_URL que aponta para outro banco', t => {
  const result = check(fixture(t, 'APP_ENV=testing\nDB_URL=mysql://root:x@127.0.0.1:3306/produto_test\n'));
  assert.equal(result.status, 0, result.stdout);
});
test('PR #55: URL igual sem banco nos dois arquivos usa o mesmo banco padrão e é recusada', t => {
  const root = temporary(t);
  put(root, 'artisan', '<?php\n');
  put(root, '.env', 'APP_ENV=local\nDB_CONNECTION=mysql\nDB_URL=mysql://root:x@127.0.0.1:3306\n');
  put(root, '.env.testing', 'APP_ENV=testing\nDB_CONNECTION=mysql\nDB_URL=mysql://root:x@127.0.0.1:3306\n');
  const result = check(root);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /banco de desenvolvimento/);
});
test('PR #55: porta da query prevalece sobre DB_PORT, como no Laravel', t => {
  const root = temporary(t);
  const url = 'DB_URL=mysql://root:x@127.0.0.1/produto_dev?port=3306\n';
  put(root, 'artisan', '<?php\n');
  put(root, '.env', 'APP_ENV=local\nDB_PORT=3306\n' + url);
  put(root, '.env.testing', 'APP_ENV=testing\nDB_PORT=3307\n' + url);
  const result = check(root);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /banco de desenvolvimento/);
});
test('recusa nome de banco herdado do .env', t => {
  const result = check(fixture(t, 'APP_ENV=testing\n'));
  assert.equal(result.status, 1);
  assert.match(result.stdout, /sem herdar o .env/);
});
test('aceita banco de teste explicitamente separado', t => {
  const result = check(fixture(t, separate));
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(result.payload.status, 'safe');
});
test('recusa migrate:fresh mesmo no banco de teste', t => {
  const result = check(fixture(t, separate), 'php artisan migrate:fresh --env=testing');
  assert.equal(result.status, 3);
  assert.equal(result.payload.status, 'ignored');
});
test('recusa suíte com RefreshDatabase', t => {
  const root = fixture(t, separate);
  put(root, 'tests/Pest.php', '<?php\nuse Illuminate\\Foundation\\Testing\\RefreshDatabase;\n');
  const result = check(root, 'php artisan test');
  assert.equal(result.status, 3);
  assert.match(result.stdout, /RefreshDatabase/);
});
const memory = 'APP_ENV=testing\nDB_CONNECTION=sqlite\nDB_DATABASE=:memory:\n';
const databaseConfig = "<?php\nreturn [\n 'default' => env('DB_CONNECTION', 'sqlite'),\n 'connections' => [\n  'sqlite' => ['driver' => 'sqlite', 'url' => env('DB_URL'), 'database' => env('DB_DATABASE', database_path('database.sqlite'))],\n ],\n];\n";
const phpunit = (...rows) => '<phpunit><php>\n' + rows.join('\n') + '\n</php></phpunit>\n';
const memoryXml = phpunit('<env name="DB_CONNECTION" value="sqlite"/>', '<env name="DB_DATABASE" value=":memory:"/>', '<env name="DB_URL" value=""/>');
function memoryFixture(t, trait = 'RefreshDatabase') {
  const root = fixture(t, memory);
  put(root, 'phpunit.xml', memoryXml);
  put(root, 'config/database.php', databaseConfig);
  put(root, 'tests/Feature/ExampleTest.php', '<?php\nuse Illuminate\\Foundation\\Testing\\' + trait + ';\nclass ExampleTest { use ' + trait + '; }\n');
  return root;
}
for (const trait of ['RefreshDatabase', 'DatabaseMigrations']) {
  test('aceita ' + trait + ' com SQLite em memória, com e sem comando', t => {
    const root = memoryFixture(t, trait);
    for (const command of [undefined, 'php artisan test', './vendor/bin/pest', 'php artisan test --env=testing']) {
      const result = check(root, command);
      assert.equal(result.status, 0, command + result.stdout);
      assert.equal(result.payload.status, 'safe');
      assert.equal(result.payload.findings[0].trait, trait);
    }
  });
}
test('SQLite em memória não libera comando destrutivo direto', t => {
  assert.equal(check(memoryFixture(t), 'php artisan migrate:fresh --env=testing').status, 3);
});
for (const [name, change, command] of [
  ['phpunit.xml aponta para MySQL', root => put(root, 'phpunit.xml', phpunit('<env name="DB_CONNECTION" value="mysql"/>', '<env name="DB_DATABASE" value="produto_dev"/>'))],
  ['phpunit.xml troca só o banco por <server>', root => put(root, 'phpunit.xml', phpunit("<server value='database/database.sqlite' name='DB_DATABASE'/>"))],
  ['phpunit.xml repete a variável com outro valor', root => put(root, 'phpunit.xml', phpunit('<env name="DB_DATABASE" value="produto_dev"/>', '<env name="DB_DATABASE" value=":memory:"/>'))],
  ['phpunit.xml.dist define DB_URL', root => put(root, 'phpunit.xml.dist', phpunit('<env name="DB_URL" value="mysql://root@127.0.0.1/produto_dev"/>'))],
  ['.env.testing usa arquivo SQLite', root => put(root, '.env.testing', memory.replace(':memory:', 'database/testing.sqlite'))],
  ['.env.testing não declara a conexão', root => put(root, '.env.testing', 'APP_ENV=testing\nDB_DATABASE=:memory:\n')],
  ['.env.testing define DB_URL', root => put(root, '.env.testing', memory + 'DB_URL=mysql://root@127.0.0.1/produto_test\n')],
  ['a configuração está em cache', root => put(root, 'bootstrap/cache/config.php', '<?php return [];\n')],
  ['config/database.php fixa a conexão', root => put(root, 'config/database.php', databaseConfig.replace("env('DB_CONNECTION', 'sqlite')", "'mysql'"))],
  ['config/database.php fixa o arquivo', root => put(root, 'config/database.php', databaseConfig.replace("env('DB_DATABASE', database_path('database.sqlite'))", "database_path('database.sqlite')"))],
  ['um teste troca a conexão', root => put(root, 'tests/TestCase.php', "<?php\nconfig(['database.default' => 'mysql']);\n")],
  ['um provider troca a conexão', root => put(root, 'app/Providers/AppServiceProvider.php', "<?php\nDB::setDefaultConnection('mysql');\n")],
  ['uma migration apaga tabela em outra conexão', root => put(root, 'database/migrations/legado.php', "<?php\npublic function up(): void { Schema::connection('legado')->dropIfExists('clientes'); }\npublic function down(): void {}\n")],
  ['o script do Composer troca o banco', root => put(root, 'composer.json', JSON.stringify({ scripts: { test: ['DB_DATABASE=produto_dev php artisan test'] } }))],
  ['o comando troca o banco', () => {}, 'DB_CONNECTION=mysql php artisan test'],
  ['o comando troca o ambiente', () => {}, 'php artisan test --env=local'],
  ['o comando troca o phpunit.xml', () => {}, './vendor/bin/pest -c phpunit.mysql.xml'],
]) {
  test('mantém RefreshDatabase recusado quando ' + name, t => {
    const root = memoryFixture(t);
    change(root);
    const result = check(root, command);
    assert.equal(result.status, command ? 3 : 1, result.stdout);
    assert.match(result.stdout, /só são aceitos com SQLite em memória/);
    assert.ok(!result.stdout.includes('root@'));
  });
}
test('mantém RefreshDatabase recusado quando o terminal aponta para outro banco', t => {
  const result = check(memoryFixture(t), 'php artisan test', 'mysql://root:segredo@127.0.0.1/produto_dev');
  assert.equal(result.status, 3);
  assert.ok(!result.stdout.includes('segredo'));
});
test('linhas comentadas não mudam a leitura do banco em memória', t => {
  const root = memoryFixture(t);
  put(root, 'phpunit.xml', memoryXml.replace('</php>', '<!-- <env name="DB_CONNECTION" value="mysql"/> --></php>'));
  put(root, 'tests/TestCase.php', "<?php\n// config(['database.default' => 'mysql']);\n");
  assert.equal(check(root).status, 0);
});
test('DatabaseMigrations recusa migration cujo retorno apaga tabela em outra conexão', t => {
  const down = "<?php\npublic function up(): void { Schema::connection('legado')->create('clientes'); }\npublic function down(): void { Schema::connection('legado')->dropIfExists('clientes'); }\n";
  for (const [trait, status] of [['RefreshDatabase', 0], ['DatabaseMigrations', 1]]) {
    const root = memoryFixture(t, trait);
    put(root, 'database/migrations/legado.php', down);
    assert.equal(check(root).status, status, trait);
  }
});
test('recusa alias Composer que executa comando destrutivo', t => {
  const root = fixture(t, 'APP_ENV=testing\nDB_DATABASE=produto_test\n');
  put(root, 'composer.json', JSON.stringify({ scripts: { test: 'php artisan migrate:fresh && php artisan test' } }));
  const result = check(root, 'composer test');
  assert.equal(result.status, 3);
  assert.match(result.stdout, /script test/);
});
for (const destructive of [false, true]) {
  test('migration com remoção em ' + (destructive ? 'up é recusada' : 'down é aceita'), t => {
    const root = fixture(t, 'APP_ENV=testing\nDB_DATABASE=produto_test\n');
    put(root, 'database/migrations/items.php', destructive
      ? "<?php\npublic function up(): void { Schema::dropIfExists('items'); }\npublic function down(): void {}\n"
      : "<?php\npublic function up(): void { Schema::create('items'); }\npublic function down(): void { Schema::dropIfExists('items'); }\n");
    const result = check(root, 'php artisan migrate --env=testing');
    assert.equal(result.status, destructive ? 3 : 0, result.stdout);
  });
}
test('skills centrais aplicam a proteção de banco', () => {
  for (const name of ['specsfy-setup','specsfy-05-tasks','specsfy-06-implement']) assert.ok(read(`skills/${name}/SKILL.md`).includes('check_database_safety.mjs'), name);
  const specialist = read('specialists/specsfy-specialist-laravel/SKILL.md');
  for (const term of ['.env.testing', 'DatabaseTransactions']) assert.ok(specialist.includes(term));
  assert.ok(!specialist.includes('RefreshDatabase'));
});

for (const runner of [
  {
    label: 'Go', fixture: 'laravel-go',
    command: 'go test ./...', file: 'tests/tests.go', option: 'laraveltest.RefreshDatabase', source: 'laraveltest.RefreshDatabase,',
  },
  {
    label: 'Rust', fixture: 'laravel-rust',
    command: 'cargo test', file: 'src/testing.rs', option: '.refresh_database()', source: 'builder.refresh_database()',
  },
]) {
  test('Laravel for ' + runner.label + ' exige isolamento quando o ambiente de teste configura banco', t => {
    const root = temporary(t);
    const app = join(root, 'apps', runner.fixture);
    cpSync(join(ROOT, 'skills/tests/fixtures', runner.fixture), app, { recursive: true });
    const bootstrap = readFileSync(join(app, runner.file), 'utf8');
    assert.equal(check(root, runner.command).payload.status, 'safe');
    rmSync(join(app, runner.file));
    const missing = check(root, runner.command);
    assert.equal(missing.payload.status, 'pending');
    assert.ok(missing.payload.errors.some(message => message.includes('apps/' + runner.fixture + '/' + runner.file)));
    if (runner.label === 'Rust') {
      rmSync(join(app, 'database'), { recursive: true });
      assert.equal(check(root, runner.command).payload.status, 'pending');
      put(app, 'Cargo.toml', '[dependencies]\nlaravel-rust = "0.1"\n');
    } else {
      rmSync(join(app, 'database/migrations/0001_01_01_000000_create_widgets_table.go'));
    }
    assert.equal(check(root, runner.command).payload.status, 'safe');
    assert.equal(check(root, runner.command, 'sqlite::memory:').payload.status, 'pending');
    put(app, '.env', 'DATABASE_URL=postgres://dev:segredo@localhost/dev\n');
    let result = check(root, runner.command);
    assert.equal(result.status, 1, result.stdout);
    assert.equal(result.payload.status, 'pending');
    assert.ok(result.payload.errors.some(message => message.includes(runner.file) && message.includes(runner.option)));
    assert.ok(!result.stdout.includes('segredo'));
    assert.equal(check(root).payload.status, 'pending');

    put(app, runner.file, '   // ' + runner.source);
    assert.equal(check(root, runner.command).payload.status, 'pending');
    put(app, runner.file, '   /* ' + runner.source + ' */');
    assert.equal(check(root, runner.command).payload.status, 'pending');
    put(app, runner.file, JSON.stringify(runner.source));
    assert.equal(check(root, runner.command).payload.status, 'pending');
    if (runner.label === 'Rust') {
      put(app, runner.file, `/* /* comentário aninhado */ ${runner.source} */`);
      assert.equal(check(root, runner.command).payload.status, 'pending');
      put(app, runner.file, `r#"texto com " e ${runner.source}"#`);
      assert.equal(check(root, runner.command).payload.status, 'pending');
    }
    put(app, runner.file, bootstrap);
    assert.equal(check(root, runner.command).payload.status, 'safe');

    put(app, runner.file, '');
    put(app, '.env.testing', 'DATABASE_URL="" # sem banco\n');
    assert.equal(check(root, runner.command).payload.status, 'safe');
    put(app, '.env.testing', 'DATABASE_URL=postgres://localhost/test\n');
    assert.equal(check(root, runner.command).payload.status, 'pending');
    if (runner.label === 'Rust') assert.equal(check(root, 'cargo nextest run').payload.status, 'pending');
  });
}

test('o gate do Rust reconhece a migration mesmo sem feature de banco ou URL', t => {
  const root = temporary(t);
  cpSync(join(ROOT, 'skills/tests/fixtures/laravel-rust'), root, { recursive: true });
  put(root, 'Cargo.toml', '[dependencies]\nlaravel-rust = "0.1"\n');
  rmSync(join(root, 'src/testing.rs'));
  assert.equal(check(root, 'cargo test').payload.status, 'pending');
});

for (const member of ['platform/apps/api', 'platform/apps/*']) {
  test('o gate verifica a feature de banco herdada do workspace: ' + member, t => {
    const root = temporary(t);
    const app = join(root, 'platform/apps/api');
    cpSync(join(ROOT, 'skills/tests/fixtures/laravel-rust'), app, { recursive: true });
    rmSync(join(app, 'database'), { recursive: true });
    rmSync(join(app, 'src/testing.rs'));
    put(root, 'Cargo.toml', `[workspace]\nmembers = [\n  '${member}', # API\n]\n[workspace.dependencies]\nlaravel-rust = { version = "0.1", features = ["database-sqlite"] }\n`);
    put(app, 'Cargo.toml', '[package]\nname = "app"\nversion = "0.1.0"\n[dependencies]\nlaravel-rust = { workspace = true }\n');
    for (const directory of [root, app]) {
      const result = check(directory, 'cargo test');
      assert.equal(result.payload.status, 'pending');
      assert.ok(result.payload.errors.some(message => message.includes('src/testing.rs') && message.includes('.refresh_database()')));
    }
    put(app, 'Cargo.toml', '[dependencies]\nlaravel-rust = "0.1"\n');
    assert.equal(check(root, 'cargo test').payload.status, 'safe');
  });
}

test('Laravel for Go recusa laravel migrate:fresh e permite migrate sem inspecionar migrations Go', t => {
  const root = temporary(t);
  cpSync(join(ROOT, 'skills/tests/fixtures/laravel-go'), root, { recursive: true });
  put(root, 'database/migrations/drop.go', 'DROP TABLE posts');
  for (const command of ['laravel migrate', 'go run . migrate']) {
    assert.equal(check(root, command).payload.status, 'safe');
  }
  const result = check(root, 'laravel migrate:fresh');
  assert.equal(result.status, 3);
  assert.equal(result.payload.status, 'ignored');
});

test('o gate verifica o runner solicitado quando a raiz tem Laravel Go e Rust', t => {
  const root = temporary(t);
  put(root, 'go.mod', 'require go.laravel.com v0.1.0\n');
  put(root, 'Cargo.toml', '[dependencies]\nlaravel-rust = "0.1"\n');
  put(root, '.env', 'DATABASE_URL=postgres://localhost/dev\n');
  put(root, 'tests/tests.go', 'laraveltest.RefreshDatabase,');

  for (const command of ['go test ./...', 'go run . migrate']) {
    assert.equal(check(root, command).payload.status, 'safe');
  }
  for (const command of ['cargo test', 'cargo nextest run', 'cargo run -- migrate', 'laravel migrate']) {
    const result = check(root, command);
    assert.equal(result.payload.status, 'pending');
    assert.match(result.payload.errors.join(' '), /src\/testing\.rs/u);
  }
});

test('#59: comandos do Rails que apagam o banco são recusados', t => {
  const root = fixture(t, separate);
  for (const command of ['bin/rails db:drop', 'rails db:reset', 'bundle exec rails db:setup', 'rake db:rollback', 'rails db:migrate:down VERSION=1', 'rails db:migrate:reset', 'rails db:truncate_all', 'bin/rails db:schema:load', 'RAILS_ENV=development rails db:schema:load']) assert.equal(check(root, command).status, 3, command);
  for (const command of ['RAILS_ENV=test bin/rails db:migrate', 'rails db:migrate:status', 'RAILS_ENV=test bin/rails db:schema:load']) assert.equal(check(root, command).status, 0, command);
});
