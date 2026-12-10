# Especificação integrada: Agendamento online pela clínica

| Campo | Valor |
| --- | --- |
| Formato | Specsfy/2.0 |
| ID | SPEC-0011 |
| Slug | 0011-agendamento-online-clinica |
| Status | Planned |
| Effort | 5 |
| Effort updated at | 2026-12-10 |
| Effort rationale | Fluxo público completo com reserva temporária de horário e cancelamento por token. |
| ClickUp Task | |
| Milestones | M01, M02 |
| Especialistas | specsfy-specialist-laravel, specsfy-specialist-react, specsfy-specialist-modeling, specsfy-specialist-interface, specsfy-specialist-testing |
| Definition Gate | Passed |
| Plan Gate | Passed |
| Delivery Gate | Pending |
| Evidence Contract | 1 |
| Interface para pessoas | Sim |
| Atualizada em | 2026-12-10 |

## Ato I — Definir

### 1. Problema e resultado

#### Problema

A recepção da Clínica Sorriso e das demais clínicas piloto da Agenda Clara perde mais de metade do expediente respondendo mensagens de WhatsApp para consultar horários livres, encaixar retornos e remarcar consultas. Quando dois clientes pedem o mesmo horário, ocorrem sobreposições e faltas sem aviso.

#### Resultado desejado

Qualquer cliente abre o link público da clínica (`/booking/{slug}`), escolhe serviço, profissional e horário livre em dois toques sem precisar criar conta, recebe reserva temporária por 10 minutos até confirmar e pode cancelar ou remarcar pelo link assinado enviado na confirmação.

#### Métricas de sucesso

- 100% dos agendamentos confirmados respeitam a regra de zero sobreposição por profissional.
- Tempo médio de marcação no link público abaixo de 60 segundos em telas mobile (390 px).
- 100% dos cenários AC-001 a AC-003 cobertos na suíte Pest focal.

### 2. Research e esclarecimentos

#### Researchs executados

- **R-001**: qual fluxo de interface a Agenda Clara usa para a página pública? → `mockup-first`: a tela `/booking/clinica-sorriso` foi validada no mockup com a Dra. Paula Nogueira antes da implementação do servidor.
- **R-002**: como evitar corrida quando dois clientes escolhem o mesmo horário? → reserva temporária (`hold`) de 10 minutos com índice único parcial `(professional_id, starts_at)` para reservas ativas ou confirmadas.
- **R-003**: como o cliente cancela sem ter conta na plataforma? → link assinado com token único (`cancel_token`) válido até 2 horas antes do horário marcado.

#### Fontes e contexto consultados

- `MVP.md` da Agenda Clara (seções 1, 8, 11 e milestones M01/M02).
- `mockup/routes.json` e discussão `screen--booking-clinica-sorriso`.
- `app/Models/Team.php` e `database/migrations/` existentes.

#### Documentação consultada

- `.specsfy/Spec.md`, `INTERFACE.md` e `DESIGNSYSTEM.MD` do projeto.
- Nenhuma documentação externa foi consultada.

#### Artefatos de pesquisa armazenados

- Nenhum artefato externo; somente código, MVP e contratos locais foram consultados.

#### Dúvidas respondidas

- **Q**: o cliente precisa criar senha para agendar? → **A**: não; informa nome, telefone WhatsApp e e-mail opcional.
- **Q**: quanto tempo dura o bloqueio enquanto preenche os dados? → **A**: 10 minutos; expirado o prazo, o horário volta à grade.
- **Q**: até quando o cliente pode cancelar pelo link? → **A**: até 2 horas antes da consulta; depois disso vê o telefone da recepção.

#### Dúvidas abertas

- Nenhuma.

### 3. Escopo e atores

#### Incluído

- Página pública `/booking/{clinic_slug}` com seleção de serviço, profissional e grade de horários livres.
- Reserva temporária (`hold`) de 10 minutos para evitar sobreposição em concorrência.
- Confirmação do agendamento com resumo, código e link de cancelamento.
- Tela pública de cancelamento `/booking/{clinic_slug}/cancel/{token}`.

#### Fora de escopo

- Pagamento antecipado de sinal por Pix (planejado na M03).
- Disparo automático de lembretes por WhatsApp (coberto em spec própria).
- Gestão de múltiplas unidades por rede.

#### Atores

- **Cliente final**: agenda e cancela consulta pelo link público sem criar conta.
- **Recepção / Dona da clínica (ex.: Dra. Paula Nogueira)**: visualiza os agendamentos confirmados na grade semanal.

### 4. Princípios e restrições do projeto

- **PR-001**: o mockup aprovado em `mockup/routes.json` fixa o contrato de página e props Inertia.
- **PR-002**: nenhuma consulta é gravada fora da grade de disponibilidade ou em sobreposição com outro horário ativo do mesmo profissional.
- **PR-003**: tokens de cancelamento usam 64 caracteres aleatórios criptográficos e nunca expõem dados de outros clientes.

### 5. Histórias de usuário

#### US-001 — Agendar consulta pelo link público (P1)

Como cliente final da Clínica Sorriso, quero escolher serviço, profissional e horário livre pelo link público sem criar conta, para marcar minha consulta em poucos toques a qualquer hora.

**Por que P1**: entrega a promessa central da Agenda Clara nas 10 clínicas piloto.
**Teste independente**: `php artisan test --compact tests/Feature/Booking/PublicBookingTest.php`.
**Requisitos**: FR-001, FR-002, FR-003, NFR-001

### 6. Cenários BDD de aceite

#### AC-001 — Confirmar agendamento pelo link público

**Cobre**: US-001, FR-001, FR-002, FR-003, NFR-001

```gherkin
@US-001 @FR-001 @FR-002 @FR-003 @NFR-001 @AC-001
Feature: Agendamento online pela clínica

  Scenario: Cliente agenda avaliação na Clínica Sorriso
    Given a clínica "Clínica Sorriso" tem o serviço "Avaliação odontológica" de 30 minutos com Dra. Paula Nogueira
    And o horário de quarta-feira às 14:00 está livre
    When o cliente seleciona o horário de 14:00 e confirma com nome e WhatsApp
    Then o agendamento é gravado com status "confirmed"
    And a tela exibe o resumo com o link único de cancelamento
```

#### AC-002 — Impedir sobreposição em concorrência

**Cobre**: US-001, FR-001, FR-002, FR-003, NFR-001

```gherkin
@US-001 @FR-001 @FR-002 @FR-003 @NFR-001 @AC-002
Feature: Reserva temporária sem sobreposição

  Scenario: Segundo cliente tenta reservar horário já em hold
    Given o cliente A iniciou uma reserva temporária para quarta-feira às 14:00 há 3 minutos
    When o cliente B tenta reservar o mesmo horário com a mesma profissional
    Then o sistema recusa com HTTP 409 e sugere o próximo horário livre
```

#### AC-003 — Cancelar agendamento pelo link assinado

**Cobre**: US-001, FR-001, FR-002, FR-003, NFR-001

```gherkin
@US-001 @FR-001 @FR-002 @FR-003 @NFR-001 @AC-003
Feature: Cancelamento pelo link público

  Scenario: Cliente cancela com mais de 2 horas de antecedência
    Given existe um agendamento confirmado para amanhã às 10:00 com token válido
    When o cliente abre o link de cancelamento e confirma
    Then o status muda para "cancelled" e o horário volta a ficar livre na grade
```

### 7. Requisitos

#### Funcionais

- **FR-001**: O sistema deve exibir na rota `/booking/{slug}` os serviços ativos, profissionais disponíveis e horários livres dos próximos 14 dias.
- **FR-002**: O sistema deve reservar o horário selecionado por 10 minutos (`hold`) e rejeitar tentativas simultâneas para o mesmo profissional e horário com HTTP 409.
- **FR-003**: O sistema deve permitir cancelamento pelo link `/booking/{slug}/cancel/{token}` até 2 horas antes do início, liberando o horário imediatamente.

#### Não funcionais

- **NFR-001**: A consulta de horários livres responde em até 200 ms com 500 agendamentos no mês. **Verificação**: teste Pest com índice `(team_id, professional_id, starts_at)`.

#### Erros e casos-limite

- Slug de clínica inexistente → HTTP 404.
- Horário já reservado ou confirmado → HTTP 409 com lista de horários livres do dia.
- Token de cancelamento inválido ou expirado (< 2h antes) → tela informativa com telefone da recepção.

## Ato II — Projetar e provar

### 8. Plano técnico

#### Especialistas

| Especialista | Modo | Sinal que o puxou | Fases |
| --- | --- | --- | --- |
| specsfy-specialist-laravel | backend | Rotas públicas, reserva com lock e FormRequests | specify, tasks, implement |
| specsfy-specialist-modeling | review | Tabelas `services` e `appointments` com constraint de sobreposição | specify |
| specsfy-specialist-interface | review | Fluxo mobile-first de dois toques no mockup | specify, validate |
| specsfy-specialist-react | components | `SlotPicker` e `ScheduleSummary` | tasks, implement |
| specsfy-specialist-testing | tdd | Cenários Pest de concorrência e cancelamento | tasks, validate |

As fases listadas (`specify`, `tasks`, `implement` e `validate`) carregam a skill especialista no modo indicado.

#### Contexto existente

- Laravel 12 + Inertia React + Tailwind 4 + tema Agenda Clara (`#0d9488` / `#7c3aed`).
- Clínicas representadas pela tabela `teams` com `slug` único.

#### Arquitetura e módulos

- `PublicBookingController` (`show`, `hold`, `confirm`) e `PublicCancellationController` (`show`, `destroy`).
- `BookingAvailabilityService` calcula slots livres a partir da grade do profissional e agendamentos ativos/em hold não expirados.

#### Migrations

- `create_services_table` e `create_appointments_table` com rollback via `dropIfExists`.

#### Models

- `app/Models/Service.php` e `app/Models/Appointment.php` com escopo `activeOrHolding()`.

#### Controllers e casos de uso

- `app/Http/Controllers/Booking/PublicBookingController.php`: valida serviço, profissional e janela de 10 minutos dentro de transação.
- `app/Http/Controllers/Booking/PublicCancellationController.php`: valida token e regra de 2 horas de antecedência.

#### Views e experiência

- `resources/js/pages/booking/show.tsx`: página pública mobile-first em passos curtos.
- `resources/js/pages/booking/cancel.tsx`: confirmação simples de cancelamento.

#### Queries e repositórios

- Consulta de agendamentos por `(team_id, professional_id, starts_at)` em janela de 14 dias com índice composto.

#### Jobs e processamento assíncrono

- Comando agendado `booking:release-expired-holds` a cada 5 minutos marca holds expirados como `expired`.

#### Estrutura de arquivos

```text
specs/planned/0011-agendamento-online-clinica/
  spec.md
app/Http/Controllers/Booking/PublicBookingController.php
app/Http/Controllers/Booking/PublicCancellationController.php
app/Services/BookingAvailabilityService.php
app/Models/Service.php
app/Models/Appointment.php
resources/js/pages/booking/show.tsx
resources/js/pages/booking/cancel.tsx
tests/Feature/Booking/PublicBookingTest.php
```

### 9. Modelo de dados

#### Entidades

| Entidade | Identidade | Atributos e regras | Relações |
| --- | --- | --- | --- |
| Service | `services.id` | nome, duração em minutos, preço em centavos, ativo | pertence a Team |
| Appointment | `appointments.id` | serviço, profissional, cliente, início, fim, status, `hold_expires_at`, `cancel_token` | pertence a Team, Service, User (profissional) e Customer |

#### Banco de dados

| Tabela | Campo | Tipo | Nulo | Padrão | Chave | Ação |
| --- | --- | --- | --- | --- | --- | --- |
| services | id | `id` | não | — | pk | Criar |
| services | team_id | `foreignId` | não | — | fk:teams.id | Criar |
| services | name | `string(120)` | não | — | — | Criar |
| services | duration_minutes | `integer` | não | 30 | — | Criar |
| services | active | `boolean` | não | true | — | Criar |
| appointments | id | `id` | não | — | pk | Criar |
| appointments | team_id | `foreignId` | não | — | fk:teams.id | Criar |
| appointments | service_id | `foreignId` | não | — | fk:services.id | Criar |
| appointments | professional_id | `foreignId` | não | — | fk:users.id | Criar |
| appointments | customer_id | `foreignId` | não | — | fk:customers.id | Criar |
| appointments | starts_at | `timestamp` | não | — | — | Criar |
| appointments | ends_at | `timestamp` | não | — | — | Criar |
| appointments | status | `string(20)` | não | `holding` | — | Criar |
| appointments | hold_expires_at | `timestamp` | sim | — | — | Criar |
| appointments | cancel_token | `string(64)` | não | — | uq | Criar |

| Tabela | Índice | Colunas | Tipo | Ação |
| --- | --- | --- | --- | --- |
| appointments | appointments_team_prof_starts_idx | team_id, professional_id, starts_at | índice | Criar |
| appointments | appointments_cancel_token_uq | cancel_token | único | Criar |

#### Estados e transições

| Entidade | Estado atual | Evento | Próximo estado | Invariantes |
| --- | --- | --- | --- | --- |
| Appointment | holding | confirmação dentro de 10 min | confirmed | `hold_expires_at >= now()` |
| Appointment | holding | expiração após 10 min | expired | libera o slot |
| Appointment | confirmed | cancelamento pelo link | cancelled | `starts_at >= now() + 2h` |

#### Migração e retenção

- Agendamentos mantidos por 24 meses para histórico da clínica; holds expirados são limpos após 7 dias.

### 10. Interfaces e contratos

#### Interface para pessoas

- **Há interface para pessoas**: Sim. Fluxo público de agendamento e cancelamento.

#### Stack e convenções de interface

- Inertia + React + TypeScript + Tailwind 4 com tokens da Agenda Clara (`DESIGNSYSTEM.MD`).

#### Telas e responsabilidades

- Agendamento público (`/booking/{slug}`): escolha de serviço, profissional, dia/horário e confirmação.
- Cancelamento público (`/booking/{slug}/cancel/{token}`): exibe resumo da consulta e botão de cancelar.

#### Fluxo de informação e navegação

- Link externo (Instagram/WhatsApp) → `/booking/{slug}` → confirmação na mesma página com link de cancelamento.

#### Menus e navegação principal

- **Menu**: link público da clínica (fora da área autenticada) — **Rótulo**: Agendar online — **Destino**: `/booking/{slug}`.

#### Formulários e ações

- Seletor de serviço, seletor de profissional, `SlotPicker` de horários livres, formulário de nome + WhatsApp + e-mail opcional e botão Confirmar agendamento.

#### Composição e disposição

- Cabeçalho com logo da clínica, `PageHeader` enxuto, passos em coluna única mobile-first (max-w-xl) e `ScheduleSummary` fixo no rodapé no celular.

#### Blocos React e componentes selecionados

| Tela | Bloco React | Responsabilidade | Arquivo previsto | Componente ou composição | Origem | Reuso ou extensão |
| --- | --- | --- | --- | --- | --- | --- |
| Agendamento público | SlotPicker | Seleção de dia e horário livre sem quebra em 344 px | `resources/js/components/booking/slot-picker.tsx` | `Button` + `ScrollArea` | shadcn/ui | Novo bloco do recurso |
| Agendamento público | ScheduleSummary | Resumo do serviço, profissional e botão Confirmar | `resources/js/components/booking/schedule-summary.tsx` | `Card` + `Badge` | shadcn/ui | Novo bloco do recurso |

#### Componentes e exemplos do Designfy

| Tela | Item do catálogo | Exemplo no Designfy | Por que serve |
| --- | --- | --- | --- |
| Agendamento público | `calendar-slot-picker` | sem exemplo | seleção rápida de horários em mobile |

#### Estados e acessibilidade

- Pronto, vazio ("Nenhum horário livre nos próximos 14 dias"), carregando (skeleton de slots), conflito 409 com sugestão de próximo horário e erro de rede; navegação completa por teclado e `aria-live="polite"` ao selecionar horário.

#### Contrato CRUD

- **Operações**: criar, consultar, apagar
- As telas incluídas compartilham o mesmo `PageHeader` reutilizável.
- **criar**: formulário para criar agendamento com seleção de serviço, profissional e horário — Tarefa: T004
- **consultar**: tela de detalhe para consultar resumo do agendamento e horários livres — Tarefa: T004
- **apagar**: botão de exclusão na tela pública com confirmação de exclusão — Tarefa: T005

#### Revisão visual durante o desenvolvimento

- Conferir bordas, espaçamentos, margens, padding e tipografia em 344 px, 390 px e 1280 px nos estados pronto, vazio e conflito.

#### APIs expostas

- `GET /booking/{slug}` (`booking.show`), público, resposta Inertia `booking/show`.
- `POST /booking/{slug}/hold` (`booking.hold`), público com rate limit, retorna 201 ou 409.
- `POST /booking/{slug}/confirm` (`booking.confirm`), público, confirma reserva ativa.
- `GET /booking/{slug}/cancel/{token}` e `DELETE /booking/{slug}/cancel/{token}` (`booking.cancel`).

#### APIs externas utilizadas

- Nenhuma nesta fatia (notificações WhatsApp ficam na spec de lembretes).

#### Documentação das APIs consultadas

- Contratos locais de `mockup/routes.json` e `routes/web.php`.

#### Eventos e outros contratos

- Dispara `AppointmentConfirmed` e `AppointmentCancelled` para futuros listeners de lembrete.

### 11. Estratégia TDD

- **Unidade**: `BookingAvailabilityService` gera slots e exclui holds ativos e confirmados.
- **Integração/contrato**: Pest testa `show`, `hold`, concorrência 409, `confirm` e `cancel`.
- **BDD/aceite**: AC-001, AC-002 e AC-003 viram casos Pest com marcador `SPECSFY:`.
- **Runner TDD**: Pest.
- **E2E**: não aplicável nesta fase.
- **Verificação manual**: fluxo completo em 390 px com teclado.

#### Evidência RED-GREEN-REFACTOR

| IDs | BDD de referência | Teste TDD informado pelo BDD | RED observado | GREEN observado | Refactor/regressão |
| --- | --- | --- | --- | --- | --- |
| US-001, FR-001, FR-002, FR-003, NFR-001, AC-001 | AC-001 na seção 6 | confirmação em tests/Feature/Booking/PublicBookingTest.php | Pending | Pending | Pending |
| US-001, FR-001, FR-002, FR-003, NFR-001, AC-002 | AC-002 na seção 6 | concorrência 409 em tests/Feature/Booking/PublicBookingTest.php | Pending | Pending | Pending |
| US-001, FR-001, FR-002, FR-003, NFR-001, AC-003 | AC-003 na seção 6 | cancelamento por token em tests/Feature/Booking/PublicBookingTest.php | Pending | Pending | Pending |

### 12. Plano de testes e rastreabilidade

| Requisito | Cenário BDD | Nível | Arquivo/comando esperado | Evidência |
| --- | --- | --- | --- | --- |
| FR-001 | AC-001 | Integração | `php artisan test --compact tests/Feature/Booking/PublicBookingTest.php` | Pending |
| FR-002 | AC-002 | Integração | `php artisan test --compact tests/Feature/Booking/PublicBookingTest.php` | Pending |
| FR-003 | AC-003 | Integração | `php artisan test --compact tests/Feature/Booking/PublicBookingTest.php` | Pending |
| NFR-001 | AC-001 | Desempenho | `php artisan test --compact --filter=availability_performance` | Pending |

### 13. Validações

#### Gate do Ato I — Definição

- **Resultado**: Pending
- **Comando**: `specsfy gate spec 0011`
- **Achados**: pendente execução.

#### Gate do Ato II — Plano

- **Resultado**: Pending
- **Comando**: `specsfy gate tasks 0011`
- **Achados**: pendente execução.

#### Gate do Ato III — Entrega

- **Resultado**: Pending
- **Comando**: `specsfy gate trace 0011 --full-chain`
- **Achados**: pendente implementação.

### 14. Tarefas

#### Fase 1 — RED TDD informado pelo BDD

- [ ] T001 [TEST] [TDD] [US-001] Derivar do AC-001 o agendamento público em tests/Feature/Booking/PublicBookingTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001 — Depends: none
  - [ ] **PREP**: Ler o Gherkin da spec e confirmar regra, IDs e nível de teste.
  - [ ] **EXECUTE**: Escrever o caso TDD com marcador próprio `SPECSFY:`.
  - [ ] **VERIFY**: Observar RED válido.
  - [ ] **VISUAL**: Não aplicável; a tarefa só materializa teste.
  - [ ] **EVIDENCE**: Registrar comando e causa do RED.
  - [ ] **IMPROVE**: Revisar a cobertura e registrar aprendizado.

- [ ] T002 [TEST] [TDD] [US-001] Derivar do AC-002 a reserva temporária e recusa 409 em tests/Feature/Booking/PublicBookingTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-002 — Depends: none
  - [ ] **PREP**: Ler o Gherkin da spec e confirmar regra, IDs e nível de teste.
  - [ ] **EXECUTE**: Escrever o caso TDD com marcador próprio `SPECSFY:`.
  - [ ] **VERIFY**: Observar RED válido.
  - [ ] **VISUAL**: Não aplicável; a tarefa só materializa teste.
  - [ ] **EVIDENCE**: Registrar comando e causa do RED.
  - [ ] **IMPROVE**: Revisar a cobertura e registrar aprendizado.

- [ ] T003 [TEST] [TDD] [US-001] Derivar do AC-003 o cancelamento por token assinado em tests/Feature/Booking/PublicBookingTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-003 — Depends: none
  - [ ] **PREP**: Ler o Gherkin da spec e confirmar regra, IDs e nível de teste.
  - [ ] **EXECUTE**: Escrever o caso TDD com marcador próprio `SPECSFY:`.
  - [ ] **VERIFY**: Observar RED válido.
  - [ ] **VISUAL**: Não aplicável; a tarefa só materializa teste.
  - [ ] **EVIDENCE**: Registrar comando e causa do RED.
  - [ ] **IMPROVE**: Revisar a cobertura e registrar aprendizado.

#### Fase de interface

- [ ] T004 [CODE] [US-001] Implementar PageHeader, SlotPicker, formulário de criar agendamento e tela de detalhe para consultar resumo em resources/js/pages/booking/show.tsx — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003
  - Especialista: specsfy-specialist-react (components)
  - [ ] **PREP**: Confirmar tokens da Agenda Clara e props do contrato do mockup.
  - [ ] **EXECUTE**: Implementar tela pública de agendamento com `SlotPicker` e `ScheduleSummary`.
  - [ ] **VERIFY**: Exercitar seleção de serviço, horário, conflito 409 e teclado em 344 px e 1280 px.
  - [ ] **VISUAL**: Conferir bordas, espaçamentos, margens, padding e tipografia em 344 px, 390 px e 1280 px.
  - [ ] **EVIDENCE**: Registrar arquivos, comando e resultado da interação.
  - [ ] **IMPROVE**: Aplicar melhoria de interface ou justificar nenhuma.

- [ ] T005 [CODE] [US-001] Implementar tela pública de cancelamento com botão de apagar agendamento e confirmação de exclusão em resources/js/pages/booking/cancel.tsx — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003
  - Especialista: specsfy-specialist-react (components)
  - [ ] **PREP**: Confirmar regra de antecedência de 2 horas e estado de token expirado.
  - [ ] **EXECUTE**: Implementar tela de cancelamento com resumo e contato da recepção.
  - [ ] **VERIFY**: Exercitar cancelamento válido e token expirado.
  - [ ] **VISUAL**: Conferir bordas, espaçamentos, margens, padding e tipografia no celular.
  - [ ] **EVIDENCE**: Registrar arquivos e resultado da verificação.
  - [ ] **IMPROVE**: Aplicar melhoria de interface ou justificar nenhuma.

#### Fase de servidor — US-001 Agendar consulta pelo link público (P1)

**Objetivo**: servir a grade de horários, reserva de 10 minutos e cancelamento por token respeitando o contrato do mockup.
**Teste independente**: `php artisan test --compact tests/Feature/Booking/PublicBookingTest.php` passa.

- [ ] T006 [CODE] [US-001] Implementar migrations, models, BookingAvailabilityService e controllers em app/Http/Controllers/Booking/PublicBookingController.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003
  - Especialista: specsfy-specialist-laravel (backend)
  - [ ] **PREP**: Confirmar RED TDD e contrato do backend.
  - [ ] **EXECUTE**: Implementar `services`, `appointments`, `BookingAvailabilityService`, `PublicBookingController` e `PublicCancellationController`.
  - [ ] **VERIFY**: Executar testes focais e `specsfy compare`.
  - [ ] **VISUAL**: Conferir bordas, espaçamentos, margens, padding e tipografia com as props reais do servidor.
  - [ ] **EVIDENCE**: Registrar GREEN e arquivos alterados.
  - [ ] **IMPROVE**: Aplicar melhoria de processo ou justificar nenhuma.

#### Fase final — Qualidade

- [ ] T007 [TEST] Executar regressão e rastreabilidade em tests/Feature/Booking/PublicBookingTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001, AC-002, AC-003 — Depends: T004, T005, T006
  - [ ] **PREP**: Identificar suites, checks e gates.
  - [ ] **EXECUTE**: Executar regressão e rastreabilidade.
  - [ ] **VERIFY**: Confirmar ausência de gaps.
  - [ ] **VISUAL**: Conferir bordas, espaçamentos, margens, padding e tipografia em 344 px, 390 px e 1280 px.
  - [ ] **EVIDENCE**: Registrar contagens e comandos finais.
  - [ ] **IMPROVE**: Registrar retrospectiva do processo.

### 15. Ordem de execução

- Caminho crítico: T001/T002/T003 → T006 → T007.
- Tarefas paralelas: T004 e T005 podem avançar em paralelo com T006 sobre o contrato do mockup.
- Estratégia de MVP: US-001 completa para liberar o link público nas clínicas piloto.

## Ato III — Entregar e validar

### 16. Dependências, riscos e suposições

#### Dependências

- Mockup `/booking/clinica-sorriso` aprovado pela Dra. Paula Nogueira.

#### Riscos

- Corrida em horários de pico → lock otimista + índice composto e hold de 10 minutos.
- Bots ocupando horários com holds falsos → rate limit por IP na rota `booking.hold`.

#### Suposições

- Fuso horário da clínica é `America/Sao_Paulo` nesta primeira versão.

### 17. Decisões

- **DEC-001**: agendamento sem criação de conta — reduz atrito no celular e aumenta conversão do link na bio do Instagram.
- **DEC-002**: janela de hold de 10 minutos — tempo suficiente para o cliente preencher dados sem travar a agenda.

### 18. Definition of Done

- [ ] `Definition Gate` está `Passed`.
- [ ] `Plan Gate` está `Passed`.
- [ ] `Delivery Gate` está `Passed`.
- [ ] Todos os cenários `AC` aplicáveis passam.
- [ ] Todos os requisitos possuem evidência de verificação.
- [ ] Todas as tarefas na seção 14 estão concluídas.
- [ ] Testes e checks estáticos disponíveis passam.

### 19. Comentários e revisão

### 20. Rodada de bugs

- [ ] R001 [bug BUG-0001] Horário some da agenda ao remarcar — severidade alta
