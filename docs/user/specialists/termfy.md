# Termfy Go

O especialista Termfy Go orienta binários em Go construídos com o
[`termfy-starter-kit-go`](https://github.com/promovaweb/termfy-starter-kit-go)
e o framework [`promovaweb/termfy`](https://github.com/promovaweb/termfy):
CLI com `--json` e OpenCLI, TUI em Bubble Tea v2, servidor MCP via stdio e
Streamable HTTP, modo web com API `/api/v1`, OpenAPI 3.1, OAuth 2.1 e SPA React
em `web/`, SQLite embutido e integração com o
[`promovaweb/go-sdk`](https://github.com/promovaweb/go-sdk) via
`internal/sdkbridge/`.

## Quando usar

- O projeto tem `termfy.toml` com `go.mod` ou importa
  `github.com/promovaweb/termfy-starter-kit-go`.
- A tarefa cria ou altera comandos em `internal/cli/commands/`, telas TUI em
  `internal/tui/`, tools MCP em `internal/mcpserver/`, rotas `/api/v1` em
  `internal/server/`, ponte `internal/sdkbridge/` ou telas web em `web/pages/`.
- Você precisa manter `docs/opencli.json`, documentação `--skill` e o bundle
  embutido de `web/` sincronizados com `make validate`.

Para serviços Go sem `termfy.toml`, use o especialista [Go](go.md). Para os
módulos individuais do SDK, combine com [Promovaweb Go SDK](go-sdk.md).

## Como ele trabalha

1. Confirma `termfy.toml` (`bin`, `stack = "go"`) e os módulos de
   `github.com/promovaweb/go-sdk` em `go.mod`.
2. Reaproveita blocos e conectores do `go-sdk` via `internal/sdkbridge/` antes
   de escrever infraestrutura própria.
3. Define comandos declarativos com saída texto/`--json`, exposição MCP e
   interface TUI ou web conforme a spec.
4. Escreve primeiro os testes offline (`go test -race ./...`), observa a falha
   em vermelho e implementa a menor fatia até passar.
5. Sincroniza `docs/opencli.json` (`make opencli`), o bundle web (`make web`) e
   valida com `make validate`.

## Padrões aplicados

- `termfy.toml` como fonte única da identidade do binário.
- `stdout` reservado para dados (`--json` e frames JSON-RPC no modo `mcp`);
  avisos e progresso em `stderr`.
- Segredos no cofre cifrado (`internal/config/` ou `go-sdk/vault`), nunca em
  argumentos, logs ou frames da TUI.
- Modo web (`serve`) respondendo `200 OK` em `GET /api/v1/about` e
  `GET /api/v1/openapi.json`, com SPA em `web/` embutida via `embed.go`.
- Compilação estática com `CGO_ENABLED=0` (`make build`) e testes 100% offline.

## Como conferir o resultado

- `go test -race ./...` (e `go test -race -json ./...`) passa com saída zero.
- `make validate` verde por inteiro (`fmt`, `vet`, `test`, `docs-check`,
  `skills-check`, `agents-check`, `opencli-check`, `web-check`, `build`).
- `go run . serve --host 127.0.0.1 --port <porta>` responde `200 OK` em
  `/api/v1/about`.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-termfy --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [Promovaweb Go SDK](go-sdk.md) para os módulos de fundação, superfícies e
  conectores integrados via `internal/sdkbridge/`.
- [Go](go.md) para serviços Go puros sem `termfy.toml`.
- [MCP](mcp.md) para detalhes do protocolo MCP e OAuth 2.1.
- [React](react.md) e [TypeScript](typescript.md) para a interface em `web/`.
- [Testes](testing.md) e [Entrega](delivery.md) para validação e empacotamento.

## Referência técnica

As instruções completas que o agente segue estão no
[SKILL.md do especialista](../../../specialists/specsfy-specialist-termfy/SKILL.md),
com detalhes na pasta `references/`.
