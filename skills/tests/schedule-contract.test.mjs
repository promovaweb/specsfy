/** Mantém o contrato de agendamento entre o framework e o binário (lote AB do ensaio v2). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { ROOT, read, temporary, put, node } from '../../tests/helpers.mjs';

const validateSpec = join(ROOT, 'skills/specsfy-04-validate/scripts/validate_spec.mjs');
const header = row => `# Especificação integrada: Exemplo\n\n| Campo | Valor |\n| --- | --- |\n| Formato | Specsfy/2.0 |\n| Slug | 0001-exemplo |\n| Status | Draft |\n| Definition Gate | Pending |\n| Plan Gate | Pending |\n| Delivery Gate | Pending |\n${row}| Atualizada em | 2026-12-08 |\n`;

/** Valida uma spec mínima em rascunho e devolve o JSON do validador. */
function validate(t, row) {
  const root = temporary(t);
  const spec = put(root, 'specs/draft/0001-exemplo/spec.md', header(row));
  return JSON.parse(node(validateSpec, [spec, '--allow-draft', '--json']).stdout);
}

const scheduleIssue = result => [...result.errors, ...result.warnings].filter(message => message.includes('Agendamento'));

test('template e exemplo trazem a linha Agendamento sem agendamento', () => {
  for (const path of ['skills/templates/Spec.md', 'skills/examples/Spec.md']) {
    assert.match(read(path), /^\| Agendamento \| Sem agendamento \|$/mu, path);
  }
});

test('validate_spec aceita spec sem a linha, com Sem agendamento e com a linha do binário', t => {
  for (const row of [
    '',
    '| Agendamento | Sem agendamento |\n',
    '| Agendamento | 2026-12-09 09:00 -03:00 · Implementar · Agendado |\n',
    '| Agendamento | 2026-12-10 14:30 +00:00 · Planejar tarefas · Concluído |\n',
    '| Agendamento | 2026-12-11 08:00 · Tirar dúvidas |\n',
  ]) assert.deepEqual(scheduleIssue(validate(t, row)), [], row);
});

test('validate_spec avisa, sem reprovar, quando a linha foge do formato', t => {
  const result = validate(t, '| Agendamento | amanhã cedo |\n');
  assert.ok(result.warnings.some(message => message.includes('specsfy schedule add|update|cancel')), JSON.stringify(result));
  assert.deepEqual(result.errors.filter(message => message.includes('Agendamento')), []);
});

test('schedule.json entra na lista de JSON que nenhuma skill edita à mão', () => {
  const contract = read('skills/Spec.md');
  assert.match(contract, /changelog\.json`, `schedule\.json`,\s+`specs\/bugs\/\*\/bug\.json` ou outro\s+JSON de\s+`\.specsfy\/` à mão/u);
  assert.ok(contract.includes('`Sem agendamento`'));
});

test('skills do ciclo usam os commands e as tools de agendamento lado a lado', () => {
  for (const name of ['specsfy-03-specify', 'specsfy-05-tasks', 'specsfy-06-implement', 'specsfy-update-spec']) {
    const text = read(`skills/${name}/SKILL.md`).replace(/\s+/gu, ' ');
    for (const [command, tool] of [['specsfy schedule add', 'schedule_add'], ['specsfy schedule update', 'schedule_update'], ['specsfy schedule cancel', 'schedule_cancel']]) {
      assert.ok(text.includes(command) && text.includes(`tool \`${tool}\``), `${name}: ${command} / ${tool}`);
    }
    assert.ok(text.includes('`Agendamento`'), name);
  }
});

test('guia do usuário aponta para o docs/schedule.md do binário', () => {
  const guide = read('docs/user/scheduling.md');
  for (const term of ['https://github.com/promovaweb/specsfy-cli/blob/main/docs/schedule.md', 'specsfy service install', 'missed', '15 minutos']) {
    assert.ok(guide.includes(term), term);
  }
  assert.ok(read('docs/user/README.md').includes('scheduling.md'));
});
