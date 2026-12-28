/** Reproduções Node.js dos relatos de GitHub, sempre em projetos temporários. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, cpSync, rmSync, symlinkSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const skills = process.env.SPECSFY_TEST_SKILLS_ROOT ?? resolve(dirname(fileURLToPath(import.meta.url)), '..');
const script = (skill, name) => join(skills, skill, 'scripts', name + '.mjs');
function temporary(t) {
  const root = mkdtempSync(join(tmpdir(), 'specsfy-github-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}
function put(root, path, content) {
  const target = join(root, path); mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content); return target;
}
function run(path, args, cwd) {
  return spawnSync(process.execPath, [path, ...args], { encoding: 'utf8', cwd });
}

test('#47: review encontra comprovação na raiz nos dois layouts de specs', (t) => {
  const root = temporary(t);
  put(root, 'config/database.php', '<?php');
  const content = '- **FR-001**: Validar conexão.\n- **FIND-SEC-001** [P2] [Resolved] Conexão isolada — Refs: FR-001 — Evidence: config/database.php:1 — Effect: Confere o destino — Suggestion: Preservar teste\n';
  for (const layout of ['specs/completed/0001-banco/spec.md', 'specs/0002-banco/spec.md']) {
    const spec = put(root, layout, content);
    const result = run(script('specsfy-04-validate', 'review_findings'), [spec, '--json'], root);
    assert.equal(result.status, 0, result.stdout + result.stderr);
  }
});

test('review usa a raiz do projeto exportado ou a raiz explícita', t => {
  const root = temporary(t);
  put(root, '.specsfy/STACK.md', '# Stack');
  put(root, 'src/evidence.ts', 'export const evidence = true;');
  const content = '- **FR-001**: Validar conexão.\n- **FIND-SEC-001** [P2] [Resolved] Conexão isolada — Refs: FR-001 — Evidence: src/evidence.ts:1 — Effect: Confere o destino — Suggestion: Preservar teste\n';
  const spec = put(root, 'exported/nested/feature/spec.md', content);
  for (const flags of [[], ['--root', root]]) {
    const result = run(script('specsfy-04-validate', 'review_findings'), [spec, ...flags, '--json'], dirname(root));
    assert.equal(result.status, 0, result.stdout + result.stderr);
  }
});

test('#43: atualizar stack preserva pipes escapados e texto humano', (t) => {
  const root = temporary(t);
  const row = '| Banco | PostgreSQL, credencial `PG \\| Main` | `workflow.json` |';
  put(root, '.specsfy/STACK.md', '# Contexto humano\n\n<!-- specsfy:stack:start -->\n| Camada | Tecnologia | Evidência |\n| --- | --- | --- |\n' + row + '\n<!-- specsfy:stack:end -->\n');
  const result = run(script('specsfy-setup', 'update_stack'), ['--project', root], root);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(readFileSync(join(root, '.specsfy/STACK.md'), 'utf8').includes(row));
  assert.equal(run(script('specsfy-setup', 'update_stack'), ['--project', root], root).stdout, '');
});

test('#36 / PR #12: setup instalado em caminho com espaços e acentos é idempotente', (t) => {
  const root = temporary(t);
  const installation = join(root, 'instalação com espaços');
  cpSync(join(skills, 'specsfy-setup'), join(installation, 'specsfy-setup'), { recursive: true });
  cpSync(join(skills, 'templates'), join(installation, 'templates'), { recursive: true });
  const consumer = join(root, 'consumidor'); mkdirSync(consumer);
  const setup = join(installation, 'specsfy-setup/scripts/setup_context.mjs');
  const first = run(setup, ['--project', consumer], root);
  assert.equal(first.status, 0, first.stdout + first.stderr);
  assert.ok(readFileSync(join(consumer, 'AGENTS.md'), 'utf8').includes('specsfy:framework:start'));
  const second = run(setup, ['--project', consumer], root);
  assert.equal(second.status, 0, second.stderr); assert.equal(second.stdout, '');
});

test('#35: inspetor ignora ambientes virtuais e reconhece código e rotas no Hub', (t) => {
  const root = temporary(t);
  put(root, 'manager/package.json', '{"dependencies":{"react":"1"}}');
  put(root, 'manager/src/App.tsx', 'export const App = () => <Route path="/" />;');
  put(root, 'worker/venv_test/tests/test_noise.py', 'pass');
  put(root, '.agents/skills/example/src/fake.ts', 'export const fake = true;');
  const result = run(script('specsfy-setup', 'inspect_project'), ['--project', root], root);
  assert.equal(result.status, 0, result.stderr);
  const payload = JSON.parse(result.stdout);
  assert.deepEqual(payload.source_groups.application, ['manager/src/App.tsx']);
  assert.deepEqual(payload.source_groups.routes, ['manager/src/App.tsx']);
  assert.equal(payload.totals.tests, 0);
});

test('#37: monitor descobre repositório filho sem promover a raiz confirmada', (t) => {
  const root = temporary(t);
  const child = join(root, 'manager'); mkdirSync(child);
  execFileSync('git', ['init', '--quiet', child]);
  put(child, 'src/App.tsx', 'export const App = () => null;');
  const result = run(script('specsfy-setup', 'monitor_context'), ['--project', root, '--check', '--json'], root);
  assert.equal(result.status, 1, result.stderr);
  const payload = JSON.parse(result.stdout);
  assert.ok(payload.changed_paths.includes('manager/src/App.tsx'));
  assert.ok(payload.application_changes.includes('manager/src/App.tsx'));
  assert.equal(payload.status, 'pending');
});


test('#33 / PR #38: verify usa a política Draft sem afrouxar estados definidos', (t) => {
  const root = temporary(t);
  mkdirSync(join(root, '.agents'));
  symlinkSync(skills, join(root, '.agents/skills'), 'dir');
  put(root, 'specs/draft/0001-futura/spec.md', readFileSync(join(skills, 'examples/Spec.md'), 'utf8').replace('Dependências, falhas possíveis e suposições', 'Dependências, riscos e suposições'));
  const result = run(script('specsfy-04-validate', 'verify_repo'), [root, '--json'], root);
  const payload = JSON.parse(result.stdout);
  const validation = payload.checks.find((item) => item.name.startsWith('spec:'));
  assert.ok(validation.command.includes('--allow-draft'));
  assert.equal(validation.status, 'passed', validation.detail);
});

test('#21 / PRs #8, #22, #24, #50: prosa portuguesa não vira marcador pendente', (t) => {
  const root = temporary(t);
  const base = readFileSync(join(skills, 'examples/Spec.md'), 'utf8')
    .replace('| Status | Draft |', '| Status | Defined |')
    .replace('| Definition Gate | Pending |', '| Definition Gate | Passed |');
  for (const sentence of ['Todo texto usa o método correto.', 'MÉTODO útil', ' TODO: corrigir', 'FIXME', '[needs clarification: falta]']) {
    const spec = put(root, 'spec.md', base + '\n' + sentence);
    const result = run(script('specsfy-04-validate', 'validate_spec'), [spec, '--json'], root);
    const errors = JSON.parse(result.stdout).errors;
    assert.equal(errors.includes('Marcadores não resolvidos.'), /TODO:|FIXME|needs clarification/.test(sentence), sentence);
  }
});

test('#11 e #21 / PR #40: a spec só recebe marcadores dos testes declarados, inclusive mjs e cjs', (t) => {
  const root = temporary(t);
  const definitions = '#### US-001 Exemplo\n#### AC-001 Aceite\n- **FR-001**: Responder.\n- **NFR-001**: Rápido.\n';
  const spec = put(root, 'specs/completed/0001-a/spec.md', definitions + '- [x] T001 [TEST] [TDD] Caso em tests/a.test.mjs e tests/a.test.cjs — Refs: US-001, FR-001, NFR-001, AC-001 — Depends: none\n');
  const marker = '// SPECSFY: US-001 FR-001 NFR-001 AC-001\n';
  put(root, 'tests/a.test.mjs', marker.repeat(2)); put(root, 'tests/a.test.cjs', marker);
  const arguments_ = [spec, root, '--json'];
  const before = JSON.parse(run(script('specsfy-06-implement', 'check_traceability'), arguments_, root).stdout);
  put(root, 'tests/b.test.ts', marker.repeat(3) + '// SPECSFY: FR-999\n');
  const result = run(script('specsfy-06-implement', 'check_traceability'), arguments_, root);
  const after = JSON.parse(result.stdout);
  assert.equal(result.status, 0, result.stdout);
  assert.equal(after.files_scanned, 2);
  assert.deepEqual(after.case_counts, before.case_counts);
  assert.deepEqual(after.orphan_markers, []);
});

test('#25: stack registra manifests aninhados e ignora diretório descartado pelo Git', (t) => {
  const root = temporary(t);
  execFileSync('git', ['init', '--quiet', root]);
  put(root, '.gitignore', 'descartado/\n');
  put(root, 'package.json', '{"name":"raiz"}');
  put(root, 'episodes/editor/package.json', '{"dependencies":{"react":"1","typescript":"1"}}');
  put(root, 'worker/pyproject.toml', '[project]\nname="worker"\n');
  put(root, 'descartado/package.json', '{"dependencies":{"astro":"1"}}');
  const result = run(script('specsfy-setup', 'update_stack'), ['--project', root], root);
  assert.equal(result.status, 0, result.stderr);
  const stack = readFileSync(join(root, '.specsfy/STACK.md'), 'utf8');
  assert.ok(stack.includes('React') && stack.includes('Python') && stack.includes('episodes/editor/package.json'), stack);
  assert.ok(!stack.includes('Astro'));
});

test('#16: documentador inspeciona aplicação completa e identifica PHPUnit', (t) => {
  const root = temporary(t);
  put(root, 'composer.json', '{"require-dev":{"phpunit/phpunit":"^11"}}');
  put(root, 'composer.lock', '{"packages-dev":[{"name":"phpunit/phpunit","version":"11.5.0"}]}');
  put(root, '.agents/skills/example/Fake.tsx', 'export class ArtefatoDaSkill {}');
  for (let index = 0; index < 260; index++) put(root, `app/Modulo${String(index).padStart(3,'0')}.php`, '<?php class Modulo' + index + ' {}');
  const result = run(script('specsfy-documentator', 'build_documentation'), ['--project', root], root);
  assert.equal(result.status, 0, result.stderr);
  const application = readFileSync(join(root, 'docs/application.md'), 'utf8');
  assert.ok(application.includes('Modulo259.php'));
  assert.ok(!application.includes('ArtefatoDaSkill'));
  assert.ok(readFileSync(join(root, 'docs/testing.md'), 'utf8').includes('PHPUnit'));
  assert.equal(run(script('specsfy-documentator', 'build_documentation'), ['--project', root, '--check'], root).status, 0);
});


test('#25: setup confirma tecnologias dos repositórios filhos', (t) => {
  const root = temporary(t);
  put(root, 'manager/package.json', '{"dependencies":{"next":"1","react":"1"}}');
  put(root, 'worker/pyproject.toml', '[project]\nname="worker"\n');
  const result = run(script('specsfy-setup', 'setup_context'), ['--project', root], root);
  assert.equal(result.status, 0, result.stderr);
  const stack = readFileSync(join(root, '.specsfy/STACK.md'), 'utf8');
  assert.ok(stack.includes('Next.js') && stack.includes('Python'), stack);
});


for (const [migrationStatus, expected] of [['Ran', 'safe'], ['Pending', 'ignored'], ['unavailable', 'pending'], ['empty', 'ignored']]) {
  test('#46: migration histórica com estado ' + migrationStatus + ' resulta em ' + expected, (t) => {
    const root = temporary(t);
    put(root, 'artisan', '<?php');
    put(root, '.env', 'APP_ENV=local\nDB_CONNECTION=sqlite\nDB_DATABASE=development.sqlite\n');
    put(root, '.env.testing', 'APP_ENV=testing\nDB_CONNECTION=sqlite\nDB_DATABASE=:memory:\n');
    put(root, 'database/migrations/2026_01_01_000001_remove_legacy.php', '<?php public function up() { Schema::table("users", fn ($table) => $table->dropColumn("legacy")); } public function down() {}');
    const php = put(root, 'bin/php', '#!/usr/bin/env node\n' + (migrationStatus === 'unavailable'
      ? 'process.exit(2);\n'
      : migrationStatus === 'empty' ? 'process.exit(0);\n' : 'if(process.argv.slice(2).join(" ")!=="artisan migrate:status --env=testing --no-ansi")process.exit(4);console.log("  2026_01_01_000001_remove_legacy ........ [1] ' + migrationStatus + '");\n'));
    chmodSync(php, 0o755);
    const result = spawnSync(process.execPath, [script('specsfy-setup', 'check_database_safety'), '--project', root, '--command', 'php artisan migrate --env=testing', '--json'], {
      encoding: 'utf8', env: { ...process.env, PATH: join(root, 'bin') + delimiter + process.env.PATH },
    });
    assert.equal(JSON.parse(result.stdout).status, expected, result.stdout + result.stderr);
  });
}


test('PR #9: arquivo local é aceito e caminho externo é recusado', (t) => {
  const root = temporary(t);
  put(root, 'src/service.ts', 'export const result = true;');
  const record = {task:'T001', refs:['FR-001'], files:['src/service.ts'], commands:[{run:'npm test', exit:0}]};
  const content = (item) => '| Evidence Contract | 1 |\n- **FR-001**: Responder.\n- [x] T001 [CODE] Implementar src/service.ts — Refs: FR-001 — Depends: none\n<!-- specsfy:evidence ' + JSON.stringify(item) + ' -->\n';
  const spec = put(root, 'spec.md', content(record));
  const verifier = script('specsfy-06-implement', 'verify_evidence');
  assert.equal(run(verifier,[spec,root,'--json'],root).status,0);
  put(root, 'spec.md', content({...record, files:['../externo.ts']}));
  assert.equal(run(verifier,[spec,root,'--json'],root).status,1);
});

test('PR #19: inspeção da interface não esgota rotas e componentes com arquivos anteriores', (t) => {
  const root = temporary(t);
  for(let index=0;index<90;index++) put(root,'aaa/file'+index+'.txt','x');
  put(root,'src/pages/index.tsx','export default () => null;');
  put(root,'src/components/Button.tsx','export default () => null;');
  const result = run(script('specsfy-setup','inspect_interface'),['--project',root],root);
  assert.equal(result.status,0,result.stderr);
  assert.ok(result.stdout.includes('src/pages/index.tsx') && result.stdout.includes('src/components/Button.tsx'),result.stdout);
});


test('o exemplo canônico Draft continua válido após a mudança do título da seção 16', (t) => {
  const root = temporary(t);
  const spec = put(root,'spec.md',readFileSync(join(skills,'examples/Spec.md'),'utf8'));
  const result = run(script('specsfy-04-validate','validate_spec'),[spec,'--allow-draft','--json'],root);
  assert.equal(result.status,0,result.stdout+result.stderr);
});

test('PR #50: criar índice exige uma tarefa de migration', (t) => {
  const root = temporary(t);
  const spec = put(root,'spec.md','| Formato | Specsfy/2.0 |\n| Status | Defined |\n| Definition Gate | Passed |\n| Plan Gate | Pending |\n- **FR-001**: Responder.\n### 14. Tarefas\n- [ ] T001 [CODE] Criar índice em app/Example.php — Refs: FR-001 — Depends: none\n');
  const result = run(script('specsfy-05-tasks','validate_tasks'),[spec,'--allow-draft','--json'],root);
  const errors = JSON.parse(result.stdout).errors;
  assert.ok(errors.some(message=>message.includes('alteração estrutural de banco') && message.includes('[MIGRATION]')),result.stdout);
});

test('PR #40: um caminho declarado não inclui outro arquivo com o mesmo sufixo', (t) => {
  const root = temporary(t);
  const spec = put(root,'spec.md','- **FR-001**: Responder.\n- [x] T001 [TEST] [TDD] Caso em project/tests/a.test.ts — Refs: FR-001 — Depends: none\n');
  put(root,'project/tests/a.test.ts','// SPECSFY: FR-001\n'.repeat(3));
  put(root,'tests/a.test.ts','// SPECSFY: FR-999\n');
  const result = run(script('specsfy-06-implement','check_traceability'),[spec,root,'--json'],root);
  assert.equal(result.status,0,result.stdout+result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).files,['project/tests/a.test.ts']);
});

test('#48: inspetor normaliza separadores do Windows antes de classificar', { skip: process.platform === 'win32' }, (t) => {
  const root = temporary(t);
  // No Linux, a barra invertida é um caractere comum do nome: o arquivo reproduz o caminho relativo do Windows.
  put(root, 'tests\\Feature\\IniciarTest.php', '<?php test("inicia", fn () => true);');
  put(root, 'src\\Iniciar.php', '<?php final class Iniciar {}');
  put(root, 'routes\\web.php', '<?php Route::get("/", fn () => "ok");');
  const result = run(script('specsfy-setup', 'inspect_project'), ['--project', root], root);
  assert.equal(result.status, 0, result.stderr);
  const payload = JSON.parse(result.stdout);
  assert.deepEqual(payload.source_groups.tests, ['tests/Feature/IniciarTest.php']);
  assert.ok(payload.source_groups.application.includes('src/Iniciar.php'), JSON.stringify(payload.source_groups));
  assert.ok(payload.source_groups.routes.includes('routes/web.php'), JSON.stringify(payload.source_groups));
  assert.ok(Object.values(payload.source_groups).flat().every((path) => !path.includes('\\')));
});

test('#43: aceitação lê comando com pipe escapado sem deslocar a evidência', (t) => {
  const root = temporary(t);
  const spec = put(root, 'specs/completed/0001-pipe/spec.md', [
    '#### AC-001 Exporta relatório', '',
    '### 12. Plano de testes e rastreabilidade', '',
    '| Requisito | AC | Nível | Comando | Evidência |',
    '| --- | --- | --- | --- | --- |',
    '| FR-001 | AC-001 | Integração | `npm test \\| tee saida.log` | Passed em 2026-11-20 |', '',
    '### 13. Tarefas', '',
  ].join('\n'));
  const result = run(script('specsfy-06-implement', 'verify_acceptance'), [spec, root, '--json'], root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const payload = JSON.parse(result.stdout);
  assert.equal(payload.results['AC-001'].command, '`npm test \\| tee saida.log`');
  assert.match(payload.results['AC-001'].evidence, /^Passed/);
});

test('#43: dados conversados migram linha antiga com pipe escapado para o formato atual', (t) => {
  const root = temporary(t);
  put(root, '.specsfy/DATABASE.md', [
    '# Banco de dados', '',
    '<!-- specsfy:conversation-data:start -->',
    '## Informações a guardar confirmadas', '',
    '| Informação | Para que serve | O que guardar | Ligações | Quem usa | Quando muda ou sai | Fontes |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    '| Credencial | Acessar o banco | nome `PG \\| Main` | Nenhuma | Equipe | Ao trocar a senha | conversa |',
    '<!-- specsfy:conversation-data:end -->', '',
  ].join('\n'));
  const result = run(script('specsfy-setup', 'registrar_dados_conversados'), ['--project', root, '--nome', 'Pedido', '--para-que-serve', 'Acompanhar pedidos', '--o-que-guardar', 'itens', '--formato-sugerido', 'texto', '--ligacoes', 'cliente', '--acesso', 'equipe', '--ciclo-de-vida', 'enquanto houver atendimento', '--fontes', 'conversa'], root);
  assert.equal(result.status, 0, result.stderr);
  const database = readFileSync(join(root, '.specsfy/DATABASE.md'), 'utf8');
  assert.ok(database.includes('| Credencial | Acessar o banco | nome `PG \\| Main` | A confirmar | Nenhuma | Equipe | Ao trocar a senha | conversa |'), database);
});

test('spec e findings reconhecem as mesmas declarações de IDs', t => {
  const root = temporary(t);
  put(root, 'app/service.php', '<?php');
  const spec = put(root, 'spec.md', [
    '#### US-001 — História',
    '#### AC-001 — Aceite',
    '- **FR-001**: Listar.',
    '- **FR-002** — Criar.',
    '- **NFR-001:** Desempenho.',
    '- NFR-002 – Acessibilidade.',
    '### 14. Tarefas',
    '- [ ] T001 [CODE] Implementar listagem — Refs: FR-001 — Depends: none',
    '```markdown',
    '- [ ] T999 [CODE] Exemplo — Refs: FR-001 — Depends: none',
    '- **FR-999**: Exemplo.',
    '```',
    '### 13. Validações',
    '- **FIND-PROD-001** [P2] [Resolved] Revisão — Refs: US-001 FR-001 FR-002 NFR-001 NFR-002 AC-001 T001 — Evidence: app/service.php:1 — Effect: Define escopo — Suggestion: Manter',
  ].join('\n'));
  const definition = JSON.parse(run(script('specsfy-04-validate', 'validate_spec'), [spec, '--json'], root).stdout);
  assert.equal(definition.counts.FR, 2);
  assert.equal(definition.counts.NFR, 2);
  const findings = run(script('specsfy-04-validate', 'review_findings'), [spec, '--root', root, '--json'], root);
  assert.equal(findings.status, 0, findings.stdout + findings.stderr);

  put(root, 'spec.md', readFileSync(spec, 'utf8').replace('AC-001 T001 —', 'AC-001 T001 T999 —'));
  const missing = run(script('specsfy-04-validate', 'review_findings'), [spec, '--root', root, '--json'], root);
  assert.deepEqual(JSON.parse(missing.stdout).errors, ['FIND-PROD-001: refs inexistentes: T999']);
});

test('monitor distingue baseline sem Git de lista explicitamente vazia', t => {
  const root = temporary(t);
  put(root, 'composer.json', '{}');
  const monitor = script('specsfy-setup', 'monitor_context');
  const args = ['--check', '--project', root, '--json'];
  const baseline = run(monitor, args, root);
  assert.equal(baseline.status, 0, baseline.stderr);
  assert.equal(baseline.stderr, '');
  const report = JSON.parse(baseline.stdout);
  assert.equal(report.status, 'baseline');
  assert.equal(report.source, 'baseline');
  assert.deepEqual(report.changed_paths, []);
  assert.deepEqual(report.pending, []);
  assert.match(report.diagnostic, /Git/);
  assert.match(report.recovery, /--paths/);
  for (const flags of [['--paths'], ['--paths', '[]'], ['--paths', '']]) {
    const explicit = run(monitor, [...flags, ...args], root);
    assert.equal(explicit.status, 0, explicit.stderr);
    const current = JSON.parse(explicit.stdout);
    assert.equal(current.status, 'current');
    assert.equal(current.source, 'paths');
    assert.deepEqual(current.changed_paths, []);
  }
  const changes = run(monitor, ['--paths', './composer.json', 'composer.json', ...args], root);
  assert.equal(changes.status, 1, changes.stderr);
  const pending = JSON.parse(changes.stdout);
  assert.deepEqual(pending.changed_paths, ['composer.json']);
  assert.equal(pending.status, 'pending');
});

test('spec Draft com Definition Gate em Passed: a mensagem cita o Status e o command da transição', (t) => {
  const root = temporary(t);
  const source = readFileSync(join(skills,'examples/Spec.md'),'utf8').replace(/^\| Definition Gate \| \w+ \|$/m,'| Definition Gate | Passed |').replace(/^\| Status \| \w+ \|$/m,'| Status | Draft |');
  const spec = put(root,'spec.md',source);
  const result = run(script('specsfy-04-validate','validate_spec'),[spec,'--json'],root);
  const errors = JSON.parse(result.stdout).errors;
  assert.ok(errors.some(message=>message.includes('Status Draft') && message.includes('specs transition')),result.stdout);
  assert.ok(!errors.includes('Definition Gate precisa estar Passed para validação estrita.'),result.stdout);
});

test('aceitação aceita os equivalentes em português e explica o formato quando falta', (t) => {
  const root = temporary(t);
  const table = (evidence) => put(root, 'specs/completed/0001-pt/spec.md', [
    '#### AC-001 Cadastra', '', '#### AC-002 Lista', '',
    '### 12. Plano de testes e rastreabilidade', '',
    '| Requisito | Cenário BDD | Nível | Arquivo/comando esperado | Evidência |',
    '| --- | --- | --- | --- | --- |',
    `| FR-001 | AC-001 | Integração | \`go test ./...\` | ${evidence[0]} |`,
    `| FR-001 | AC-002 | Integração | \`go test ./...\` | ${evidence[1]} |`, '',
    '### 13. Validações', '',
  ].join('\n'));
  let spec = table(['Aprovado — `go test ./...` verde em 2026-12-06', '✓ Passou: `go test ./...`']);
  let result = run(script('specsfy-06-implement', 'verify_acceptance'), [spec, root, '--json'], root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  spec = table(['Pending', 'Não passou']);
  result = run(script('specsfy-06-implement', 'verify_acceptance'), [spec, root, '--json'], root);
  assert.equal(result.status, 1);
  const payload = JSON.parse(result.stdout);
  assert.deepEqual(payload.missing, ['AC-001', 'AC-002']);
  assert.ok(payload.hints.some((hint) => hint.includes('AC-001') && hint.includes('Passed')), result.stdout);
});

test('#67: marcador de outra spec que declara o mesmo teste não é órfão', (t) => {
  const root = temporary(t);
  const task = 'T001 [TEST] [TDD] Caso em tests/matriz.test.mjs — Refs: FR-001 — Depends: none\n';
  put(root, 'specs/completed/0001-a/spec.md', '#### AC-038 Aceite\n- **FR-013**: Listar.\n- [x] ' + task);
  put(root, 'specs/completed/0003-c/spec.md', '- **FR-020**: Outro assunto.\n- [x] T001 [TEST] [TDD] Caso em tests/outro.test.mjs — Refs: FR-020 — Depends: none\n');
  const spec = put(root, 'specs/review/0002-b/spec.md', '- **FR-001**: Exportar.\n- [x] ' + task);
  const trace = (extra = '') => {
    put(root, 'tests/matriz.test.mjs', '// SPECSFY: FR-001\n'.repeat(3) + '// SPECSFY: AC-038 FR-013\n' + extra);
    const result = run(script('specsfy-06-implement', 'check_traceability'), [spec, root, '--json'], root);
    return { status: result.status, ...JSON.parse(result.stdout) };
  };
  const shared = trace();
  assert.equal(shared.status, 0, JSON.stringify(shared));
  assert.deepEqual(shared.orphan_markers, []);
  assert.deepEqual(shared.foreign_markers, { 'AC-038': ['0001-a'], 'FR-013': ['0001-a'] });
  // Um ID que ninguém define, ou de spec que não declara o arquivo, continua órfão.
  const typo = trace('// SPECSFY: FR-999 FR-020\n');
  assert.equal(typo.status, 1);
  assert.deepEqual(typo.orphan_markers, ['FR-020', 'FR-999']);
});

test('#64: a conferência da documentação não depende de node_modules', (t) => {
  const root = temporary(t);
  put(root, 'package.json', '{"name":"app","dependencies":{"alfa":"1.0.0"}}');
  put(root, 'package-lock.json', JSON.stringify({ lockfileVersion: 3, packages: { '': {}, 'node_modules/alfa': { version: '1.0.0' }, 'node_modules/liga-x64': { version: '2.0.0' }, 'node_modules/liga-arm64': { version: '2.0.0' } } }));
  const metadata = (name, description) => put(root, `node_modules/${name}/package.json`, JSON.stringify({ name, description, repository: `https://github.com/exemplo/${name}` }));
  metadata('alfa', 'Faz A | e B'); metadata('liga-arm64', 'Ligação arm64');
  const build = (...args) => run(script('specsfy-documentator', 'build_documentation'), ['--project', root, ...args], root);
  assert.equal(build().status, 0);
  const read = () => readFileSync(join(root, '.specsfy/PACKAGES.md'), 'utf8');
  const generated = read();
  assert.match(generated, /Ligação arm64/);
  // Sem pacotes instalados: a conferência passa e gravar de novo conserva as descrições.
  rmSync(join(root, 'node_modules'), { recursive: true });
  assert.equal(build('--check').status, 0, build('--check').stderr);
  assert.equal(build().status, 0);
  assert.equal(read(), generated);
  // Outra plataforma: a conferência passa; gravar acrescenta e não apaga.
  metadata('liga-x64', 'Ligação x64');
  assert.equal(build('--check').status, 0, build('--check').stderr);
  assert.equal(build().status, 0);
  assert.match(read(), /Ligação x64/); assert.match(read(), /Ligação arm64/); assert.match(read(), /Faz A \\\| e B/);
  // Mudança real de dependência continua reprovando.
  put(root, 'package.json', '{"name":"app","dependencies":{"alfa":"1.1.0"}}');
  assert.equal(build('--check').status, 1);
});

test('#59: stack reconhece Rails e RSpec pelo Gemfile', (t) => {
  const root = temporary(t);
  put(root, 'Gemfile', 'source "https://rubygems.org"\n# gem "sinatra"\ngem "rails", "~> 7.2"\ngroup :test do\n  gem \'rspec-rails\'\nend\n');
  put(root, 'ferramenta/Gemfile', '# gem "rails"\ngem "rspec"\n');
  assert.equal(run(script('specsfy-setup', 'update_stack'), ['--project', root], root).status, 0);
  const stack = readFileSync(join(root, '.specsfy/STACK.md'), 'utf8');
  for (const row of ['| Linguagem | Ruby | Gemfile |', '| Framework | Ruby on Rails | `Gemfile` (`rails`) |', '| Testes | RSpec | `Gemfile` (`rspec-rails`) |', '| Testes | RSpec | `ferramenta/Gemfile` (`rspec`) |']) assert.ok(stack.includes(row), row + '\n' + stack);
  assert.equal(stack.match(/Ruby on Rails/g).length, 1);
});

test('a pasta pessoal com ~/.specsfy não vira raiz do projeto nos validadores', (t) => {
  const home = temporary(t);
  put(home, '.specsfy/migrations.json', '{ inválido');
  const spec = put(home, 'projeto/spec.md', '- **FR-001**: Persistir.\n### 14. Tarefas\n- [ ] T001 [CODE] [MIGRATION] Criar migrations/001.sql — Refs: FR-001 — Depends: none\n');
  const result = spawnSync(process.execPath, [script('specsfy-05-tasks', 'validate_tasks'), spec, '--allow-draft', '--json'], { encoding: 'utf8', cwd: dirname(spec), env: { ...process.env, HOME: home, USERPROFILE: home } });
  assert.ok(!JSON.parse(result.stdout).errors.some(error => error.includes('.specsfy/migrations.json')), result.stdout);
});
