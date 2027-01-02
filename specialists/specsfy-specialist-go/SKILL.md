---
name: specsfy-specialist-go
description: "Implementar, revisar e operar servidores e APIs em Go puro sem framework Laravel: net/http e roteador da biblioteca padrão (ou chi quando houver grupos de middleware), log/slog, context e cancelamento, database/sql ou pgx com sqlc, migrations com goose, encerramento limpo, go test -race e SPA React em web/ embutida com embed. Use quando houver go.mod sem go.laravel.com e a tarefa tocar cmd/, internal/, handlers HTTP, queries SQL, migrations ou empacotamento do binário. Não use para projetos Laravel for Go (go.laravel.com no go.mod): use specsfy-specialist-laravel-go. Para componentes React em web/ use specsfy-specialist-react; para índices e tuning Postgres use specsfy-specialist-postgres."
---

# Go

Oriente a aplicação pela versão do Go declarada em `go.mod` e pelas
bibliotecas realmente presentes no módulo. Este especialista cobre **Go puro**
(biblioteca padrão em primeiro lugar, com `chi`, `pgx`, `sqlc` e `goose`
quando agregarem valor concreto). Se o `go.mod` importar `go.laravel.com`,
esta skill não se aplica: use `specsfy-specialist-laravel-go`.

## Quando usar

| Situação | Abra |
| --- | --- |
| Servidor `net/http` ou `chi`, `log/slog`, contexto, `pgx`/`database/sql` com `sqlc`, migrations `goose`, shutdown limpo e build | [references/standards.md](references/standards.md) |
| Frontend React em `web/` (Vite SPA) embutido no binário com `embed.FS`, proxy local, sessão/cookies, CORS e Storybook | [references/react.md](references/react.md) |
| `go test -race ./...`, saída JSON (`-json`), `httptest`, banco isolado e fluxo vermelho-verde | [references/testing.md](references/testing.md) |

Não use para:

- Projetos Laravel for Go (`go.laravel.com` no `go.mod`). Use
  `specsfy-specialist-laravel-go`.
- Componentes, hooks e estado React dentro de `web/src/`. Use
  `specsfy-specialist-react`; a fronteira HTTP, contratos JSON e `embed.FS`
  ficam aqui.
- Modelagem profunda de schema, índices e `EXPLAIN` PostgreSQL. Use
  `specsfy-specialist-postgres` e traduza o resultado para as migrations `goose`
  e consultas `sqlc`.
- Modelagem de ameaças, criptografia ou revisão de segurança como tema
  principal. Combine com `specsfy-specialist-application-security`.

Combine com `specsfy-specialist-react` e `specsfy-specialist-typescript`
quando a tarefa alterar contratos JSON consumidos pela SPA em `web/`.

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
   Leia também `.specsfy/STACK.md` e
   `.specsfy/RULES.md` e, quando a tarefa tocar banco ou tela,
   `.specsfy/DATABASE.md` e `INTERFACE.md`.
2. Siga o modo indicado na spec ou na tarefa, no formato
   `Especialista: specsfy-specialist-go`. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre pacotes em
   `cmd/` e `internal/`, migrations em `migrations/` (goose), queries em
   `sqlc`, endpoints HTTP e entrega do bundle `web/dist/` via `embed.FS` em
   `### 8. Plano técnico`, e os contratos JSON em `### 10. Interfaces e contratos`.

## Fluxo

1. Ler [references/standards.md](references/standards.md) e `go.mod` para
   confirmar a versão do Go, confirmar ausência de `go.laravel.com`, verificar
   se o roteador é `net/http` puro ou `go-chi/chi`, qual driver de banco está
   instalado (`pgx/v5` ou `database/sql`) e se há `sqlc.yaml` e `migrations/`.
2. Definir a fronteira do recurso em `internal/<dominio>/` separando transporte
   HTTP (handler + decode/encode JSON), regra de domínio e repositório SQL,
   sem introduzir abstrações sem segundo consumidor.
3. Quando a tarefa alterar schema, escrever a migration SQL em `migrations/`
   no formato `goose` (`-- +goose Up` / `-- +goose Down`), atualizar a query
   em `sql/queries/` e regenerar o código tipado com `sqlc generate`.
4. Escrever primeiro o teste com `testing` + `httptest` (e banco de teste
   isolado quando houver SQL) seguindo [references/testing.md](references/testing.md),
   observar o teste falhar em vermelho e implementar a menor fatia que o faz
   passar.
5. Conferir propagação de `context.Context` (`r.Context()`), timeouts do
   `http.Server`, logs estruturados com `log/slog`, tratamento de erros com
   `fmt.Errorf("...: %w", err)` e `errors.Is`/`errors.As`, e encerramento
   limpo com `signal.NotifyContext` e `server.Shutdown`.
6. Integrar a entrega da SPA React em `web/` conforme
   [references/react.md](references/react.md) (proxy em desenvolvimento e
   `embed.FS` com fallback de rotas SPA em produção).
7. Rodar `go test -race ./...`, `go vet ./...` e `gofmt -l .`, além do build
   do binário (`go build ./cmd/server`) e typecheck de `web/`.

## Padrões

- Começar com `http.NewServeMux()` da biblioteca padrão (que suporta método e
  parâmetros como `"GET /api/customers/{id}"` e `r.PathValue("id")`). Adotar
  `github.com/go-chi/chi/v5` apenas quando a aplicação tiver vários grupos de
  rotas com pilhas distintas de middleware ou subrouters aninhados.
- Configurar `http.Server` com timeouts explícitos (`ReadHeaderTimeout`,
  `ReadTimeout`, `WriteTimeout`, `IdleTimeout`) e `MaxBytesReader` na leitura
  de corpos JSON; nunca usar `http.ListenAndServe` sem timeouts em produção.
- Propagar `ctx context.Context` (começando por `r.Context()`) em toda query,
  chamada HTTP externa e operação bloqueante; nunca criar `context.Background()`
  dentro de um handler para operações ligadas à requisição.
- Usar `log/slog` (handler JSON em produção) passando atributos estruturados
  (`request_id`, `method`, `path`, `status`, `duration_ms`), nunca
  `fmt.Println` nem `log.Printf` com segredos ou tokens.
- Preferir `pgx/v5` (`pgxpool.Pool`) com `sqlc` para PostgreSQL (ou
  `database/sql` com `sqlc` em SQLite/MySQL); evitar ORMs pesados que escondem
  SQL e alocação. Toda query usa placeholders parametrizados, nunca
  concatenação de string.
- Gerenciar schema com migrations SQL versionadas pelo `goose` (`goose up`,
  `goose status`); nunca alterar tabelas manualmente em produção.
- Tratar erros de forma explícita com `fmt.Errorf("contexto: %w", err)`,
  mapear erros de domínio (`ErrNotFound`, `ErrConflict`, `ErrValidation`) na
  borda HTTP para status adequados (`404`, `409`, `422`) e nunca devolver erro
  cru do driver de banco ao cliente.
- Implementar encerramento limpo (`signal.NotifyContext` ouvindo `SIGINT` e
  `SIGTERM`, seguido de `server.Shutdown` com timeout e `pool.Close()`).
- Embutir o build de `web/dist/` com `//go:embed` para entregar um único
  binário estático em produção, servindo `index.html` apenas para rotas que
  não comecem com `/api/` e que não correspondam a arquivos estáticos reais.

## Antipadrões

- Usar `specsfy-specialist-go` em projeto com `go.laravel.com` no `go.mod`:
  Laravel for Go tem ciclo de vida, registro e testes próprios.
- Chamar `http.ListenAndServe(":8080", mux)` sem timeouts nem shutdown limpo:
  abre risco de Slowloris e derruba requisições em voo durante deploys.
- Ignorar `err` ou fazer `panic` dentro de handler para erro de negócio ou de
  banco: derruba goroutines e gera respostas 500 sem diagnóstico.
- Abrir `sql.Open` / `pgxpool.New` por requisição em vez de compartilhar o
  pool injetado na inicialização: esgota conexões do banco rapidamente.
- Ler variáveis de ambiente (`os.Getenv`) espalhadas em pacotes internos em
  vez de carregar e validar uma struct `Config` única em `cmd/server/main.go`.
- Devolver `index.html` da SPA para uma rota `/api/*` inexistente em vez de
  `404` JSON: mascara bugs de cliente com erro de parse HTML.

## Validação

- `go test -race ./...` passando com saída zero após observar o teste novo
  falhar em vermelho; para relatório legível por máquina, `go test -race -json ./...`.
- `go vet ./...` sem alertas e `gofmt -l .` sem arquivos fora do padrão.
- Para cada endpoint alterado: cobrir autenticação ausente, acesso a recurso
  de outro tenant (`404`), JSON malformado ou inválido (`400`/`422`),
  cancelamento de contexto quando relevante e caminho feliz.
- `goose status` sem migrations pendentes inesperadas e `sqlc generate` sem
  diff pendente no código gerado.
- `go build ./...` e healthcheck `GET /healthz` respondendo `200 OK` no
  servidor compilado.
- Não declarar o serviço livre de data race, pronto para deploy ou seguro sem
  a saída real de `go test -race ./...`, `go vet ./...` e testes de contrato.

## Skills relacionadas

- `specsfy-specialist-laravel-go` para projetos Go que usam o framework
  `go.laravel.com` (não misturar com Go puro).
- `specsfy-specialist-termfy` para binários Go com `termfy.toml` (CLI, TUI,
  MCP e modo web embutido).
- `specsfy-specialist-go-sdk` para adotar os blocos de fundação, superfícies e
  conectores prontos de `github.com/promovaweb/go-sdk`.
- `specsfy-specialist-react` para componentes, hooks e estado da SPA em
  `web/src/`.
- `specsfy-specialist-typescript` para contratos de tipos consumidos pela SPA
  em `web/`.
- `specsfy-specialist-postgres` para schema, índices e `EXPLAIN` usados nas
  queries `sqlc` e migrations `goose`.
- `specsfy-specialist-application-security` para revisão aprofundada de
  autenticação, autorização, sessões e cabeçalhos HTTP.
- `specsfy-specialist-modeling` para modelagem de domínio e invariantes antes
  de desenhar tabelas e pacotes.
- `specsfy-specialist-delivery` para Dockerfile multi-stage, binário estático
  e deploy em Docker Swarm.
- `specsfy-specialist-observability` para métricas OpenTelemetry, traces e
  SLOs além dos logs `log/slog`.
- `specsfy-specialist-testing` para E2E no navegador com Playwright e testes
  Vitest em `web/`.

Consulte [references/standards.md](references/standards.md) para estrutura,
roteamento, `log/slog`, `sqlc`, `goose`, shutdown e fontes oficiais;
[references/react.md](references/react.md) para SPA React em `web/` com
`embed.FS`; e [references/testing.md](references/testing.md) para `go test -race`,
formato `go-test-json` e banco isolado.
