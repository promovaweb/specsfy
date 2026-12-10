# Especificação integrada: Histórico de atividades da equipe

| Campo | Valor |
| --- | --- |
| Formato | Specsfy/2.0 |
| ID | SPEC-0008 |
| Slug | 0008-historico-atividades-equipe |
| Status | Implementing |
| Effort | 1 |
| Effort updated at | 2026-12-10 |
| Effort rationale | Estimativa inicial; revisar durante a descoberta. |
| ClickUp Task | |
| Milestones | |
| Especialistas | specsfy-specialist-application-security, specsfy-specialist-laravel, specsfy-specialist-modeling, specsfy-specialist-react, specsfy-specialist-testing |
| Definition Gate | Passed |
| Plan Gate | Passed |
| Delivery Gate | In Progress |
| Evidence Contract | 1 |
| Interface para pessoas | Sim |
| Agendamento | 2026-12-11 09:00 -03:00 · Implementar · Agendado |
| Atualizada em | 2026-12-10 |

## Ato I — Definir

### 1. Problema e resultado

#### Problema

Quando alguém entra, sai ou muda de papel em uma equipe, ou quando um convite é
enviado ou cancelado, ninguém consegue saber depois quem fez a mudança e quando.
Os owners pedem esse histórico para responder dúvidas de acesso.

#### Resultado desejado

Owners e admins abrem o histórico da equipe ativa e veem, da mais recente para a
mais antiga, cada mudança de membros, papéis e convites com autor e data.

#### Métricas de sucesso

- 100% das mudanças de membro, papel e convite geram exatamente um registro.
- Nenhuma pessoa com papel `member` acessa o histórico.

### 2. Research e esclarecimentos

#### Researchs executados

- **R-001**: onde as mudanças acontecem hoje? → `TeamMemberController` e
  `TeamInvitationController` concentram entrada, saída, papel e convites.
- **R-002**: como registrar sem espalhar código nos controllers? → eventos de
  domínio disparados pelas ações e um listener único que grava o registro.
- **R-003**: quem pode ver? → `TeamRole` já distingue `owner`, `admin` e
  `member`; a policy da equipe ganha a habilidade `viewActivity`.

#### Fontes e contexto consultados

- `app/Http/Controllers/Teams/TeamMemberController.php` e
  `app/Http/Controllers/Teams/TeamInvitationController.php`.
- `app/Enums/TeamRole.php`, `app/Models/Membership.php` e testes de equipe.

#### Documentação consultada

- `.specsfy/Spec.md` e `AGENTS.md` do projeto.
- Nenhuma documentação externa foi consultada.

#### Artefatos de pesquisa armazenados

- Nenhum artefato externo; somente código e contratos locais foram consultados.

#### Dúvidas respondidas

- **Q**: quanto tempo guardar? → **A**: 12 meses; registros mais antigos são
  apagados por rotina diária.
- **Q**: o registro guarda e-mail de convidado? → **A**: sim, só para owners e
  admins, que já veem o convite.
- **Q**: o histórico pode ser editado? → **A**: não; é somente leitura.

#### Dúvidas abertas

- Nenhuma.

### 3. Escopo e atores

#### Incluído

- Registro de entrada, saída e mudança de papel de membros.
- Registro de convite enviado, aceito, recusado e cancelado.
- Tela paginada do histórico da equipe ativa, com filtro por tipo.

#### Fora de escopo

- Histórico de clientes e produtos.
- Exportação do histórico e alertas por e-mail.

#### Atores

- **Owner ou admin da equipe**: consulta o histórico.
- **Member**: não acessa o histórico.

### 4. Princípios e restrições do projeto

- **PR-001**: o registro nasce de eventos de domínio, nunca de código repetido
  nos controllers.
- **PR-002**: toda consulta é limitada à equipe da rota.

### 5. Histórias de usuário

#### US-001 — Consultar o histórico da equipe (P1)

Como owner ou admin, quero ver quem mudou membros, papéis e convites da equipe e
quando, para responder dúvidas de acesso sem depender de memória.

**Por que P1**: pedido recorrente dos owners desde a entrega das equipes.
**Teste independente**: `php artisan test --compact tests/Feature/Teams/TeamActivityTest.php`.
**Requisitos**: FR-001, FR-002, FR-003, NFR-001

### 6. Cenários BDD de aceite

#### AC-001 — Registrar mudança de papel

**Cobre**: US-001, FR-001, FR-002, FR-003, NFR-001

```gherkin
@US-001 @FR-001 @FR-002 @FR-003 @NFR-001 @AC-001
Feature: Histórico de atividades da equipe

  Scenario: Owner promove um membro a admin
    Given Ana Silva é owner e Carlos Mendes é member da clínica "Clínica Sorriso"
    When Ana Silva muda o papel de Carlos Mendes para admin
    Then o histórico mostra "Ana Silva mudou o papel de Carlos Mendes de member para admin" com data e hora
```

#### AC-002 — Registrar convites

**Cobre**: US-001, FR-001, FR-002, FR-003, NFR-001

```gherkin
@US-001 @FR-001 @FR-002 @FR-003 @NFR-001 @AC-002
Feature: Histórico de convites

  Scenario: Admin envia e cancela um convite
    Given Marina Costa é admin da clínica "Clínica Sorriso"
    When Marina Costa convida "paula@clinicasorriso.com.br" e depois cancela o convite
    Then o histórico mostra os dois registros, do mais recente para o mais antigo
```

#### AC-003 — Bloquear o histórico para members

**Cobre**: US-001, FR-001, FR-002, FR-003, NFR-001

```gherkin
@US-001 @FR-001 @FR-002 @FR-003 @NFR-001 @AC-003
Feature: Acesso ao histórico

  Scenario: Member tenta abrir o histórico
    Given Carlos Mendes é member da clínica "Clínica Sorriso"
    When Carlos Mendes abre o histórico da equipe
    Then recebe a resposta 403 e nenhum registro é enviado nas props
```

### 7. Requisitos

#### Funcionais

- **FR-001**: O sistema deve registrar entrada, saída e mudança de papel de
  membros e o ciclo de vida dos convites, com autor, alvo e data.
- **FR-002**: O sistema deve listar o histórico da equipe ativa do mais recente
  para o mais antigo, com 25 registros por página e filtro por tipo.
- **FR-003**: O sistema deve permitir o histórico somente a owners e admins da
  equipe da rota.

#### Não funcionais

- **NFR-001**: A listagem responde em até 300 ms com 10 mil registros na
  equipe. **Verificação**: teste Pest com factory e índice `team_id, created_at`.

#### Erros e casos-limite

- Member → 403.
- Equipe de outra pessoa → 404 pelo `EnsureTeamMembership`.
- Autor apagado → registro mostra "Pessoa removida".

## Ato II — Projetar e provar

### 8. Plano técnico

#### Especialistas

| Especialista | Modo | Sinal que o puxou | Fases |
| --- | --- | --- | --- |
| specsfy-specialist-laravel | backend | Eventos, listener e migration | specify, tasks, implement |
| specsfy-specialist-modeling | review | Nova tabela de histórico | specify |
| specsfy-specialist-application-security | review | Acesso por papel | specify, validate |
| specsfy-specialist-react | components | Tela do histórico | tasks, implement |
| specsfy-specialist-testing | tdd | Suíte Pest focal | tasks, validate |

As fases listadas (`specify`, `tasks`, `implement` e `validate`) carregam a
skill especialista no modo indicado.

#### Contexto existente

- Laravel com Inertia e React; papéis em `TeamRole`; prefixo de rota
  `{current_team}` com `EnsureTeamMembership`.

#### Arquitetura e módulos

- Eventos `MemberJoined`, `MemberLeft`, `MemberRoleChanged`, `InvitationSent`,
  `InvitationAccepted`, `InvitationDeclined` e `InvitationCancelled`.
- Listener `RecordTeamActivity` grava `TeamActivity`.

#### Migrations

- Nova migration `create_team_activities_table`; rollback com `dropIfExists`.

#### Models

- `app/Models/TeamActivity.php`: somente leitura depois de criado.

#### Controllers e casos de uso

- `app/Http/Controllers/Teams/TeamActivityController.php`: `index` com
  autorização `viewActivity`.

#### Views e experiência

- `resources/js/pages/teams/activity.tsx` com estados pronto, vazio,
  carregando e erro.

#### Queries e repositórios

- Consulta por `team_id`, ordenada por `created_at desc, id desc`, paginada em
  25, com índice composto.

#### Jobs e processamento assíncrono

- Rotina diária `team-activity:prune` apaga registros com mais de 12 meses.

#### Estrutura de arquivos

```text
specs/in-progress/0008-historico-atividades-equipe/
  spec.md
app/Events/Teams/
app/Listeners/RecordTeamActivity.php
app/Models/TeamActivity.php
resources/js/pages/teams/activity.tsx
tests/Feature/Teams/TeamActivityTest.php
```

### 9. Modelo de dados

#### Entidades

| Entidade | Identidade | Atributos e regras | Relações |
| --- | --- | --- | --- |
| TeamActivity | `team_activities.id` | tipo, autor, alvo, dados extras, data | pertence a Team; autor opcional em User |

#### Banco de dados

| Tabela | Campo | Tipo | Nulo | Padrão | Chave | Ação |
| --- | --- | --- | --- | --- | --- | --- |
| team_activities | id | `id` | não | — | pk | Criar |
| team_activities | team_id | `foreignId` | não | — | fk:teams.id | Criar |
| team_activities | actor_id | `foreignId` | sim | — | ix, fk:users.id | Criar |
| team_activities | type | `string(40)` | não | — | — | Criar |
| team_activities | subject | `string(255)` | não | — | — | Criar |
| team_activities | properties | `json` | sim | — | — | Criar |
| team_activities | created_at | `timestamp` | não | — | — | Criar |

| Tabela | Índice | Colunas | Tipo | Ação |
| --- | --- | --- | --- | --- |
| team_activities | team_activities_team_id_created_at_index | team_id, created_at | índice | Criar |
| team_activities | team_activities_actor_id_index | actor_id | índice | Criar |

#### Estados e transições

| Entidade | Estado atual | Evento | Próximo estado | Invariantes |
| --- | --- | --- | --- | --- |
| TeamActivity | registrado | consulta | registrado | nunca é editado |
| TeamActivity | registrado | rotina diária | apagado | só após 12 meses |

#### Migração e retenção

- Retenção de 12 meses pela rotina `team-activity:prune`.

### 10. Interfaces e contratos

#### Interface para pessoas

- **Há interface para pessoas**: Sim. Tela de histórico da equipe.

#### Stack e convenções de interface

- Inertia com React e TypeScript, Wayfinder e componentes shadcn/ui locais.

#### Telas e responsabilidades

- Histórico da equipe (`/{current_team}/activity`): owners e admins consultam
  mudanças de membros, papéis e convites.

#### Fluxo de informação e navegação

- Configurações da equipe → aba Histórico. Breadcrumb: equipe → Configurações →
  Histórico.

#### Menus e navegação principal

- **Menu**: abas de configurações da equipe — **Rótulo**: Histórico — **Destino**: `/{current_team}/activity`.

#### Formulários e ações

- Filtro por tipo em `Select` e paginação; sem formulários de escrita.

#### Composição e disposição

- `PageHeader` com título e filtro, lista do histórico em largura total.
- A aplicação roda em Laravel com PHP; Octane com Open Swoole fica registrado
  como pré-condição do deploy em `.specsfy/STACK.md`.

#### Blocos React e componentes selecionados

| Tela | Bloco React | Responsabilidade | Arquivo previsto | Componente ou composição | Origem | Reuso ou extensão |
| --- | --- | --- | --- | --- | --- | --- |
| Histórico da equipe | ActivityGrid | Lista paginada do histórico | `resources/js/pages/teams/activity.tsx` | `DataGrid` | ReUI | Novo bloco do recurso |

#### Componentes e exemplos do Designfy

| Tela | Item do catálogo | Exemplo no Designfy | Por que serve |
| --- | --- | --- | --- |
| Histórico da equipe | `data-table` | sem exemplo | lista paginada com filtro |

#### Estados e acessibilidade

- Pronto, vazio ("Nenhuma atividade registrada"), carregando e erro; a lista
  usa `time` com data legível e anúncio da troca de página.

#### Contrato CRUD

- **Operações**: listar
- As telas incluídas compartilham o mesmo `PageHeader` reutilizável.
- **listar**: DataGrid com a coluna ID visível, tipo, autor, alvo e data — Tarefa: T004

#### Revisão visual durante o desenvolvimento

- Conferir bordas, espaçamentos, margens, padding e tipografia em 375 px e
  1280 px nos estados pronto e vazio.

#### APIs expostas

- `GET /{current_team}/activity` (`teams.activity.index`), sessão, resposta
  Inertia `teams/activity`.

#### APIs externas utilizadas

- Nenhuma.

#### Documentação das APIs consultadas

- Contratos locais de equipes e convites.

#### Eventos e outros contratos

- Props `activities.data[]` com `id`, `type`, `actor`, `subject`, `createdAt`
  e `activities.meta` de paginação.

### 11. Estratégia TDD

- **Unidade**: listener `RecordTeamActivity` por tipo de evento.
- **Integração/contrato**: Pest com asserções Inertia e respostas 403.
- **BDD/aceite**: os cenários da seção 6 orientam os casos Pest.
- **Runner TDD**: Pest.
- **E2E**: não aplicável.
- **Verificação manual**: leitura do histórico com leitor de tela.

#### Evidência RED-GREEN-REFACTOR

| IDs | BDD de referência | Teste TDD informado pelo BDD | RED observado | GREEN observado | Refactor/regressão |
| --- | --- | --- | --- | --- | --- |
| US-001, FR-001, FR-002, FR-003, NFR-001, AC-001 | AC-001 na seção 6 | papel em tests/Feature/Teams/TeamActivityTest.php | evento ausente | Pending | Pending |
| US-001, FR-001, FR-002, FR-003, NFR-001, AC-002 | AC-002 na seção 6 | convites em tests/Feature/Teams/TeamActivityTest.php | rota ausente | Pending | Pending |
| US-001, FR-001, FR-002, FR-003, NFR-001, AC-003 | AC-003 na seção 6 | acesso em tests/Feature/Teams/TeamActivityTest.php | RED inválido | Pending | Pending |

### 12. Plano de testes e rastreabilidade

| Requisito | Cenário BDD | Nível | Arquivo/comando esperado | Evidência |
| --- | --- | --- | --- | --- |
| FR-001 | AC-001 | Integração | `php artisan test --compact tests/Feature/Teams/TeamActivityTest.php` | Pending |
| FR-002 | AC-002 | Integração | `php artisan test --compact tests/Feature/Teams/TeamActivityTest.php` | Pending |
| FR-003 | AC-003 | Integração | `php artisan test --compact tests/Feature/Teams/TeamActivityTest.php` | Pending |
| NFR-001 | AC-001 | Desempenho | `php artisan test --compact --filter=performance` | Pending |

### 13. Validações

#### Gate do Ato I — Definição

- **Resultado**: Passed
- **Comando**: `specsfy gate spec 0008`
- **Achados**: READY; eventos, papéis, retenção e estados definidos.

#### Gate do Ato II — Plano

- **Resultado**: Passed
- **Comando**: `specsfy gate tasks 0008`
- **Achados**: seis tarefas válidas; servidor planejado na fase de servidor.

#### Gate do Ato III — Entrega

- **Resultado**: Pending
- **Comando**: `specsfy gate trace 0008 --full-chain`
- **Achados**: implementação em andamento.

### 14. Tarefas

#### Fase 1 — RED TDD informado pelo BDD

- [x] T001 [TEST] [TDD] [US-001] Derivar do AC-001 o registro de mudança de papel em tests/Feature/Teams/TeamActivityTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001 — Depends: none
  - [x] **PREP**: Ler o Gherkin da spec e confirmar regra, IDs e nível de teste.
  - [x] **EXECUTE**: Escrever o caso TDD com marcador próprio `SPECSFY:`.
  - [x] **VERIFY**: Observar RED válido.
  - [x] **VISUAL**: Não aplicável; a tarefa só materializa teste.
  - [x] **EVIDENCE**: Registrar comando e causa do RED.
  - [x] **IMPROVE**: Revisar a cobertura e registrar aprendizado.

- [x] T002 [TEST] [TDD] [US-001] Derivar do AC-002 o registro de convites em tests/Feature/Teams/TeamActivityTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-002 — Depends: none
  - [x] **PREP**: Ler o Gherkin da spec e confirmar regra, IDs e nível de teste.
  - [x] **EXECUTE**: Escrever o caso TDD com marcador próprio `SPECSFY:`.
  - [x] **VERIFY**: Observar RED válido.
  - [x] **VISUAL**: Não aplicável; a tarefa só materializa teste.
  - [x] **EVIDENCE**: Registrar comando e causa do RED.
  - [x] **IMPROVE**: Revisar a cobertura e registrar aprendizado.

- [!] T003 [TEST] [TDD] [US-001] Derivar do AC-003 o bloqueio para members em tests/Feature/Teams/TeamActivityTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-003 — Depends: none
  - [x] **PREP**: Ler o Gherkin da spec e confirmar regra, IDs e nível de teste.
  - [x] **EXECUTE**: Escrever o caso TDD com marcador próprio `SPECSFY:`.
  - [ ] **VERIFY**: Observar RED válido.
  - [ ] **VISUAL**: Não aplicável; a tarefa só materializa teste.
  - [ ] **EVIDENCE**: Registrar comando e causa do RED.
  - [ ] **IMPROVE**: Revisar a cobertura e registrar aprendizado.

#### Fase de interface

- [~] T004 [CODE] [US-001] Desenhar no mockup a tela do histórico com PageHeader, DataGrid e coluna ID em mockup/data/team-activity.ts — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003
  - Especialista: specsfy-specialist-react (components)
  - [x] **PREP**: Confirmar stack, fluxo, filtro e estados definidos na seção 10.
  - [ ] **EXECUTE**: Montar a página com dados falsos e registrar os blocos em `INTERFACE.md`.
  - [ ] **VERIFY**: Exercitar Breadcrumb, filtro, paginação e teclado no mockup.
  - [ ] **VISUAL**: Conferir PageHeader, DataGrid em largura total, coluna `ID`, bordas, espaçamentos, margens, padding e tipografia.
  - [ ] **EVIDENCE**: Registrar arquivos, rota do mockup e resultado da interação.
  - [ ] **IMPROVE**: Aplicar melhoria de interface ou justificar nenhuma.

#### Fase de servidor

- [ ] T005 [CODE] [US-001] Implementar eventos, listener, migration e controller em app/Http/Controllers/Teams/TeamActivityController.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001, AC-002, AC-003 — Depends: T004
  - Especialista: specsfy-specialist-laravel (backend)
  - [ ] **PREP**: Confirmar o contrato do backend gerado pelo mockup aprovado.
  - [ ] **EXECUTE**: Implementar a menor mudança que leva os REDs a GREEN.
  - [ ] **VERIFY**: Executar testes focais e `specsfy compare`.
  - [ ] **VISUAL**: Conferir bordas, espaçamentos, margens, padding e tipografia da tela servida pelo Laravel.
  - [ ] **EVIDENCE**: Registrar GREEN e arquivos alterados.
  - [ ] **IMPROVE**: Aplicar melhoria de processo ou justificar nenhuma.
  <!-- specsfy:evidence {"task":"T005","refs":["US-001","FR-001","FR-002","FR-003","NFR-001","AC-001","AC-002","AC-003"],"files":["app/Http/Controllers/Teams/TeamActivityController.php","app/Listeners/RecordTeamActivity.php","app/Models/TeamActivity.php"],"commands":[{"run":"php artisan test --compact tests/Feature/Teams/TeamActivityTest.php","exit":0}]} -->

#### Fase final — Qualidade

- [ ] T006 [TEST] Executar regressão e rastreabilidade em tests/Feature/Teams/TeamActivityTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001, AC-002, AC-003 — Depends: T005
  - [ ] **PREP**: Identificar suites, checks e gates.
  - [ ] **EXECUTE**: Executar regressão e rastreabilidade.
  - [ ] **VERIFY**: Confirmar ausência de gaps.
  - [ ] **VISUAL**: Repassar bordas, espaçamentos, margens, padding e tipografia da tela final.
  - [ ] **EVIDENCE**: Registrar contagens e comandos finais.
  - [ ] **IMPROVE**: Registrar retrospectiva do processo.

### 15. Ordem de execução

- Caminho crítico: T001/T002/T003 → T004 → aprovação do mockup → T005 → T006.
- Tarefas paralelas: T001, T002 e T003 escrevem casos independentes.
- Estratégia de MVP: US-001 inteira; sem o bloqueio de members não há entrega.

## Ato III — Entregar e validar

### 16. Dependências, riscos e suposições

#### Dependências

- Aprovação do mockup da tela de histórico antes da fase de servidor.

#### Riscos

- Evento esquecido em uma ação nova → teste por tipo de evento no listener.
- Crescimento da tabela → índice composto e rotina diária de limpeza.

#### Suposições

- 25 registros por página atendem a consulta diária dos owners.

### 17. Decisões

- **DEC-001**: registrar por eventos de domínio — mantém os controllers limpos e
  garante um registro por mudança.
- **DEC-002**: retenção de 12 meses — equilibra auditoria e volume de dados.

### 18. Definition of Done

- [ ] `Definition Gate` está `Passed`.
- [ ] `Plan Gate` está `Passed`.
- [ ] `Delivery Gate` está `Passed`.
- [ ] Todos os cenários `AC` aplicáveis passam.
- [ ] Todos os requisitos possuem evidência de verificação.
- [ ] Todas as tarefas na seção 14 estão concluídas.
- [ ] Testes e checks estáticos disponíveis passam.
