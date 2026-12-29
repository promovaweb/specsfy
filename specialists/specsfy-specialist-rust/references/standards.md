# Padrões e referências Rust

Confira sempre `Cargo.toml` e `Cargo.lock` antes de escrever código: `axum`
0.8 mudou a sintaxe de parâmetros de rota para `/{id}` e `sqlx` 0.8/0.9
possuem features específicas por banco e runtime (`runtime-tokio`).

## Estrutura do projeto

| Caminho | Responsabilidade |
| --- | --- |
| `src/main.rs` | Inicialização de `tracing`, config, pool `sqlx`, `axum::serve` e shutdown limpo |
| `src/lib.rs` | Montagem do `Router` e `AppState` exportados para testes de integração |
| `src/error.rs` | `AppError` com `thiserror` e `impl IntoResponse` |
| `src/routes/<dominio>.rs` | Handlers HTTP, extractors e DTOs `serde` |
| `src/domain/<dominio>.rs` | Regras de negócio, validações e tipos fortes |
| `migrations/` | Migrations SQL versionadas do `sqlx` |
| `.sqlx/` | Metadados offline gerados por `cargo sqlx prepare` (quando usado) |
| `tests/` | Testes de integração exercitando o `Router` real |
| `web/` | SPA React com Vite (`web/src/pages/`, `web/src/components/`, `web/dist/`) |

## Decisões recomendadas e quando trocar

| Área | Escolha recomendada | Quando trocar |
| --- | --- | --- |
| Framework HTTP | `axum` + `tokio` + `tower` | Mantenha `actix-web` se o repositório já o utilizar em produção. |
| Banco e migrations | `sqlx` (queries tipadas + `sqlx migrate`) | Considere `sea-orm` ou `diesel` apenas se o projeto já padronizou ORM e precisa de query building dinâmico extenso. |
| Logs e telemetria | `tracing` + `tracing-subscriber` | Adicione `tracing-opentelemetry` junto com `specsfy-specialist-observability` para traces distribuídos. |
| Runner de testes | `cargo test` como base; `cargo nextest` para execução paralela e JUnit XML | Use `cargo nextest` no CI quando a suíte crescer ou quando precisar de relatório JUnit XML nativo. |

## Regras por superfície

### `axum`, `tokio` e `tower`

- Exponha uma função `build_router(state: AppState) -> Router` em `src/lib.rs`
  para que `main.rs` e `tests/` usem exatamente a mesma árvore de rotas e
  camadas `tower`.
- Aplique `DefaultBodyLimit::max(1024 * 1024)`, `TimeoutLayer` e `TraceLayer`
  na montagem do `Router`.
- Implemente `with_graceful_shutdown` aguardando `tokio::signal::ctrl_c()` e
  `SIGTERM` (em Unix) antes de encerrar o processo e fechar o pool `sqlx`.
- Separe trabalho bloqueante (Argon2, PDF, imagem) em
  `tokio::task::spawn_blocking`.

### Erros tipados

- Centralize falhas em um enum `AppError` com `#[derive(Debug, thiserror::Error)]`.
- No `impl IntoResponse for AppError`, devolva JSON uniforme
  (`{ "error": "...", "fields": ... }`) e registre detalhes internos apenas
  via `tracing::error!`.
- Nunca inclua stack trace nem mensagem interna do `sqlx::Error` na resposta
  HTTP.

### `sqlx` e migrations

- Use `PgPoolOptions::new().max_connections(...)` (ou `SqlitePoolOptions`)
  criado uma vez na inicialização e compartilhado via `State<AppState>`.
- Em consultas checadas em compilação (`sqlx::query_as!`), mantenha
  `cargo sqlx prepare` atualizado para permitir `SQLX_OFFLINE=true` no CI e no
  build Docker.
- Toda escrita composta usa transação (`let mut tx = pool.begin().await?; ... tx.commit().await?;`).

## Comandos

| Finalidade | Comando |
| --- | --- |
| Desenvolvimento | `cargo run` |
| Testes padrão | `cargo test` |
| Testes paralelos com nextest | `cargo nextest run` |
| Lint estrito | `cargo clippy --all-targets -- -D warnings` |
| Formatação | `cargo fmt --check` |
| Migrations | `sqlx migrate run` e `sqlx migrate info` |
| Build release | `cargo build --release` |

## Fontes oficiais

- [Documentação do Rust](https://doc.rust-lang.org/)
- [axum](https://docs.rs/axum/latest/axum/)
- [tokio](https://tokio.rs/tokio/tutorial)
- [tower e tower-http](https://docs.rs/tower-http/latest/tower_http/)
- [sqlx](https://docs.rs/sqlx/latest/sqlx/)
- [tracing](https://docs.rs/tracing/latest/tracing/)
- [cargo-nextest](https://nexte.st/)
- [Clippy](https://doc.rust-lang.org/clippy/)
