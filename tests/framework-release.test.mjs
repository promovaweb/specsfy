/** Contratos da release do framework e dos scripts que ligam o framework ao specsfy-cli. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read, node, temporary, put } from './helpers.mjs';

const includes = (text, terms) => { for (const term of terms) assert.ok(text.includes(term), term); };

test('CHANGELOG.md do framework mantém Unreleased e aponta o histórico do binário', () => {
  const changelog = read('CHANGELOG.md');
  includes(changelog, ['# Changelog', '## [Unreleased]', 'https://github.com/promovaweb/specsfy-cli', 'Keep a Changelog']);
});

test('release.mjs publica só o framework, com o ebook na GitHub Release', () => {
  const source = read('scripts/release.mjs');
  includes(source, ['VERSION', 'CHANGELOG.md', 'example:sync', 'cli:assets:check', 'make', 'verify-version', 'gh', 'release', 'create', '--notes-file', '--prerelease', 'ebook']);
  for (const term of ['cli/package.json', 'cli/npm', 'npm publish', 'bun', 'CLI Release', 'cli/CHANGELOG.md']) assert.ok(!source.includes(term), term);
});

test('release.mjs recusa versão inválida sem tocar no repositório', () => {
  const result = node(join(ROOT, 'scripts/release.mjs'), ['1.2']);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Usage/);
});

test('scripts npm expõem as sincronias do example e dos prints do CLI', () => {
  const scripts = JSON.parse(read('package.json')).scripts;
  assert.equal(scripts['example:sync'], 'node scripts/sync-example.mjs');
  assert.equal(scripts['example:sync:check'], 'node scripts/sync-example.mjs --check');
  assert.equal(scripts['cli:assets'], 'node scripts/sync-cli-assets.mjs');
  assert.equal(scripts['cli:assets:check'], 'node scripts/sync-cli-assets.mjs --check');
});

test('example/ está em dia com as skills locais', () => {
  const result = node(join(ROOT, 'scripts/sync-example.mjs'), ['--check']);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('cli:assets:check sem a pasta do CLI avisa e sai com 0', t => {
  const result = node(join(ROOT, 'scripts/sync-cli-assets.mjs'), ['--check'], { env: { ...process.env, SPECSFY_CLI_DIR: join(temporary(t), 'ausente') } });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /skipping/);
});

test('cli:assets:check compara os prints e acusa diferença', t => {
  const cli = temporary(t);
  const showcase = join(ROOT, 'docs/user/assets/showcase');
  const target = join(cli, 'docs/assets/showcase');
  mkdirSync(target, { recursive: true });
  for (const name of ['night-overview.png', 'night-backlog.png', 'night-specs.png', 'night-skills.png']) assert.ok(existsSync(join(showcase, name)), name);
  const env = { ...process.env, SPECSFY_CLI_DIR: cli };
  for (const name of readdirSync(showcase)) writeFileSync(join(target, name), readFileSync(join(showcase, name)));
  let result = node(join(ROOT, 'scripts/sync-cli-assets.mjs'), ['--check'], { env });
  assert.equal(result.status, 0, result.stderr);
  put(cli, 'docs/assets/showcase/night-overview.png', 'diferente');
  result = node(join(ROOT, 'scripts/sync-cli-assets.mjs'), ['--check'], { env });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /night-overview\.png/);
  assert.match(result.stderr, /cli-dash\.png/);
});
