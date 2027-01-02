---
name: specsfy-specialist-go-sdk
description: "Implementar, integrar e revisar aplicações, CLIs, TUIs e servidores MCP em Go 1.27+ usando o Promovaweb Go SDK (github.com/promovaweb/go-sdk): blocos de fundação em stdlib pura (identity, tenant fail-closed, vault AES-256-GCM, api, webhooks, mail, notify, db, cache, queue, workflow), superfícies de entrega (mcp, mcp/store/sqlite, cli, tui, server), conectores prontos (connectors/* diretos e suíte Composio com /mcp) e o CLI gosdk. Use quando go.mod importar github.com/promovaweb/go-sdk ou quando um projeto Go/Termfy precisar de autenticação, multi-tenancy, cofre, MCP, filas, workflows, webhooks ou conectores externos. Para a estrutura completa de um binário Termfy (termfy.toml) combine com specsfy-specialist-termfy; para Go puro sem o SDK use specsfy-specialist-go."
---

# Promovaweb Go SDK

Oriente o projeto pelos módulos independentes de
[`github.com/promovaweb/go-sdk`](https://github.com/promovaweb/go-sdk)
declarados em `go.mod` (Go 1.27+). Cada capacidade do SDK vive no próprio
módulo Go (`go.mod` isolado), com testes 100% offline usando `-race` e sem
puxar dependências desnecessárias.

## Quando usar

| Situação | Modo | Abra |
| --- | --- | --- |
| Blocos de fundação: `identity`, `tenant`, `vault`, `api`, `webhooks`, `mail`, `notify`, `db`, `cache`, `queue`, `workflow` e isolamento de `go.mod` | foundation | [references/standards.md](references/standards.md) |
| Superfícies de entrega: `mcp`, `mcp/store/sqlite`, `cli`, `tui`, `server` e `cmd/gosdk` | surfaces | [references/surfaces.md](references/surfaces.md) |
| Conectores prontos: 13 diretos (`asaas`, `orkesio`, `hotmart`, `clickup`, `chatwoot`, `mautic`, `n8n`, `supabase`, `brevo`, `hubspot`, `todoist`, `eduzz`, `herdr`) e suíte Composio (base + 17 serviços + `/mcp`) | connectors | [references/connectors.md](references/connectors.md) |

Não use para:

- Estrutura específica de binário Termfy (`termfy.toml`, `Makefile`, `web/`,
  `internal/sdkbridge/`). Combine com `specsfy-specialist-termfy`.
- Aplicações Laravel for Go (`go.laravel.com` no `go.mod`). Use
  `specsfy-specialist-laravel-go`.
- Serviços em Go puro sem dependência do SDK que precisem apenas de `net/http`,
  `chi`, `pgx`/`sqlc` e `goose`. Use `specsfy-specialist-go`.

## No Specsfy

1. **Fonte de entrada por fase**
   - Em `specsfy-02-backlog`, leia o item em `specs/backlog/` e registre ali
     as decisões e sinais do especialista, além das dúvidas abertas.
   - Em `specsfy-03-specify` e `specsfy-04-validate`, use a
     spec aberta e devolva a conclusão à seção trabalhada pela fase.
   - Em `specsfy-05-tasks`, ajude a sugerir e sincronizar especialistas e modos
     entre o cabeçalho, a seção 8 e as tarefas. Só essa fase escreve a seção 14.
   - Em `specsfy-06-implement`, limite-se à tarefa indicada e ao passo carregado.

   Nas fases com spec, leia a spec aberta indicada pela skill chamadora ou
   localizada por `specsfy status`. Consulte a linha `| Especialistas |`,
   a subseção `#### Especialistas` em `### 8. Plano técnico` e a seção
   pertinente à fase.
   Leia também `.specsfy/STACK.md` e `.specsfy/RULES.md` e, quando a tarefa
   tocar banco ou tela, `.specsfy/DATABASE.md` e `INTERFACE.md`.
2. Siga o modo indicado na spec ou na tarefa:
   `Especialista: specsfy-specialist-go-sdk (foundation|surfaces|connectors)`.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre os módulos exatos
   de `github.com/promovaweb/go-sdk/<modulo>` em `### 8. Plano técnico` e os
   contratos de entrada, saída, permissões e confirmações em
   `### 10. Interfaces e contratos`.

## Fluxo

### Modo foundation

1. Ler `go.mod` e [references/standards.md](references/standards.md) para
   confirmar Go 1.27+ e os blocos de fundação presentes (`identity`, `tenant`,
   `vault`, `api`, `webhooks`, `mail`, `notify`, `db`, `cache`, `queue`,
   `workflow`).
2. Propagar `identity.Actor` e `tenant.ID` (*fail-closed*) pelo
   `context.Context` até cache, banco, filas e webhooks.
3. Escrever testes offline com doubles em memória (`MemoryMailer`,
   `MemoryChannel`, `MemoryStore`, `MemoryQueue`) e `httptest`.

### Modo surfaces

1. Ler [references/surfaces.md](references/surfaces.md) para escolher a
   superfície certa (`mcp`, `mcp/store/sqlite`, `cli`, `tui`, `server` ou
   `cmd/gosdk`) sem acoplar `cli`/`tui` em servidores puros.
2. Em servidores MCP, aplicar permissões em duas camadas, prévia vinculada à
   confirmação para ações sensíveis e store SQLite quando houver OAuth 2.1.

### Modo connectors

1. Ler [references/connectors.md](references/connectors.md) e importar o
   connector pronto (`connectors/<sistema>` ou `connectors/composio/<servico>`)
   em vez de escrever um cliente HTTP manual.
2. Testar respostas de sucesso e erro contra `httptest.NewServer`, sem chamar
   APIs reais nem ler credenciais da máquina.

Em qualquer modo, rode `go test -race ./...`, `go vet ./...` e `gofmt -l .`,
e confirme ausência de diretivas `replace` locais no `go.mod`.

## Padrões

- Instalar apenas os submódulos efetivamente usados: `identity`, `tenant` e os
  blocos de fundação v0.8.0 (`api`, `webhooks`, `mail`, `notify`, `db`, `cache`,
  `queue`, `workflow`) e clientes diretos em `connectors/*` usam biblioteca
  padrão pura do Go, sem dependências externas.
- Respeitar o isolamento de superfícies: `mcp` nunca puxa `cli` nem `tui`;
  projetos somente backend importam `mcp` e `server` sem carregar Bubble Tea
  ou Cobra.
- Usar `tenant` em modo *fail-closed*: ausência de `tenant.ID` no contexto
  falha explicitamente em vez de cair num tenant padrão.
- Guardar credenciais de contas e tokens externos em `vault` (AES-256-GCM com
  rotação de chave mestra e redação automática em logs) e usar `api.Secret`
  para evitar vazamento em strings e traces.
- Reutilizar conectores prontos (`connectors/asaas`, `connectors/orkesio`,
  `connectors/hotmart`, `connectors/clickup`, `connectors/composio/*` e
  demais) e seus módulos `/mcp` em vez de reimplementar chamadas HTTP.
- Em testes, usar `httptest.NewServer` e stores em memória do próprio SDK;
  nunca chamar APIs reais nem ler cofres em `~/.<bin>/` da máquina.
- Quando a skill oficial do SDK (`npx skills add promovaweb/go-sdk`) estiver
  instalada no projeto, consultar as referências por módulo dela para detalhes
  de assinatura.

## Antipadrões

- Commitar diretivas `replace` apontando para caminhos locais no `go.mod` de
  produção (use `go.work` apenas no desenvolvimento local).
- Importar `tui` ou `cli` dentro de um servidor HTTP ou MCP puro.
- Criar um cliente HTTP próprio para Asaas, Orkesio, Hotmart, ClickUp,
  Chatwoot, Mautic, n8n, Supabase, Brevo, HubSpot, Todoist, Eduzz, Herdr ou
  serviços Composio quando o connector já existe no `go-sdk`.
- Ignorar erro de ausência de `tenant.ID` no contexto ou aceitar fallback
  silencioso entre tenants.
- Executar ações financeiras ou destrutivas em tools MCP sem confirmação
  vinculada à prévia e verificação de escopos.

## Validação

- `go test -race ./...` passando 100% offline após observar o teste novo
  falhar em vermelho.
- `go vet ./...` e `gofmt -l .` limpos.
- `go.mod` sem diretivas `replace` locais e sem dependências de `tui`/`cli` em
  servidores puros.
- Cobertura de erro *fail-closed* para ausência de tenant, permissão negada e
  respostas de erro de conectores simuladas via `httptest`.

## Skills relacionadas

- `specsfy-specialist-termfy` para binários Termfy Go (`termfy.toml`) que
  integram o `go-sdk` via `internal/sdkbridge/`.
- `specsfy-specialist-go` para serviços Go puros com `net/http`, `sqlc` e
  `goose` que adotam módulos seletivos do `go-sdk`.
- `specsfy-specialist-mcp` para protocolo MCP, Streamable HTTP e descoberta
  OAuth 2.1 (RFC 9728).
- `specsfy-specialist-application-security` para revisão aprofundada de
  multi-tenancy, cofres, HMAC de webhooks e permissões.
- `specsfy-specialist-testing` para estratégia de suítes e cobertura offline.

Consulte [references/standards.md](references/standards.md) para os blocos de
fundação e regras de isolamento; [references/surfaces.md](references/surfaces.md)
para `mcp`, `cli`, `tui`, `server` e `gosdk`; e
[references/connectors.md](references/connectors.md) para o catálogo de
conectores diretos e Composio.
