# Go

O especialista Go orienta servidores e APIs em **Go puro** (sem o framework
Laravel for Go), começando por `net/http` e `log/slog` da biblioteca padrão,
com `chi` quando o roteamento exigir grupos de middleware, `pgx` ou
`database/sql` com `sqlc`, migrations com `goose`, encerramento limpo e
frontend React em `web/` embutido com `embed.FS`.

## Quando usar

- O projeto tem `go.mod` **sem** `go.laravel.com`.
- A tarefa cria ou altera handlers `net/http` ou `chi`, middlewares, queries
  `sqlc`, migrations `goose`, configuração de servidor ou empacotamento do
  binário.
- A tarefa entrega uma SPA React em `web/` embutida no binário Go com
  `embed.FS`.
- Você precisa revisar timeouts, propagação de `context.Context`, logs `slog`
  ou data races com `go test -race`.

Se o `go.mod` importar `go.laravel.com`, use o especialista
[Laravel for Go](laravel-go.md). Componentes React dentro de `web/src/` ficam
com o especialista React.

## Como ele trabalha

1. Confirma a versão do Go em `go.mod`, a ausência de `go.laravel.com`, o
   roteador usado (`net/http` ou `chi`), o driver de banco (`pgx` ou
   `database/sql`), `sqlc.yaml` e `migrations/`.
2. Separa transporte HTTP, regras de domínio e persistência em
   `internal/<dominio>/`, evitando abstrações sem segundo consumidor.
3. Escreve migrations SQL com `goose` e atualiza as queries tipadas no `sqlc`
   quando a tarefa altera o banco.
4. Escreve primeiro o teste com `testing` e `httptest`, observa a falha em
   vermelho e implementa a menor fatia até passar.
5. Confere propagação de `r.Context()`, timeouts do `http.Server`, logs com
   `log/slog`, erros embrulhados com `%w` e shutdown limpo com
   `signal.NotifyContext`.
6. Integra a SPA React em `web/` (proxy Vite em desenvolvimento e `embed.FS`
   com fallback em produção).
7. Roda `go test -race ./...`, `go vet ./...`, `gofmt -l .` e `go build ./...`.

## Padrões aplicados

- `http.NewServeMux()` como roteador padrão; `chi` apenas quando grupos de
  middleware justificarem a dependência.
- `http.Server` com timeouts explícitos e `http.MaxBytesReader` na leitura de
  payloads.
- `r.Context()` propagado até banco e chamadas externas; encerramento limpo
  com `signal.NotifyContext` e `server.Shutdown`.
- `log/slog` com atributos estruturados, sem segredos em log.
- `pgx` ou `database/sql` com `sqlc` e migrations `goose`, sempre com SQL
  parametrizado.
- SPA React em `web/dist/` embutida via `//go:embed`, retornando `404` JSON
  para `/api/*` inexistentes e `index.html` apenas para rotas de tela.

## Erros que ele evita

- Confundir Go puro com projeto Laravel for Go (`go.laravel.com`).
- Subir `http.ListenAndServe` sem timeouts ou sem shutdown limpo.
- Abrir conexão com o banco dentro do handler em vez de reutilizar o pool.
- Devolver erro cru de SQL ou `index.html` para uma rota `/api/*` inválida.
- Ignorar erros ou usar `panic` para falhas de negócio.

## Como conferir o resultado

- `go test -race ./...` (e `go test -race -json ./...` para relatório estruturado)
  passa após o teste novo falhar em vermelho.
- `go vet ./...` e `gofmt -l .` saem limpos.
- `goose status` e `sqlc generate` estão em dia.
- `go build ./...` gera o binário e `GET /healthz` responde `200 OK`.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-go --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [Laravel for Go](laravel-go.md) atende projetos Go que usam `go.laravel.com`.
- [React](react.md) e [TypeScript](typescript.md) cuidam da SPA em `web/src/`.
- [PostgreSQL](postgres.md) cuida de índices, modelagem e planos de consulta.
- [Segurança de Aplicações](application-security.md) aprofunda autenticação,
  autorização e cabeçalhos HTTP.
- [Modelagem](modeling.md) define entidades e invariantes de domínio.
- [Entrega](delivery.md) cuida do build multi-stage e deploy em Docker Swarm.
- [Observabilidade](observability.md) cobre métricas e traces OpenTelemetry.
- [Testes](testing.md) cobre Playwright E2E e Vitest em `web/`.

## Referência técnica

As instruções completas que o agente segue estão no
[SKILL.md do especialista](../../../specialists/specsfy-specialist-go/SKILL.md),
com detalhes de padrões, integração React e testes na pasta `references/`.
