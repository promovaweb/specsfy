import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..', '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

describe('H4: Workers ensayo skill & validator fixes', () => {
  it('P12: specsfy-03-specify runs specs new before agents roles resolve and time start', () => {
    const skill = read('skills/specsfy-03-specify/SKILL.md');
    const newPos = skill.indexOf('specsfy specs new');
    const resolvePos = skill.indexOf('specsfy agents roles resolve');
    assert.ok(newPos > 0 && resolvePos > 0, 'both commands must appear in SKILL.md');
    assert.ok(newPos < resolvePos, 'specs new must precede agents roles resolve in Prepare');
  });

  it('P14: specsfy-03-specify/references/mockup-first.md includes a Vite + React SPA example', () => {
    const ref = read('skills/specsfy-03-specify/references/mockup-first.md');
    assert.match(ref, /src\/pages\//u);
    assert.match(ref, /POST \/api\//u);
  });

  it('P15 & P46: templates/Spec.md and Tasks.md are stack-neutral and point to stack-examples.md', () => {
    const specTpl = read('skills/templates/Spec.md');
    const tasksTpl = read('skills/templates/Tasks.md');
    assert.doesNotMatch(specTpl, /Open Swoole|laravel\/octane|Para Laravel com React/iu);
    assert.doesNotMatch(tasksTpl, /php artisan|tests\/Feature\/RecursoTest\.php/iu);
    assert.match(specTpl, /stack-examples\.md/u);
    const examples = read('skills/specsfy-03-specify/references/stack-examples.md');
    assert.match(examples, /laravel-php/u);
    assert.match(examples, /cloudflare-workers/u);
    assert.match(examples, /Laravel Octane/u);
  });

  it('P18 & P32: validate_spec accepts #### screen subheading under Telas e responsabilidades and SQLite/PostgreSQL/MySQL types', () => {
    const dir = mkdtempSync(join(tmpdir(), 'specsfy-h4-val-'));
    try {
      const specPath = join(dir, 'spec.md');
      const baseSpec = read('skills/templates/Spec.md')
        .replace(/\{\{SPEC_NAME\}\}/g, 'Links')
        .replace(/\{\{SPEC_ID\}\}/g, 'SPEC-0001')
        .replace(/\{\{SPEC_NUMBER\}\}/g, '0001')
        .replace(/\{\{SPEC_SLUG\}\}/g, 'links')
        .replace(/\{\{CURRENT_DATE\}\}/g, '2026-12-29')
        .replace(/\| Status \| Draft \|/, '| Status | Defined |')
        .replace(/\| Interface para pessoas \| \[[^\n]*\] \|/, '| Interface para pessoas | Sim — tela de links |');

      const minimal = [
        '# Links',
        '| Campo | Valor |',
        '| --- | --- |',
        '| ID | SPEC-0001 |',
        '| Slug | 0001-links |',
        '| Formato | Specsfy/2.0 |',
        '| Status | Defined |',
        '| Definition Gate | Pending |',
        '| Mockup Gate | Pending |',
        '| Plan Gate | Pending |',
        '| Delivery Gate | Pending |',
        '| Interface para pessoas | Sim — tela de links |',
        '',
        '### 1. Problema e resultado',
        'Encurtar URLs longas.',
        '### 2. Research e esclarecimentos',
        'Nenhum blocker.',
        '### 3. Escopo e atores',
        'Usuário autenticado.',
        '### 4. Princípios e restrições do projeto',
        'Seguir stack declarada.',
        '### 5. Histórias de usuário',
        '#### US-001 — Criar e listar links',
        'Como pessoa usuária, quero criar e listar links curtos.',
        '### 6. Cenários BDD de aceite',
        '#### AC-001 — Criar link válido',
        '- **Cobre**: US-001, FR-001, NFR-001',
        'Dado URL válida, Quando envio, Então salva.',
        '#### AC-002 — Recusar apelido duplicado',
        '- **Cobre**: US-001, FR-001, NFR-001',
        'Dado apelido usado, Quando envio, Então retorna 409.',
        '#### AC-003 — Listar links',
        '- **Cobre**: US-001, FR-001, NFR-001',
        'Dado links salvos, Quando abro /links, Então exibe lista.',
        '### 7. Requisitos',
        '#### Funcionais',
        '- **FR-001**: Criar e listar links curtos.',
        '#### Não funcionais',
        '- **NFR-001**: Responder em menos de 300ms.',
        '### 8. Plano técnico',
        'Worker Hono e SPA React.',
        '### 9. Modelo de dados',
        '#### Banco de dados',
        '| Tabela | Campo | Tipo | Nulo | Padrão | Chave | Ação |',
        '| --- | --- | --- | --- | --- | --- | --- |',
        '| links | id | serial | não | — | pk | Criar |',
        '| links | score | real | não | 0 | — | Criar |',
        '| links | payload | bytea | sim | — | — | Criar |',
        '| links | active | tinyint(1) | não | 1 | — | Criar |',
        '| links | created_at | timestamp with time zone | não | now() | — | Criar |',
        '### 10. Interfaces e contratos',
        '#### Interface para pessoas',
        'Tela SPA de gerenciamento de links.',
        '#### Stack e convenções de interface',
        'React 19 + Tailwind CSS 4.',
        '#### Telas e responsabilidades',
        '#### Links curtos',
        '- **Rota**: `/links` (`GET`)',
        '- **Página**: `src/pages/links.tsx`',
        '#### Fluxo de informação e navegação',
        'Usuário abre `/links`, preenche o formulário e vê a lista atualizada.',
        '#### Menus e navegação principal',
        'Não há menu lateral; acesso diretamente pela rota `/links`.',
        '#### Formulários e ações',
        'Formulário de criação chama `POST /api/links`.',
        '#### Composição e disposição',
        'PageHeader no topo, formulário e lista de links.',
        '#### Blocos React e componentes selecionados',
        '| Tela | Bloco React | Responsabilidade | Arquivo previsto | Componente ou composição | Origem | Reuso ou extensão |',
        '| --- | --- | --- | --- | --- | --- | --- |',
        '| Links | LinkList | Exibir links | src/components/link-list.tsx | Lista | próprio | novo |',
        '#### Estados e acessibilidade',
        'Loading, vazio, erro e foco no teclado.',
        '#### Contrato CRUD',
        '- **Operações**: listar, criar',
        '- As telas compartilham o `PageHeader` reutilizável.',
        '- **listar**: lista de links curtos — Tarefa: T014',
        '- **criar**: formulário para criar link — Tarefa: T014',
        '#### Revisão visual durante o desenvolvimento',
        'A revisão visual confere bordas, espaçamentos, margens, padding e tipografia nos viewports mobile e desktop.',
        '### 11. Estratégia TDD',
        'Vitest.',
        '### 12. Plano de testes e rastreabilidade',
        '| Requisito | Cenário BDD | Nível | Arquivo/comando esperado | Evidência |',
        '| --- | --- | --- | --- | --- |',
        '| FR-001 | AC-001 | Integração | npm test | Pending |',
        '### 13. Validações',
        'Pending.',
        '### 14. Tarefas',
        '- [ ] T012 [CODE] [US-001] Implementar endpoint POST /api/links para criar link em worker/index.ts — Refs: US-001, FR-001, AC-001 — Depends: none',
        '- [ ] T014 [CODE] [US-001] Implementar tela com lista de links e formulário para criar link em src/pages/links.tsx — Refs: US-001, FR-001, AC-003 — Depends: T012',
        '### 15. Ordem de execução',
        'T012 -> T014.',
        '### 16. Decisões',
        'Nenhuma.',
        '### 17. Dependências, riscos e suposições',
        'Nenhuma.',
        '### 18. Definition of Done',
        'Testes passando.',
      ].join('\n');

      writeFileSync(specPath, minimal);
      const run = spawnSync('node', [join(ROOT, 'skills/specsfy-04-validate/scripts/validate_spec.mjs'), specPath, '--json'], { encoding: 'utf8' });
      const payload = JSON.parse(run.stdout);
      assert.equal(payload.errors.some((e) => e.includes('Telas e responsabilidades')), false, `Unexpected Telas error: ${payload.errors.join(' | ')}`);
      assert.equal(payload.errors.some((e) => e.includes('Contrato CRUD: criar')), false, `Unexpected CRUD criar error: ${payload.errors.join(' | ')}`);
      assert.equal(payload.errors.some((e) => e.includes('fora do vocabulário')), false, `Unexpected DB type error: ${payload.errors.join(' | ')}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('P19: validate_tasks allows [CODE] [MIGRATION] with at least 1 TDD predecessor while keeping 3 for regular [CODE] tasks', () => {
    const dir = mkdtempSync(join(tmpdir(), 'specsfy-h4-tasks-'));
    try {
      const specPath = join(dir, 'spec.md');
      const checklist = [
        '  - [ ] **PREP**: Ler spec.',
        '  - [ ] **EXECUTE**: Fazer mudança.',
        '  - [ ] **VERIFY**: Rodar teste.',
        '  - [ ] **VISUAL**: Não aplicável — somente backend.',
        '  - [ ] **EVIDENCE**: Registrar comando.',
        '  - [ ] **IMPROVE**: Revisar.',
      ].join('\n');
      const spec = [
        '# Links',
        '| Campo | Valor |',
        '| --- | --- |',
        '| Formato | Specsfy/2.0 |',
        '| Status | Defined |',
        '| Definition Gate | Passed |',
        '| Plan Gate | Pending |',
        '',
        '#### US-001 — Links',
        '- **FR-001**: Salvar links.',
        '- **NFR-001**: Latência.',
        '#### AC-001 — Salvar',
        '#### AC-002 — Duplicado',
        '#### AC-003 — Listar',
        '',
        '### 14. Tarefas',
        '- [ ] T001 [TEST] [TDD] [US-001] Teste 1 em tests/links.test.ts — Refs: US-001, FR-001, NFR-001, AC-001 — Depends: none',
        checklist,
        '- [ ] T002 [TEST] [TDD] [US-001] Teste 2 em tests/links.test.ts — Refs: US-001, FR-001, NFR-001, AC-002 — Depends: none',
        checklist,
        '- [ ] T003 [TEST] [TDD] [US-001] Teste 3 em tests/links.test.ts — Refs: US-001, FR-001, NFR-001, AC-003 — Depends: none',
        checklist,
        '- [ ] T004 [CODE] [MIGRATION] [US-001] Criar tabela links em migrations/0001_links.sql — Refs: US-001, FR-001, AC-001, AC-002 — Depends: T001, T002',
        checklist,
        '- [ ] T005 [CODE] [US-001] Implementar handler em worker/index.ts — Refs: US-001, FR-001, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003, T004',
        checklist,
      ].join('\n');
      writeFileSync(specPath, spec);
      const run = spawnSync('node', [join(ROOT, 'skills/specsfy-05-tasks/scripts/validate_tasks.mjs'), specPath, '--allow-draft', '--json'], { encoding: 'utf8' });
      const payload = JSON.parse(run.stdout);
      assert.deepEqual(payload.errors, []);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('P22: capture.mjs toggles documentElement .dark class for --theme dark', () => {
    const capture = read('skills/specsfy-design-review/scripts/capture.mjs');
    assert.match(capture, /classList\.toggle\(["']dark["']/u);
  });

  it('P36: templates/Spec.md and specsfy-06-implement document Evidência format for gate acceptance', () => {
    const specTpl = read('skills/templates/Spec.md');
    assert.match(specTpl, /Passed.*Passou.*Aprovado|Passou.*Aprovado/u);
  });

  it('P42: analyze_change detects body edits in AC-NNN and BR-NNN and invalidates Mockup Gate when section 10 changes', () => {
    const dir = mkdtempSync(join(tmpdir(), 'specsfy-h4-change-'));
    try {
      execFileSync('git', ['init'], { cwd: dir, stdio: 'ignore' });
      execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: dir, stdio: 'ignore' });
      execFileSync('git', ['config', 'user.name', 'Test'], { cwd: dir, stdio: 'ignore' });
      mkdirSync(join(dir, 'specs', 'completed', '0001-links'), { recursive: true });
      const specPath = join(dir, 'specs', 'completed', '0001-links', 'spec.md');
      const v1 = [
        '# Links',
        '### 6. Cenários BDD de aceite',
        '#### AC-003 — Limite de URL',
        'Dado URL com 201 caracteres, Quando envio, Então recusa.',
        '### 7. Requisitos',
        '- **FR-001**: Limitar URL a 200 caracteres.',
        '- **BR-001**: Tamanho máximo da URL é 200 caracteres.',
        '### 10. Interfaces e contratos',
        'Campo URL aceita até 200 caracteres.',
      ].join('\n');
      writeFileSync(specPath, v1);
      execFileSync('git', ['add', '.'], { cwd: dir, stdio: 'ignore' });
      execFileSync('git', ['commit', '-m', 'init'], { cwd: dir, stdio: 'ignore' });

      // Change only section 10 first -> must invalidate Mockup Gate
      writeFileSync(specPath, v1.replace('Campo URL aceita até 200 caracteres.', 'Campo URL aceita até 100 caracteres.'));
      const runSec10 = spawnSync('node', [join(ROOT, 'skills/specsfy-update-spec/scripts/analyze_change.mjs'), specPath, '--mode', 'impact', '--json'], { cwd: dir, encoding: 'utf8' });
      const sec10 = JSON.parse(runSec10.stdout);
      assert.ok(sec10.invalidated_gates.includes('Mockup Gate'), `Expected Mockup Gate in ${JSON.stringify(sec10.invalidated_gates)}`);

      // Now also change AC-003 body, FR-001, and BR-001
      const v2 = v1
        .replace('201 caracteres', '101 caracteres')
        .replace('200 caracteres.', '100 caracteres.')
        .replace('é 200 caracteres.', 'é 100 caracteres.')
        .replace('até 200 caracteres.', 'até 100 caracteres.');
      writeFileSync(specPath, v2);
      const runAll = spawnSync('node', [join(ROOT, 'skills/specsfy-update-spec/scripts/analyze_change.mjs'), specPath, '--mode', 'impact', '--json'], { cwd: dir, encoding: 'utf8' });
      const all = JSON.parse(runAll.stdout);
      assert.ok(all.changed.includes('AC-003'), `Expected AC-003 in changed: ${JSON.stringify(all.changed)}`);
      assert.ok(all.changed.includes('BR-001'), `Expected BR-001 in changed: ${JSON.stringify(all.changed)}`);
      assert.ok(all.changed.includes('FR-001'), `Expected FR-001 in changed: ${JSON.stringify(all.changed)}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('P44: monitor_context supports --acknowledge-docs-no-change', () => {
    const dir = mkdtempSync(join(tmpdir(), 'specsfy-h4-mon-'));
    try {
      const run = spawnSync('node', [
        join(ROOT, 'skills/specsfy-setup/scripts/monitor_context.mjs'),
        '--project', dir,
        '--paths', 'src/index.ts',
        '--acknowledge-project-no-change',
        '--acknowledge-docs-no-change',
        '--check',
        '--json',
      ], { encoding: 'utf8' });
      assert.equal(run.status, 0, run.stdout);
      const payload = JSON.parse(run.stdout);
      assert.equal(payload.status, 'current');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('P45: catalog.json describes specsfy-specialist-delivery agnostically and cloudflare-workers pages is src/pages', () => {
    const catalog = JSON.parse(read('specialists/catalog.json'));
    const delivery = catalog.skills.find((s) => s.name === 'specsfy-specialist-delivery');
    assert.ok(delivery);
    assert.doesNotMatch(delivery.description, /^Entrega: deploy em Docker Swarm via Ansible,/u);
    const workers = catalog.skills.find((s) => s.name === 'specsfy-specialist-cloudflare-workers');
    assert.equal(workers?.v2?.pages, 'src/pages');
  });

  it('Next.js P14 & P22 & P42: public entry screen skips PageHeader, Defined without [CODE] skips Tarefa TNNN, AC<3 message explains how to satisfy, and Manter validates against cache', () => {
    const dir = mkdtempSync(join(tmpdir(), 'specsfy-h4-next-'));
    try {
      mkdirSync(join(dir, '.specsfy'), { recursive: true });
      writeFileSync(join(dir, '.specsfy', 'database.json'), JSON.stringify({
        schema: 'specsfy.database/1',
        tables: [
          {
            name: 'teachers',
            origins: [{ kind: 'migration', path: 'db/migrations/0001_init.sql' }],
            columns: [
              { name: 'id', type: 'integer', origins: [{ kind: 'migration', path: 'db/migrations/0001_init.sql' }] },
              { name: 'name', type: 'varchar(80)', origins: [{ kind: 'migration', path: 'db/migrations/0001_init.sql' }] },
            ],
            indexes: [],
          },
        ],
      }));
      const specPath = join(dir, 'spec.md');
      const spec = [
        '# Entrada e conta',
        '| Campo | Valor |',
        '| --- | --- |',
        '| ID | SPEC-0001 |',
        '| Slug | 0001-entrada |',
        '| Formato | Specsfy/2.0 |',
        '| Status | Defined |',
        '| Definition Gate | Passed |',
        '| Mockup Gate | Pending |',
        '| Plan Gate | Pending |',
        '| Delivery Gate | Pending |',
        '| Interface para pessoas | Sim — tela pública de entrada |',
        '',
        '### 1. Problema e resultado',
        'Permitir criar conta e entrar.',
        '### 2. Research e esclarecimentos',
        'Sem pendências.',
        '### 3. Escopo e atores',
        'Professor.',
        '### 4. Princípios e restrições do projeto',
        'Next.js App Router.',
        '### 5. Histórias de usuário',
        '#### US-001 — Criar conta',
        'Como professor, quero criar conta.',
        '### 6. Cenários BDD de aceite',
        '#### AC-001 — Criar conta válida',
        '- **Cobre**: US-001, FR-001, NFR-001',
        'Dado dados válidos, Quando envio, Então entra.',
        '#### AC-002 — E-mail duplicado',
        '- **Cobre**: US-001, FR-001, NFR-001',
        'Dado e-mail em uso, Quando envio, Então erro.',
        '#### AC-003 — Senha curta',
        '- **Cobre**: US-001, FR-001, NFR-001',
        'Dado senha curta, Quando envio, Então erro.',
        '### 7. Requisitos',
        '#### Funcionais',
        '- **FR-001**: Criar conta de professor.',
        '- **FR-002**: Requisito sem cobertura suficiente.',
        '#### Não funcionais',
        '- **NFR-001**: Resposta rápida.',
        '### 8. Plano técnico',
        'Next.js.',
        '### 9. Modelo de dados',
        '#### Banco de dados',
        '| Tabela | Campo | Tipo | Nulo | Padrão | Chave | Ação |',
        '| --- | --- | --- | --- | --- | --- | --- |',
        '| teachers | id | integer | não | — | pk | Manter |',
        '| teachers | name | varchar(40) | não | — | — | Alterar |',
        '| teachers | ghost | text | sim | — | — | Manter |',
        '### 10. Interfaces e contratos',
        '#### Interface para pessoas',
        'Tela pública de entrada e criar conta.',
        '#### Stack e convenções de interface',
        'Next.js + React + Tailwind.',
        '#### Telas e responsabilidades',
        '#### Entrar',
        '- **Rota**: `/entrar` (`GET`)',
        '- **Página**: `app/entrar/page.tsx`',
        '#### Fluxo de informação e navegação',
        'Acesso direto em `/entrar`.',
        '#### Menus e navegação principal',
        'Não há menu; acesso diretamente pela rota `/entrar`.',
        '#### Formulários e ações',
        'Formulário de criar conta.',
        '#### Composição e disposição',
        'Cartão centralizado sem PageHeader.',
        '#### Blocos React e componentes selecionados',
        '| Tela | Bloco React | Responsabilidade | Arquivo previsto | Componente ou composição | Origem | Reuso ou extensão |',
        '| --- | --- | --- | --- | --- | --- | --- |',
        '| Entrar | AuthCard | Formulário | components/auth-card.tsx | Card | shadcn | novo |',
        '#### Estados e acessibilidade',
        'Loading, erro e foco.',
        '#### Contrato CRUD',
        '- **Operações**: criar',
        '- **criar**: formulário para criar conta de professor',
        '#### Revisão visual durante o desenvolvimento',
        'Confere bordas, espaçamentos, margens, padding e tipografia.',
        '### 11. Estratégia TDD',
        'Vitest.',
        '### 12. Plano de testes e rastreabilidade',
        '| Requisito | Cenário BDD | Nível | Arquivo/comando esperado | Evidência |',
        '| --- | --- | --- | --- | --- |',
        '| FR-001 | AC-001 | Integração | npm test | Pending |',
        '### 13. Validações',
        'Pending.',
        '### 14. Tarefas',
        '- [ ] T001 [DESIGN] [US-001] Criar mockup de /entrar em app/entrar/page.tsx — Refs: US-001, FR-001, AC-001 — Depends: none',
        '### 15. Ordem de execução',
        'T001.',
        '### 16. Decisões',
        'Nenhuma.',
        '### 17. Dependências, riscos e suposições',
        'Nenhuma.',
        '### 18. Definition of Done',
        'Testes passando.',
      ].join('\n');
      writeFileSync(specPath, spec);
      const run = spawnSync('node', [join(ROOT, 'skills/specsfy-04-validate/scripts/validate_spec.mjs'), specPath, '--json'], { encoding: 'utf8' });
      const payload = JSON.parse(run.stdout);
      assert.equal(payload.errors.some((e) => e.includes('PageHeader')), false, `Unexpected PageHeader error: ${payload.errors.join(' | ')}`);
      assert.equal(payload.errors.some((e) => e.includes('Contrato CRUD: criar')), false, `Unexpected CRUD error: ${payload.errors.join(' | ')}`);
      assert.equal(payload.errors.some((e) => e.includes('teachers.id')), false, `Manter on existing column should pass: ${payload.errors.join(' | ')}`);
      assert.equal(payload.errors.some((e) => e.includes('teachers.ghost') && e.includes('Manter')), true, 'Manter on missing column must fail');
      const fr2 = payload.errors.find((e) => e.includes('FR-002'));
      assert.ok(fr2 && fr2.includes('Como atender'), `Expected actionable guidance in FR-002 error, got: ${fr2}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('Next.js P21: validate_interface_tasks counts screens (#### subheadings), not bullet lines', () => {
    const dir = mkdtempSync(join(tmpdir(), 'specsfy-h4-iface-'));
    try {
      const specPath = join(dir, 'spec.md');
      const spec = [
        '# Entrada e conta',
        '| Campo | Valor |',
        '| --- | --- |',
        '| Interface para pessoas | Sim |',
        '### 10. Interfaces e contratos',
        '#### Stack e convenções de interface',
        'Next.js + React + Tailwind.',
        '#### Telas e responsabilidades',
        '#### Entrar',
        '- **Rota**: `/entrar`',
        '- **Página**: `app/entrar/page.tsx`',
        '- **Dados**: `auth.login`',
        '- **Variações**: `default`, `empty`, `error`',
        '- **Componentes**: `AuthCard`',
        '- **Ações**: `POST /entrar`',
        '#### Criar conta',
        '- **Rota**: `/criar-conta`',
        '- **Página**: `app/criar-conta/page.tsx`',
        '- **Dados**: `auth.register`',
        '- **Variações**: `default`, `empty`, `error`',
        '- **Componentes**: `AuthCard`',
        '- **Ações**: `POST /criar-conta`',
        '#### Blocos React e componentes selecionados',
        '| Tela | Bloco |',
        '| --- | --- |',
        '| Entrar | AuthCard |',
        '### 14. Tarefas',
        '#### Fase de interface',
        '- [ ] T001 [DESIGN] Criar tela Entrar em app/entrar/page.tsx e atualizar INTERFACE.md — Refs: FR-001 — Depends: none',
        '  - Especialista: specsfy-specialist-ui-components (components)',
        '- [ ] T002 [DESIGN] Criar tela Criar conta em app/criar-conta/page.tsx — Refs: FR-001 — Depends: T001',
        '  - Especialista: specsfy-specialist-ui-components (components)',
        '### 15. Ordem de execução',
        'T001 -> T002.',
      ].join('\n');
      writeFileSync(specPath, spec);
      const run = spawnSync('node', [join(ROOT, 'skills/specsfy-05-tasks/scripts/validate_interface_tasks.mjs'), specPath], { encoding: 'utf8' });
      assert.equal(run.status, 0, run.stderr || run.stdout);

      // With only 1 task for 2 screens, it must fail with 1 tarefa(s) para 2 tela(s)
      const oneTask = spec.replace(/- \[ \] T002[\s\S]*?(?=### 15\.)/u, '');
      writeFileSync(specPath, oneTask);
      const runFail = spawnSync('node', [join(ROOT, 'skills/specsfy-05-tasks/scripts/validate_interface_tasks.mjs'), specPath], { encoding: 'utf8' });
      assert.equal(runFail.status, 1);
      assert.match(runFail.stderr, /1 tarefa\(s\) para 2 tela\(s\)/u);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('Next.js P41: analyze_change includes added/changed DEC-NNN identifiers', () => {
    const dir = mkdtempSync(join(tmpdir(), 'specsfy-h4-dec-'));
    try {
      execFileSync('git', ['init'], { cwd: dir, stdio: 'ignore' });
      execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: dir, stdio: 'ignore' });
      execFileSync('git', ['config', 'user.name', 'Test'], { cwd: dir, stdio: 'ignore' });
      mkdirSync(join(dir, 'specs', 'completed', '0001-entrada'), { recursive: true });
      const specPath = join(dir, 'specs', 'completed', '0001-entrada', 'spec.md');
      writeFileSync(specPath, '# Entrada\n### 16. Decisões\n- **DEC-001**: Sessão por cookie.\n');
      execFileSync('git', ['add', '.'], { cwd: dir, stdio: 'ignore' });
      execFileSync('git', ['commit', '-m', 'init'], { cwd: dir, stdio: 'ignore' });
      writeFileSync(specPath, '# Entrada\n### 16. Decisões\n- **DEC-001**: Sessão por cookie.\n- **DEC-003**: Nome do professor limitado a 40 caracteres.\n');
      const run = spawnSync('node', [join(ROOT, 'skills/specsfy-update-spec/scripts/analyze_change.mjs'), specPath, '--mode', 'impact', '--json'], { cwd: dir, encoding: 'utf8' });
      const payload = JSON.parse(run.stdout);
      assert.ok(payload.added.includes('DEC-003'), `Expected DEC-003 in added: ${JSON.stringify(payload.added)}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
