# Padrões e referências Go

Verifique sempre a versão do Go em `go.mod` e as dependências reais antes de
propor qualquer pacote. O padrão é biblioteca padrão primeiro, trazendo
bibliotecas enxutas e maduras só onde eliminam código repetitivo real.

## Estrutura do projeto

| Caminho | Responsabilidade |
| --- | --- |
| `cmd/server/main.go` | Leitura de config, pool de banco, montagem de dependências, `http.Server` e shutdown limpo |
| `internal/config/` | Struct `Config` carregada e validada na inicialização |
| `internal/httpapi/` | Roteador, middlewares (`request_id`, `slog`, auth, recovery, CORS) e helpers JSON |
| `internal/<dominio>/` | Handler, serviço/regras de domínio, erros sentinela e testes do recurso |
| `internal/db/` | Código gerado pelo `sqlc` e helpers de transação |
| `migrations/` | Migrations SQL numeradas no padrão `goose` (`-- +goose Up` / `-- +goose Down`) |
| `sql/queries/` | Consultas SQL nomeadas consumidas por `sqlc.yaml` |
| `web/` | SPA React com Vite (`web/src/pages/`, `web/src/components/`, `web/dist/`) |

## Decisões recomendadas e quando trocar

| Área | Escolha recomendada | Quando trocar |
| --- | --- | --- |
| Roteamento HTTP | `net/http` (`http.NewServeMux`) | Use `go-chi/chi/v5` quando houver vários grupos de rotas com pilhas de middleware distintas e subrouters. |
| Logs | `log/slog` (JSON em produção) | Integre OpenTelemetry via `specsfy-specialist-observability` quando precisar de traces distribuídos e métricas. |
| Acesso a banco | `pgx/v5` (`pgxpool`) + `sqlc` (Postgres) ou `database/sql` + `sqlc` (SQLite/MySQL) | Só adote query builder dinâmico quando filtros arbitrários não couberem em SQL estático com parâmetros opcionais. |
| Migrations | `goose` (arquivos `.sql` em `migrations/`) | Mantenha `golang-migrate` se o repositório já o utilizar. |
| Frontend React | SPA Vite em `web/` embutida com `embed.FS` | Sirva `web/dist/` em CDN separada apenas quando a escala estática exigir deploy independente do binário. |

## Regras por superfície

### Servidor HTTP e segurança

- Configure `ReadHeaderTimeout: 5 * time.Second`, `ReadTimeout: 15 * time.Second`,
  `WriteTimeout: 30 * time.Second` e `IdleTimeout: 60 * time.Second` no
  `http.Server`.
- Limite o tamanho de payloads com `http.MaxBytesReader(w, r.Body, 1<<20)` e
  decodifique JSON com `dec.DisallowUnknownFields()` quando o contrato for
  estrito.
- Valide entrada em struct de requisição dedicada (nunca decodifique direto no
  tipo de banco), retorne `400` para JSON inválido e `422` com mapa de erros
  por campo para falhas de validação.
- Inclua `GET /healthz` (processo vivo) e, quando houver banco, `GET /readyz`
  com `pool.Ping(ctx)` sob timeout curto (ex.: 2 segundos).

### Contexto, erros e encerramento limpo

- `ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)`
  no `main.go`.
- Ao receber sinal, chame `server.Shutdown(shutdownCtx)` com timeout (ex.: 10s),
  aguarde goroutines de fundo (`errgroup` ou `sync.WaitGroup`) e feche o pool
  de banco.
- Use `errors.Is` / `errors.As` para traduzir erros de domínio (`ErrNotFound`,
  `ErrConflict`) e códigos do Postgres (`pgconn.PgError`, código `23505` para
  unicidade) sem expor detalhes internos na resposta HTTP.

### Banco, `sqlc` e `goose`

- Passe `r.Context()` para toda função gerada pelo `sqlc`.
- Envolva operações com múltiplas escritas em transação explícita (`pool.Begin(ctx)`
  com `defer tx.Rollback(ctx)` e `tx.Commit(ctx)`).
- Configure `MaxConns`, `MinConns` e `MaxConnLifetime` no `pgxpool.Config`
  conforme o limite do banco.
- Mantenha migrations `goose` idempotentes e reversíveis quando possível; em
  produção, rode `goose up` antes de liberar o tráfego para a versão nova.

## Comandos

| Finalidade | Comando |
| --- | --- |
| Desenvolvimento (servidor) | `go run ./cmd/server` |
| Testes com detector de race | `go test -race ./...` |
| Testes com relatório JSON | `go test -race -json ./...` |
| Análise estática e formato | `go vet ./...` e `gofmt -l .` |
| Gerar queries `sqlc` | `sqlc generate` |
| Migrations | `goose -dir migrations postgres "$DATABASE_URL" up` e `status` |
| Build de produção | `go build -trimpath -o bin/server ./cmd/server` |

## Fontes oficiais

- [Documentação do Go](https://go.dev/doc/)
- [Pacote `net/http`](https://pkg.go.dev/net/http)
- [Pacote `log/slog`](https://pkg.go.dev/log/slog)
- [Pacote `embed`](https://pkg.go.dev/embed)
- [Pacote `database/sql`](https://pkg.go.dev/database/sql)
- [Chi router](https://github.com/go-chi/chi)
- [pgx v5](https://pkg.go.dev/github.com/jackc/pgx/v5)
- [sqlc](https://docs.sqlc.dev/)
- [goose migrations](https://pressly.github.io/goose/)
