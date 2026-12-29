---
name: specsfy-specialist-rust
description: "Implementar, revisar e operar serviços web em Rust puro (sem Laravel for Rust) com axum, tokio, tower, sqlx com checagem de queries e migrations, erros tipados com IntoResponse, tracing, cargo test, cargo nextest, clippy e frontend React servido em produção. Use quando houver Cargo.toml com axum (sem laravel-rust) e a tarefa tocar src/, rotas, extractors, estado compartilhado, queries sqlx, migrations ou entrega da SPA React. Não use para projetos Laravel for Rust (laravel-rust no Cargo.toml): use specsfy-specialist-laravel-rust. Para componentes React em web/ use specsfy-specialist-react; para índices e planos Postgres use specsfy-specialist-postgres."
---

# Rust

Oriente a aplicação pela edição do Rust e pelas versões exatas de `axum`,
`tokio`, `tower`, `sqlx` e `tracing` declaradas em `Cargo.toml` e `Cargo.lock`.
Este especialista cobre **Rust puro** com `axum`. Se o `Cargo.toml` depender
de `laravel-rust`, esta skill não se aplica: use `specsfy-specialist-laravel-rust`.

## Quando usar

| Situação | Abra |
| --- | --- |
| Rotas `axum`, `tokio`, camadas `tower`/`tower-http`, `sqlx` (queries + migrations), erros tipados, `tracing` e `clippy` | [references/standards.md](references/standards.md) |
| Frontend React em `web/` servido em produção (`ServeDir` com fallback SPA ou assets embutidos), proxy Vite, sessão e contratos | [references/react.md](references/react.md) |
| `cargo test`, `cargo nextest` com JUnit, `sqlx::test` com banco isolado e fluxo vermelho-verde | [references/testing.md](references/testing.md) |

Não use para:

- Projetos Laravel for Rust (`laravel-rust` no `Cargo.toml`). Use
  `specsfy-specialist-laravel-rust`.
- Componentes, hooks e estado React em `web/src/`. Use
  `specsfy-specialist-react`; a fronteira HTTP, tipos JSON e entrega estática
  ficam aqui.
- Modelagem avançada de schema, índices e `EXPLAIN` PostgreSQL. Use
  `specsfy-specialist-postgres` e aplique o resultado nas migrations `sqlx`.
- Modelagem de ameaças ou revisão de segurança como tema principal. Combine
  com `specsfy-specialist-application-security`.

Combine com `specsfy-specialist-react` e `specsfy-specialist-typescript`
quando a tarefa alterar payloads JSON consumidos pela SPA em `web/`.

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
   `Especialista: specsfy-specialist-rust`. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre módulos em `src/`,
   migrations em `migrations/` (`sqlx`), estado `AppState`, rotas `axum` e
   entrega do frontend `web/dist/` em `### 8. Plano técnico`, e os contratos
   JSON (com `serde`) em `### 10. Interfaces e contratos`.

## Fluxo

1. Ler [references/standards.md](references/standards.md), `Cargo.toml` e
   `Cargo.lock` para confirmar a ausência de `laravel-rust`, a versão do
   `axum` (na 0.8 parâmetros de rota usam `{id}`, não `:id`), o banco usado no
   `sqlx` e a presença de `migrations/` e `.sqlx/`.
2. Definir o tipo de erro do domínio (`AppError` com `thiserror::Error` e
   `impl IntoResponse`) e os DTOs de entrada/saída (`serde::Deserialize` /
   `serde::Serialize`) antes de escrever handlers.
3. Quando a tarefa alterar tabelas ou colunas, criar a migration em
   `migrations/` (`sqlx migrate add -r <nome>`), escrever queries parametrizadas
   com `sqlx` e atualizar os metadados offline (`cargo sqlx prepare`) se o
   repositório usar compilação sem banco ativo.
4. Escrever primeiro o teste usando `tower::ServiceExt::oneshot` (ou
   `#[sqlx::test]` quando tocar banco) seguindo
   [references/testing.md](references/testing.md), observar a falha em
   vermelho e implementar a menor fatia que passa.
5. Montar as camadas `tower` / `tower-http` (`TraceLayer`, timeout, limite de
   corpo `DefaultBodyLimit`, shutdown limpo `with_graceful_shutdown`) e
   integrar a entrega da SPA React conforme [references/react.md](references/react.md).
6. Rodar `cargo test` (ou `cargo nextest run`), `cargo clippy --all-targets -- -D warnings`
   e `cargo fmt --check`, além do typecheck da SPA em `web/`.
7. Registrar impactos operacionais: novas migrations `sqlx`, variáveis de
   ambiente, limites do pool de conexões e imagem de produção multi-stage.

## Padrões

- Usar `axum::Router` com estado tipado (`State<AppState>` barato de clonar,
  ex.: `PgPool` ou `Arc<...>`) e sintaxe de rota da versão instalada (`/{id}`
  no axum 0.8+).
- Modelar erros de domínio com `thiserror` e implementar `axum::response::IntoResponse`
  no tipo de erro da aplicação: mapear `NotFound` (`404`), `Conflict` (`409`),
  `Validation` (`422`), `Unauthorized` (`401`) e registrar `500` via `tracing::error!`
  sem vazar erro cru do `sqlx` para o cliente.
- Proibir `.unwrap()` e `.expect(...)` em handlers, extractors e código de
  produção que lide com entrada externa ou I/O; propagar erros com `?`.
- Usar `sqlx` com consultas parametrizadas (`$1`, `$2` no Postgres; `?` no
  SQLite) e checagem em tempo de compilação (`sqlx::query!` / `query_as!`)
  com `.sqlx/` versionado quando o CI compilar offline; gerenciar schema com
  `sqlx::migrate!()` ou `sqlx migrate run`.
- Nunca bloquear o executor assíncrono do `tokio` com I/O síncrono ou CPU
  pesado (hash de senha Argon2/bcrypt, compressão): isolar em
  `tokio::task::spawn_blocking`.
- Configurar `tracing` + `tracing-subscriber` (formato JSON em produção,
  `EnvFilter` via `RUST_LOG`) e `tower_http::trace::TraceLayer` para registrar
  requisições com `request_id`, status e latência.
- Aplicar `DefaultBodyLimit`, `TimeoutLayer` e `with_graceful_shutdown`
  ouvindo `SIGINT`/`SIGTERM` no `axum::serve`.
- Servir o frontend React (`web/dist/`) em produção com
  `tower_http::services::ServeDir` e fallback `ServeFile::new("web/dist/index.html")`
  fora de `/api/*`, garantindo que rotas `/api/*` inexistentes devolvam `404`
  JSON e não HTML.

## Antipadrões

- Usar `specsfy-specialist-rust` em projeto com `laravel-rust` no `Cargo.toml`:
  Laravel for Rust tem convenções, testes e CLI próprios.
- Chamar `.unwrap()` em parse de JSON, header, UUID ou query de banco em
  handler: causa panic na task e interrompe a resposta.
- Usar `std::thread::sleep`, `std::fs::read` ou cálculo pesado de senha direto
  em `async fn`: trava threads do runtime `tokio` e degrada a latência global.
- Construir SQL por `format!("SELECT ... {}", input)`: abre SQL injection e
  anula a verificação do `sqlx`.
- Usar `Arc<Mutex<...>>` da biblioteca padrão (`std::sync::Mutex`) mantendo o
  lock atravessado em um `.await`: causa deadlock ou erro de `Send`; use lock
  curto fora de `.await` ou `tokio::sync::RwLock` quando realmente necessário.
- Servir `index.html` da SPA para caminhos sob `/api/*` inexistentes.

## Validação

- `cargo test` (ou `cargo nextest run`) com saída zero após observar o teste
  novo falhar em vermelho.
- `cargo clippy --all-targets -- -D warnings` sem avisos e `cargo fmt --check`
  limpo.
- Para cada endpoint alterado: cobrir requisição sem autenticação (`401`),
  acesso a recurso de outro tenant (`404`), JSON inválido/campos inválidos
  (`400`/`422`) e caminho feliz com persistência verificada.
- `sqlx migrate info` sem divergência entre `migrations/` e banco, e
  `cargo sqlx prepare --check` quando o projeto usar modo offline.
- `cargo build --release` compilando sem erro e `GET /healthz` respondendo
  `200 OK`.
- Não declarar o serviço seguro, livre de panics ou pronto para produção sem
  a saída real dos testes e do `clippy`.

## Skills relacionadas

- `specsfy-specialist-laravel-rust` para projetos Rust que usam o framework
  `laravel-rust` (não misturar com Rust puro).
- `specsfy-specialist-react` para componentes, hooks e estado da SPA em
  `web/src/`.
- `specsfy-specialist-typescript` para contratos de tipos consumidos pela SPA
  em `web/`.
- `specsfy-specialist-postgres` para schema, índices e `EXPLAIN` usados nas
  queries e migrations `sqlx`.
- `specsfy-specialist-application-security` para autenticação, autorização,
  Argon2, cookies e cabeçalhos HTTP.
- `specsfy-specialist-modeling` para entidades e invariantes antes de criar
  tipos de domínio e migrations.
- `specsfy-specialist-delivery` para Dockerfile multi-stage com binário
  release e deploy em Docker Swarm.
- `specsfy-specialist-observability` para exportação OpenTelemetry de traces
  e métricas a partir do `tracing`.
- `specsfy-specialist-testing` para E2E no navegador com Playwright e testes
  Vitest em `web/`.

Consulte [references/standards.md](references/standards.md) para estrutura,
`axum`, `tokio`, `tower`, `sqlx`, `tracing` e fontes oficiais;
[references/react.md](references/react.md) para SPA React em `web/`; e
[references/testing.md](references/testing.md) para `cargo test`, `nextest`,
JUnit e `#[sqlx::test]`.
