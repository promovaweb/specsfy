# Especificação integrada: Exportação de clientes em CSV

| Campo | Valor |
| --- | --- |
| Formato | Specsfy/2.0 |
| ID | SPEC-0009 |
| Slug | 0009-exportacao-clientes-csv |
| Status | Draft |
| Effort | 1 |
| Effort updated at | 2026-12-10 |
| Effort rationale | Estimativa inicial; revisar durante a descoberta. |
| ClickUp Task | |
| Milestones | |
| Especialistas | specsfy-specialist-application-security, specsfy-specialist-laravel, specsfy-specialist-react, specsfy-specialist-testing |
| Definition Gate | Pending |
| Plan Gate | Pending |
| Delivery Gate | Pending |
| Evidence Contract | 1 |
| Interface para pessoas | Sim |
| Agendamento | 2026-12-17 15:00 -03:00 · Validar · Agendado |
| Atualizada em | 2026-12-10 |

## Ato I — Definir

### 1. Problema e resultado

#### Problema

Depois do cadastro de clientes, a equipe comercial ainda copia a lista à mão
para a planilha de metas e para o sistema de faturamento. A cópia manual perde
linhas e mistura clientes ativos e inativos.

#### Resultado desejado

Na lista de clientes, a pessoa baixa um arquivo CSV com exatamente os clientes
que o filtro atual mostra, pronto para abrir em planilhas.

#### Métricas de sucesso

- 100% das linhas do CSV correspondem aos clientes do filtro aplicado.
- O arquivo abre sem ajustes no LibreOffice Calc e no Google Planilhas.

### 2. Research e esclarecimentos

#### Researchs executados

- **R-001**: quais filtros a lista aceita? → `search` (nome, e-mail ou empresa)
  e `status`, em `CustomerController::index`.
- **R-002**: como gerar arquivos grandes sem estourar memória? →
  `response()->streamDownload` com `lazy()` sobre a mesma query da lista.
- **R-003**: qual separador usar? → vírgula com BOM UTF-8, para acentos
  corretos nas planilhas usadas pela equipe.

#### Fontes e contexto consultados

- `app/Http/Controllers/CustomerController.php` e `tests/Feature/CustomerTest.php`.
- Entrevista com a equipe comercial registrada no backlog.

#### Documentação consultada

- `.specsfy/Spec.md` e `AGENTS.md` do projeto.
- Nenhuma documentação externa foi consultada.

#### Artefatos de pesquisa armazenados

- Nenhum artefato externo; somente código e contratos locais foram consultados.

#### Dúvidas respondidas

- **Q**: quais colunas? → **A**: ID, nome, e-mail, empresa, situação e data de
  cadastro.
- **Q**: existe limite de linhas? → **A**: não; o arquivo é gerado em fluxo.
- **Q**: quem pode exportar? → **A**: qualquer pessoa autenticada, como na lista.

#### Dúvidas abertas

- Nenhuma.

### 3. Escopo e atores

#### Incluído

- Botão Exportar CSV na lista de clientes.
- Arquivo com os filtros atuais de busca e situação.

#### Fora de escopo

- Exportação em XLSX ou PDF.
- Agendamento de exportações e envio por e-mail.

#### Atores

- **Pessoa autenticada**: exporta os clientes do filtro atual.

### 4. Princípios e restrições do projeto

- **PR-001**: a exportação reutiliza a mesma query da lista, sem duplicar
  regras de filtro.
- **PR-002**: valores que começam com `=`, `+`, `-` ou `@` são escapados contra
  injeção de fórmula.

### 5. Histórias de usuário

#### US-001 — Exportar a lista filtrada (P1)

Como pessoa da equipe comercial, quero baixar os clientes filtrados em CSV, para
atualizar a planilha de metas sem copiar à mão.

**Por que P1**: elimina a cópia manual que hoje perde linhas.
**Teste independente**: `php artisan test --compact tests/Feature/CustomerExportTest.php`.
**Requisitos**: FR-001, FR-002, FR-003, NFR-001

### 6. Cenários BDD de aceite

#### AC-001 — Exportar com filtro

**Cobre**: US-001, FR-001, FR-002, FR-003, NFR-001

```gherkin
@US-001 @FR-001 @FR-002 @FR-003 @NFR-001 @AC-001
Feature: Exportação de clientes

  Scenario: Exportar só os clientes ativos
    Given existem 3 clientes ativos e 2 inativos
    When a pessoa filtra pela situação "active" e clica em Exportar CSV
    Then baixa "clientes-2026-12-10.csv" com o cabeçalho e 3 linhas
```

#### AC-002 — Proteger contra fórmulas

**Cobre**: US-001, FR-001, FR-002, FR-003, NFR-001

```gherkin
@US-001 @FR-001 @FR-002 @FR-003 @NFR-001 @AC-002
Feature: Segurança do CSV

  Scenario: Empresa começa com sinal de igual
    Given um cliente tem a empresa "=HYPERLINK(\"http://x\")"
    When a pessoa exporta a lista
    Then a célula começa com apóstrofo e não é interpretada como fórmula
```

#### AC-003 — Exportar lista vazia

**Cobre**: US-001, FR-001, FR-002, FR-003, NFR-001

```gherkin
@US-001 @FR-001 @FR-002 @FR-003 @NFR-001 @AC-003
Feature: Exportação sem resultados

  Scenario: Busca sem resultados
    Given nenhum cliente cita "Zeta"
    When a pessoa pesquisa "Zeta" e exporta
    Then baixa um CSV só com o cabeçalho
```

### 7. Requisitos

#### Funcionais

- **FR-001**: O sistema deve gerar um CSV com ID, nome, e-mail, empresa,
  situação e data de cadastro dos clientes do filtro atual.
- **FR-002**: O sistema deve escapar valores iniciados por `=`, `+`, `-` ou `@`.
- **FR-003**: O sistema deve nomear o arquivo `clientes-AAAA-MM-DD.csv` e exigir
  sessão autenticada.

#### Não funcionais

- **NFR-001**: Exportar 50 mil clientes usa menos de 64 MB de memória.
  **Verificação**: teste Pest com `memory_get_peak_usage`.

#### Erros e casos-limite

- Visitante → redirecionamento para `/login`.
- Filtro de situação inválido → exporta sem filtro de situação, como a lista.

## Ato II — Projetar e provar

### 8. Plano técnico

#### Especialistas

| Especialista | Modo | Sinal que o puxou | Fases |
| --- | --- | --- | --- |
| specsfy-specialist-laravel | backend | Download em fluxo | specify, tasks, implement |
| specsfy-specialist-application-security | review | Injeção de fórmula em CSV | specify, validate |
| specsfy-specialist-react | components | Botão na lista | tasks, implement |
| specsfy-specialist-testing | tdd | Suíte Pest focal | tasks, validate |

As fases listadas (`specify`, `tasks`, `implement` e `validate`) carregam a
skill especialista no modo indicado.

#### Contexto existente

- `CustomerController::index` já aplica busca e situação; SPEC-0007 em revisão.

#### Arquitetura e módulos

- Query da lista extraída para `CustomerQuery::filtered()` e usada pela lista e
  pela exportação.
- `CustomerExportController` (invokable) gera o CSV em fluxo.

#### Migrations

- Não aplicável.

#### Models

- Nenhum model novo; `Customer` segue igual.

#### Controllers e casos de uso

- `app/Http/Controllers/CustomerExportController.php`, rota
  `GET /customers/export` com sessão.

#### Views e experiência

- Botão Exportar CSV no `PageHeader` da lista, com estado de carregamento.

#### Queries e repositórios

- `app/Queries/CustomerQuery.php`: filtros de busca e situação, `lazy(500)`.

#### Jobs e processamento assíncrono

- Não aplicável.

#### Estrutura de arquivos

```text
specs/planned/0009-exportacao-clientes-csv/
  spec.md
app/Http/Controllers/CustomerExportController.php
app/Queries/CustomerQuery.php
tests/Feature/CustomerExportTest.php
```

### 9. Modelo de dados

#### Entidades

| Entidade | Identidade | Atributos e regras | Relações |
| --- | --- | --- | --- |
| Customer | `customers.id` | somente leitura nesta spec | nenhuma |

#### Banco de dados

- Não aplicável: a spec não cria nem altera tabela, campo, índice ou relação.

#### Estados e transições

| Entidade | Estado atual | Evento | Próximo estado | Invariantes |
| --- | --- | --- | --- | --- |
| Customer | qualquer | exportação | inalterado | nenhuma escrita |

#### Migração e retenção

- Não aplicável; o arquivo não fica guardado no servidor.

### 10. Interfaces e contratos

#### Interface para pessoas

- **Há interface para pessoas**: Sim. Botão Exportar CSV na lista de clientes.

#### Stack e convenções de interface

- Inertia com React e TypeScript, Wayfinder e `Button` do shadcn/ui.

#### Telas e responsabilidades

- Lista de clientes (`/customers`): ganha a ação de exportar.

#### Fluxo de informação e navegação

- Lista filtrada → Exportar CSV → download no navegador, sem sair da página.

#### Menus e navegação principal

- **Menu**: AppSidebar — **Rótulo**: Customers — **Destino**: `/customers`.

#### Formulários e ações

- Botão Exportar CSV no `PageHeader`, que leva os filtros atuais na URL.

#### Composição e disposição

- O botão fica à direita do título, ao lado de Novo cliente.
- A aplicação roda em Laravel com PHP; Octane com Open Swoole fica registrado
  como pré-condição do deploy em `.specsfy/STACK.md`.

#### Blocos React e componentes selecionados

| Tela | Bloco React | Responsabilidade | Arquivo previsto | Componente ou composição | Origem | Reuso ou extensão |
| --- | --- | --- | --- | --- | --- | --- |
| Lista de clientes | ExportButton | Download com os filtros atuais | `resources/js/pages/customers/index.tsx` | `Button` | shadcn/ui | Extensão da lista existente |

#### Componentes e exemplos do Designfy

| Tela | Item do catálogo | Exemplo no Designfy | Por que serve |
| --- | --- | --- | --- |
| Lista de clientes | `button` | sem exemplo | ação de download |

#### Estados e acessibilidade

- Botão com rótulo visível, estado de carregamento e `aria-busy`.

#### Contrato CRUD

- **Operações**: listar
- As telas incluídas compartilham o mesmo `PageHeader` reutilizável.
- **listar**: DataGrid com a coluna ID visível e o botão Exportar CSV no PageHeader — Tarefa: T004

#### Revisão visual durante o desenvolvimento

- Conferir bordas, espaçamentos, margens, padding e tipografia do botão em
  375 px e 1280 px.

#### APIs expostas

- `GET /customers/export?search=&status=` (`customers.export`), sessão,
  resposta `text/csv` com `Content-Disposition: attachment`.

#### APIs externas utilizadas

- Nenhuma.

#### Documentação das APIs consultadas

- Contratos locais de clientes.

#### Eventos e outros contratos

- Cabeçalho do CSV: `id,nome,email,empresa,situacao,cadastrado_em`.

### 11. Estratégia TDD

- **Unidade**: escape de fórmulas em `CsvCell::escape`.
- **Integração/contrato**: Pest com o conteúdo do download.
- **BDD/aceite**: os cenários da seção 6 orientam os casos Pest.
- **Runner TDD**: Pest.
- **E2E**: não aplicável.
- **Verificação manual**: abrir o arquivo no LibreOffice Calc.

#### Evidência RED-GREEN-REFACTOR

| IDs | BDD de referência | Teste TDD informado pelo BDD | RED observado | GREEN observado | Refactor/regressão |
| --- | --- | --- | --- | --- | --- |
| US-001, FR-001, FR-002, FR-003, NFR-001, AC-001 | AC-001 na seção 6 | filtro em tests/Feature/CustomerExportTest.php | Pending | Pending | Pending |
| US-001, FR-001, FR-002, FR-003, NFR-001, AC-002 | AC-002 na seção 6 | fórmula em tests/Feature/CustomerExportTest.php | Pending | Pending | Pending |
| US-001, FR-001, FR-002, FR-003, NFR-001, AC-003 | AC-003 na seção 6 | vazio em tests/Feature/CustomerExportTest.php | Pending | Pending | Pending |

### 12. Plano de testes e rastreabilidade

| Requisito | Cenário BDD | Nível | Arquivo/comando esperado | Evidência |
| --- | --- | --- | --- | --- |
| FR-001 | AC-001 | Integração | `php artisan test --compact tests/Feature/CustomerExportTest.php` | Pending |
| FR-002 | AC-002 | Integração | `php artisan test --compact tests/Feature/CustomerExportTest.php` | Pending |
| FR-003 | AC-003 | Integração | `php artisan test --compact tests/Feature/CustomerExportTest.php` | Pending |
| NFR-001 | AC-001 | Desempenho | `php artisan test --compact --filter=export_memory` | Pending |

### 13. Validações

#### Gate do Ato I — Definição

- **Resultado**: Passed
- **Comando**: `specsfy gate spec 0009`
- **Achados**: READY; colunas, filtros e escape de fórmulas definidos.

#### Gate do Ato II — Plano

- **Resultado**: Passed
- **Comando**: `specsfy gate tasks 0009`
- **Achados**: seis tarefas válidas; aguarda a revisão da SPEC-0007 para começar.

#### Gate do Ato III — Entrega

- **Resultado**: Pending
- **Comando**: `specsfy gate trace 0009 --full-chain`
- **Achados**: Pending.

### 14. Tarefas

#### Fase 1 — RED TDD informado pelo BDD

- [ ] T001 [TEST] [TDD] [US-001] Derivar do AC-001 a exportação filtrada em tests/Feature/CustomerExportTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001 — Depends: none
  - [ ] **PREP**: Ler o Gherkin da spec e confirmar regra, IDs e nível de teste.
  - [ ] **EXECUTE**: Escrever o caso TDD com marcador próprio `SPECSFY:`.
  - [ ] **VERIFY**: Observar RED válido.
  - [ ] **VISUAL**: Não aplicável; a tarefa só materializa teste.
  - [ ] **EVIDENCE**: Registrar comando e causa do RED.
  - [ ] **IMPROVE**: Revisar a cobertura e registrar aprendizado.

- [ ] T002 [TEST] [TDD] [US-001] Derivar do AC-002 o escape de fórmulas em tests/Feature/CustomerExportTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-002 — Depends: none
  - [ ] **PREP**: Ler o Gherkin da spec e confirmar regra, IDs e nível de teste.
  - [ ] **EXECUTE**: Escrever o caso TDD com marcador próprio `SPECSFY:`.
  - [ ] **VERIFY**: Observar RED válido.
  - [ ] **VISUAL**: Não aplicável; a tarefa só materializa teste.
  - [ ] **EVIDENCE**: Registrar comando e causa do RED.
  - [ ] **IMPROVE**: Revisar a cobertura e registrar aprendizado.

- [ ] T003 [TEST] [TDD] [US-001] Derivar do AC-003 a exportação vazia em tests/Feature/CustomerExportTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-003 — Depends: none
  - [ ] **PREP**: Ler o Gherkin da spec e confirmar regra, IDs e nível de teste.
  - [ ] **EXECUTE**: Escrever o caso TDD com marcador próprio `SPECSFY:`.
  - [ ] **VERIFY**: Observar RED válido.
  - [ ] **VISUAL**: Não aplicável; a tarefa só materializa teste.
  - [ ] **EVIDENCE**: Registrar comando e causa do RED.
  - [ ] **IMPROVE**: Revisar a cobertura e registrar aprendizado.

#### Fase de interface

- [ ] T004 [CODE] [US-001] Adicionar ao PageHeader da lista, acima do DataGrid com coluna ID, o botão Exportar CSV em resources/js/pages/customers/index.tsx — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001, AC-002, AC-003 — Depends: T001, T002, T003
  - Especialista: specsfy-specialist-react (components)
  - [ ] **PREP**: Confirmar a lista entregue pela SPEC-0007 e os estados da seção 10.
  - [ ] **EXECUTE**: Adicionar o botão no mockup e na página, com os filtros na URL.
  - [ ] **VERIFY**: Exercitar o botão por mouse e teclado com e sem filtros.
  - [ ] **VISUAL**: Conferir PageHeader, DataGrid, coluna `ID`, bordas, espaçamentos, margens, padding e tipografia.
  - [ ] **EVIDENCE**: Registrar arquivos, comando e resultado da interação.
  - [ ] **IMPROVE**: Aplicar melhoria de interface ou justificar nenhuma.

#### Fase de servidor

- [ ] T005 [CODE] [US-001] Implementar o download em fluxo em app/Http/Controllers/CustomerExportController.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001, AC-002, AC-003 — Depends: T004
  - Especialista: specsfy-specialist-laravel (backend)
  - [ ] **PREP**: Confirmar RED TDD e a query compartilhada com a lista.
  - [ ] **EXECUTE**: Implementar `CustomerQuery`, o controller e a rota.
  - [ ] **VERIFY**: Executar testes focais e o teste de memória.
  - [ ] **VISUAL**: Conferir bordas, espaçamentos, margens, padding e tipografia do botão ligado ao servidor.
  - [ ] **EVIDENCE**: Registrar GREEN e arquivos alterados.
  - [ ] **IMPROVE**: Aplicar melhoria de processo ou justificar nenhuma.
  <!-- specsfy:evidence {"task":"T005","refs":["US-001","FR-001","FR-002","FR-003","NFR-001","AC-001","AC-002","AC-003"],"files":["app/Http/Controllers/CustomerExportController.php","app/Queries/CustomerQuery.php"],"commands":[{"run":"php artisan test --compact tests/Feature/CustomerExportTest.php","exit":0}]} -->

#### Fase final — Qualidade

- [ ] T006 [TEST] Executar regressão e rastreabilidade em tests/Feature/CustomerExportTest.php — Refs: US-001, FR-001, FR-002, FR-003, NFR-001, AC-001, AC-002, AC-003 — Depends: T005
  - [ ] **PREP**: Identificar suites, checks e gates.
  - [ ] **EXECUTE**: Executar regressão e rastreabilidade.
  - [ ] **VERIFY**: Confirmar ausência de gaps.
  - [ ] **VISUAL**: Repassar bordas, espaçamentos, margens, padding e tipografia da lista final.
  - [ ] **EVIDENCE**: Registrar contagens e comandos finais.
  - [ ] **IMPROVE**: Registrar retrospectiva do processo.

### 15. Ordem de execução

- Caminho crítico: SPEC-0007 aprovada → T001/T002/T003 → T004 → T005 → T006.
- Tarefas paralelas: T001, T002 e T003 escrevem casos independentes.
- Estratégia de MVP: US-001 inteira.

## Ato III — Entregar e validar

### 16. Dependências, riscos e suposições

#### Dependências

- SPEC-0007 aprovada na revisão, com o DataGrid da lista.

#### Riscos

- Injeção de fórmula em planilhas → escape testado em AC-002.
- Arquivos grandes → geração em fluxo com `lazy(500)`.

#### Suposições

- Vírgula com BOM UTF-8 atende às planilhas usadas pela equipe.

### 17. Decisões

- **DEC-001**: CSV em fluxo em vez de fila — o volume atual cabe no tempo de
  uma requisição e evita armazenar arquivos.
- **DEC-002**: reutilizar a query da lista — garante que o arquivo mostre o que
  a tela mostra.

### 18. Definition of Done

- [ ] `Definition Gate` está `Passed`.
- [ ] `Plan Gate` está `Passed`.
- [ ] `Delivery Gate` está `Passed`.
- [ ] Todos os cenários `AC` aplicáveis passam.
- [ ] Todos os requisitos possuem evidência de verificação.
- [ ] Todas as tarefas na seção 14 estão concluídas.
- [ ] Testes e checks estáticos disponíveis passam.
