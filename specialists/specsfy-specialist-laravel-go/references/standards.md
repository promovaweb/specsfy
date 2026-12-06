# Padrões e referências Laravel for Go

Revisado em 2026-12-03 contra `laravel/go` v0.1.1 (esqueleto, `AGENTS.md` e
skills de `.agents/skills/`), `laravel/go-framework` na branch `0.x`
(módulo `go.laravel.com`, pasta `docs/` e `UPGRADE.md`) e a documentação
publicada em `laravel.com/go/docs`. Conferido de novo em 2026-12-06 contra
`go.laravel.com` v0.2.0, a versão que o `laravel new --go` instala hoje,
com a pasta `docs/` e o `upgrade.md` do módulo instalado.

O framework está em `0.x`. Até a 1.0, uma versão menor pode mudar a API
pública. A versão do `go.mod` do projeto e a documentação do módulo instalado
valem mais que este arquivo.

## Documentação instalada

O módulo `go.laravel.com` leva a documentação completa da versão instalada.
Localize a pasta e leia o guia do assunto antes de escrever código:

```bash
go list -m -f '{{.Dir}}/docs' go.laravel.com
```

Projetos criados pelo esqueleto têm o mesmo comando em
`.agents/skills/writing-laravel-go-apps/scripts/docs-path.sh`. Comece por
`documentation.md`, que é o índice.

| Assunto | Guias |
| --- | --- |
| Estrutura, configuração, serviços, contexto | `structure.md`, `configuration.md`, `services.md`, `context.md` |
| Rotas, handlers, middleware, requisição, resposta | `routing.md`, `handlers.md`, `middleware.md`, `requests.md`, `responses.md`, `urls.md` |
| Validação e erros | `validation.md`, `errors.md` |
| Models, relações, factories, queries, migrations | `models.md`, `model-relationships.md`, `factories.md`, `queries.md`, `migrations.md`, `schema.md`, `pagination.md`, `database.md`, `seeding.md` |
| Autenticação e autorização | `authentication.md`, `authorization.md`, `verification.md`, `passwords.md`, `social-login.md` |
| Filas, eventos, e-mail, notificações, agendamento, workflows, tarefas | `queues.md`, `events.md`, `mail.md`, `notifications.md`, `scheduling.md`, `workflows.md`, `tasks.md` |
| Cache, sessão, arquivos, cliente HTTP, limite de taxa | `cache.md`, `session.md`, `filesystem.md`, `http-client.md`, `rate-limiting.md` |
| Inertia, views, Vite | `inertia.md`, `views.md`, `head.md`, `vite.md` |
| Testes | `testing.md` e a seção `Testing` de cada guia de subsistema |
| Deploy | `deployment.md` |

## Estrutura do projeto

| Item | Local |
| --- | --- |
| Opções da aplicação, middleware, drivers, registros | `bootstrap/app.go` |
| Rotas | `routes/web.go`, `routes/api.go`, `routes/channels.go` |
| Handlers | `handlers/`, um pacote por recurso |
| Models, enums do model e abilities | `models/<model>.go` (ou `policies/` quando o projeto já usa) |
| Factories, seeders, migrations | `database/factories/`, `database/seeders/`, `database/migrations/` |
| Operações de domínio reutilizadas | `actions/`, um arquivo por domínio |
| Jobs, workflows, eventos, listeners | `jobs/`, `workflows/`, `events/`, `listeners/` |
| Comandos e agenda | `commands/`, com a agenda em `commands/schedule.go` |
| Serviços da aplicação | `services/services.go`, lidos com `services.From(ctx)` |
| Páginas Inertia | `resources/js/pages/` |
| Testes | `tests/feature/`, com o cliente em `tests/tests.go` |

O framework não descobre arquivos. Job, workflow, listener, comando,
migration e seeder só existem para a aplicação depois de listados em
`jobs.All`, `workflows.All`, `listeners.All`, `commands.All`,
`migrations.All` e na lista de seeders, e ligados em `bootstrap/app.go`.
`laravel make:job` e `laravel make:migration` fazem o registro.

## Comandos

| Finalidade | Comando |
| --- | --- |
| Testes | `go test ./...` ou `go test ./tests/feature -run <Nome>` |
| Comandos da aplicação | `laravel <comando>` ou `go run . <comando>` |
| Rotas registradas | `laravel route:list` |
| Estado das migrations | `laravel migrate:status` |
| Análise e formato do Go | `go vet ./...` e `gofmt -l .` |
| Tipos e lint do frontend | `npm run types:check` e `npm run check` |
| Build de produção | `npm run build` e depois `go build -o app .` |

## Banco de testes

- `tests/tests.go` monta o cliente com `laraveltest.New` e passa
  `laraveltest.RefreshDatabase`. O teste lê `.env.testing` quando o arquivo
  existe; sem ele, lê `.env`. `APP_ENV` vira `testing` e os valores de
  `laraveltest.Env` entram por cima.
- Com `RefreshDatabase`, os testes não usam o banco de `DATABASE_URL`. Cada
  pacote de teste recebe uma cópia numerada ao lado dele. Com
  `postgres://postgres@127.0.0.1/laravel`, os testes usam `laravel_test_1`,
  `laravel_test_2` e assim por diante, e cada teste roda numa transação
  desfeita ao final.
- Em PostgreSQL e MySQL, o usuário do banco precisa de permissão para criar
  bancos. Em SQLite, cada cliente usa um banco em memória.
- As cópias ficam entre as execuções. Quando o código, um teste ou uma
  migration muda, o framework reconstrói a cópia a partir das migrations ou
  do arquivo de schema de `schema:dump`.
- Sem `RefreshDatabase`, um teste com banco grava no banco de
  `DATABASE_URL`. A opção só sai quando a aplicação não tem banco.
- `Seed` e `SeedOnce` exigem `RefreshDatabase`, justamente para que um
  seeder de teste não grave no banco de desenvolvimento.
- Os testes ignoram `DB_CONNECTION`. Para rodar em outro banco, defina
  `DATABASE_URL` na execução.

Esse desenho é o oposto do Laravel em PHP, onde o Specsfy recusa o trait
`RefreshDatabase`. Aqui a opção é a proteção, e o `specsfy gate database`
recusa a suíte quando o projeto tem banco (`DATABASE_URL` ou migrations em
`database/migrations/`) e a opção não aparece em
`tests/tests.go`.

## Migrations

- Cada migration é uma função que recebe `context.Context` e devolve `error`.
  O framework roda a função e o registro na tabela `migrations` na mesma
  transação, carregada pelo `ctx`. Passe o `ctx` a toda chamada de `schema`,
  `db` e `model`.
- Não há `down`, `migrate:rollback` nem `migrate:reset`. A correção de uma
  migration já aplicada é outra migration.
- `migrate` e `migrate:fresh` pedem confirmação quando `APP_ENV` é
  `production` ou está vazio. Deploy usa `--force`.
- `migrate:fresh` apaga toda tabela e view do banco, inclusive as que nenhuma
  migration criou, e em PostgreSQL também funções, tipos e sequências. Só
  serve a um banco local descartável e fica fora das tarefas do Specsfy.
- Tabelas do próprio framework entram em `migrations.All` pelos helpers
  `cache.CreateTables`, `feature.CreateTable`, `queue.CreateTables`,
  `session.CreateTable` e `workflow.CreateTables`.
- `laravel schema:dump` junta as migrations num arquivo SQL em
  `database/schema/`; exige o cliente de linha de comando do banco na máquina
  que gera e na que carrega.

## Checklist por superfície

### HTTP

- Handler com as sete ações de recurso; ação fora do padrão vira recurso novo.
- Entrada do corpo por `r.Validate[T]()`; query string por `r.Query[T]()`.
- Erro devolvido com `web.Fail(err)` ou `web.Abort(status)`. Abaixo do
  handler, erro embrulhado com `fmt.Errorf("...: %w", err)`.
- Resposta com `inertia.Render`, `web.Redirect`, `web.RedirectRoute` ou
  `web.JSON`. Depois de `POST`, `PUT`, `PATCH` e `DELETE`, redirecionar.
- Limite de taxa em login, redefinição de senha e verificação.

### Validação

- Struct de entrada com tag `json` em cada campo (a decodificação casa o nome
  exato).
- `*string` para campo anulável; `validation.Sometimes[T]` em `PATCH`, onde
  campo ausente mantém o valor e `null` o limpa.
- `model.Unique[T]()` e `model.Exists[T]()` para conferência no banco.
- `validation.Validate(ctx, &input)` fora de requisição HTTP.

### Models e queries

- Struct simples, sem tipo base embutido. Ponteiro para coluna anulável e
  `db:",default"` para coluna com padrão no banco.
- Relação declarada por tag `model:"belongs_to"`, `has_many`, `has_one` ou
  `belongs_to_many`, com `json:"...,omitzero"`.
- `.With(...)` para carregar, `model.Related` para consultar, `WithCount`
  para contar. Varredura grande em blocos.
- SQL cru só com parâmetros vinculados; coluna de ordenação escolhida pelo
  usuário passa por lista de permitidas.

### Autorização

- Ability como função que devolve `auth.Ability[models.User]`, logo abaixo
  do model. Desde a v0.2.0 a função interna recebe o contexto:
  `func(ctx context.Context, user *models.User) error`, e `auth.Allows` e
  `auth.AuthorizeFor` recebem `r` antes do registro.
- `auth.Allow(condição)` para o caso comum e `auth.Deny("...")` quando a
  recusa precisa de mensagem.
- Um middleware de sessão para um tipo `User`. Papel fica no `User` e é
  conferido na ability, sem guard extra.

### Filas, workflows e agenda

- Job: struct com campos exportados e `Handle(ctx context.Context) error`.
- Fila em banco exige `queue.CreateTables` nas migrations; workflow exige
  `workflow.CreateTables`, que o esqueleto não traz.
- Workflow determinístico entre repetições: efeito e leitura variável em
  `run.Do` ou `run.Step`; espera com `run.Sleep`.
- Agenda em `commands/schedule.go` só despacha job ou chama função.
- Trabalho leve em processo, sem durabilidade: `r.Background(...)` ou o
  guia `tasks.md`.

### Testes

- Um arquivo por recurso em `tests/feature/`, pacote `feature_test`.
- Fake criado antes da requisição, guardando o retorno do primeiro `New`.
- Registros criados no próprio teste com factory e estado nomeado.
- Tempo controlado por `client.Travel`, `client.TravelTo` ou
  `client.Freeze`.
- Nos testes, todo job vai para a conexão `sync`, salvo com
  `queuetest.New(client)`.

### Operação

- O deploy leva o binário, `public/` e `storage/`. Migrations, seeders e
  views vão dentro do binário.
- Três processos: o binário sem argumentos serve HTTP, `queue:work` processa
  a fila e o cron chama `schedule:run` a cada minuto.
- Depois de trocar o binário: reiniciar o servidor, rodar `queue:restart` e,
  com tarefa de menos de um minuto, `schedule:interrupt`.
- `APP_ENV` vazio vale `production`.

## Fontes oficiais

- [Documentação do Laravel for Go](https://laravel.com/go/docs)
- [Instalação](https://laravel.com/go/docs/installation)
- [Repositório do esqueleto](https://github.com/laravel/go)
- [Repositório do framework](https://github.com/laravel/go-framework)
- [Guia de atualização entre versões](https://github.com/laravel/go-framework/blob/0.x/UPGRADE.md)
- [Testes](https://laravel.com/go/docs/testing)
- [Migrations](https://laravel.com/go/docs/migrations)
- [Deploy](https://laravel.com/go/docs/deployment)
- [Inertia v3, lado do cliente](https://inertiajs.com/docs/v3)

Versões em 06/12/2026: módulo `go.laravel.com` v0.2.0, instalado pelo
`laravel new --go`, e `go 1.27` no `go.mod` do esqueleto, sem a linha
`toolchain`. Acrescente `toolchain go1.27.0` ao `go.mod`: sem ela, um Go
local anterior tenta baixar `go1.27`, que não existe, e falha. Confira o
`go.mod` do projeto antes de assumir qualquer uma delas.
