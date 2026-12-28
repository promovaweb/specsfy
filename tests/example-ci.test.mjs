/** Verifica que o CI do exemplo prepara o CLI usado pelo gate de banco. */
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parse} from 'yaml';
import {read} from './helpers.mjs';

test('o job do exemplo instala o executável público do Specsfy antes dos testes do Composer', () => {
  const workflow = read('.github/workflows/specsfy.yml');
  const {steps} = parse(workflow).jobs.example;
  const install = steps.findIndex(step => step.run?.includes('https://media.promovaweb.com/specsfy/install.sh'));
  const check = steps.findIndex(step => step.run === 'composer ci:check');

  assert.ok(install >= 0 && install < check, 'O runner deve instalar o CLI antes do Composer');
  assert.match(steps[install].run, /\$HOME\/\.local\/bin" >> "\$GITHUB_PATH"/);
  // O repositório do CLI é privado: o token deste workflow não consegue baixá-lo.
  assert.ok(!workflow.includes('repository: promovaweb/specsfy-cli'));
});
