/** Garante o alinhamento do guia do usuário em docs/user/ com o CLI Specsfy 2.0. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT, read } from './helpers.mjs';

const user = (name) => read(`docs/user/${name}`);

function allUserDocs(dir = join(ROOT, 'docs/user')) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return allUserDocs(full);
    if (!entry.name.endsWith('.md')) return [];
    const rel = relative(join(ROOT, 'docs/user'), full).replaceAll('\\', '/');
    return rel === 'design-system.md' ? [] : [rel];
  });
}

test('C1: docs generate reconstrói a documentação e docs build gera PDF', () => {
  const cliRef = user('cli-reference.md');
  const ref = user('reference.md');

  assert.ok(cliRef.includes('`specsfy docs generate`'), 'cli-reference.md deve citar specsfy docs generate');
  assert.ok(cliRef.includes('`specsfy docs build`'), 'cli-reference.md deve citar specsfy docs build');
  assert.ok(/specsfy docs generate[^\n]*--check/.test(cliRef), 'cli-reference.md deve documentar --check em docs generate');
  assert.ok(/specsfy docs build[^\n]*PDF/i.test(cliRef), 'cli-reference.md deve documentar docs build como gerador de PDF');
  assert.ok(!/specsfy docs build[^\n]*Reconstrói/i.test(cliRef), 'cli-reference.md não deve dizer que docs build reconstrói docs/');

  assert.ok(ref.includes('`specsfy docs generate`'), 'reference.md deve citar specsfy docs generate');
  assert.ok(!/specsfy docs build[^\n]*reconstrói/i.test(ref), 'reference.md não deve dizer que docs build reconstrói docs/');
});

test('C4: guia não cita mais 12 agentes e agents.md cobre os 22 agentes do kit', () => {
  const outdated = [];
  for (const rel of allUserDocs()) {
    if (/\b12\s+agentes\b/i.test(user(rel))) outdated.push(rel);
  }
  assert.deepEqual(outdated, [], `Páginas com "12 agentes": ${outdated.join(', ')}`);

  const catalog = JSON.parse(read('agents/catalog.json'));
  const agentsDoc = user('agents.md');
  assert.equal(catalog.agents.length, 22);
  assert.ok(agentsDoc.includes('22 agentes'), 'agents.md deve informar 22 agentes');
  for (const agent of catalog.agents) {
    assert.ok(agentsDoc.includes(`\`${agent.name}\``), `agents.md deve listar o agente ${agent.name}`);
  }
});

test('C5: timesheet.md documenta specsfy time fix <spec> <task> <entry> com exemplo real', () => {
  const doc = user('timesheet.md');
  assert.ok(doc.includes('specsfy time fix <spec> <task> <entry>'), 'assinatura completa ausente');
  assert.ok(/specsfy time fix \d{4} T\d{3} t-\S+.*--end /.test(doc), 'exemplo real de time fix ausente');
});

test('C6: bugs.md explica que --file exige arquivo dentro do projeto e documenta --name e --content', () => {
  const doc = user('bugs.md');
  assert.ok(doc.includes('dentro do projeto'), 'bugs.md deve avisar que --file exige arquivo dentro do projeto');
  assert.ok(doc.includes('--name') && doc.includes('--content'), 'bugs.md deve documentar --name e --content');
});

test('C7, C8 e C9: exit codes 11-15, 17 abas da TUI e saída fora de TTY', () => {
  const cliRef = user('cli-reference.md');
  const cli = user('cli.md');

  for (const [code, name] of [
    ['11', 'SERVER_UNAVAILABLE'],
    ['12', 'SERVICE_UNSUPPORTED'],
    ['13', 'TEST_QUEUE_TIMEOUT'],
    ['14', 'DOCKER_UNAVAILABLE'],
    ['15', 'ANSIBLE_UNAVAILABLE'],
  ]) {
    assert.ok(cliRef.includes(`| \`${code}\` | \`${name}\` |`), `cli-reference.md deve listar código ${code} ${name}`);
  }

  const tabs = [
    'overview', 'specs', 'backlog', 'milestones', 'context', 'gates', 'tests',
    'skills', 'about', 'time', 'agents', 'servers', 'tasks', 'chat', 'agents-v2',
    'git', 'home',
  ];
  for (const tab of tabs) {
    assert.ok(cliRef.includes(`\`${tab}\``), `cli-reference.md deve listar aba ${tab}`);
    assert.ok(cli.includes(`\`${tab}\``), `cli.md deve listar aba ${tab}`);
  }
  assert.ok(!/\bnove abas\b/i.test(cli), 'cli.md não deve dizer nove abas');
  assert.ok(cliRef.includes('sai com `2`') || cliRef.includes('código `2`'), 'cli-reference.md deve explicar saída 2 de specsfy sem argumentos fora de TTY');
  assert.ok(cliRef.includes('`specsfy tui`') && cliRef.includes('`8`'), 'cli-reference.md deve explicar saída 8 de specsfy tui fora de TTY');
});

test('C10 e C3: languages.md explica idioma do CLI e releases.md usa Done, Now e Next', () => {
  const lang = user('languages.md');
  assert.ok(/ingl[eê]s/i.test(lang) && /parte\s+das\s+mensagens/i.test(lang), 'languages.md deve explicar que o CLI fala inglês por padrão com parte das mensagens traduzida');

  const releases = user('releases.md');
  for (const heading of ['`Done`', '`Now`', '`Next`']) {
    assert.ok(releases.includes(heading), `releases.md deve mostrar ${heading}`);
  }
});

test('C12 e C13: idioma padrão do projeto sem project.json e diferença entre migrate --check e migrate v2 --check', () => {
  const lang = user('languages.md');
  assert.ok(lang.includes('project.json') && /`\.specsfy\/project\.json` ainda não existe[\s\S]{0,120}`pt-BR`/i.test(lang), 'languages.md deve explicar padrão pt-BR sem project.json');

  const cliRef = user('cli-reference.md');
  const mig = user('migration-v2.md');
  assert.ok(cliRef.includes('`specsfy migrate`'), 'cli-reference.md deve documentar specsfy migrate');
  assert.ok(cliRef.includes('--check') && cliRef.includes('`0`') && cliRef.includes('`10`'), 'cli-reference.md deve diferenciar migrate --check e migrate v2 --check');
  assert.ok(mig.includes('`--check`') && mig.includes('`specsfy migrate v2 --check`'), 'migration-v2.md deve diferenciar migrate --check e migrate v2 --check');
});

test('B14: getting-started.md mostra comandos de mockup e fechamento da versão', () => {
  const gs = user('getting-started.md');
  for (const cmd of [
    'specsfy mockup init',
    'specsfy project phase mockup',
    'specsfy mockup check',
    'specsfy gate mockup',
    'specsfy mockup approve',
    'specsfy changelog add',
    'specsfy release plan',
    'specsfy release cut',
  ]) {
    assert.ok(gs.includes(cmd), `getting-started.md deve incluir ${cmd}`);
  }
});

test('B7: agents.md documenta specsfy agents roles show para papéis', () => {
  const doc = user('agents.md');
  assert.ok(doc.includes('specsfy agents roles show'), 'agents.md deve citar specsfy agents roles show');
});

test('páginas editadas respeitam limite de 400 linhas, justificativa acima de 250 e sem travessão em prosa', () => {
  const touched = [
    'README.md',
    'agents.md',
    'areas.md',
    'bugs.md',
    'cli-reference.md',
    'cli.md',
    'getting-started.md',
    'installation.md',
    'languages.md',
    'migration-v2.md',
    'reference.md',
    'releases.md',
    'tasks.md',
    'timesheet.md',
    'use-cases.md',
  ];
  for (const rel of touched) {
    const content = readFileSync(join(ROOT, 'docs/user', rel), 'utf8');
    const lines = content.replace(/\r?\n$/, '').split(/\r?\n/);
    assert.ok(lines.length <= 400, `${rel} excede 400 linhas (${lines.length})`);
    if (lines.length > 250) {
      assert.ok(content.includes('## Justificativa de tamanho'), `${rel} tem ${lines.length} linhas e precisa de "## Justificativa de tamanho"`);
    }
    let inFence = false;
    lines.forEach((line, idx) => {
      if (line.trim().startsWith('```')) {
        inFence = !inFence;
        return;
      }
      if (!inFence) {
        assert.ok(!line.includes('—'), `${rel}:${idx + 1} contém travessão em prosa: ${line}`);
      }
    });
  }
});
