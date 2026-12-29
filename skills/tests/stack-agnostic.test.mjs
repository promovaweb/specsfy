/**
 * Specsfy agnóstico de stack (29/12/2026): a detecção, a proteção do banco e o
 * texto do método não supõem Laravel. Laravel continua com o mesmo
 * comportamento, como uma stack entre outras.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, node, put, read, temporary } from '../../tests/helpers.mjs';

const scripts = join(ROOT, 'skills/specsfy-setup/scripts');

/** Roda o inspect_interface e devolve o bloco `stack`. */
function stackOf(root) {
  const result = node(join(scripts, 'inspect_interface.mjs'), ['--project', root]);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout).stack;
}

/** Roda o gate do banco com o ambiente controlado. */
function gate(root, command, databaseUrl) {
  const env = { ...process.env };
  delete env.DATABASE_URL;
  if (databaseUrl) env.DATABASE_URL = databaseUrl;
  const result = node(join(scripts, 'check_database_safety.mjs'), ['--project', root, '--json', ...(command ? ['--command', command] : [])], { env });
  return { code: result.status, stdout: result.stdout, ...JSON.parse(result.stdout) };
}

const pkg = (dependencies) => JSON.stringify({ dependencies });

/** Cria um projeto temporário com os arquivos informados. */
function project(t, files) {
  const root = temporary(t);
  for (const [path, content] of Object.entries(files)) put(root, path, content);
  return root;
}

const DETECTION = [
  ['rails', root => { put(root, 'Gemfile', 'source "https://rubygems.org"\ngem "rails", "~> 8.1"\ngem "inertia_rails"\n'); }, 'rails', 'inertia-react', 'app/frontend/pages'],
  ['nextjs', root => put(root, 'package.json', pkg({ next: '16', react: '19' })), 'nextjs', 'nextjs', 'app'],
  ['tanstack-start', root => put(root, 'package.json', pkg({ '@tanstack/react-start': '1', react: '19' })), 'tanstack-start', 'tanstack-start', 'src/routes'],
  ['react-router', root => put(root, 'package.json', pkg({ '@react-router/dev': '8', react: '19' })), 'react-router', 'react-router', 'app/routes'],
  ['nestjs', root => put(root, 'package.json', pkg({ '@nestjs/core': '12', react: '19' })), 'nestjs', 'react', 'src/pages'],
  ['cloudflare-workers', root => { put(root, 'wrangler.jsonc', '{}'); put(root, 'package.json', pkg({ hono: '5', react: '19' })); }, 'cloudflare-workers', 'react', 'src/pages'],
  ['Next.js no Workers continua nextjs', root => { put(root, 'wrangler.jsonc', '{}'); put(root, 'package.json', pkg({ next: '16', '@opennextjs/cloudflare': '1' })); }, 'nextjs', 'nextjs', 'app'],
  ['bun', root => { put(root, 'bun.lock', ''); put(root, 'package.json', pkg({ react: '19' })); }, 'bun', 'react', 'src/pages'],
  ['go', root => put(root, 'go.mod', 'module example.com/loja\n\ngo 1.27\n'), 'go', null, 'web/src/pages'],
  ['laravel-go mantém o id', root => put(root, 'go.mod', 'module example.com/loja\n\nrequire go.laravel.com v0.2.0\n'), 'laravel-go', null, 'resources/js/pages'],
  ['rust', root => put(root, 'Cargo.toml', '[package]\nname = "loja"\n[dependencies]\naxum = "0.8"\n'), 'rust', null, 'web/src/pages'],
  ['fastapi', root => put(root, 'pyproject.toml', '[project]\ndependencies = ["fastapi[standard]>=0.170"]\n'), 'fastapi', null, 'frontend/src/pages'],
  ['django', root => put(root, 'requirements.txt', 'Django>=6.1\n'), 'django', null, 'frontend/src/pages'],
  ['dotnet', root => put(root, 'Api/Api.csproj', '<Project Sdk="Microsoft.NET.Sdk.Web"></Project>'), 'dotnet', null, undefined],
  ['spring-boot', root => put(root, 'pom.xml', '<parent><artifactId>spring-boot-starter-parent</artifactId></parent>'), 'spring-boot', null, undefined],
  ['Laravel tem precedência', root => { put(root, 'artisan', '<?php\n'); put(root, 'Gemfile', 'gem "rails"\n'); put(root, 'package.json', pkg({ '@inertiajs/react': '3', react: '19' })); }, 'laravel-php', 'inertia-react', 'resources/js/pages'],
];

for (const [name, setup, backend, frontend, pages] of DETECTION) {
  test(`detecção da stack: ${name}`, t => {
    const root = temporary(t);
    setup(root);
    const stack = stackOf(root);
    assert.equal(stack.backend, backend);
    assert.equal(stack.frontend, frontend);
    assert.equal(stack.paths.pages, pages);
    assert.equal(stack.source, 'detected');
});
}

test('sem marcador, a stack fica vazia em vez de cair em Laravel', t => {
  const root = temporary(t);
  put(root, 'README.md', '# vazio\n');
  const stack = stackOf(root);
  assert.equal(stack.backend, null);
  assert.equal(stack.source, 'none');
});

test('id livre declarado vale como está e stack.paths sobrepõe o padrão dentro da raiz', t => {
  const root = temporary(t);
  put(root, 'package.json', pkg({ next: '16' }));
  put(root, '.specsfy/project.json', JSON.stringify({ stack: { backend: 'phoenix', frontend: 'react', paths: { pages: './assets/js/pages/', css: '../fora.css' }, commands: { test: 'mix test', build: 'a\nb' } } }));
  const stack = stackOf(root);
  assert.equal(stack.backend, 'phoenix');
  assert.equal(stack.source, 'declared');
  assert.equal(stack.paths.pages, 'assets/js/pages');
  assert.equal(stack.paths.css, 'src/index.css', 'caminho fora da raiz é recusado e o padrão continua');
  assert.equal(stack.commands.test, 'mix test');
  assert.ok(stack.warnings.some(message => message.includes('stack.paths.css')));
  assert.ok(stack.warnings.some(message => message.includes('stack.commands.build')));
});

test('o STACK.md registra Rails, FastAPI e .NET sem supor Laravel', t => {
  const root = temporary(t);
  put(root, 'rails/Gemfile', 'gem "rails"\ngem "rspec-rails"\n');
  put(root, 'api/pyproject.toml', '[project]\ndependencies = ["fastapi"]\n');
  put(root, 'dotnet/Api.csproj', '<Project Sdk="Microsoft.NET.Sdk.Web"><ItemGroup><PackageReference Include="Microsoft.EntityFrameworkCore" /></ItemGroup></Project>');
  const result = node(join(scripts, 'update_stack.mjs'), ['--project', root]);
  assert.equal(result.status, 0, result.stderr);
  const stack = readFileSync(join(root, '.specsfy/STACK.md'), 'utf8');
  for (const row of ['| Framework | Ruby on Rails |', '| Testes | RSpec |', '| Framework | FastAPI |', '| Testes | pytest |', '| Framework | ASP.NET Core |', '| Persistência | Entity Framework Core |']) assert.ok(stack.includes(row), row + '\n' + stack);
  assert.ok(!stack.includes('Laravel'), stack);
});

// Rails: bloco test próprio, que se prova de teste e difere do development.
const railsYml = (test, development = 'storage/development.sqlite3') => `default: &default\n  adapter: sqlite3\ndevelopment:\n  <<: *default\n  database: ${development}\ntest:\n  <<: *default\n  database: ${test}\n`;
function rails(t, yml) {
  const root = temporary(t);
  put(root, 'Gemfile', 'gem "rails"\n');
  if (yml !== undefined) put(root, 'config/database.yml', yml);
  return root;
}
test('Rails: aceita o bloco test do rails new e recusa banco que não se prova de teste', t => {
  assert.equal(gate(rails(t, railsYml('storage/test.sqlite3')), 'bin/rails test').status, 'safe');
  assert.equal(gate(rails(t, railsYml('storage/development.sqlite3')), 'bin/rails test').status, 'pending');
  assert.equal(gate(rails(t, 'development:\n  database: loja_development\n'), 'bin/rails test').status, 'pending');
  assert.equal(gate(rails(t), 'bin/rails test').status, 'pending');
  const terminal = gate(rails(t, railsYml('storage/test.sqlite3')), 'bin/rails test', 'postgres://dev:segredo@localhost/loja_development');
  assert.equal(terminal.status, 'pending');
  assert.ok(!terminal.stdout.includes('segredo'));
});
test('Rails: migration conferida só com RAILS_ENV=test e comandos destrutivos recusados', t => {
  const root = rails(t, railsYml('storage/test.sqlite3'));
  assert.equal(gate(root, 'bin/rails db:migrate').status, 'pending');
  assert.equal(gate(root, 'bin/rails db:migrate RAILS_ENV=test').status, 'safe');
  for (const command of ['bin/rails db:drop', 'rails db:reset', 'rails db:purge']) assert.equal(gate(root, command).code, 3, command);
});

test('Django: o banco test_ do framework é aceito e um TEST NAME de desenvolvimento é recusado', t => {
  const root = temporary(t);
  put(root, 'requirements.txt', 'django\n');
  put(root, 'loja/settings.py', 'DATABASES = {"default": {"ENGINE": "django.db.backends.postgresql", "NAME": "loja"}}\n');
  assert.equal(gate(root, 'python manage.py test').status, 'safe');
  put(root, 'loja/settings.py', 'DATABASES = {"default": {"NAME": "loja", "TEST": {"NAME": "loja"}}}\n');
  assert.equal(gate(root, 'pytest').status, 'pending');
  for (const command of ['python manage.py flush', 'python manage.py reset_db']) assert.equal(gate(root, command).code, 3, command);
});

/** Projeto Next.js com Prisma e o .env de desenvolvimento. */
function prisma(t, test) {
  const root = temporary(t);
  put(root, 'package.json', pkg({ next: '16', '@prisma/client': '7', prisma: '7' }));
  put(root, '.env', 'DATABASE_URL=postgres://dev:segredo@localhost:5432/loja\n');
  if (test) put(root, '.env.test', `DATABASE_URL=${test}\n`);
  return root;
}
test('Prisma e Node: exigem DATABASE_URL de teste em .env.test, diferente do .env', t => {
  const missing = gate(prisma(t), 'npm test');
  assert.equal(missing.status, 'pending');
  assert.match(missing.errors.join(' '), /\.env\.test/);
  assert.ok(!missing.stdout.includes('segredo'));
  assert.equal(gate(prisma(t, 'postgres://localhost:5432/loja_test'), 'npm test').status, 'safe');
  assert.equal(gate(prisma(t, 'file:./test.db'), 'npx vitest run').status, 'safe');
  assert.equal(gate(prisma(t, 'postgres://localhost:5432/loja'), 'npm test').status, 'pending');
  assert.equal(gate(prisma(t, 'postgres://localhost:5432/loja_test'), 'npm test', 'postgres://localhost:5432/loja').status, 'pending');
});
test('Prisma e Drizzle: migrate dev pende, deploy passa e os destrutivos são recusados', t => {
  const root = prisma(t, 'postgres://localhost:5432/loja_test');
  assert.equal(gate(root, 'npx prisma migrate dev').status, 'pending');
  assert.equal(gate(root, 'npx prisma migrate deploy').status, 'safe');
  for (const command of ['npx prisma migrate reset', 'npx prisma db push --accept-data-loss', 'npx drizzle-kit push --force', 'npx drizzle-kit drop']) assert.equal(gate(root, command).code, 3, command);
});
test('projeto Node sem banco segue seguro', t => {
  const root = temporary(t);
  put(root, 'package.json', pkg({ next: '16', react: '19' }));
  assert.equal(gate(root, 'npm test').status, 'safe');
});

test('Rust com sqlx: exige #[sqlx::test] e recusa sqlx database drop', t => {
  const root = temporary(t);
  put(root, 'Cargo.toml', '[package]\nname = "loja"\n[dependencies]\nsqlx = { version = "0.9", features = ["postgres"] }\n');
  put(root, 'migrations/0001_init.sql', 'CREATE TABLE itens (id INT);');
  put(root, 'tests/itens.rs', '#[tokio::test]\nasync fn lista() { let pool = PgPool::connect(&std::env::var("DATABASE_URL").unwrap()).await; }\n');
  assert.equal(gate(root, 'cargo test').status, 'pending');
  put(root, 'tests/itens.rs', '#[sqlx::test]\nasync fn lista(pool: PgPool) { }\n');
  assert.equal(gate(root, 'cargo test').status, 'safe');
  for (const command of ['sqlx database drop', 'sqlx database reset', 'sqlx migrate revert']) assert.equal(gate(root, command).code, 3, command);
});

test('ASP.NET Core com EF Core: exige banco isolado e recusa EnsureDeleted e database drop', t => {
  const root = temporary(t);
  put(root, 'Api/Api.csproj', '<Project Sdk="Microsoft.NET.Sdk.Web"><ItemGroup><PackageReference Include="Microsoft.EntityFrameworkCore" /></ItemGroup></Project>');
  put(root, 'Api.Tests/ItensTests.cs', '[Fact]\npublic void Lista() { }\n');
  assert.equal(gate(root, 'dotnet test').status, 'pending');
  put(root, 'Api.Tests/appsettings.Testing.json', JSON.stringify({ ConnectionStrings: { Default: 'Server=localhost;Database=loja_test' } }));
  assert.equal(gate(root, 'dotnet test').status, 'safe');
  put(root, 'Api.Tests/ItensTests.cs', '[Fact]\npublic void Lista() { db.Database.EnsureDeleted(); }\n');
  assert.equal(gate(root, 'dotnet test').status, 'pending');
  put(root, 'Api.Tests/ItensTests.cs', '[Fact]\npublic void Lista() { options.UseInMemoryDatabase("x"); db.Database.EnsureDeleted(); }\n');
  assert.equal(gate(root, 'dotnet test').status, 'safe');
  assert.equal(gate(root, 'dotnet ef database drop --force').code, 3);
});

test('Spring Boot com Flyway: exige datasource de teste e recusa clean', t => {
  const root = temporary(t);
  put(root, 'pom.xml', '<artifactId>spring-boot-starter-parent</artifactId>');
  put(root, 'src/main/resources/application.properties', 'spring.datasource.url=jdbc:postgresql://localhost/loja\n');
  assert.equal(gate(root, './mvnw test').status, 'pending');
  put(root, 'src/test/resources/application.properties', 'spring.datasource.url=jdbc:h2:mem:loja\n');
  assert.equal(gate(root, './mvnw test').status, 'safe');
  put(root, 'src/main/resources/application.properties', 'spring.flyway.clean-disabled=false\n');
  assert.equal(gate(root, './mvnw test').status, 'pending');
  assert.equal(gate(root, 'flyway clean').code, 3);
});

test('Cloudflare Workers: pool oficial do Vitest aceito, D1 remoto recusado', t => {
  const root = temporary(t);
  put(root, 'wrangler.jsonc', '{}');
  put(root, 'package.json', pkg({ hono: '5', react: '19', '@cloudflare/vitest-plugin': '1' }));
  assert.equal(gate(root, 'npm test').status, 'safe');
  assert.equal(gate(root, 'npx wrangler d1 migrations apply loja --local').status, 'safe');
  for (const command of ['npx wrangler d1 migrations apply loja --remote', 'npx wrangler d1 execute loja --remote --command "SELECT 1"', 'npx wrangler d1 delete loja']) assert.equal(gate(root, command).code, 3, command);
});

test('Go puro: migrations sem banco de teste pendem; SQLite em memória passa; goose reset é recusado', t => {
  const root = temporary(t);
  put(root, 'go.mod', 'module example.com/loja\n');
  put(root, 'migrations/0001_init.sql', 'CREATE TABLE itens (id INT);');
  assert.equal(gate(root, 'go test ./...').status, 'pending');
  put(root, '.env.test', 'DATABASE_URL=sqlite::memory:\n');
  assert.equal(gate(root, 'go test ./...').status, 'safe');
  assert.equal(gate(root, 'goose -dir migrations reset').code, 3);
});

test('Laravel em PHP continua igual: RefreshDatabase fora do SQLite em memória é recusado', t => {
  const root = temporary(t);
  put(root, 'artisan', '<?php\n');
  put(root, '.env', 'DB_CONNECTION=mysql\nDB_DATABASE=loja\n');
  put(root, '.env.testing', 'APP_ENV=testing\nDB_CONNECTION=mysql\nDB_DATABASE=loja_test\n');
  put(root, 'tests/Feature/ItemTest.php', '<?php\nuse Illuminate\\Foundation\\Testing\\RefreshDatabase;\n');
  assert.equal(gate(root, 'php artisan test').code, 3);
  put(root, 'tests/Feature/ItemTest.php', '<?php\n');
  assert.equal(gate(root, 'php artisan test').status, 'safe');
});

test('verify_evidence reconhece os comandos de migration das novas stacks e recusa D1 remoto', t => {
  const verifier = join(ROOT, 'skills/specsfy-06-implement/scripts/verify_evidence.mjs');
  const check = (file, commands) => {
    const root = temporary(t);
    put(root, file, 'CREATE TABLE itens (id INT);');
    const evidence = { task: 'T001', refs: ['FR-001'], files: [file], commands: commands.map(run => ({ run, exit: 0 })) };
    put(root, 'spec.md', '| Evidence Contract | 1 |\n- **FR-001**: Persistir.\n- [x] T001 [CODE] [MIGRATION] Criar ' + file + ' — Refs: FR-001 — Depends: none\n<!-- specsfy:evidence ' + JSON.stringify(evidence) + ' -->\n');
    return node(verifier, [join(root, 'spec.md'), root, '--json']).status;
  };
  assert.equal(check('migrations/0001_init.sql', ['sqlx migrate run', 'sqlx migrate info']), 0);
  assert.equal(check('Migrations/20261229_Init.cs', ['dotnet ef database update', 'dotnet ef migrations list']), 0);
  assert.equal(check('loja/migrations/0001_initial.py', ['python manage.py migrate', 'python manage.py showmigrations']), 0);
  assert.equal(check('migrations/0001_init.sql', ['npx wrangler d1 migrations apply loja --local', 'npx wrangler d1 migrations list loja --local']), 0);
  assert.equal(check('migrations/0001_init.sql', ['npx wrangler d1 migrations apply loja --remote', 'npx wrangler d1 migrations list loja']), 1);
  assert.equal(check('db/migrate/20261229_create_itens.rb', ['bin/rails db:migrate RAILS_ENV=test', 'bin/rails db:migrate:status RAILS_ENV=test']), 0);
});

// Texto do método: nada de padrão fixo de backend nem caminho do Laravel sem alternativa.
const METHOD_EXCLUDED = /(?:^|\/)(?:specsfy-deploy|examples|templates|tests)(?:\/|$)|references\/specialists[^/]*\.md$/u;
function methodFiles(directory = join(ROOT, 'skills'), prefix = 'skills') {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = `${prefix}/${entry.name}`;
    if (METHOD_EXCLUDED.test(path)) return [];
    if (entry.isDirectory()) return methodFiles(join(directory, entry.name), path);
    return /\.(?:md|yaml)$/u.test(entry.name) ? [path] : [];
});
}

test('o método não supõe Laravel: sem stack padrão fixa nem Inertia obrigatório', () => {
  const forbidden = [
    /Inertia React \+ Tailwind 4/u,
    /across (?:all three|Laravel PHP, Laravel for Go,? and Laravel for Rust)/u,
    /\((?:`?Laravel PHP`?, `?Laravel for Go`?,? (?:or|ou) `?Laravel for Rust`?)\)/u,
    /padrão único do Specsfy/u,
    /exige Inertia/u,
    /mandatory for Specsfy 2\.0 mockups/u,
  ];
  for (const file of methodFiles()) {
    const text = read(file);
    for (const pattern of forbidden) assert.ok(!pattern.test(text), `${file}: ${pattern}`);
  }
});

test('caminho resources/js no método sempre vem com a alternativa de stack.paths', () => {
  for (const file of methodFiles()) {
    const text = read(file);
    if (text.includes('resources/js/')) assert.ok(text.includes('stack.paths'), file);
  }
});

test('tecnologia do MVP apresenta opções conforme o produto, com React em todas', () => {
  const skill = read('skills/specsfy-mvp-technology/SKILL.md') + read('skills/specsfy-mvp-technology/references/technology-baseline.md');
  for (const term of ['Ruby on Rails', 'Laravel', 'Next.js', 'TanStack Start', 'Hono', 'Cloudflare', 'Go', 'Rust', 'FastAPI', 'Django', 'NestJS', 'ASP.NET Core', 'Spring Boot', 'React', 'recommended first']) assert.ok(skill.includes(term), term);
  assert.match(skill, /Do not present one stack as the Specsfy default/u);
});

test('contrato central descreve a stack declarada e a proteção do banco em cada stack', () => {
  const spec = read('skills/Spec.md');
  for (const term of ['## Stack do projeto', 'stack.backend', 'stack.paths', 'stack.commands', '`rails`', '`cloudflare-workers`', '`spring-boot`']) assert.ok(spec.includes(term), term);
  for (const stack of ['| Rails |', '| Django |', '| Rust com sqlx |', '| ASP.NET Core com EF Core |', '| Spring Boot com Flyway |', '| Cloudflare Workers |']) assert.ok(spec.includes(stack), stack);
  assert.match(spec, /`RefreshDatabase` e `DatabaseMigrations` são aceitos somente\ncom SQLite em memória/u);
});

const STACK_PAGES = ['rails', 'nextjs', 'cloudflare-workers', 'go', 'rust', 'bun', 'python'];
test('primeiro projeto vale para qualquer stack e aponta a página de cada uma', () => {
  const guide = read('docs/user/getting-started.md');
  assert.ok(guide.split('\n').length <= 401);
  for (const term of ['php artisan', 'composer ', '.env.testing\n']) assert.ok(!guide.includes(term), term);
  assert.ok(guide.includes('](laravel.md)'));
  for (const page of STACK_PAGES) assert.ok(guide.includes(`](stacks/${page}.md)`), page);
});

test('cada página de stack cobre criar, declarar, mockup, banco de teste, testar e entregar', () => {
  for (const page of STACK_PAGES) {
    const path = `docs/user/stacks/${page}.md`;
    assert.ok(existsSync(join(ROOT, path)), path);
    const text = read(path);
    assert.ok(text.split('\n').length <= 401, path);
    for (const section of ['## Criar o projeto', '## Declarar a stack', '## Mockup', '## Banco de teste', '## Testar', '## Entregar']) assert.ok(text.includes(section), `${path}: ${section}`);
    for (const command of ['specsfy project init', '--backend ', 'specsfy gate database', 'specsfy mockup init']) assert.ok(text.includes(command), `${path}: ${command}`);
    for (const [, anchor] of text.matchAll(/\]\(#([\w-]+)\)/gu)) {
      const headings = [...text.matchAll(/^## (.+)$/gmu)].map(([, title]) => title.toLowerCase().replace(/[^\p{L}\p{N} -]/gu, '').replaceAll(' ', '-'));
      assert.ok(headings.includes(anchor), `${path}: #${anchor}`);
    }
  }
  for (const page of ['skills-manager', 'deploy-cloudflare']) assert.ok(read(`docs/user/${page}.md`).split('\n').length <= 401, page);
});

test('README apresenta o Specsfy como agnóstico de stack', () => {
  const readme = read('README.md');
  assert.match(readme, /agnóstico de stack/u);
  for (const term of ['Ruby\non Rails', 'Next.js', 'Cloudflare\nWorkers', 'FastAPI', 'Spring Boot']) assert.ok(readme.includes(term), term);
});

test('nome de banco que só contém as letras de "test" ou se chama memory não se prova de teste', async () => {
  const { databaseIdentity } = await import('../specsfy-setup/scripts/database_stacks.mjs');
  for (const url of ['postgres://h/latest', 'postgres://h/contest_prod', 'postgres://h/greatest', 'mysql://h/memory', 'Server=h;Database=Attestation']) {
    assert.equal(databaseIdentity(url).test, false, url);
  }
  for (const url of ['postgres://h/loja_test', 'postgres://h/test_loja', 'postgres://h/loja-testing', 'file:./test.db', 'sqlite::memory:', 'jdbc:h2:mem:x', 'Server=h;Database=Loja.Tests', 'Server=h;Database=LojaTest', 'file:x?mode=memory']) {
    assert.equal(databaseIdentity(url).test, true, url);
  }
});

test('Rails com banco de nome parecido com teste fica pendente', (t) => {
  assert.equal(gate(rails(t, railsYml('storage/latest.sqlite3')), 'bin/rails test').status, 'pending');
});

test('Workers com binding remoto fica pendente: o teste alcançaria o recurso publicado', (t) => {
  const root = project(t, {
    'package.json': pkg({ '@cloudflare/vitest-plugin': '1.8.3' }),
    'wrangler.jsonc': '{ "d1_databases": [{ "binding": "DB", "remote": true }] }',
});
  assert.equal(gate(root, 'npm test').status, 'pending');
});

test('driver de banco sem DATABASE_URL de teste fica pendente em Go, Python e Rust sem sqlx', (t) => {
  const cases = [
    [{ 'go.mod': 'module loja\n\ngo 1.27\n\nrequire github.com/jackc/pgx/v5 v5.7.0\n' }, 'go test ./...'],
    [{ 'pyproject.toml': '[project]\nname = "loja"\ndependencies = ["fastapi", "sqlalchemy>=2"]\n' }, 'uv run pytest'],
    [{ 'Cargo.toml': '[package]\nname = "loja"\n\n[dependencies]\ntokio-postgres = "0.7"\n' }, 'cargo test'],
  ];
  for (const [files, command] of cases) {
    const missing = project(t, files);
    assert.equal(gate(missing, command).status, 'pending', command);
    assert.equal(gate(project(t, { ...files, '.env.test': 'DATABASE_URL=postgres://localhost/loja_test\n' }), command).status, 'safe', command);
  }
});

test('Problema 10: resíduos de Laravel/PHP removidos em setup, installation.md, templates/Spec.md e specsfy-specialist-testing', () => {
  const setupSkill = read('skills/specsfy-setup/SKILL.md');
  assert.match(setupSkill, /Laravel com Vite, confira `public\/build\/manifest\.json`/u);
  assert.doesNotMatch(setupSkill, /Em projeto com Vite, confira `public\/build\/manifest\.json`/u);

  const installDoc = read('docs/user/installation.md');
  assert.match(installDoc, /specsfy skills list --catalog/u);
  assert.match(installDoc, /skills instaladas/iu);

  const specTemplate = read('skills/templates/Spec.md');
  assert.doesNotMatch(specTemplate, /tests\/Feature\/RecursoTest\.php|app\/Services\/RecursoService\.php|um caso Pest falhando/u);

  const testingSkill = read('specialists/specsfy-specialist-testing/SKILL.md');
  for (const runner of ['go test', 'cargo test', 'bun test', 'pytest', 'RSpec', 'dotnet test', 'JUnit 5']) {
    assert.ok(testingSkill.includes(runner), `specsfy-specialist-testing/SKILL.md deve cobrir ${runner}`);
  }
  const catalog = JSON.parse(read('specialists/catalog.json')).skills;
  const testingEntry = catalog.find((item) => item.name === 'specsfy-specialist-testing');
  assert.ok(testingEntry);
  for (const runner of ['go test', 'cargo test', 'pytest', 'bun test']) {
    assert.ok(testingEntry.description.includes(runner), `catalog.json description de testing deve citar ${runner}`);
  }
});

test('Acréscimo Rails (P1 e P8): guia Rails usa app/javascript e avisa Ruby; Tasks.md sem PHP; 4 atos em skills e guia', () => {
  const railsDoc = read('docs/user/stacks/rails.md');
  assert.ok(railsDoc.includes('app/javascript'), 'rails.md deve citar app/javascript');
  assert.ok(railsDoc.includes('config/vite.json') && railsDoc.includes('sourceCodeDir'), 'rails.md deve citar sourceCodeDir de config/vite.json');
  assert.match(railsDoc, /Ruby 3\.2 ou mais novo/u, 'rails.md deve dizer a versão mínima do Ruby');
  assert.match(railsDoc, /3\.3\.0\*\* falha/u, 'rails.md deve avisar sobre a falha do Ruby 3.3.0');

  const tasksTemplate = read('skills/templates/Tasks.md');
  assert.doesNotMatch(tasksTemplate, /tests\/Feature\/RecursoTest\.php|app\/Services\/RecursoService\.php|um caso Pest falhando/u);

  const updateSkill = read('skills/specsfy-update-spec/SKILL.md');
  assert.match(updateSkill, /Ato II \(Mockup\)/u);
  assert.match(updateSkill, /somente Ato III \(Planejar\)/u);
  assert.doesNotMatch(updateSkill, /\| somente Ato II \|/u);
  assert.doesNotMatch(updateSkill, /solução, tarefas ou estratégia de testes \| reabra desde o Ato II\b/u);

  const specDoc = read('skills/Spec.md');
  assert.match(specDoc, /## Quatro atos e estado/u);
  assert.doesNotMatch(specDoc, /## Três atos e estado/u);

  for (const docPath of ['docs/user/update-spec.md', 'docs/user/advanced-usage.md', 'docs/user/examples.md', 'docs/user/panel.md']) {
    const doc = read(docPath);
    assert.doesNotMatch(doc, /reabre o Ato II e o Ato III|O Ato II registra as tarefas|Ato II · Projetar e\s+provar|solução, tarefas ou testes \| atualiza a spec e reabre o Ato II\b/u, docPath);
  }
});
