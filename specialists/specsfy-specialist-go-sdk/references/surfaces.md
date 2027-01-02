# Superfícies de entrega do Promovaweb Go SDK

As superfícies do `github.com/promovaweb/go-sdk` permitem entregar o mesmo
domínio Go em CLI, TUI, MCP ou servidor HTTP sem acoplar dependências entre
elas.

## Módulos de superfície

| Módulo | Caminho de importação | Uso principal |
| --- | --- | --- |
| MCP | `github.com/promovaweb/go-sdk/mcp` | Servidor MCP (STDIO e Streamable HTTP), OAuth 2.1, permissões em duas camadas, confirmações com prévia, Resources, Prompts, Completion, `Catalog()` e execução in-process. Nunca puxa `cli` nem `tui`. |
| MCP SQLite Store | `github.com/promovaweb/go-sdk/mcp/store/sqlite` | Persistência SQLite para estado do servidor MCP (clientes OAuth, tokens e confirmações). |
| CLI | `github.com/promovaweb/go-sdk/cli` | Motor declarativo de CLI com `--json`, descrição OpenCLI, documentação embutida `--skill`, autocomplete e exit codes padronizados. |
| TUI | `github.com/promovaweb/go-sdk/tui` | Motor visual em Bubble Tea v2 com shell, componentes, overlays, tema *modern unix* e testes por frame. |
| Server | `github.com/promovaweb/go-sdk/server` | Servidor HTTP unificado com `/api/v1`, OpenAPI 3.1 automático, SPA embutida e endpoint `/mcp`. |
| CLI `gosdk` | `github.com/promovaweb/go-sdk/cmd/gosdk` | Ferramenta de catálogo (`catalog`), checagem de isolamento (`check`), scaffold (`scaffold`) e gestão de specs (`spec`). |

## Padrões de uso

1. Em projetos somente HTTP/MCP, importe `mcp` e `server` sem importar `cli` ou
   `tui`.
2. Para ações críticas em tools MCP (pagamentos, exclusões, mutações externas),
   ative o perfil restrito por padrão e exija confirmação vinculada à prévia.
3. Combine com `specsfy-specialist-termfy` quando o projeto nascer do
   `termfy-starter-kit-go`, usando `internal/sdkbridge/` para ligar `auth` e
   `config` do Termfy aos pacotes `identity`, `tenant`, `vault` e `mcp`.
