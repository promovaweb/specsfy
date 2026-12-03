# Padrões e referências Laravel for Rust

Revisado em 2026-12-03 contra: `laravel/rust` v0.1.3 (esqueleto, `AGENTS.md`
e skills de `.agents/skills/`), `laravel/rust-framework` na branch `0.x`
(crate `laravel-rust`, pasta `docs/` e `UPGRADE.md`) e a documentação
publicada em `laravel.com/rust/docs`.

O framework está em `0.x`. Até a 1.0, uma versão menor pode mudar a API
pública, e o Cargo a trata como incompatível: um projeto com
`laravel-rust = "0.1"` fica na 0.1 até a restrição mudar. A versão do
`Cargo.lock` do projeto e a documentação do crate instalado valem mais que
este arquivo.

## Documentação instalada

O crate `laravel-rust` leva a documentação completa da versão instalada, na
pasta `docs/` ao lado do `Cargo.toml` dele. Projetos criados pelo esqueleto
têm o localizador em
`.agents/skills/writing-laravel-rust-apps/scripts/docs-path.sh`. Sem o
script, leia o caminho no `cargo metadata`:

```bash
cargo metadata --format-version 1 --offline
```

No JSON, procure em `packages` o pacote de nome `laravel-rust` que não está
em `workspace_members`. A documentação fica em `docs/`, na mesma pasta do
`manifest_path` dele. Comece por `documentation.md`, que é o índice.

| Assunto | Guias |
| --- | --- |
| Estrutura, configuração, prelude, container | `structure.md`, `configuration.md`, `prelude.md`, `container.md` |
| Rotas, handlers, middleware, requisição, resposta | `routing.md`, `handlers.md`, `middleware.md`, `requests.md`, `responses.md`, `urls.md` |
| Validação e erros | `validation.md`, `errors.md` |
| Models, relações, factories, queries, migrations | `models.md`, `model-relationships.md`, `factories.md`, `queries.md`, `migrations.md`, `schema.md`, `pagination.md`, `database.md`, `seeding.md` |
| Autenticação e autorização | `authentication.md`, `authorization.md`, `verification.md`, `passwords.md`, `social-login.md` |
| Filas, eventos, e-mail, notificações, agendamento, workflows, tarefas | `queues.md`, `events.md`, `mail.md`, `notifications.md`, `scheduling.md`, `workflows.md`, `tasks.md` |
| Cache, sessão, arquivos, cliente HTTP, limite de taxa | `cache.md`, `session.md`, `filesystem.md`, `http-client.md`, `rate-limiting.md` |
| Inertia, views | `inertia.md`, `views.md`, `head.md` |
| Testes | `testing.md` e a seção `Testing` de cada guia de subsistema |
| Deploy | `deployment.md` |

## Estrutura do projeto

| Item | Local |
| --- | --- |
| Configuração da aplicação, migrations, auth, rotas, middleware | `src/app.rs` |
| Rotas | `src/routes/web.rs`, `src/routes/api.rs`, `src/routes/channels.rs` |
| Handlers e middleware | `src/http/handlers/`, `src/http/middleware/` |
| Model, enums, policy e factory | `src/models/<model>.rs`, nessa ordem, reexportados em `src/models/mod.rs` |
| Migrations, schema e seeders | `database/migrations/`, `database/schema/`, `database/seeders/` |
| Operações de domínio reutilizadas | `src/actions/` |
| Jobs, workflows, eventos, listeners | `src/jobs/`, `src/workflows/`, `src/events/`, `src/listeners/` |
| Comandos e agenda | `src/console/`, com a agenda em `src/console/mod.rs` |
| Configuração tipada | `src/config/` |
| Serviços do container | `src/services/` |
| Páginas Inertia | `resources/js/pages/` |
| Testes | `tests/`, com a aplicação de teste em `src/testing.rs` |

O framework descobre `#[job]`, `#[workflow]`, `#[listener]`, `#[command]` e
`#[schedule::tasks]` no crate inteiro, mas só nos módulos que o Rust compila.
Todo arquivo novo pede a linha `mod` em `src/lib.rs` ou no `mod.rs` do
diretório. As migrations são arquivos Rust compilados no binário pelo
`build.rs`.

## Comandos

| Finalidade | Comando |
| --- | --- |
| Testes | `cargo test` ou `cargo test <nome>`; `cargo nextest run` também funciona |
| Comandos da aplicação | `laravel <comando>` ou `cargo run -- <comando>` |
| Rotas registradas | `laravel route:list` |
| Estado das migrations | `laravel migrate:status` |
| Lint e formato do Rust | `cargo clippy --all-targets` e `cargo fmt --check` |
| Tipos e lint do frontend | `npm run types:check` e `npm run check` |
| Build de produção | `npm run build` e `cargo build --release` |

## Banco de testes

- `src/testing.rs` monta a aplicação de teste com `for_testing`, os valores
  de `with_envs` e `.refresh_database()`. O teste lê `.env.testing` quando o
  arquivo existe; sem ele, lê `.env`.
- Com `refresh_database`, os testes não usam o banco de `DATABASE_URL`. Cada
  teste recebe uma cópia numerada dele (`laravel_test_1`, por exemplo), que
  nenhum outro teste em execução usa, e roda numa transação desfeita ao
  final. Por isso os testes rodam em paralelo.
- Em PostgreSQL e MySQL, o usuário do banco precisa de permissão para criar
  bancos.
- O framework guarda o schema migrado e roda as migrations de novo quando um
  arquivo de migration muda. Com `schema:dump`, carrega o arquivo de schema
  antes.
- O banco de teste pode ser apontado em `src/testing.rs` com
  `.with_env("DATABASE_URL", "...")` antes de `.refresh_database()`.
- Sem `refresh_database`, um teste com banco grava no banco de
  `DATABASE_URL`.
- `seed` e `seed_once` exigem `refresh_database`, justamente para que um
  seeder de teste não grave no banco de desenvolvimento.

Esse desenho é o oposto do Laravel em PHP, onde o Specsfy recusa o trait
`RefreshDatabase`. Aqui a chamada é a proteção, e o `specsfy gate database`
recusa a suíte quando o projeto tem banco (`DATABASE_URL`, migrations em
`database/migrations/` ou feature `database-*`) e a chamada não aparece em
`src/testing.rs`.

## Migrations

- A migration é a função `pub async fn migrate(tx: &mut AnyTransaction<'_>)`.
  Use `&AnyConnection` só para o que não roda em transação.
- Não há `down`, `migrate:rollback` nem `migrate:reset`. A correção de uma
  migration já aplicada é outra migration.
- `migrate` e `migrate:fresh` pedem confirmação quando `APP_ENV` é
  `production` ou está vazio. Deploy usa `--force` e chama o binário
  compilado, não o comando `laravel`.
- `migrate:fresh` apaga toda tabela e view do banco, inclusive as que
  nenhuma migration criou, e em PostgreSQL também funções, tipos e
  sequências. Só serve a um banco local descartável e fica fora das tarefas
  do Specsfy.
- Tabelas do próprio framework entram por macro: `laravel::cache::tables!()`,
  `laravel::feature::table!()`, `laravel::queue::tables!()`,
  `laravel::session::table!()` e `laravel::workflow::tables!()`.

## Checklist por superfície

### HTTP

- Handler com as sete ações de recurso; ação fora do padrão vira recurso novo.
- Argumentos tipados: model pela rota (`post: Post`), corpo por `Valid<T>`,
  query por `Query<T>`, usuário por `Authenticated<User>` (ou `Auth<User>`
  quando visitante é aceito), serviço por `Inject<T>`.
- Resposta com `inertia::render`, `redirect!` ou JSON. Depois de `POST`,
  `PUT`, `PATCH` e `DELETE`, redirecionar.
- `use laravel::prelude::*;` em handlers e rotas; `prelude.md` lista o que
  entra.
- Duração escrita com os auxiliares `5.minutes()`, `30.seconds()`,
  `24.hours()`.
- Limite de taxa em login, redefinição de senha e verificação.

### Validação

- Regra com argumento entre parênteses: `max_length(255)`, `min_value(1)`,
  `unique(Post::title)`, `exists(Post::id)`.
- `Option<T>` para campo anulável; `Sometimes<T>` em `PATCH`, onde campo
  ausente mantém o valor e `null` o limpa.
- Em struct `#[laravel::query]`, campo com `Option<T>` ou `#[default]` cai
  no padrão quando o parâmetro vem vazio ou inválido.
- Regra reutilizada em `src/rules.rs` ou `src/rules/`.

### Models e queries

- `#[model]` na struct; `#[default]` em coluna com padrão no banco;
  `Option<T>` em coluna anulável.
- Relação por atributo `#[belongs_to]`, `#[has_many]`, `#[has_one]` ou
  `#[belongs_to_many]`.
- Gravação com `create!` e `update!`.
- SQL cru só com parâmetros vinculados; coluna de ordenação escolhida pelo
  usuário passa por lista de permitidas.

### Autorização

- `#[policy]` num bloco `impl PostPolicy` de uma struct unitária, ao lado do
  model. Toda função do bloco é uma ability; função auxiliar privada vai em
  outro bloco `impl` sem o atributo.
- Retorno `bool` no caso comum e `Access::allow()` ou `Access::deny("...")`
  quando a recusa precisa de mensagem.
- Um guard de sessão para um tipo `User`. Papel fica no `User` e é conferido
  na policy.
- `#[laravel::auth::page(...)]` só nas páginas de autenticação que a
  aplicação usa.

### Filas, workflows e agenda

- Job: struct com `#[derive(Queueable)]` e `impl` com `#[job]` e
  `pub async fn handle(self) -> laravel::Result<()>`.
- Fila em banco exige a migration de `laravel::queue::tables!()`; workflow
  exige `laravel::workflow::tables!()`, que o esqueleto não traz.
- Workflow determinístico entre repetições: efeito em `run.step`; espera com
  `run.sleep`.
- Agenda em `src/console/mod.rs` só despacha job ou chama função.
- Concorrência leve em processo, sem durabilidade: `laravel::task`.

### Testes

- Um arquivo por recurso em `tests/`, com `laravel::testing::prelude::*` e
  `#[laravel::test]`.
- URL por `route!(posts::show, &post)?`, sem caminho fixo em texto.
- Fake guardado em variável com nome antes da requisição.
- Registros criados no próprio teste com factory e estado nomeado.
- Tempo controlado por `app.travel`, `app.travel_to` ou `app.freeze_time`.
- Serviço do container trocado com `app.swap(...)` antes da requisição.
- Nos testes, todo job vai para a conexão `sync`, salvo com `queue::fake()`.

### Operação

- `cargo build --release` gera o binário em `target/release/`, com as
  migrations dentro. O deploy leva o binário, `public/`, `resources/` e
  `storage/`.
- Três processos: o binário sem argumentos serve HTTP, `queue:work` processa
  a fila e o cron chama `schedule:run` a cada minuto.
- Depois de trocar o binário: reiniciar o servidor e os workers e, com
  tarefa de menos de um minuto, rodar `schedule:interrupt`.
- `APP_ENV` vazio vale `production`.

## Fontes oficiais

- [Documentação do Laravel for Rust](https://laravel.com/rust/docs)
- [Instalação](https://laravel.com/rust/docs/installation)
- [Repositório do esqueleto](https://github.com/laravel/rust)
- [Repositório do framework](https://github.com/laravel/rust-framework)
- [Guia de atualização entre versões](https://github.com/laravel/rust-framework/blob/0.x/UPGRADE.md)
- [Testes](https://laravel.com/rust/docs/testing)
- [Migrations](https://laravel.com/rust/docs/migrations)
- [Deploy](https://laravel.com/rust/docs/deployment)
- [Inertia v3, lado do cliente](https://inertiajs.com/docs/v3)

Versões em 03/12/2026: esqueleto `laravel/rust` v0.1.3, crate `laravel-rust`
0.1, edição 2024 e Rust 1.99 no `Cargo.toml` do esqueleto. Confira o
`Cargo.toml` e o `Cargo.lock` do projeto antes de assumir qualquer uma delas.
