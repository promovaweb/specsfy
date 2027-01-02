---
name: specsfy-specialist-termfy
description: "Implementar, revisar e operar binários Go construídos com o framework Termfy (termfy-starter-kit-go): executável único com quatro modos (CLI com --json/--opencli/--skill, TUI em Bubble Tea v2, servidor MCP via stdio e Streamable HTTP, modo web com API /api/v1, OpenAPI 3.1, OAuth 2.1 e SPA React embutida em web/), cofre cifrado AES-256-GCM + settings.toml, SQLite embutido (modernc.org/sqlite), ponte internal/sdkbridge/ com github.com/promovaweb/go-sdk e validação com make validate. Use quando houver termfy.toml com go.mod ou dependência github.com/promovaweb/termfy-starter-kit-go e a tarefa tocar comandos CLI, telas TUI, tools MCP, rotas HTTP, modo web, cofre ou build do binário. Para módulos internos do Promovaweb Go SDK use specsfy-specialist-go-sdk; para Go puro sem Termfy use specsfy-specialist-go; para Laravel for Go use specsfy-specialist-laravel-go."
---

# Termfy Go

Oriente o binário pela configuração de `termfy.toml`, pela versão do Go em
`go.mod` e pelos pacotes reais em `internal/` e `web/`. Este especialista cobre
binários Go do ecossistema **Termfy** (`termfy-starter-kit-go`), que entregam
CLI, TUI, servidor MCP e modo web num único executável, apoiados nos blocos do
**Promovaweb Go SDK** (`github.com/promovaweb/go-sdk`) via `internal/sdkbridge/`.

## Quando usar

| Situação | Abra |
| --- | --- |
| Estrutura `termfy.toml`, `internal/`, CLI Cobra/OpenCLI, TUI Bubble Tea v2, MCP stdio/HTTP, cofre `settings.toml`, SQLite e `internal/sdkbridge/` | [references/standards.md](references/standards.md) |
| Modo web (`serve`), SPA React em `web/` embutida via `embed.go`, API `/api/v1`, OpenAPI 3.1, OAuth 2.1 e `make web` / `make web-check` | [references/web.md](references/web.md) |
| `go test -race ./...`, `make validate`, testes de frame da TUI, testes MCP in-process/stdio e execução 100% offline | [references/testing.md](references/testing.md) |

Não use para:

- Servidores e APIs em Go puro sem `termfy.toml`. Use `specsfy-specialist-go`.
- Projetos Laravel for Go (`go.laravel.com` no `go.mod`). Use
  `specsfy-specialist-laravel-go`.
- Componentes, hooks e estado React dentro de `web/pages/` e `web/components/`.
  Use `specsfy-specialist-react` e `specsfy-specialist-typescript`.
- Uso detalhado dos pacotes individuais do Promovaweb Go SDK (`identity`,
  `tenant`, `vault`, `mcp`, `api`, `webhooks`, `mail`, `notify`, `db`, `cache`,
  `queue`, `workflow`, `connectors/*`). Combine com `specsfy-specialist-go-sdk`.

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
2. Siga o modo indicado na spec ou na tarefa, no formato
   `Especialista: specsfy-specialist-termfy`. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre comandos em
   `internal/cli/commands/`, telas em `internal/tui/`, tools em
   `internal/mcpserver/`, ponte do SDK em `internal/sdkbridge/`, rotas HTTP em
   `internal/server/` e páginas React em `web/pages/` em `### 8. Plano técnico`,
   e os contratos `--json`, OpenCLI e `/api/v1` em `### 10. Interfaces e contratos`.

## Fluxo

1. Ler [references/standards.md](references/standards.md), `termfy.toml` e
   `go.mod` para confirmar identidade do binário (`bin`, `stack = "go"`),
   versão do Go e módulos de `github.com/promovaweb/go-sdk` presentes.
2. Verificar se a capacidade pedida já existe em `github.com/promovaweb/go-sdk`
   (`identity`, `tenant`, `vault`, `mcp`, `api`, `webhooks`, `mail`, `notify`,
   `db`, `cache`, `queue`, `workflow` ou `connectors/*`) e integrá-la pela ponte
   `internal/sdkbridge/` antes de escrever infraestrutura própria.
3. Definir a família de comandos de forma declarativa em `internal/cli/commands/`
   com saída em texto e `--json`, exit codes padronizados em `internal/app/`,
   exposição correspondente em `internal/mcpserver/` e, quando houver interface
   visual, tela em `internal/tui/` ou página em `web/pages/`.
4. Quando alterar o modo web, conferir o bundle embutido com `make web` e
   `make web-check` seguindo [references/web.md](references/web.md).
5. Escrever primeiro os testes em Go (`go test -race ./...`) cobrindo CLI,
   MCP in-process/stdio, TUI por frame e rotas HTTP com `httptest` seguindo
   [references/testing.md](references/testing.md), observar a falha em vermelho
   e implementar a menor fatia que faz passar.
6. Atualizar documentação embutida (`docs/`), contrato OpenCLI (`make opencli`)
   e executar `make validate` completo antes de encerrar.

## Padrões

- Manter `termfy.toml` como fonte única de metadados do binário (`bin`,
  `title`, `version`, `description`, `repository`, `license`, `links`).
- Reutilizar `github.com/promovaweb/go-sdk` via `internal/sdkbridge/` para
  identidade (`ContextWithPrincipal`), isolamento multi-tenant *fail-closed*,
  cofre de contas (`VaultAccountRegistry`), servidor MCP e conectores externos.
- Reservar `stdout` exclusivamente para dados (saída CLI / `--json` ou frames
  JSON-RPC no modo `mcp`); avisos, progresso e diagnóstico vão para `stderr`.
- Nunca gravar nem expor segredos em argumentos de CLI, logs, erros, frames da
  TUI ou saída `--json` sem opt-in explícito; ler sempre pelo cofre cifrado em
  `internal/config/` ou `go-sdk/vault`.
- Em modo web (`serve`), expor `GET /api/v1/about`, `GET /api/v1/openapi.json`,
  `/api/v1/tools/<nome>` e `/mcp`, servindo a SPA compilada de `web/` via
  `embed.go` sem devolver `index.html` para rotas `/api/*` inexistentes.
- Persistir dados locais no SQLite embutido (`modernc.org/sqlite`, sem CGO) com
  migrations explícitas e testes em banco temporário isolado (`t.TempDir()`).
- Compilar binários estáticos com `CGO_ENABLED=0` (`make build`) e manter
  `docs/opencli.json` e a documentação embutida (`--skill`) sempre sincronizados.

## Antipadrões

- Reescrever cliente HTTP, cofre cifrado, OAuth 2.1 ou protocolo MCP do zero
  quando o módulo correspondente já existe em `github.com/promovaweb/go-sdk`.
- Imprimir logs ou banners no `stdout` durante `mcp` (quebra o protocolo
  JSON-RPC via stdio) ou com `--json` ativo.
- Editar manualmente arquivos gerados (`docs/opencli.json` ou bundle embutido
  do modo web) sem rodar os alvos oficiais do `Makefile` (`make opencli`,
  `make web`).
- Abrir `sql.Open` sobre `~/.<bin>/data.db` real da máquina durante testes em
  vez de isolar diretórios com `t.TempDir()`.
- Misturar convenções do antigo Termfy em Bun (`bun.lock`, `src/`) dentro de um
  projeto com `termfy.toml` (`stack = "go"`) e `go.mod`.

## Validação

- `go test -race ./...` (e `go test -race -json ./...` para relatório de máquina)
  passando com saída zero após observar o teste novo falhar em vermelho.
- `make validate` verde por inteiro (`fmt`, `vet`, `test`, `test-template`,
  `docs-check`, `skills-check`, `agents-check`, `opencli-check`, `web-check`,
  `build`).
- Subida local com `go run . serve --host 127.0.0.1 --port <porta>` respondendo
  `200 OK` em `GET /api/v1/about` e `GET /api/v1/openapi.json`.
- Nenhuma chamada de rede real nem leitura de credenciais da máquina do usuário
  na suíte de testes.

## Skills relacionadas

- `specsfy-specialist-go-sdk` para os blocos de fundação, superfícies e
  conectores de `github.com/promovaweb/go-sdk` integrados via `internal/sdkbridge/`.
- `specsfy-specialist-go` para serviços Go puros sem `termfy.toml`.
- `specsfy-specialist-mcp` para detalhes do protocolo MCP e OAuth 2.1 por HTTP.
- `specsfy-specialist-react` e `specsfy-specialist-typescript` para páginas e
  componentes da interface web em `web/pages/` e `web/components/`.
- `specsfy-specialist-testing` para organização de suítes e cobertura E2E.
- `specsfy-specialist-delivery` para empacotamento em container (`Dockerfile`),
  GoReleaser e publicação de releases.

Consulte [references/standards.md](references/standards.md) para arquitetura do
starter kit e ponte `sdkbridge`; [references/web.md](references/web.md) para o
modo web e bundle em `web/`; e [references/testing.md](references/testing.md)
para validação offline e `make validate`.
