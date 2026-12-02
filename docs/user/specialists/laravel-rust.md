# Laravel Rust

O especialista Laravel Rust orienta o agente em aplicações Laravel Rust (Tokio
e Axum), do roteamento aos testes paralelos e workflows duráveis, e na entrada
de crates Cargo e pacotes Laravel Rust no projeto. Ele lê a documentação
Markdown embutida na versão exata do `Cargo.lock`, protege o banco de
desenvolvimento durante a suíte de testes e mantém uma ficha de uso para cada
dependência em `docs/packages/`.

## Quando usar

- O repositório tem `Cargo.toml` com a crate `laravel-rust`.
- A tarefa altera `src/app.rs`, rotas, handlers, `#[model]`, `#[policy]`,
  `#[laravel::input]`, `#[job]`, `#[workflow]`, eventos/Reverb, Inertia,
  migrations em Rust ou testes `#[laravel::test]`.
- Você quer revisar um pull request Laravel Rust, escolher entre
  `task::try_join!`, `task::background`, `#[job]` e `#[workflow]`, ou preparar o
  build `--release` para produção.
- Você recebeu um crate Cargo ou pacote Laravel Rust por URL GitHub ou nome,
  uma ficha de uso está ausente ou `Cargo.toml`, `Cargo.lock` e
  `docs/packages/` estão fora de sincronia.

Aplicações Laravel PHP (`artisan`, `laravel/framework`, Composer) ficam com o
especialista [Laravel](laravel.md). A escolha de schema, índice e plano de
query fica com [PostgreSQL](postgres.md) ou [MySQL](mysql.md). Projetos Rust
sem `laravel-rust`, pacotes npm e publicação de crates no crates.io ficam fora
deste especialista.

## Como ele trabalha

1. Lê `AGENTS.md`, `Cargo.toml` e `Cargo.lock` para confirmar a versão de Rust
   (1.99+), a versão de `laravel-rust` (`0.x`) e as Cargo features habilitadas.
2. Executa `.agents/skills/writing-laravel-rust-apps/scripts/docs-path.sh`
   quando presente no projeto para ler os guias Markdown exatos da versão
   instalada no `Cargo.lock`.
3. Identifica se a tarefa envolve a aplicação em execução ou a integração de um
   crate Cargo / pacote Laravel Rust.
4. Confere os pacotes instalados nos manifests e em `.specsfy/PACKAGES.md`
   quando disponível.
5. Registra a consequência operacional quando a ação exigir autorização externa.

## Aplicação Laravel Rust

1. Mapeia a requisição de `src/routes/` e `src/http/handlers/` até domínio,
   `src/models/`, efeitos assíncronos e resposta, preservando `[lib] name = "app"`.
2. Garante que todo novo módulo (`jobs`, `workflows`, `listeners`, `policies`,
   `services`) seja declarado com `mod` em `src/lib.rs` e no `mod.rs` da pasta.
3. Define autorização (`Authenticated<User>`, `#[policy]`), validação
   (`#[laravel::input]`/`Valid<T>`), transação, idempotência e primitiva
   assíncrona (`task::try_join!`, `task::background`, `#[job]` ou `#[workflow]`).
4. Escreve o teste focal em `tests/` com `#[laravel::test]`, confirma RED com
   banco de teste separado, implementa a menor fatia verde e refatora.
5. Para mudanças de schema, exige a tarefa `[MIGRATION]`, gera a migration em
   `database/migrations/` com `laravel make:migration`, confirma a recompilação
   via `build.rs` e valida `laravel migrate:status`.
6. Executa `cargo test`, `cargo fmt --check`, `cargo clippy --all-targets` e,
   quando houver frontend Inertia, `npm run types:check` e `npm run check`.
7. Verifica o empacotamento do binário `--release` com `public/`,
   `resources/views/`, `storage/`, `APP_DEBUG=false`, `trust_proxies`, `/up`,
   `migrate --force` em instância única e reinício dos workers `queue:work`.

## Crates Cargo e pacotes Laravel Rust

1. Confirma a raiz do projeto e identifica o crate ou normaliza a URL HTTPS do
   GitHub para `github.com/<organização>/<repositório>`.
2. Consulta `Cargo.toml`, README, Cargo features, `ServiceProvider` e exemplos,
   conferindo compatibilidade com Rust e `laravel-rust` no `Cargo.lock` e
   evitando feature unification indesejada.
3. Reaproveita o crate quando já está instalado, sem repetir `cargo add`.
4. Com autorização, executa `cargo add <crate>` (com `--dev` ou
   `--no-default-features --features ...` conforme necessário) e registra o
   `ServiceProvider` em `src/app.rs` quando for pacote Laravel Rust.
5. Mantém `docs/packages/<crate>.md` e o índice `docs/packages/README.md`,
   alinhados com `.specsfy/PACKAGES.md`.

## Testes sem perder o banco de desenvolvimento

`cargo test` só roda quando `.env.testing` (com `APP_ENV=testing` e
`DATABASE_URL` separado) ou `.with_env("DATABASE_URL", ...)` em `src/testing.rs`
comprova que a suíte não aponta para o banco de desenvolvimento. Com essa
separação garantida, o projeto aproveita `.refresh_database()` nativo do
Laravel Rust — que cria cópias numeradas isoladas para execução paralela e
executa cada teste dentro de uma transação com rollback. Comandos destrutivos
sobre o banco de desenvolvimento continuam proibidos.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-laravel-rust --agent universal --copy --full-depth
```

## Especialistas relacionados

- [Laravel](laravel.md) atende aplicações Laravel PHP (`artisan` e Composer).
- [Interface](interface.md) e [React](react.md) orientam telas, design system e
  componentes servidos por Inertia.
- [Modelagem](modeling.md) define entidades, relações e ciclo de vida.
- [PostgreSQL](postgres.md) e [MySQL](mysql.md) cuidam de schema, índices e
  planos de query.
- [Supabase](supabase.md) entra quando o Postgres é gerenciado pelo Supabase.
- [Segurança de Aplicações](application-security.md) revisa autenticação,
  autorização entre tenants e auditoria.
- [Redis](redis.md) entra quando cache, fila, broadcasting ou lock usam Redis.
- [Docker](docker.md) empacota o binário `--release` e os diretórios de runtime.
- [Observabilidade](observability.md) instrumenta tracing, filas e workflows.
- [Testes](testing.md) complementa com E2E e testes de componentes frontend.
- [Pesquisa](research.md) compara documentação e versões `0.x` quando a crate
  instalada não esclarece uma dúvida.

## Referência técnica

As instruções completas que o agente segue estão no
[SKILL.md do especialista](../../../specialists/specsfy-specialist-laravel-rust/SKILL.md),
com padrões e diagnóstico em `references/standards.md`, matriz assíncrona em
`references/async-and-workflows.md` e contrato de crates em
`references/packages.md`.
