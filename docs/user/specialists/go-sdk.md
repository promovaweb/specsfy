# Promovaweb Go SDK

O especialista Promovaweb Go SDK orienta o uso dos módulos independentes de
[`github.com/promovaweb/go-sdk`](https://github.com/promovaweb/go-sdk) em Go
1.27+: blocos de fundação em stdlib pura (`identity`, `tenant`, `vault`, `api`,
`webhooks`, `mail`, `notify`, `db`, `cache`, `queue`, `workflow`), superfícies
de entrega (`mcp`, `mcp/store/sqlite`, `cli`, `tui`, `server`), conectores
prontos (`connectors/*` diretos e suíte Composio com `/mcp`) e o CLI `gosdk`.

## Quando usar

- O projeto importa qualquer submódulo `github.com/promovaweb/go-sdk/...` no
  `go.mod`.
- Um projeto Go ou Termfy precisa de identidade, multi-tenancy *fail-closed*,
  cofre AES-256-GCM, cliente HTTP REST, webhooks HMAC, email, notificações,
  migrations SQL, cache, filas, workflows ou servidor MCP.
- A aplicação integra serviços já cobertos pelos conectores do SDK (Asaas,
  Orkesio, Hotmart, ClickUp, Chatwoot, Mautic, n8n, Supabase, Brevo, HubSpot,
  Todoist, Eduzz, Herdr e suíte Composio).

## Fundação

Cobre os blocos de fundação em stdlib pura (`identity`, `tenant` *fail-closed*,
`vault` AES-256-GCM, `api`, `webhooks`, `mail`, `notify`, `db`, `cache`,
`queue`, `workflow`) e o isolamento estrito de `go.mod`.

## Superfícies

Cobre as superfícies de entrega (`mcp`, `mcp/store/sqlite`, `cli`, `tui`,
`server`) e o utilitário `cmd/gosdk` (`catalog`, `check`, `scaffold`, `spec`),
garantindo que servidores puros nunca puxem `cli` nem `tui`.

## Conectores

Cobre os 13 conectores diretos (`asaas`, `orkesio`, `hotmart`, `clickup`,
`chatwoot`, `mautic`, `n8n`, `supabase`, `brevo`, `hubspot`, `todoist`,
`eduzz`, `herdr`) e a suíte Composio (base + 17 serviços com `/mcp`), todos
testados offline com `httptest`.

## Como ele trabalha

1. Confirma Go 1.27+ e os módulos de `github.com/promovaweb/go-sdk` em `go.mod`.
2. Seleciona apenas os submódulos necessários, preservando o isolamento (sem
   puxar `cli`/`tui` em servidores puros).
3. Propaga `identity.Actor` e `tenant.ID` (*fail-closed*) pelo `context.Context`.
4. Escreve testes 100% offline usando `httptest` e doubles em memória do SDK
   (`MemoryMailer`, `MemoryChannel`, `MemoryStore`, `MemoryQueue`).
5. Valida com `go test -race ./...`, `go vet ./...` e `gofmt -l .`, sem
   diretivas `replace` locais no `go.mod`.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-go-sdk --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

Para instalar também a skill oficial mantida no repositório do SDK:

```bash
npx skills add promovaweb/go-sdk
```

## Especialistas relacionados

- [Termfy Go](termfy.md) para binários criados com `termfy-starter-kit-go`.
- [Go](go.md) para serviços Go puros com `net/http`, `sqlc` e `goose`.
- [MCP](mcp.md) para protocolo MCP e descoberta OAuth 2.1.
- [Segurança de Aplicações](application-security.md) e [Testes](testing.md).

## Referência técnica

As instruções completas que o agente segue estão no
[SKILL.md do especialista](../../../specialists/specsfy-specialist-go-sdk/SKILL.md),
com referências por modo em `references/`.
