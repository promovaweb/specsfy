# Rust

O especialista Rust orienta serviços web em **Rust puro** (sem o framework
Laravel for Rust), construídos com `axum`, `tokio`, `tower`, `sqlx` com
checagem de queries e migrations, erros tipados com `IntoResponse`, `tracing`,
testes com `cargo test` ou `cargo nextest`, `clippy` e entrega do frontend
React em produção.

## Quando usar

- O projeto tem `Cargo.toml` com `axum` e **sem** `laravel-rust`.
- A tarefa cria ou altera rotas `axum`, extractors, `AppState`, camadas
  `tower`, queries ou migrations `sqlx`, erros tipados ou `tracing`.
- A tarefa serve a SPA React de `web/dist/` pelo servidor Rust em produção.
- Você precisa revisar bloqueios no runtime `tokio`, tratamento de erros sem
  `unwrap()` ou alertas do `clippy`.

Se o `Cargo.toml` depender de `laravel-rust`, use o especialista
[Laravel for Rust](laravel-rust.md). Componentes React em `web/src/` ficam com
o especialista React.

## Como ele trabalha

1. Confirma em `Cargo.toml` e `Cargo.lock` a ausência de `laravel-rust`, a
   versão do `axum`, o driver do `sqlx`, `migrations/` e `.sqlx/`.
2. Define o enum de erro (`AppError` com `thiserror` e `IntoResponse`) e os
   DTOs `serde` antes de escrever os handlers.
3. Cria migrations `sqlx` e queries parametrizadas (com modo offline `.sqlx/`
   quando o CI compila sem banco).
4. Escreve primeiro o teste com `tower::ServiceExt::oneshot` (ou `#[sqlx::test]`),
   vê a falha em vermelho e implementa a menor fatia até passar.
5. Configura camadas `tower-http` (`TraceLayer`, `TimeoutLayer`,
   `DefaultBodyLimit`), shutdown limpo e entrega estática da SPA em `web/dist/`.
6. Executa `cargo test` (ou `cargo nextest run`),
   `cargo clippy --all-targets -- -D warnings` e `cargo fmt --check`.
7. Registra impactos operacionais de migrations, pool `sqlx` e build release.

## Padrões aplicados

- `Router` e `AppState` exportados em `src/lib.rs` para compartilhar exatamente
  o mesmo app entre `main.rs` e `tests/`.
- Erros de domínio tipados com `thiserror` + `IntoResponse`, sem `.unwrap()`
  nem `.expect()` em handlers.
- Queries `sqlx` parametrizadas e migrations versionadas em `migrations/`.
- Operações bloqueantes isoladas em `tokio::task::spawn_blocking`.
- Logs estruturados via `tracing` e `tower_http::trace::TraceLayer`.
- SPA React em `web/dist/` servida com `ServeDir` + fallback `index.html` fora
  de `/api/*`, mantendo `404` JSON para rotas de API inexistentes.

## Erros que ele evita

- Confundir Rust puro com projeto Laravel for Rust (`laravel-rust`).
- Usar `.unwrap()` em entrada externa ou I/O dentro de handlers.
- Bloquear threads do `tokio` com I/O síncrono ou cálculo pesado de senha.
- Montar SQL por `format!` em vez de parâmetros do `sqlx`.
- Manter lock de `std::sync::Mutex` atravessando um `.await`.

## Como conferir o resultado

- `cargo test` (ou `cargo nextest run --profile ci` com JUnit XML) passa após
  o teste novo falhar em vermelho.
- `cargo clippy --all-targets -- -D warnings` e `cargo fmt --check` saem limpos.
- `sqlx migrate info` e `cargo sqlx prepare --check` (quando usado) conferem.
- `cargo build --release` compila e `GET /healthz` responde `200 OK`.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-rust --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [Laravel for Rust](laravel-rust.md) atende projetos Rust que usam
  `laravel-rust`.
- [React](react.md) e [TypeScript](typescript.md) cuidam da SPA em `web/src/`.
- [PostgreSQL](postgres.md) cuida de índices, modelagem e planos de consulta.
- [Segurança de Aplicações](application-security.md) aprofunda autenticação,
  autorização e cabeçalhos HTTP.
- [Modelagem](modeling.md) define entidades e invariantes de domínio.
- [Entrega](delivery.md) cuida do build multi-stage release e deploy em Docker
  Swarm.
- [Observabilidade](observability.md) exporta métricas e traces OpenTelemetry.
- [Testes](testing.md) cobre Playwright E2E e Vitest em `web/`.

## Referência técnica

As instruções completas que o agente segue estão no
[SKILL.md do especialista](../../../specialists/specsfy-specialist-rust/SKILL.md),
com detalhes de padrões, integração React e testes na pasta `references/`.
