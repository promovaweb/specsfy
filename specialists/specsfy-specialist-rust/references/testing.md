# Testes em Rust

## Comandos e relatórios legíveis por máquina

- **Padrão (`cargo test`)**: formato `cargo-test-text` no catálogo do Specsfy.
  ```bash
  cargo test
  ```
- **Nextest (`cargo nextest`)**: execução paralela por processo e suporte
  nativo a JUnit XML (`cargo-nextest-junit` no catálogo do Specsfy), configurado
  em `.config/nextest.toml`:
  ```toml
  [profile.ci.junit]
  path = "junit.xml"
  ```
  Execução:
  ```bash
  cargo nextest run --profile ci
  ```

## Fluxo vermelho-verde

1. Escreva o teste de rota chamando `app.oneshot(Request::builder()...)` (via
   `tower::ServiceExt`) para exercitar roteamento, extractors, middleware e
   `IntoResponse` sem abrir porta TCP.
2. Execute o teste focado (`cargo test customers_`) e confirme a falha pelo
   motivo esperado.
3. Implemente a menor fatia até passar.
4. Rode `cargo test` (ou `cargo nextest run`), `cargo clippy --all-targets -- -D warnings`
   e `cargo fmt --check`.

## Banco isolado em testes

- Com `sqlx`, use a macro `#[sqlx::test]` (com atributo `migrations = "./migrations"`):
  o `sqlx` cria automaticamente um banco isolado por teste a partir de
  `DATABASE_URL` de teste, aplica as migrations e limpa o banco após a execução.
- Para SQLite, prefira banco em memória (`sqlite::memory:`) ou arquivo em
  diretório temporário, aplicando `sqlx::migrate!()` no setup do teste.
- Nunca aponte `DATABASE_URL` de desenvolvimento ou produção para `cargo test`.

## Cobertura mínima por recurso

- Acesso sem autenticação (`401`) e acesso a recurso de outro tenant (`404`).
- JSON malformado (`400`) e violação de regra de entrada (`422` com `fields`).
- Caminho feliz conferindo status, cabeçalho `content-type`, corpo JSON e
  estado persistido.
- Ausência de `panic` em entradas extremas (strings vazias, unicode, payload
  acima do `DefaultBodyLimit`).
