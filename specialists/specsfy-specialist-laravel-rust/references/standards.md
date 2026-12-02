# Padrões e referências Laravel Rust

Revisado em 2026-12-02 contra: documentação oficial do Laravel Rust `0.x`
(`laravel.com/rust/docs`: installation, development, structure, routing,
validation, models, model-relationships, migrations, authorization, testing,
deployment), página oficial `laravel.com/rust` e benchmark oficial
`laravel.com/blog/laravel-rust-benchmark`.

## Índice das referências

| Modo | Arquivo | Conteúdo |
| --- | --- | --- |
| app | [standards.md](standards.md) | este arquivo: estrutura, models tipados, validação, autorização, migrations, testes paralelos, operação, diagnóstico e fontes oficiais |
| app | [async-and-workflows.md](async-and-workflows.md) | matriz de decisão entre `task::try_join!`, `task::background`, `#[job]`, `#[workflow]`, eventos/Reverb e scheduler |
| packages | [packages.md](packages.md) | ficha por crate em `docs/packages/`, feature unification, `ServiceProvider` em `src/app.rs` e comandos Cargo |

## Estrutura, módulos e documentação da versão

- O Laravel Rust está em beta (`0.x`, exigindo Rust 1.99+): assinaturas e
  macros podem mudar entre releases antes da `1.0`. Nunca confie em memória ou
  em APIs de Laravel PHP.
- A crate `laravel-rust` embute a documentação Markdown exata da versão do
  `Cargo.lock`. Quando existir no projeto, execute
  `.agents/skills/writing-laravel-rust-apps/scripts/docs-path.sh` e consulte
  `<docs>/documentation.md` e o guia do recurso antes de escrever código.
- Preserve `[lib] name = "app"` em `Cargo.toml` mesmo ao renomear `[package]
  name`: testes em `tests/` e o framework importam o código como `app::...`.
- `src/app.rs` centraliza `configure()` (migrations, service providers, guard,
  rotas, middleware); `src/main.rs` serve HTTP sem argumentos ou executa
  comandos console; `src/testing.rs` reutiliza `configure()` com
  `for_testing(...)` e `refresh_database()`.
- Descoberta por atributo depende de o arquivo estar compilado: se faltar `mod`
  em `src/lib.rs` ou no `mod.rs` da pasta, Rust ignora o arquivo sem aviso e
  comandos, listeners, jobs, workflows ou serviços somem silenciosamente.

## Models, queries e N+1

- `#[model]` gera colunas fortemente tipadas verificadas em tempo de compilação
  (`Post::votes.gt(100)`, `Post::published_at.desc()`). Erros de tipo ou nome
  de coluna quebram o build antes de atingir o banco.
- Use `#[derive(Enum)]`, `#[derive(db::Json)]` e `#[embed(prefix = "...")]`
  para tipos de valor e structs embutidos, mantendo serialização e validação
  consistentes.
- Relacionamentos (`#[belongs_to]`, `#[belongs_to_many]`, etc.) em listagens
  exigem eager loading explícito. Nunca deixe N+1 passar sob a justificativa de
  que o runtime em Rust é rápido — latência de round-trip ao banco escala
  linearmente com a coleção.
- Em varreduras grandes, use chunking/streaming e paginação em vez de carregar
  a tabela inteira em memória.
- Mantenha a policy e a factory do model organizadas segundo a convenção já
  adotada no projeto (no mesmo arquivo do model ou em módulos dedicados,
  conforme o codebase existente).

## Validação e autorização

- Validação de payload HTTP usa structs com `#[laravel::input]` (ou
  `#[laravel::input(fills = Post)]` + `#[derive(Validate, Fill)]`) extraídos
  por `Valid<T>`; parâmetros de query lenientes usam `#[laravel::query]` com
  `Query<T>`.
- Controle de preenchimento em massa acontece em tempo de compilação via fill
  structs e `#[fill(skip)]` / `#[fill(column = "...")]`.
- Autorização deve ocorrer no servidor em toda ação e todo objeto:
  `#[validate(authenticated)]` ou `#[validate(authorize(PostPolicy::create))]`
  no input struct, `Authenticated<User>` no handler e `#[policy]` com
  `user.authorize(...)` verificado em tempo de compilação.
- Policy nunca deve apenas checar "usuário autenticado existe" para um registro
  específico: valide ownership/tenant sobre o registro alvo e compartilhe
  habilidades com o frontend Inertia apenas para UX, nunca como única barreira.

## Migrations e banco

- Migrations vivem em `database/migrations/` (um arquivo Rust por mudança), são
  forward-only e **compilam dentro do binário** via `build.rs`.
- Crie novas migrations com `laravel make:migration` (ou `cargo run --
  make:migration`) e confira com `laravel migrate:status`.
- Para mudanças incompatíveis em tabela grande, aplique `expand → migrar dado →
  contract`; nunca remova ou renomeie coluna em uso no mesmo deploy do binário
  que ainda a lê.
- Quando uma DDL exigir execução fora de transação (ex.: `CREATE INDEX
  CONCURRENTLY` no Postgres), configure a migration sem transação conforme o
  guia oficial de migrations e avalie o lock com `$specsfy-specialist-postgres`.
- Habilite apenas a feature de banco utilizada (`database-postgres`,
  `database-mysql` ou `database-sqlite`) em `Cargo.toml`.

## Testes paralelos e proteção do banco

- Testes de integração em `tests/` usam `#[laravel::test]` e executam a pilha
  real de rotas, middlewares, policies e handlers sem abrir porta de rede.
  Testes sem parâmetro `Application` rodam como unitários leves.
- Exija `.env.testing` com `APP_ENV=testing` e `DATABASE_URL` separado do
  `.env` (ou `.with_env("DATABASE_URL", ...)` em `src/testing.rs`) antes de
  rodar `cargo test`. Sem essa separação comprovada, não execute a suíte.
  (regra da casa)
- Com o banco de teste separado confirmado, use `.refresh_database()` em
  `src/testing.rs`: ele cria cópias numeradas (`<db>_1`, `<db>_2`, …) para
  execução paralela e envolve cada teste em uma transação nunca comitada.
- Consequências práticas do rollback por teste:
  - IDs auto-increment continuam avançando entre testes — asserte o ID retornado
    pela aplicação, nunca constantes como `1`.
  - Não execute DDL (como `CREATE TABLE`) dentro de testes (no MySQL isso faz
    commit implícito da transação).
  - Registros criados dentro do teste não são visíveis para processos externos;
    teste jobs, listeners e lógica agendada diretamente ou via fakes.
  - Cópias de banco são reconstruídas quando código/migrations mudam; se editar
    apenas um arquivo externo lido por migration, force rebuild com
    `touch src/app.rs && cargo test`.

## Operação, performance e build

- O Laravel Rust compila para um binário único `--release` (`target/release/<nome>`).
  No benchmark oficial em Laravel Cloud (dez/2026), entregou ~1.774 req/s de
  pico (18× sobre Laravel PHP), ~16 MB de RAM em 50 RPS (8× menos) e 154 ms de
  wake-from-sleep (4× mais rápido).
- Trade-off de compilação:
  - Cold release build em CI/Cloud é mais longo (~3m01s no benchmark oficial);
    evite `cargo build --release` local sem necessidade e deixe release builds
    para CI/deploy.
  - Em desenvolvimento local, `.cargo/config.toml` configura cache compartilhado
    (`build-dir = "{cargo-cache-home}/build/laravel-rust"`) e `Cargo.toml` usa
    `debug = "line-tables-only"` no app e `debug = false` em dependências,
    mantendo rebuild incremental em ~1.1s.
  - Use `cargo clean --workspace` para limpar apenas o app atual; `cargo clean`
    sem flags apaga o cache compartilhado de todos os projetos Laravel Rust da
    máquina.
- Artefatos obrigatórios ao lado do binário em produção:
  - `public/` (incluindo `public/build/` do `npm run build`);
  - `resources/views/` (views MiniJinja e root view `app.html`);
  - `storage/` (em produção multi-instância, use object storage/S3 para uploads);
  - `bootstrap/ssr/` quando `INERTIA_SSR=true` (`npm run build:ssr` + processo
    `node bootstrap/ssr/app.js`).
  - Se o process manager iniciar fora da raiz do app, defina `APP_BASE_PATH`.
- Configuração mínima de produção: `APP_ENV=production`, `APP_DEBUG=false`,
  `APP_KEY` exclusivo de produção (`./<app> key:generate --show`), `APP_URL`,
  `DATABASE_URL`, `SERVER_HOST=0.0.0.0` (em contêiner) e `trust_proxies` em
  `src/app.rs` atrás de load balancer.
- Resiliência do servidor:
  - Healthcheck nativo em `/up` (200 após boot);
  - Graceful shutdown controlado por `SERVER_SHUTDOWN_TIMEOUT` (padrão 20s —
    mantenha menor que o grace period do systemd/contêiner);
  - Limite de conexões TCP por `SERVER_MAX_CONNECTIONS` (padrão 8.192 — reduza
    em contêineres com pouca RAM, ex.: 512 MB).
- Deploy de migrations, workers e scheduler:
  - Rode `./<app> migrate --force` em uma única instância antes de expor o novo
    binário.
  - Reinicie `./<app> queue:work` a cada deploy (o worker roda o binário
    compilado).
  - Use um único cron chamando `./<app> schedule:run` a cada minuto e execute
    `./<app> schedule:interrupt` no deploy quando houver tarefas sub-minuto.

## Checklist por superfície

- **HTTP / Routing**: rotas em `src/routes/{web,api,channels}.rs`, handlers
  `async` finos, erros estruturados coerentes, `trust_proxies` e `/up`.
- **Domínio**: regras reutilizáveis em `src/actions/` ou `src/services/`
  testáveis sem transporte HTTP; módulos devidamente declarados com `mod`.
- **Models & Queries**: colunas tipadas, eager loading explícito, paginação ou
  chunking em listagens grandes e transações em operações compostas.
- **Validação & Autorização**: `#[laravel::input]`/`Valid<T>`, `#[policy]` por
  objeto/tenant e `Authenticated<User>`.
- **Assincronismo & Workflows**: escolha documentada entre `task::try_join!`,
  `task::background`, `#[job]` e `#[workflow]` (ver
  [async-and-workflows.md](async-and-workflows.md)).
- **Frontend Inertia**: `inertia::render`, `inertia::defer`, `inertia::lazy` e
  `.live()` com Reverb quando a tela pedir atualização em tempo real; contratos
  de UI alinhados a `$specsfy-specialist-interface`.
- **Testes**: `#[laravel::test]` cobrindo feliz, negado, inválido e falha,
  com `.env.testing` separado.
- **Operação**: binário `--release`, assets + `resources/views/`, `APP_DEBUG=false`,
  `migrate --force`, workers reiniciáveis e features Cargo mínimas.

## Comandos de diagnóstico e verificação

- `laravel dev` — sobe servidor HTTP, queue worker e Vite juntos com reload.
- `laravel route:list` (ou `cargo run -- route:list`) — confirma rotas,
  métodos, middlewares e handlers compilados.
- `laravel list` — lista todos os comandos console descobertos no binário.
- `laravel migrate:status` — verifica quais migrations já rodaram no ambiente.
- `laravel queue:failed` / `laravel queue:retry` — inspeciona e reprocessa jobs
  falhos somente após corrigir a causa raiz.
- `laravel reverb:start` — inicia servidor WebSocket local (quando a feature
  `reverb` estiver habilitada).
- `cargo test` (ou `cargo test <filtro>`) — executa testes paralelos.
- `cargo fmt --check` e `cargo clippy --all-targets` — garante formatação e
  lints Rust sem avisos ignorados.
- `npm run types:check` e `npm run check` — valida TypeScript, lint e
  formatação do frontend Inertia/Vite.
- `cargo clean --dry-run` e `cargo clean --workspace` — inspeciona e limpa
  artefatos locais sem destruir o cache compartilhado.

## Fontes oficiais

- [Laravel Rust — visão geral](https://laravel.com/rust)
- [Benchmark oficial Laravel Rust (18× throughput)](https://laravel.com/blog/laravel-rust-benchmark)
- [Installation](https://laravel.com/rust/docs/installation)
- [Development e AI agents](https://laravel.com/rust/docs/development)
- [Directory Structure](https://laravel.com/rust/docs/structure)
- [Deployment](https://laravel.com/rust/docs/deployment)
- [Routing](https://laravel.com/rust/docs/routing)
- [Validation](https://laravel.com/rust/docs/validation)
- [Models](https://laravel.com/rust/docs/models) e [Model Relationships](https://laravel.com/rust/docs/model-relationships)
- [Migrations](https://laravel.com/rust/docs/migrations)
- [Authorization](https://laravel.com/rust/docs/authorization)
- [Inertia](https://laravel.com/rust/docs/inertia)
- [Testing](https://laravel.com/rust/docs/testing)

Versão de referência em 02/12/2026: Laravel Rust `0.x` (beta público lançado em
01/12/2026, requer Rust 1.99+). Sempre confirme a versão exata em `Cargo.lock`
e consulte os guias Markdown embutidos na crate antes de assumir assinaturas.
