/** Verifica projeções de versão isoladas, incluindo divergências e arquivos ausentes. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkVersionAlignment, isPrerelease } from '../scripts/check-version-alignment.mjs';

/** Cria um pacote publicável mínimo com todas as projeções da versão. */
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'specsfy-version-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (path, content) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), typeof content === 'string' ? content : JSON.stringify(content));
  };
  put('VERSION', '1.2.3\n');
  put('cli/package.json', { version: '1.2.3' });
  put('cli/npm/package.json', { name: '@promovaweb/specsfy', version: '1.2.3' });
  const artifacts = {};
  for (const extension of ['pdf', 'epub']) {
    const file = `Specsfy-Guia-do-Usuario-v1.2.3.${extension}`;
    artifacts[extension] = { file };
    put('ebook/' + file, 'fixture');
  }
  put('ebook/build.json', { version: '1.2.3', edition: 'v1.2.3', artifacts });
  return { root, put };
}

test('aceita projeções alinhadas', t => {
  assert.deepEqual(checkVersionAlignment(fixture(t).root), { version: '1.2.3', errors: [] });
});
for (const path of ['cli/package.json', 'cli/npm/package.json', 'ebook/build.json']) {
  test('recusa projeção divergente: ' + path, t => {
    const { root, put } = fixture(t);
    put(path, { version: '1.2.2' });
    assert.ok(checkVersionAlignment(root).errors.some(error => error.startsWith(path + ':')));
  });
}
test('recusa versão da raiz inválida', t => {
  const { root, put } = fixture(t);
  put('VERSION', '01.2.3');
  assert.throws(() => checkVersionAlignment(root), /SemVer/);
});
test('recusa wrapper npm ausente', t => {
  const { root } = fixture(t);
  rmSync(join(root, 'cli/npm/package.json'));
  assert.throws(() => checkVersionAlignment(root), /ENOENT/);
});
test('recusa arquivo de ebook ausente', t => {
  const { root } = fixture(t);
  rmSync(join(root, 'ebook/Specsfy-Guia-do-Usuario-v1.2.3.pdf'));
  assert.ok(checkVersionAlignment(root).errors.some(error => error.includes('pdf: artefato atual ausente')));
});

/** Cria o mesmo pacote numa versão de pré-release (spec 0038 do CLI). */
function prereleaseFixture(t, version) {
  const { root, put } = fixture(t);
  put('VERSION', version + '\n');
  put('cli/package.json', { version });
  put('cli/npm/package.json', { name: '@promovaweb/specsfy', version });
  const artifacts = {};
  for (const extension of ['pdf', 'epub']) {
    const file = `Specsfy-Guia-do-Usuario-v${version}.${extension}`;
    artifacts[extension] = { file };
    put('ebook/' + file, 'fixture');
  }
  put('ebook/build.json', { version, edition: 'v' + version, artifacts });
  return { root, put };
}

test('aceita versão de pré-release com o sufixo nos nomes do ebook', t => {
  const { root } = prereleaseFixture(t, '2.0.0-dev.1');
  assert.deepEqual(checkVersionAlignment(root), { version: '2.0.0-dev.1', errors: [] });
  assert.equal(isPrerelease('2.0.0-dev.1'), true);
  assert.equal(isPrerelease('2.0.0'), false);
});
test('recusa pré-release com ebook da versão estável', t => {
  const { root, put } = prereleaseFixture(t, '2.0.0-dev.1');
  put('ebook/build.json', { version: '2.0.0', edition: 'v2.0.0', artifacts: {} });
  assert.ok(checkVersionAlignment(root).errors.some(error => error.startsWith('ebook/build.json:')));
});
for (const invalid of ['2.0.0-', '2.0.0+build.1', '2.0.0-dev..1', 'v2.0.0-dev.1']) {
  test('recusa versão inválida: ' + invalid, t => {
    const { root, put } = fixture(t);
    put('VERSION', invalid);
    assert.throws(() => checkVersionAlignment(root), /SemVer/);
  });
}
