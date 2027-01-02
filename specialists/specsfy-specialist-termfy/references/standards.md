# Padrões do Termfy Go

Referência técnica para projetos iniciados com o
[`promovaweb/termfy-starter-kit-go`](https://github.com/promovaweb/termfy-starter-kit-go)
e governados pelo framework
[`promovaweb/termfy`](https://github.com/promovaweb/termfy) em conjunto com o
[`promovaweb/go-sdk`](https://github.com/promovaweb/go-sdk).

## Estrutura canônica do repositório

```text
termfy.toml              # metadados e identidade do binário (stack = "go")
main.go                  # ponto de entrada único (TUI, CLI, MCP, serve)
embed.go                 # embed de docs, OpenCLI e assets do modo web
Makefile                 # alvos dev, test, vet, fmt, web, opencli, validate, build
internal/
  app/                   # identidade carregada, exit codes e contexto global
  auth/                  # autenticação do modo web, usuários, tokens e OAuth 2.1
  cli/                   # runner Cobra, help, saída texto/--json e commands/
  config/                # settings.toml e cofre cifrado AES-256-GCM
  contract/              # schemas e contratos compartilhados entre superfícies
  mcpserver/             # servidor MCP (stdio e Streamable HTTP)
  sdkbridge/             # adaptadores para github.com/promovaweb/go-sdk
  server/                # servidor HTTP /api/v1, OpenAPI 3.1 e entrega da SPA
  skill/                 # documentação embutida servida por --skill
  tui/                   # interface Bubble Tea v2 com tema modern unix
  web/                   # integração Go do bundle de web/
web/
  pages/                 # telas da aplicação web
  components/            # componentes React reutilizáveis
  styles/app.css         # folha de estilos principal (tokens em tokens.css)
  main.tsx               # entrada da SPA React
docs/
  opencli.json           # descrição OpenCLI gerada por make opencli
tools/                   # verificadores (checkdocs, checkopencli, checkskills, checkweb, webbuild)
```

## Ponte com o Promovaweb Go SDK (`internal/sdkbridge/`)

Todo binário Termfy Go nasce preparado para consumir os módulos independentes de
`github.com/promovaweb/go-sdk` sem duplicar infraestrutura:

- `ContextWithPrincipal`: converte `*auth.Principal` do Termfy em
  `identity.Actor` e `tenant.ID` (*fail-closed*) dentro do `context.Context`.
- `VaultAccountRegistry`: adapta o cofre cifrado local de `internal/config/`
  para a interface `accounts.Registry` do `github.com/promovaweb/go-sdk/mcp`.
- Conectores externos (`connectors/asaas`, `connectors/orkesio`,
  `connectors/clickup`, `connectors/composio/*` e demais) devem ser importados
  diretamente do `go-sdk` em vez de reescritos em `internal/`.
- Blocos de fundação (`api`, `webhooks`, `mail`, `notify`, `db`, `cache`,
  `queue`, `workflow`) complementam o binário mantendo `CGO_ENABLED=0`.

## Regras de CLI, TUI e MCP

1. **CLI:** toda opção, argumento, subcomando e exit code nasce documentado na
   definição declarativa do comando e sincronizado em `docs/opencli.json`
   (`make opencli`).
2. **Saída:** `stdout` recebe apenas payload útil (texto ou JSON estruturado com
   `--json`); avisos e progresso vão para `stderr`.
3. **MCP:** no modo `mcp` via stdio, nada fora do protocolo JSON-RPC pode tocar
   `stdout`. O mesmo conjunto de tools serve `mcp` (stdio) e `serve`
   (Streamable HTTP em `/mcp` e REST em `/api/v1/tools/<nome>`).
4. **TUI:** telas em `internal/tui/` usam Bubble Tea v2, respeitam largura e
   altura do terminal (`tea.WindowSizeMsg`) e possuem testes por frame.
5. **Cofre e configuração:** preferências ficam em `settings.toml` e segredos
   no cofre cifrado em `~/.<bin>/`, nunca em argumentos de linha de comando ou
   logs.

## Fontes oficiais

- Framework Termfy: <https://github.com/promovaweb/termfy>
- Starter Kit Go: <https://github.com/promovaweb/termfy-starter-kit-go>
- Promovaweb Go SDK: <https://github.com/promovaweb/go-sdk>
- Documentação Termfy: <https://promovaweb.com/docs/termfy/>
