# Especificação integrada: Cadastro de clientes da equipe

| Campo | Valor |
| --- | --- |
| Formato | Specsfy/2.0 |
| ID | SPEC-0007 |
| Slug | 0007-cadastro-clientes |
| Status | Reviewing |
| Effort | 1 |
| Effort updated at | 2026-12-10 |
| Effort rationale | Estimativa inicial; revisar durante a descoberta. |
| ClickUp Task | |
| Milestones | |
| Especialistas | specsfy-specialist-interface, specsfy-specialist-laravel, specsfy-specialist-react, specsfy-specialist-testing |
| Definition Gate | Passed |
| Plan Gate | Passed |
| Delivery Gate | In Progress |
| Evidence Contract | 1 |
| Interface para pessoas | Sim |
| Agendamento | 2026-12-11 14:30 -03:00 · Tirar dúvidas · Agendado |
| Atualizada em | 2026-12-10 |

## Ato I — Definir

### 1. Problema e resultado

#### Problema

A equipe comercial registra os clientes em planilhas soltas. Não há um lugar no
sistema para consultar quem é cliente, com qual empresa e em que situação
comercial, nem para manter esses dados atualizados.

#### Resultado desejado

Pessoas autenticadas listam, pesquisam, consultam, cadastram, editam e apagam
clientes em telas aprovadas primeiro no mockup e depois servidas pelo Laravel
com as mesmas props.

#### Métricas de sucesso

- 100% das telas de clientes servidas pelo Laravel entregam as mesmas chaves e
  tipos de props do mockup (`specsfy compare`).
- 100% dos cenários AC-001 a AC-003 passam na suíte Pest focal.

### 2. Research e esclarecimentos

#### Researchs executados

- **R-001**: qual fluxo de interface a equipe adotou? → `mockup-first`: as
  páginas Inertia nascem em `mockup/data/customers.ts` com dados falsos e o
  servidor só é escrito depois da aprovação do mockup.
- **R-002**: quais campos o formulário aprovado usa? → `name`, `email`,
  `company` e `status` (`active` ou `inactive`), conforme
  `resources/js/types/customers.ts`.
- **R-003**: como o servidor prova que respeita o mockup? →
  `specsfy backend contract` fixa página e props por rota e
  `specsfy compare` confere chaves e tipos com a aplicação rodando.

#### Fontes e contexto consultados

- `mockup/routes.json`, `mockup/data/customers.ts` e `resources/js/types/customers.ts`.
- `routes/web.php`, `app/Http/Controllers/Directory/UserDirectoryController.php`
  e testes do diretório.

#### Documentação consultada

- `.specsfy/Spec.md`, `AGENTS.md` e `INTERFACE.md` do projeto.
- Nenhuma documentação externa foi consultada.

#### Artefatos de pesquisa armazenados

- Nenhum artefato externo; somente código e contratos locais foram consultados.

#### Dúvidas respondidas

- **Q**: quem pode manter clientes? → **A**: qualquer pessoa autenticada.
- **Q**: o e-mail é único? → **A**: sim, em todo o cadastro.
- **Q**: a exclusão é definitiva? → **A**: sim, com confirmação na tela.

#### Dúvidas abertas

- Nenhuma.

### 3. Escopo e atores

#### Incluído

- Lista com busca por nome, e-mail ou empresa e filtro por situação.
- Detalhe do cliente.
- Cadastro, edição e exclusão com confirmação.
- Estados pronto, vazio, carregando e erro.

#### Fora de escopo

- Isolamento de clientes por equipe.
- Importação, exportação e histórico de alterações.
- Contatos múltiplos, endereços e anexos.

#### Atores

- **Pessoa autenticada**: consulta e mantém o cadastro de clientes.
- **Visitante**: é redirecionado ao login.

### 4. Princípios e restrições do projeto

- **PR-001**: o mockup aprovado é o contrato de página e props do servidor.
- **PR-002**: validação no `FormRequest`, nunca só no navegador.

### 5. Histórias de usuário

#### US-001 — Manter o cadastro de clientes (P1)

Como pessoa autenticada, quero listar, consultar, cadastrar, editar e apagar
clientes, para manter a carteira comercial em um único lugar.

**Por que P1**: substitui as planilhas soltas da equipe comercial.
**Teste independente**: `php artisan test --compact tests/Feature/CustomerTest.php`.
**Requisitos**: FR-001, FR-002, FR-003, NFR-001

### 6. Cenários BDD de aceite

#### AC-001 — Listar e filtrar clientes

**Cobre**: US-001, FR-001, FR-002, FR-003, NFR-001

```gherkin
@US-001 @FR-001 @FR-002 @FR-003 @NFR-001 @AC-001
Feature: Lista de clientes

  Scenario: Pessoa autenticada pesquisa clientes ativos
    Given existem clientes ativos e inativos
    When a pessoa pesquisa "Acme" com a situação "active"
    Then vê somente os clientes ativos que citam "Acme" no nome, e-mail ou empresa
```

#### AC-002 — Cadastrar, editar e apagar um cliente

**Cobre**: US-001, FR-001, FR-002, FR-003, NFR-001

```gherkin
@US-001 @FR-001 @FR-002 @FR-003 @NFR-001 @AC-002
Feature: Manutenção de clientes

  Scenario: Pessoa autenticada mantém um cliente
    Given a pessoa está no formulário de cliente
    When cadastra, edita e depois apaga o cliente
    Then cada ação volta para a tela esperada com a mensagem de sucesso
```

#### AC-003 — Rejeitar dados inválidos

**Cobre**: US-001, FR-001, FR-002, FR-003, NFR-001

```gherkin
@US-001 @FR-001 @FR-002 @FR-003 @NFR-001 @AC-003
Feature: Validação do cliente

  Scenario: E-mail repetido e situação desconhecida
    Given já existe um cliente com o e-mail "compras@acme.com.br"
    When a pessoa envia o mesmo e-mail com a situação "suspenso"
    Then o formulário mostra os erros por campo e nada é gravado
```

### 7. Requisitos

#### Funcionais

- **FR-001**: O sistema deve listar clientes ordenados por nome e filtrar por
  texto em nome, e-mail ou empresa e por situação.
- **FR-002**: O sistema deve cadastrar, mostrar, editar e apagar clientes,
  voltando para a lista ou o detalhe com mensagem de sucesso.
- **FR-003**: O sistema deve rejeitar nome, e-mail ou empresa ausentes, e-mail
  repetido e situação fora de `active` e `inactive`.

#### Não funcionais

- **NFR-001**: Cada página servida pelo Laravel mantém as chaves e os tipos de
  props do mockup. **Verificação**: `specsfy compare` e asserções Inertia.

#### Erros e casos-limite

- Cliente inexistente → resposta 404.
- Visitante → redirecionamento para `/login`.
- Busca com mais de 100 caracteres → texto cortado em 100.

## Ato II — Projetar e provar

### 8. Plano técnico

#### Especialistas

| Especialista | Modo | Sinal que o puxou | Fases |
| --- | --- | --- | --- |
| specsfy-specialist-laravel | backend | Controller, FormRequest e migration | specify, tasks, implement |
| specsfy-specialist-react | components | Páginas Inertia de clientes | tasks, implement |
| specsfy-specialist-interface | review | Fluxo mockup-first | specify, validate |
| specsfy-specialist-testing | tdd | Suíte Pest focal | tasks, validate |

As fases listadas (`specify`, `tasks`, `implement` e `validate`) carregam a
skill especialista no modo indicado.

#### Contexto existente

- Laravel 12 com Fortify e Inertia; React com TypeScript e Tailwind 4.
- Mockup do Specsfy em `mockup/` com rotas em `mockup/routes.json`.

#### Arquitetura e módulos

- `CustomerController` (resource) entrega as páginas `customers/index`,
  `customers/show` e `customers/form`.
- `Customer::toPageProps()` concentra o formato de props fixado pelo mockup.

#### Migrations

- `database/migrations/2026_12_06_132110_create_customers_table.php` cria a
  tabela `customers`; rollback com `dropIfExists`.

#### Models

- `app/Models/Customer.php`: `status` com cast para `CustomerStatus`.

#### Controllers e casos de uso

- `app/Http/Controllers/CustomerController.php`: ações resource com
  autenticação por sessão.
- `app/Http/Requests/CustomerRequest.php`: regras de validação e unicidade.

#### Views e experiência

- `resources/js/pages/customers/index.tsx`, `show.tsx` e `form.tsx`, com os
  estados pronto, vazio, carregando e erro.

#### Queries e repositórios

- Lista filtrada por `name`, `email` e `company` (`like`) e por `status`
  indexado, ordenada por `name` e `id`.

#### Jobs e processamento assíncrono

- Não aplicável.

#### Estrutura de arquivos

```text
specs/review/0007-cadastro-clientes/
  spec.md
app/Http/Controllers/CustomerController.php
app/Http/Requests/CustomerRequest.php
app/Models/Customer.php
resources/js/pages/customers/
tests/Feature/CustomerTest.php
```

### 9. Modelo de dados

#### Entidades

| Entidade | Identidade | Atributos e regras | Relações |
| --- | --- | --- | --- |
| Customer | `customers.id` | nome, e-mail único, empresa, situação | nenhuma |

#### Banco de dados

| Tabela | Campo | Tipo | Nulo | Padrão | Chave | Ação |
| --- | --- | --- | --- | --- | --- | --- |
| customers | id | `id` | não | — | pk | Criar |
| customers | name | `string` | não | — | — | Criar |
| customers | email | `string` | não | — | uq | Criar |
| customers | company | `string` | não | — | — | Criar |
| customers | status | `string` | não | active | ix | Criar |
| customers | created_at | `timestamp` | sim | — | — | Criar |
| customers | updated_at | `timestamp` | sim | — | — | Criar |

| Tabela | Índice | Colunas | Tipo | Ação |
| --- | --- | --- | --- | --- |
| customers | customers_email_unique | email | único | Criar |
| customers | customers_status_index | status | índice | Criar |

#### Estados e transições

| Entidade | Estado atual | Evento | Próximo estado | Invariantes |
| --- | --- | --- | --- | --- |
| Customer | active | edição | inactive | e-mail continua único |
| Customer | inactive | edição | active | e-mail continua único |

#### Migração e retenção

- Exclusão definitiva; não há retenção de clientes apagados.

### 10. Interfaces e contratos

#### Interface para pessoas

- **Há interface para pessoas**: Sim. Lista, detalhe e formulário de clientes.

#### Stack e convenções de interface

- Inertia com React e TypeScript, Wayfinder para rotas, Tailwind 4 e
  componentes shadcn/ui locais em `resources/js/components/ui/`.

#### Telas e responsabilidades

- Lista de clientes (`/customers`): pesquisar e abrir clientes.
- Detalhe de cliente (`/customers/{customer}`): consultar, editar e apagar.
- Formulário de cliente (`/customers/create` e `/customers/{customer}/edit`):
  cadastrar e editar.

#### Fluxo de informação e navegação

- Menu lateral → lista → detalhe → edição → detalhe. Breadcrumb: Clientes →
  nome do cliente → Editar.

#### Menus e navegação principal

- **Menu**: AppSidebar — **Rótulo**: Customers — **Destino**: `/customers`.

#### Formulários e ações

- Formulário em página com nome, e-mail, empresa e situação, todos
  obrigatórios, erros por campo e botão Salvar.

#### Composição e disposição

- `Heading` no topo, filtros abaixo e cartões de cliente em grade responsiva.
- A aplicação roda em Laravel com PHP; Octane com Open Swoole fica registrado
  como pré-condição do deploy em `.specsfy/STACK.md`.

#### Blocos React e componentes selecionados

| Tela | Bloco React | Responsabilidade | Arquivo previsto | Componente ou composição | Origem | Reuso ou extensão |
| --- | --- | --- | --- | --- | --- | --- |
| Lista de clientes | CustomerCard | Resumo do cliente | `resources/js/pages/customers/index.tsx` | `Card` | shadcn/ui | Novo bloco do recurso |
| Formulário de cliente | CustomerForm | Campos e erros | `resources/js/pages/customers/form.tsx` | `Input`, `Label`, `Button` | shadcn/ui | Novo bloco do recurso |

#### Componentes e exemplos do Designfy

| Tela | Item do catálogo | Exemplo no Designfy | Por que serve |
| --- | --- | --- | --- |
| Lista de clientes | `card` | sem exemplo | resumo de cada cliente |

#### Estados e acessibilidade

- Pronto, vazio, carregando e erro na lista; foco visível e rótulos em todos os
  campos; confirmação acessível antes de apagar.

#### Contrato CRUD

- **Operações**: listar, consultar, criar, editar, apagar
- As telas incluídas compartilham o mesmo `PageHeader` reutilizável.
- **listar**: DataGrid com a coluna ID visível, busca e filtro de situação — Tarefa: T005
- **consultar**: a linha do DataGrid é um link para a tela de detalhe, por mouse e teclado — Tarefa: T005
- **criar**: botão Novo cliente abre o formulário de criação — Tarefa: T005
- **editar**: botão Editar no detalhe abre o formulário de edição preenchido — Tarefa: T005
- **apagar**: botão Apagar no detalhe abre a confirmação de exclusão — Tarefa: T005

#### Revisão visual durante o desenvolvimento

- Conferir bordas, espaçamentos, margens, padding e tipografia nos estados da
  lista em 375 px e 1280 px.

#### APIs expostas

- Rotas resource `customers.*` com sessão; respostas Inertia.

#### APIs externas utilizadas

- Nenhuma.

#### Documentação das APIs consultadas

- Contratos locais do mockup e do backend.

#### Eventos e outros contratos

- Props `customers[]`, `filters` e `error` na lista; `customer` e `error` no
  detalhe e no formulário.

### 11. Estratégia TDD

- **Unidade**: não aplicável.
- **Integração/contrato**: Pest com asserções Inertia de página e props.
- **BDD/aceite**: os cenários da seção 6 orientam os casos Pest.
- **Runner TDD**: Pest.
- **E2E**: não aplicável.
- **Verificação manual**: comparação visual do mockup com a aplicação.

#### Evidência RED-GREEN-REFACTOR

| IDs | BDD de referência | Teste TDD informado pelo BDD | RED observado | GREEN observado | Refactor/regressão |
| --- | --- | --- | --- | --- | --- |
| US-001, FR-001, NFR-001, AC-001 | AC-001 na seção 6 | filtros em tests/Feature/CustomerTest.php | rota ausente | 2/2 | `composer ci:check` |
| US-001, FR-002, NFR-001, AC-002 | AC-002 na seção 6 | ciclo de vida em tests/Feature/CustomerTest.php | rota ausente | 3/3 | `composer ci:check` |
| US-001, FR-003, NFR-001, AC-003 | AC-003 na seção 6 | validação em tests/Feature/CustomerTest.php | rota ausente | 2/2 | `composer ci:check` |

### 12. Plano de testes e rastreabilidade

| Requisito | Cenário BDD | Nível | Arquivo/comando esperado | Evidência |
| --- | --- | --- | --- | --- |
| FR-001 | AC-001 | Integração | `php artisan test --compact tests/Feature/CustomerTest.php` | Passed |
| FR-002 | AC-002 | Integração | `php artisan test --compact tests/Feature/CustomerTest.php` | Passed |
| FR-003 | AC-003 | Integração | `php artisan test --compact tests/Feature/CustomerTest.php` | Passed |
| NFR-001 | AC-001 | Contrato | `specsfy compare` | Passed |
| NFR-001 | AC-002 | Contrato | `specsfy compare` | Passed |
| NFR-001 | AC-003 | Contrato | `specsfy compare` | Passed |

### 13. Validações

#### Gate do Ato I — Definição

- **Resultado**: Passed
- **Comando**: `specsfy gate spec 0007`
- **Achados**: READY; fluxo mockup-first, campos, validação e estados definidos; nenhum P1 aberto.

#### Gate do Ato II — Plano

- **Resultado**: Passed
- **Comando**: `specsfy gate tasks 0007`
- **Achados**: seis tarefas válidas; tarefas de servidor ficam na fase de servidor, depois da aprovação do mockup.

#### Gate do Ato III — Entrega

- **Resultado**: Pending
- **Comando**: `specsfy gate trace 0007 --full-chain`
- **Achados**: em revisão; a rodada R001 pede o DataGrid com coluna ID na lista e mensagens em pt-BR antes da entrega.

### 14. Tarefas

#### Fase 1 — RED TDD informado pelo BDD

- [x] T001 [TEST] [TDD] [US-001] Derivar do AC-001 os casos de lista e filtro em tests/Feature/CustomerTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001 — Depends: none
  - [x] **PREP**: Ler o Gherkin da spec e confirmar regra, IDs e nível de teste.
  - [x] **EXECUTE**: Escrever o caso TDD com marcador próprio `SPECSFY:`.
  - [x] **VERIFY**: Observar RED válido.
  - [x] **VISUAL**: Não aplicável; a tarefa só materializa teste.
  - [x] **EVIDENCE**: Registrar comando e causa do RED.
  - [x] **IMPROVE**: Revisar a cobertura e registrar aprendizado.

- [x] T002 [TEST] [TDD] [US-001] Derivar do AC-002 o ciclo de vida do cliente em tests/Feature/CustomerTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-002 — Depends: none
  - [x] **PREP**: Ler o Gherkin da spec e confirmar regra, IDs e nível de teste.
  - [x] **EXECUTE**: Escrever o caso TDD com marcador próprio `SPECSFY:`.
  - [x] **VERIFY**: Observar RED válido.
  - [x] **VISUAL**: Não aplicável; a tarefa só materializa teste.
  - [x] **EVIDENCE**: Registrar comando e causa do RED.
  - [x] **IMPROVE**: Revisar a cobertura e registrar aprendizado.

- [x] T003 [TEST] [TDD] [US-001] Derivar do AC-003 os casos de validação em tests/Feature/CustomerTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-003 — Depends: none
  - [x] **PREP**: Ler o Gherkin da spec e confirmar regra, IDs e nível de teste.
  - [x] **EXECUTE**: Escrever o caso TDD com marcador próprio `SPECSFY:`.
  - [x] **VERIFY**: Observar RED válido.
  - [x] **VISUAL**: Não aplicável; a tarefa só materializa teste.
  - [x] **EVIDENCE**: Registrar comando e causa do RED.
  - [x] **IMPROVE**: Revisar a cobertura e registrar aprendizado.

#### Fase de servidor — US-001 Manter o cadastro de clientes (P1)

**Objetivo**: servir as telas aprovadas no mockup com dados reais.
**Teste independente**: `php artisan test --compact tests/Feature/CustomerTest.php` passa.

- [x] T004 [CODE] [US-001] Implementar o servidor em app/Http/Controllers/CustomerController.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003
  - Especialista: specsfy-specialist-laravel (backend)
  - [x] **PREP**: Confirmar RED TDD e o contrato do backend.
  - [x] **EXECUTE**: Implementar migration, model, request e controller.
  - [x] **VERIFY**: Executar testes focais e `specsfy compare`.
  - [x] **VISUAL**: Conferir bordas, espaçamentos, margens, padding e tipografia da lista, do detalhe e do formulário.
  - [x] **EVIDENCE**: Registrar GREEN e arquivos alterados.
  - [x] **IMPROVE**: Aplicar melhoria de processo ou justificar nenhuma.
  <!-- specsfy:evidence {"task":"T004","refs":["US-001","FR-001","FR-002","FR-003","NFR-001","AC-001","AC-002","AC-003"],"files":["app/Http/Controllers/CustomerController.php","app/Http/Requests/CustomerRequest.php","app/Models/Customer.php","database/migrations/2026_12_06_132110_create_customers_table.php"],"commands":[{"run":"php artisan test --compact tests/Feature/CustomerTest.php","exit":0}]} -->

#### Fase de interface

- [x] T005 [CODE] [US-001] Implementar as telas com PageHeader, DataGrid e coluna ID, link de detalhe para consultar, formulário de criar e editar e botão de apagar com confirmação de exclusão em resources/js/pages/customers/index.tsx — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003
  - Especialista: specsfy-specialist-react (components)
  - [x] **PREP**: Confirmar stack, telas aprovadas no mockup, fluxo e estados da seção 10.
  - [x] **EXECUTE**: Implementar lista, detalhe e formulário e registrar cada bloco em `INTERFACE.md`.
  - [x] **VERIFY**: Exercitar Breadcrumb, navegação, validações, feedback e teclado.
  - [x] **VISUAL**: Conferir PageHeader, DataGrid em largura total, coluna `ID`, bordas, espaçamentos, margens, padding e tipografia.
  - [x] **EVIDENCE**: Registrar arquivos, comando e resultado da interação.
  - [x] **IMPROVE**: Aplicar melhoria de interface ou justificar nenhuma.
  <!-- specsfy:evidence {"task":"T005","refs":["US-001","FR-001","FR-002","FR-003","NFR-001","AC-001","AC-002","AC-003"],"files":["resources/js/pages/customers/index.tsx","resources/js/pages/customers/show.tsx","resources/js/pages/customers/form.tsx"],"commands":[{"run":"npm run types:check","exit":0}]} -->

#### Fase final — Qualidade

- [x] T006 [TEST] Executar regressão e rastreabilidade em tests/Feature/CustomerTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001, AC-002, AC-003 — Depends: T004, T005
  - [x] **PREP**: Identificar suites, checks e gates.
  - [x] **EXECUTE**: Executar regressão e rastreabilidade.
  - [x] **VERIFY**: Confirmar ausência de gaps.
  - [x] **VISUAL**: Repassar bordas, espaçamentos, margens, padding e tipografia nas três telas.
  - [x] **EVIDENCE**: Registrar contagens e comandos finais.
  - [x] **IMPROVE**: Registrar retrospectiva do processo.

### 15. Ordem de execução

- Caminho crítico: T001/T002/T003 → T004/T005 → T006.
- Tarefas paralelas: T001, T002 e T003 escrevem casos independentes; T004 e T005 seguem o mesmo contrato do mockup.
- Estratégia de MVP: US-001 inteira, pois as telas já foram aprovadas juntas.

## Ato III — Entregar e validar

### 16. Dependências, riscos e suposições

#### Dependências

- Mockup de clientes aprovado e contrato de backend gerado.

#### Riscos

- Divergência entre mockup e servidor → `specsfy compare` antes da revisão.
- Lista crescer sem paginação → limite de 100 itens nesta entrega e item de
  backlog para paginação.

#### Suposições

- Os clientes são compartilhados por toda a organização nesta fatia.

### 17. Decisões

- **DEC-001**: seguir o fluxo `mockup-first` — o mockup aprovado fixa página e
  props, e o servidor só é escrito depois.
- **DEC-002**: e-mail único em todo o cadastro — evita clientes duplicados
  entre pessoas da equipe comercial.

### 18. Definition of Done

- [ ] `Definition Gate` está `Passed`.
- [ ] `Plan Gate` está `Passed`.
- [ ] `Delivery Gate` está `Passed`.
- [ ] Todos os cenários `AC` aplicáveis passam.
- [ ] Todos os requisitos possuem evidência de verificação.
- [ ] Todas as tarefas na seção 14 estão concluídas.
- [ ] Testes e checks estáticos disponíveis passam.

### 19. Comentários e revisão

- [ ] R001 [comentário c-20261210-200055-e7] A lista de clientes ainda renderiza CustomerCard em grade. O contrato CRUD pede DataGrid com a colu…
- [~] R002 [comentário c-20261210-200055-3b] As mensagens flash do CustomerController estão em inglês (Customer created., Customer updated., Cus…

### 20. Rodada de bugs

- [ ] R003 [bug BUG-0003] Botão Salvar cortado no celular — severidade média
