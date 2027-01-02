# Fundação e regras do Promovaweb Go SDK

Referência dos módulos de fundação de
[`github.com/promovaweb/go-sdk`](https://github.com/promovaweb/go-sdk)
(Go 1.27+, licença MIT, módulos independentes).

## Módulos de fundação

| Módulo | Caminho de importação | Responsabilidade |
| --- | --- | --- |
| Identity | `github.com/promovaweb/go-sdk/identity` | Usuários, serviços e agentes (`Actor`), papéis, escopos e propagação em `context.Context` (stdlib pura) |
| Tenant | `github.com/promovaweb/go-sdk/tenant` | Isolamento multi-tenant *fail-closed*, validação estrita de ID e middleware `net/http` (stdlib pura) |
| Vault | `github.com/promovaweb/go-sdk/vault` | Cofre cifrado AES-256-GCM multiconta, rotação de chave mestra, redação em logs e `settings.toml` |
| API | `github.com/promovaweb/go-sdk/api` | Cliente HTTP REST com `Secret`, opções funcionais, `APIError`, paginação `Page[T]` e retry seguro em `GET`/`HEAD` |
| Webhooks | `github.com/promovaweb/go-sdk/webhooks` | Assinatura e verificação HMAC-SHA256 em tempo constante, janela de replay, `http.Handler`, deduplicação e `Dispatcher` |
| Mail | `github.com/promovaweb/go-sdk/mail` | `Message`, `Mailer`, `MemoryMailer`, `SMTPMailer` com proteção CRLF e `TemplateRenderer` |
| Notify | `github.com/promovaweb/go-sdk/notify` | `Notification`, `Recipient`, `Channel`, `Router` multi-canal, `MemoryChannel`, `WebhookChannel` e `FuncChannel` |
| DB | `github.com/promovaweb/go-sdk/db` | `Migrator` (`Up`, `Down`, `Status`) sobre `database/sql`, `WithTx`, `HealthCheck` e guarda multi-tenant |
| Cache | `github.com/promovaweb/go-sdk/cache` | `Store`, `MemoryStore` thread-safe com TTL e capacidade, `NamespacedStore` por tenant e `Remember[T]` |
| Queue | `github.com/promovaweb/go-sdk/queue` | `Queue`, `MemoryQueue` com agendamento/DLQ e `WorkerPool` com shutdown gracioso, backoff e recuperação de panic |
| Workflow | `github.com/promovaweb/go-sdk/workflow` | Workflows sequenciais e paralelos com saga rollback (`Compensate`), timeout por etapa, `ExecutionReport` e `StateStore` |

## Regras de isolamento e segurança

- Cada módulo possui `go.mod` próprio; instale somente o necessário com
  `go get github.com/promovaweb/go-sdk/<modulo>`.
- `identity`, `tenant`, os blocos `api`..`workflow` e todos os clientes diretos
  em `connectors/*` não adicionam dependências de terceiros.
- Multi-tenancy sempre *fail-closed*: nunca opere sobre cache, banco ou fila
  sem `tenant.ID` válido no contexto quando o recurso for isolado por tenant.
- Em testes, use os doubles em memória (`MemoryMailer`, `MemoryChannel`,
  `MemoryStore`, `MemoryQueue`) e `httptest.NewServer`; rode sempre
  `go test -race ./...` e `go vet ./...`.

## Fontes oficiais

- Repositório público: <https://github.com/promovaweb/go-sdk>
- Skill oficial do SDK: `npx skills add promovaweb/go-sdk`
- Guia de início com agente: `COMECE-COM-AGENTE.md` no repositório do SDK
