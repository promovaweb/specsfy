/** Contrato do bloco `#### Banco de dados` da seção 9, lido pelo binário para montar `.specsfy/database.json`. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { ROOT, read, temporary, put, node } from '../../tests/helpers.mjs';

const validator = join(ROOT, 'skills/specsfy-04-validate/scripts/validate_spec.mjs');
const fields = '| Tabela | Campo | Tipo | Nulo | Padrão | Chave | Ação |\n| --- | --- | --- | --- | --- | --- | --- |\n';
const indexes = '| Tabela | Índice | Colunas | Tipo | Ação |\n| --- | --- | --- | --- | --- |\n';
const spec = block => `| Formato | Specsfy/2.0 |\n| Slug | 0007-feriados |\n| Status | Draft |\n\n### 9. Modelo de dados\n\n#### Entidades\n\n| Entidade | Identidade | Atributos e regras | Relações |\n| --- | --- | --- | --- |\n| Feriado | \`holidays.id\` | data | de um Profissional |\n\n#### Banco de dados\n\n${block}\n#### Estados e transições\n\n- Nenhum.\n\n### 10. Interfaces e contratos\n`;
const cache = { schema: 'specsfy.database/1', tables: [
  { name: 'professionals', state: 'applied', indexes: [
    { name: 'professionals_name_index', kind: 'index', columns: ['name'], origins: [{ kind: 'migration', path: 'database/migrations/0001_clinic.go', spec: null }] },
  ], columns: [
    { name: 'id', origins: [{ kind: 'migration', path: 'database/migrations/0001_clinic.go', spec: null }] },
    { name: 'name', origins: [{ kind: 'migration', path: 'database/migrations/0001_clinic.go', spec: null }] },
  ], origins: [{ kind: 'migration', path: 'database/migrations/0001_clinic.go', spec: null }] },
] };
/** Erros do bloco, com ou sem cache gravado no projeto temporário. */
function blockResult(t, block, { withCache = false, migration = 'package migrations\n' } = {}) {
  const root = temporary(t);
  if (withCache) {
    put(root, '.specsfy/database.json', JSON.stringify(cache));
    put(root, 'database/migrations/0001_clinic.go', migration);
  }
  const result = node(validator, [put(root, 'specs/draft/0007-feriados/spec.md', spec(block)), '--allow-draft', '--json']);
  assert.ok(result.stdout.trim(), result.stderr);
  const parsed = JSON.parse(result.stdout);
  const ours = list => list.filter(item => item.startsWith('Banco de dados'));
  return { errors: ours(parsed.errors), warnings: ours(parsed.warnings) };
}
function blockErrors(t, block, options) {
  return blockResult(t, block, options).errors;
}

test('bloco válido com campos, fk e índice passa', t => {
  const errors = blockErrors(t, fields
    + '| holidays | id | id | não | — | pk | Criar |\n'
    + '| holidays | professional_id | foreignId | sim | — | fk:professionals.id | Criar |\n'
    + '| holidays | date | date | não | — | index | Criar |\n\n'
    + indexes + '| holidays | holidays_professional_id_date_unique | professional_id, date | único | Criar |\n', { withCache: true });
  assert.deepEqual(errors, []);
});

test('“Não aplicável” sem tabelas passa; bloco vazio reprova', t => {
  assert.deepEqual(blockErrors(t, '- Não aplicável: a spec não toca o banco.\n'), []);
  assert.ok(blockErrors(t, '- Pendente.\n').some(error => error.includes('Não aplicável')));
});

test('vocabulário de Tipo, Nulo, Chave e Ação é conferido', t => {
  const errors = blockErrors(t, fields + '| holidays | note | texto | sim | — | — | Incluir |\n| holidays | memo | texto | sim | — | — | Criar |\n| holidays | code | string(10) | talvez | — | btree | Criar |\n');
  for (const text of ['Ação "Incluir" inválida', 'Tipo "texto"', 'Nulo deve ser', 'Chave "btree" inválida']) assert.ok(errors.some(error => error.includes(text)), `${text}\n${errors.join('\n')}`);
});

test('fk precisa apontar para tabela do bloco, das entidades ou do cache', t => {
  const errors = blockErrors(t, fields + '| holidays | room_id | foreignId | sim | — | fk:rooms.id | Criar |\n');
  assert.ok(errors.some(error => error.includes('fk aponta para rooms')), errors.join('\n'));
});

test('cabeçalho fora do contrato e tipo de índice inválido reprovam', t => {
  const errors = blockErrors(t, '| Tabela | Coluna | Tipo |\n| --- | --- | --- |\n| holidays | id | id |\n\n' + indexes + '| holidays | holidays_date | date | btree | Criar |\n');
  assert.ok(errors.some(error => error.includes('cabeçalho fora do contrato')), errors.join('\n'));
  assert.ok(errors.some(error => error.includes('Tipo "btree" inválido')), errors.join('\n'));
});

test('Ação coerente com o cache: Criar e Adicionar sobre o aplicado reprovam', t => {
  const errors = blockErrors(t, fields
    + '| professionals | id | id | não | — | pk | Criar |\n'
    + '| professionals | name | string(120) | não | — | — | Adicionar |\n'
    + '| professionals | council | string(20) | sim | — | — | Alterar |\n'
    + '| rooms | name | string(60) | não | — | — | Adicionar |\n', { withCache: true });
  for (const text of ['Ação Criar, mas a tabela professionals', 'Ação Adicionar, mas o campo já está aplicado', 'Ação Alterar, mas o campo não existe', 'a tabela rooms não existe no cache']) assert.ok(errors.some(error => error.includes(text)), `${text}\n${errors.join('\n')}`);
});

test('a migration que cita a própria spec não conta como estrutura anterior', t => {
  const errors = blockErrors(t, fields + '| professionals | name | string(120) | não | — | — | Adicionar |\n', { withCache: true, migration: '// SPEC-0007\npackage migrations\n' });
  assert.deepEqual(errors, []);
});

test('linhas Pendente passam no Draft e reprovam fora dele', t => {
  const block = fields + '| Pendente: tabela | Pendente: campo | Pendente: tipo | Pendente | — | — | Pendente |\n';
  assert.deepEqual(blockErrors(t, block), []);
  const root = temporary(t);
  const text = spec(block).replace('| Status | Draft |', '| Status | Defined |\n| Definition Gate | Passed |');
  const result = node(validator, [put(root, 'spec.md', text), '--json']);
  assert.ok(JSON.parse(result.stdout).errors.some(error => error.includes('linhas `Pendente`')), result.stdout);
});

test('chaves curtas e longas são equivalentes, também combinadas', t => {
  const errors = blockErrors(t, fields
    + '| holidays | id | id | não | — | primary | Criar |\n'
    + '| holidays | code | string(10) | não | — | uq | Criar |\n'
    + '| holidays | slug | string(40) | não | — | unique | Criar |\n'
    + '| holidays | date | date | não | — | ix | Criar |\n'
    + '| holidays | day | date | não | — | index | Criar |\n'
    + '| holidays | professional_id | foreignId | sim | — | ix, fk:professionals.id | Criar |\n\n'
    + indexes + '| holidays | holidays_code_unique | code | uq | Criar |\n| holidays | holidays_day_index | day | ix | Criar |\n', { withCache: true });
  assert.deepEqual(errors, []);
});

test('Renomear com seta confere o nome antigo no cache', t => {
  const ok = blockResult(t, fields
    + '| professionals | name → full_name | string(120) | não | — | — | Renomear |\n'
    + '| professionals | name -> display_name | string(120) | não | — | — | Renomear |\n\n'
    + indexes + '| professionals | professionals_name_index → professionals_full_name_index | full_name | índice | Renomear |\n', { withCache: true });
  assert.deepEqual(ok, { errors: [], warnings: [] });
  const errors = blockErrors(t, fields
    + '| professionals | nickname → alias | string(40) | sim | — | — | Renomear |\n'
    + '| rooms | name → title | string(60) | não | — | — | Renomear |\n'
    + '| professionals | council → board | string(20) | sim | — | — | Alterar |\n\n'
    + indexes + '| professionals | professionals_ghost_index → professionals_alias_index | alias | índice | Renomear |\n', { withCache: true });
  for (const text of ['o campo nickname não existe no cache', 'a tabela rooms não existe no cache', 'seta antigo → novo só cabe na Ação Renomear', 'o índice professionals_ghost_index não existe no cache']) assert.ok(errors.some(error => error.includes(text)), `${text}\n${errors.join('\n')}`);
});

test('Renomear já aplicado pelo cache (renamedFrom) passa', t => {
  const root = temporary(t);
  const renamed = structuredClone(cache);
  renamed.tables[0].columns[1] = { name: 'full_name', renamedFrom: 'name', origins: [] };
  put(root, '.specsfy/database.json', JSON.stringify(renamed));
  const result = node(validator, [put(root, 'specs/draft/0007-feriados/spec.md', spec(fields + '| professionals | name → full_name | string(120) | não | — | — | Renomear |\n')), '--allow-draft', '--json']);
  assert.deepEqual(JSON.parse(result.stdout).errors.filter(error => error.startsWith('Banco de dados')), []);
});

test('Renomear sem seta passa com aviso', t => {
  const { errors, warnings } = blockResult(t, fields + '| professionals | full_name | string(120) | não | — | — | Renomear |\n\n'
    + indexes + '| professionals | professionals_full_name_index | full_name | índice | Renomear |\n', { withCache: true });
  assert.deepEqual(errors, []);
  assert.equal(warnings.length, 2, warnings.join('\n'));
  assert.ok(warnings.every(warning => warning.includes('Renomear sem o nome antigo')), warnings.join('\n'));
});

test('template, exemplo e skills ensinam o bloco nos quatro agentes', () => {
  const template = read('skills/templates/Spec.md');
  for (const term of ['#### Banco de dados', '| Tabela | Campo | Tipo | Nulo | Padrão | Chave | Ação |', '| Tabela | Índice | Colunas | Tipo | Ação |', 'Não aplicável', '`tabela.id`', '`antigo → novo`', '`pk`, `uq`, `ix`, `fk:tabela.coluna`', '`primary`, `unique` e\n  `index` são equivalentes']) assert.ok(template.includes(term), term);
  const guide = read('docs/user/database.md');
  for (const term of ['`pk`', '`uq`', '`ix`', '`primary`, `unique` e `index`', 'duration_minutes → length_minutes', 'visits_starts_index → visits_starts_at_index']) assert.ok(guide.includes(term), `guia: ${term}`);
  for (const [name, term] of [['specsfy-03-specify', '`Rename` using `old → new`'], ['specsfy-update-spec', '`antigo → novo`']]) assert.ok(read(`skills/${name}/SKILL.md`).includes(term), `${name}: ${term}`);
  const example = read('skills/examples/Spec.md');
  assert.ok(example.includes('| progress_readings | id | id | não | — | pk | Criar |'));
  assert.ok(example.includes('`progress_readings.id`'));
  const skill = name => read(`skills/${name}/SKILL.md`);
  for (const term of ['specsfy database show', '`database_show`', '`database_sync`', 'in plain domain language (never jargon like column/index)']) assert.ok(skill('specsfy-03-specify').includes(term), `03: ${term}`);
  assert.ok(skill('specsfy-04-validate').includes('database contract coherence against `.specsfy/database.json`'));
  assert.ok(skill('specsfy-05-tasks').includes('#### Banco de dados'));
  for (const term of ['SPEC-NNNN', 'specsfy database sync', 'specsfy database check', '`database_check`']) assert.ok(skill('specsfy-06-implement').includes(term), `06: ${term}`);
  assert.ok(skill('specsfy-update-spec').includes('#### Banco de dados'));
  const setup = read('skills/specsfy-setup/references/database.md');
  for (const term of ['database.json', 'identificador puro', '`database_sync`']) assert.ok(setup.includes(term), `setup: ${term}`);
});
