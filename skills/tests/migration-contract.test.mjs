/** Preserva os cinco contratos de migrations anteriormente executados por unittest. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { ROOT, temporary, put, node } from '../../tests/helpers.mjs';

const tasks = join(ROOT, 'skills/specsfy-05-tasks/scripts/validate_tasks.mjs');
const evidence = join(ROOT, 'skills/specsfy-06-implement/scripts/verify_evidence.mjs');
const checklist = ['PREP', 'EXECUTE', 'VERIFY', 'VISUAL', 'EVIDENCE', 'IMPROVE'].map(label => `  - [ ] **${label}**: Conferir contrato.\n`).join('');
const base = '| Formato | Specsfy/2.0 |\n| Status | Defined |\n| Definition Gate | Passed |\n| Plan Gate | Pending |\n#### US-001 — Cadastro\n#### AC-001 — Criação\n#### AC-002 — Validação\n#### AC-003 — Falha\n- **FR-001**: Persistir cliente.\n- **NFR-001**: Manter integridade.\n### 14. Tarefas\n';

for (const [description, expected, present] of [
  ['[CODE] [US-001] Criar tabela de clientes em app/Models/Cliente.php', 'sem uma tarefa [MIGRATION]', true],
  ['[CODE] [US-001] Consultar clientes no banco em app/Queries/ListarClientes.php', 'sem uma tarefa [MIGRATION]', false],
  ['[CODE] [MIGRATION] [US-001] Criar tabela em app/Models/Cliente.php', 'diretório de migrations', true],
  // Contrato CRUD: "coluna ID" e "tabela" da tela não são mudança de banco (lote AA do ensaio v2).
  ['[CODE] [US-001] Criar o ClientsTable com DataGrid em largura total, coluna ID e linha como link na tabela da tela em resources/js/components/clients-table.tsx', 'sem uma tarefa [MIGRATION]', false],
  ['[CODE] [US-001] Criar a página com PageHeader e DataGrid (coluna ID) usando o model Cliente em resources/js/pages/clients/index.tsx', 'sem uma tarefa [MIGRATION]', false],
  ['[CODE] [US-001] Criar a tabela clientes e o DataGrid com coluna ID em database/schema.sql e resources/js/components/clients-table.tsx', 'sem uma tarefa [MIGRATION]', true],
  // Specs 0062 e 0063 do specsfy-cli (lote AD): a T013 original, com "Criar ... coluna ID", é interface.
  ['[CODE] [US-001] Criar o mock dos bugs em web/src/api/mock/bugs.ts e web/src/api/mock/server.ts, o cliente em web/src/api/client.ts e a lista em web/src/screens/bugs.tsx com bug-counts, bug-filters, bug-list e bug-badges em web/src/components/bugs/; a lista é um DataGrid com coluna ID (BUG-NNNN) e o link de cada linha leva ao detalhe do bug', 'sem uma tarefa [MIGRATION]', false],
  ['[CODE] [US-001] Criar o armazenamento specs/bugs/ com bug.md, bug.json e attachments/ em src/domain/v2/bugs.ts', 'sem uma tarefa [MIGRATION]', false],
]) {
  test('planejamento: ' + description, t => {
    const root = temporary(t);
    const spec = put(root, 'spec.md', base + `- [ ] T004 ${description} — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: none\n` + checklist);
    const result = node(tasks, [spec, '--allow-draft', '--json']);
    const payload = JSON.parse(result.stdout);
    assert.equal(payload.errors.some(error => error.includes(expected)), present, result.stdout);
  });
}

const completed = '| Evidence Contract | 1 |\n#### US-001 — Cadastro\n#### AC-001 — Criação\n- **FR-001**: Persistir cliente.\n### 14. Tarefas\n- [x] T004 [CODE] [MIGRATION] [US-001] Criar tabela em database/migrations/2026_create_clients.php — Refs: US-001, FR-001, AC-001 — Depends: none\n';

test('conclusão exige aplicação e consulta com saída zero', t => {
  const root = temporary(t);
  put(root, 'database/migrations/2026_create_clients.php', '<?php // migration\n');
  const record = { task: 'T004', refs: ['US-001', 'FR-001', 'AC-001'], files: ['database/migrations/2026_create_clients.php'], commands: [{ run: 'php artisan test', exit: 0 }] };
  const write = () => put(root, 'specs/completed/0001-clientes/spec.md', completed + `  <!-- specsfy:evidence ${JSON.stringify(record)} -->\n`);
  let result = node(evidence, [write(), root, '--json']);
  for (const text of ['aplicação da migration ausente', 'conferência da migration ausente']) assert.ok(JSON.parse(result.stdout).errors.some(error => error.includes(text)));
  record.commands = ['php artisan migrate --env=testing', 'php artisan migrate:status --env=testing'].map(run => ({ run, exit: 0 }));
  result = node(evidence, [write(), root, '--json']);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('delivery recusa migration aberta, aceita seu planejamento', t => {
  const root = temporary(t);
  const spec = put(root, 'spec.md', completed.replace('- [x]', '- [ ]'));
  const planning = node(evidence, [spec, root, '--json']);
  assert.equal(planning.status, 0, planning.stdout + planning.stderr);
  const delivery = node(evidence, [spec, root, '--json', '--delivery']);
  assert.ok(JSON.parse(delivery.stdout).errors.some(error => error.includes('migration planejada ainda não foi concluída')));
});

test('conclusão aceita os comandos de migration do Laravel for Go e do Laravel for Rust', t => {
  for (const pair of [
    ['go run . migrate', 'go run . migrate:status'],
    ['laravel migrate', 'laravel migrate:status'],
    ['cargo run -- migrate', 'cargo run -- migrate:status'],
    ['cargo run --release -- migrate', 'cargo run --release -- migrate:status'],
  ]) {
    const root = temporary(t);
    put(root, 'database/migrations/2026_create_clients.go', 'package migrations\n');
    const record = { task: 'T004', refs: ['US-001', 'FR-001', 'AC-001'], files: ['database/migrations/2026_create_clients.go'], commands: pair.map(run => ({ run, exit: 0 })) };
    const spec = put(root, 'specs/completed/0001-clientes/spec.md', completed.replace('2026_create_clients.php', '2026_create_clients.go') + `  <!-- specsfy:evidence ${JSON.stringify(record)} -->\n`);
    const result = node(evidence, [spec, root, '--json']);
    assert.equal(result.status, 0, pair.join(' / ') + ': ' + result.stdout + result.stderr);
  }
});
