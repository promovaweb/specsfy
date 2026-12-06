#!/usr/bin/env node
/**
 * Confere VERSION e todas as projeções publicáveis sem executar os artefatos.
 *
 * O CLI compilado em Bun lê a versão de cli/package.json (embutida no binário
 * no build) e o wrapper npm publica cli/npm/package.json; os dois precisam
 * repetir VERSION, assim como o ebook.
 */
import { readFileSync, statSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * SemVer estável (`1.2.3`) ou de pré-release (`2.0.0-dev.1`, spec 0038 do
 * CLI), sem metadados de build: o sufixo entra no nome dos arquivos do ebook.
 */
export const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/;

/** True quando a versão tem sufixo de pré-release. */
export function isPrerelease(version) {
  return SEMVER.test(version) && version.includes('-');
}

/** Retorna divergências de versão, edição e nomes dos arquivos publicados. */
export function checkVersionAlignment(root) {
  const read = path => readFileSync(join(root, path), 'utf8');
  const json = path => JSON.parse(read(path));
  const expected = read('VERSION').trim();
  if (!SEMVER.test(expected)) {
    throw new Error('VERSION não contém uma versão SemVer estável ou de pré-release (X.Y.Z ou X.Y.Z-dev.N)');
  }
  const ebook = json('ebook/build.json');
  const versions = {
    'cli/package.json': json('cli/package.json').version,
    'cli/npm/package.json': json('cli/npm/package.json').version,
    'ebook/build.json': ebook.version,
    'ebook/build.json#edition': ebook.edition,
  };
  const errors = [];
  for (const [path, actual] of Object.entries(versions)) {
    const wanted = path.endsWith('#edition') ? `v${expected}` : expected;
    if (actual !== wanted) errors.push(`${path}: ${actual} (esperado ${wanted})`);
  }
  for (const extension of ['pdf', 'epub']) {
    const file = `Specsfy-Guia-do-Usuario-v${expected}.${extension}`;
    let exists = false;
    try { exists = statSync(join(root, 'ebook', file)).isFile(); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    if (ebook.artifacts?.[extension]?.file !== file || !exists) {
      errors.push(`ebook/${file}: artefato atual ausente ou divergente`);
    }
  }
  return { version: expected, errors };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
    const result = checkVersionAlignment(root);
    if (result.errors.length) {
      console.error('Versões do Specsfy fora de sincronia:\n' + result.errors.map(error => `- ${error}`).join('\n'));
      process.exitCode = 1;
    } else console.log(`Versão única do Specsfy confirmada: ${result.version}`);
  } catch (error) {
    console.error(`erro: ${error.message}`);
    process.exitCode = 2;
  }
}
