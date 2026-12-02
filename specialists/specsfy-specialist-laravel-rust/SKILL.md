---
name: specsfy-specialist-laravel-rust
description: "Implementar, revisar e operar aplicações Laravel Rust (modo app: rotas e handlers Axum/Tokio, models tipados, migrations compiladas, validação, autorização, concorrência, filas, workflows duráveis, Reverb/Inertia e testes paralelos) e integrar crates Cargo e pacotes Laravel Rust (modo packages: leitura do repositório, instalação autorizada, ServiceProvider em src/app.rs e fichas em docs/packages/). Use quando o projeto tem `Cargo.toml` com `laravel-rust` e a tarefa toca `src/app.rs`, rotas, handlers, `#[model]`, `#[laravel::input]`, `#[policy]`, `#[job]`, `#[workflow]`, `database/migrations/`, `#[laravel::test]` ou dependências Cargo. Não use para Laravel PHP (`$specsfy-specialist-laravel`), Rust sem Laravel ou publicação no crates.io; para schema e query use `$specsfy-specialist-postgres`; para Supabase use `$specsfy-specialist-supabase`; para segurança use `$specsfy-specialist-application-security`; para comparar versões use `$specsfy-specialist-research`."
---

# Laravel Rust

Oriente a aplicação Laravel Rust pelo contrato real do projeto: versão de
`laravel-rust` no `Cargo.lock`, features Cargo habilitadas no `Cargo.toml`,
documentação Markdown embutida na crate instalada, convenções de módulos em
`src/` e pacotes que a aplicação realmente usa. O modo app cobre o runtime
assíncrono em Tokio e Axum. O modo packages cobre a integração de crates Cargo
e pacotes Laravel Rust.

## Quando usar

| Situação | Modo | Abra |
| --- | --- | --- |
| Rotas, handlers, `#[model]`, `#[policy]`, `#[laravel::input]`, `Valid<T>`, migrations em Rust, Inertia/Reverb, `#[laravel::test]`, build ou operação do binário | app | [Padrões e checklist por superfície](references/standards.md) |
| Concorrência com `task::try_join!`, `task::background`, filas `#[job]`, workflows duráveis `#[workflow]`, eventos `#[listener]` ou tarefas agendadas | app | [Concorrência, filas e workflows duráveis](references/async-and-workflows.md) |
| URL do GitHub ou crate Cargo para aplicação Laravel Rust, ficha ausente ou `Cargo.toml`, `Cargo.lock` e `docs/packages/` fora de sincronia | packages | [Fichas, fontes e comandos Cargo](references/packages.md) |

Não use para:

- Aplicações Laravel PHP (`artisan`, `laravel/framework`, Composer, Octane).
  Use `$specsfy-specialist-laravel`.
- Projetos Rust sem `laravel-rust`, pacotes npm ou publicação de crate no
  crates.io. O modo packages cobre apenas dependências Cargo de uma aplicação
  Laravel Rust.
- Escolha pura de schema, índice ou plano de query. Use
  `$specsfy-specialist-postgres` (ou `$specsfy-specialist-mysql`) e traga o
  resultado para as migrations e models tipados.
- Postgres gerenciado por Supabase, onde a RLS substitui parte da autorização
  de aplicação. Use `$specsfy-specialist-supabase`.
- Autenticação, upload ou trilha de auditoria como assunto principal. Combine
  com `$specsfy-specialist-application-security`.
- Decisão de telas, design system e componentes React/Tailwind do frontend
  Inertia. Combine com `$specsfy-specialist-interface` e
  `$specsfy-specialist-react`.
- Comparar versões, changelogs e documentação de terceiros. Use
  `$specsfy-specialist-research` e registre a conclusão aqui.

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
   `.specsfy/RULES.md`. Ao tocar migrations, models ou dado persistido, leia
   também `.specsfy/DATABASE.md`; ao receber crate Cargo ou pacote Laravel Rust,
   leia `.specsfy/PACKAGES.md`.
2. Siga o modo indicado na spec ou na tarefa, no formato
   `Especialista: $specsfy-specialist-laravel-rust (app|packages)`. Sem
   indicação, escolha o modo pelo "Quando usar" acima.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `$specsfy-03-specify`, `$specsfy-04-validate`, `$specsfy-05-tasks` e
   `$specsfy-06-implement`.
5. No modo packages, registre a ficha em `docs/packages/` e alinhe
   `.specsfy/PACKAGES.md` antes de fechar a tarefa; no modo app, quando a
   fase trabalhar o plano técnico da spec, leve migrations e models para as
   subseções `Migrations` e `Models` da seção 8, além das Cargo features
   necessárias em `Cargo.toml`.

## Fluxo

1. Ler `AGENTS.md`, `Cargo.toml` e `Cargo.lock` para confirmar versão do Rust
   (1.99+), versão de `laravel-rust` (linha `0.x` em evolução rápida) e as
   Cargo features habilitadas (`database-postgres`, `database-mysql`,
   `database-sqlite`, `redis`, `s3`, `sqs`, `reverb`) antes de supor qualquer
   API por memória.
2. Quando `.agents/skills/writing-laravel-rust-apps/scripts/docs-path.sh`
   existir no projeto, executá-lo para localizar e ler os guias Markdown
   embutidos na crate exata do `Cargo.lock` antes de propor assinaturas,
   macros ou atributos.
3. Identificar se o pedido trata da aplicação em execução ou da integração de
   uma dependência Cargo.
4. Conferir o que está instalado em `.specsfy/PACKAGES.md` quando disponível e
   nos manifests (`Cargo.toml`, `Cargo.lock`). No modo app, consultar
   `docs/packages/` apenas quando o diretório existir ou o pedido envolver um
   pacote.
5. Executar o fluxo do modo escolhido e registrar a consequência operacional
   quando a ação exigir autorização externa.

### Modo app

1. Ler [references/standards.md](references/standards.md) e mapear o fluxo da
   requisição desde `src/routes/` e `src/http/handlers/` até domínio
   (`src/actions/` ou `src/services/`), `src/models/`, efeitos assíncronos e
   resposta (Inertia, view MiniJinja ou JSON), preservando o nome `[lib] name
   = "app"` em `Cargo.toml`.
2. Localizar convenções irmãs no projeto (organização de handlers,
   `#[laravel::input]`, `#[policy]`, factories e `src/app.rs`) e seguir o
   padrão existente em vez de introduzir outra camada.
3. Declarar todo novo módulo (`jobs`, `workflows`, `listeners`, `policies`,
   `services`) em `src/lib.rs` e no respectivo `mod.rs`: Rust ignora arquivos
   não declarados sem emitir aviso, e atributos como `#[job]`, `#[listener]` e
   `#[workflow]` deixam de ser descobertos silenciosamente.
4. Definir autorização (`Authenticated<User>`, `#[validate(authorize(...))]`
   ou `#[policy]`), validação (`#[laravel::input]`/`Valid<T>`), transação,
   idempotência e mecanismo assíncrono antes de escrever código. Quando a
   tarefa envolver paralelismo, filas, eventos ou processos duráveis, ler
   [references/async-and-workflows.md](references/async-and-workflows.md) antes
   de escolher entre `task::try_join!`, `task::background`, `#[job]` e
   `#[workflow]`.
5. Escrever o teste focal em `tests/` com `#[laravel::test]` (confirmando RED
   com banco de teste separado), implementar a menor fatia que compila e fica
   verde e então refatorar.
6. Se a tarefa criar ou alterar schema, tabela, coluna, índice, relação ou
   model persistente, exigir a tarefa `[MIGRATION]`, gerar a migration em
   `database/migrations/` com `laravel make:migration` (ou `cargo run --
   make:migration`), confirmar que `build.rs` recompila as migrations no
   binário e validar `laravel migrate:status` no banco de teste.
7. Inspecionar as queries geradas e o eager loading quando cardinalidade ou
   latência importarem, delegando plano de execução e índices ao especialista
   do banco (`$specsfy-specialist-postgres` ou `$specsfy-specialist-mysql`).
8. Executar `cargo test`, `cargo fmt --check`, `cargo clippy --all-targets` e,
   quando o projeto tiver frontend Inertia/Vite, `npm run types:check` e
   `npm run check` antes de concluir.
9. Verificar impacto operacional do binário `--release` (build em produção,
   diretórios de runtime `public/`, `resources/views/`, `storage/`,
   `APP_DEBUG=false`, `trust_proxies`, `/up`, `migrate --force` em instância
   única, reinício de `queue:work` e `schedule:interrupt`).

### Modo packages

1. Ler [references/packages.md](references/packages.md), confirmar a raiz do
   projeto e identificar o crate Cargo ou normalizar a URL HTTPS do GitHub para
   `github.com/<organização>/<repositório>` (aceitando somente letras
   minúsculas, números, ponto, sublinhado ou hífen).
2. Consultar no repositório ou crate o `Cargo.toml`, o README, a documentação
   de configuração, as Cargo features, o `ServiceProvider` (quando for pacote
   Laravel Rust) e os exemplos. Separar o que a fonte declara, o que o projeto
   local mostra e o que ainda não foi confirmado.
3. Verificar compatibilidade com a versão de Rust e de `laravel-rust` no
   `Cargo.lock`. Conferir se o pacote exige `default-features = false` ou
   features específicas para não acionar feature unification indesejada
   (puxando Inertia ou MiniJinja sem necessidade). Se o repositório não expuser
   um crate Cargo compatível, parar antes de alterar o projeto e explicar a
   lacuna.
4. Procurar o crate em `Cargo.toml`, `Cargo.lock` e no código. Se já estiver
   instalado, reutilizá-lo sem executar outro `cargo add`.
5. Quando o crate ainda não existir e a solicitação autorizar a instalação,
   executar na raiz do projeto `cargo add <crate>` (ou com `--dev` somente
   para dependência de teste/desenvolvimento, ou `--no-default-features
   --features ...` quando aplicável). Dependências via `git` ou `path` exigem
   autorização específica.
6. Quando for pacote Laravel Rust, registrar o `ServiceProvider` em
   `src/app.rs` e conferir se há migrations, rotas, views ou assets embutidos
   antes de rodar qualquer comando adicional.
7. Criar ou atualizar `docs/packages/<crate>.md` com nome do crate, versão do
   `Cargo.lock`, URL do repositório/crates.io, features habilitadas,
   finalidade, instalação, registro em `src/app.rs`, uso observado no projeto,
   testes e fontes consultadas. Preservar notas humanas fora da seção
   gerenciada.
8. Criar ou atualizar `docs/packages/README.md` como índice das dependências
   diretas do `Cargo.toml`, separando `[dependencies]` e `[dev-dependencies]`,
   com versão do lockfile, finalidade curta e link para cada ficha. Apontar
   para `.specsfy/PACKAGES.md` para a relação completa com transitivas.

## Padrões

- Compilar e operar a aplicação como binário nativo `--release` sobre o runtime
  assíncrono Tokio/Axum; não introduzir camadas de runtime PHP nem bloquear
  threads assíncronas com I/O síncrono ou CPU pesada sem isolar em tarefa
  bloqueante.
- Manter handlers finos: validação e preenchimento em structs
  `#[laravel::input]`/`Valid<T>` e `#[laravel::query]`/`Query<T>`, autorização
  em `#[policy]`/`Authenticated<User>` e regra de negócio reutilizável no
  boundary do projeto (`src/actions/` ou `src/services/`).
- Aproveitar checagem em tempo de compilação: colunas tipadas (`Post::votes.gt(100)`),
  `#[derive(Enum)]`, `#[derive(db::Json)]`, `#[embed]` e `user.authorize(...)`
  em vez de strings soltas de coluna ou SQL dinâmico sem necessidade.
- Carregar relações com eager loading explícito em listagens e selecionar/paginar
  ou fazer chunking/streaming em tabelas grandes; nunca aceitar N+1 sob o
  argumento de que "em Rust está rápido".
- Declarar todo módulo com atributos (`#[job]`, `#[workflow]`, `#[listener]`,
  `#[command]`, `#[singleton]`, `#[bind]`) em `src/lib.rs` e `mod.rs`, tornando
  `pub` o que os testes de integração em `tests/` precisam importar.
- Em `#[workflow]`, manter `handle` determinístico e colocar todo efeito
  colateral externo, chamada de rede, geração aleatória ou leitura não
  determinística dentro de `run.step(...)` com nomes estáveis para runs em
  andamento.
- Em `#[job]`, passar identificadores mínimos ou models conscientes de
  `fail_when_missing_models`, configurar `tries`/`retry_for`/`max_errors` ou
  `debounce_for` explicitamente e garantir idempotência em reentregas e
  webhooks.
- Seguir migrations forward-only (`expand → migrar dado → contract`) para
  mudanças incompatíveis em tabela grande; nunca remover ou renomear coluna em
  uso no mesmo deploy do binário que ainda a lê.
- Exigir `.env.testing` com `APP_ENV=testing` e `DATABASE_URL` separado do
  `.env` (ou `.with_env("DATABASE_URL", ...)` explícito em `src/testing.rs`)
  antes de executar `cargo test`. Usar `.refresh_database()` nativo do Laravel
  Rust sobre esse banco de teste separado — ele cria cópias numeradas para
  paralelismo e roda cada teste em transação com rollback — sem jamais apontar
  para o banco de desenvolvimento. (regra da casa)
- Habilitar no `Cargo.toml` apenas as Cargo features realmente usadas pelo
  projeto (`database-postgres`, `redis`, `s3`, `sqs`, `reverb`) para manter
  tempo de build e cache compartilhado enxutos.
- Preservar o cache compartilhado em `.cargo/config.toml` (`build-dir`) usando
  `cargo clean --workspace` quando precisar limpar apenas o projeto atual, em
  vez de `cargo clean` sem flags.
- Tomar `Cargo.lock` como única fonte da versão instalada; nunca derivar versão
  de tag do GitHub ou de faixa do `Cargo.toml`.
- Acompanhar cada comando de instalação, migration ou verificação com a razão
  para executá-lo e o arquivo que deve mudar; manter segredos e valores de
  `.env` fora de `docs/packages/`.

## Antipadrões

- Criar arquivo em `src/jobs/`, `src/workflows/` ou `src/listeners/` sem
  declarar `mod` em `src/lib.rs`/`mod.rs`: compila sem erro nem aviso, mas o
  item nunca é registrado nem executado.
- Colocar efeito colateral (HTTP, e-mail, cobrança, `Utc::now()` sem step)
  diretamente no corpo de `#[workflow]::handle` fora de `run.step(...)`: ao
  retomar após `run.sleep` ou deploy, o replay repete o efeito ou diverge do
  checkpoint.
- Executar I/O síncrono ou processamento CPU-bound direto em handler `async` do
  Tokio sem isolamento: trava threads do runtime e derruba a concorrência de
  outras requisições.
- Usar `task::background` para trabalho que não pode ser perdido em crash ou
  precisa de retry após deploy: tarefas em background vivem na memória do
  processo; trabalho durável pertence a `#[job]` ou `#[workflow]`.
- Rodar `cargo test` sem `.env.testing` ou sem `DATABASE_URL` separado em
  `src/testing.rs`, deixando `.for_testing(...)` cair no `.env` de
  desenvolvimento, ou asserir IDs fixos (`1`) quando transações com rollback
  mantêm sequências auto-increment avançando.
- Habilitar todas as Cargo features de `laravel-rust` "por garantia" ou
  instalar pacote com default features sem revisar: infla o grafo de
  compilação, o cold build e o tamanho do binário.
- Esquecer de empacotar `public/`, `resources/views/` e `storage/` junto ao
  binário `--release` (ou não configurar `APP_BASE_PATH` e `trust_proxies`
  atrás de load balancer): o binário sobe, mas views, assets e URLs HTTPS
  falham em produção.
- Instalar crate antes de ler `Cargo.toml` e `Cargo.lock`, ou criar ficha em
  `docs/packages/` copiada do README sem registrar como o crate entra em
  `src/app.rs` e nos módulos locais.

## Validação

- Cobrir caminho feliz, autorização negada, validação estruturada, efeitos
  colaterais e falhas relevantes com `#[laravel::test]` em `tests/`, usando
  factories/`create!` e fakes de subsistemas.
- Confirmar que `.env.testing` ou `src/testing.rs` aponta para banco separado
  do `.env` antes de rodar `cargo test`; confirmar RED antes de implementar.
- Ignorar `migrate:fresh`, `migrate:reset`, `db:wipe` ou qualquer comando que
  apague ou recrie o banco de desenvolvimento, mesmo quando um script existente
  sugerir sua execução. (regra da casa)
- Antes de concluir `[MIGRATION]`, confirmar o arquivo em
  `database/migrations/`, o rebuild pelo `build.rs`, a execução no banco de
  teste e `laravel migrate:status` (ou `cargo run -- migrate:status`) com saída
  zero.
- Rodar a suíte completa de verificação do projeto: `cargo test`,
  `cargo fmt --check`, `cargo clippy --all-targets` e, quando houver frontend
  Inertia, `npm run types:check` e `npm run check`.
- Conferir `laravel route:list` (ou `cargo run -- route:list`) ao alterar
  rotas, middlewares ou recursos.
- Verificar em preparação de deploy: `cargo build --release`, `npm run build`
  (ou `build:ssr`), `APP_ENV=production`, `APP_DEBUG=false`, healthcheck `/up`,
  `SERVER_SHUTDOWN_TIMEOUT`, `SERVER_MAX_CONNECTIONS`, `migrate --force` em
  instância única e reinício dos workers `queue:work`.
- No modo packages, confirmar crate, versão e features em `Cargo.toml`,
  `Cargo.lock` e `cargo tree -i <crate>`, e conferir que
  `docs/packages/README.md` lista cada dependência direta com link válido.
- Não declarar código "seguro", "determinístico", "idempotente" ou "sem N+1"
  sem teste, inspeção de query ou comando de verificação que comprove;
  linguagem absoluta sem evidência é proibida.

## Skills relacionadas

- `$specsfy-specialist-laravel` para aplicações Laravel PHP (`artisan`,
  Composer, Eloquent PHP, Octane e `laravel/mcp`).
- `$specsfy-specialist-interface` para telas, design system e fluxos em
  projetos Laravel Rust com Inertia antes do componente React.
- `$specsfy-specialist-react` para componentes React e composição do frontend
  servido por Inertia.
- `$specsfy-specialist-modeling` para entidades, relações e ciclo de vida antes
  de criar migrations ou `#[model]`.
- `$specsfy-specialist-postgres` para modelagem de schema, índice e plano de
  query por trás dos models e migrations.
- `$specsfy-specialist-mysql` quando migrations, queries ou transações rodarem
  em MySQL (`database-mysql`).
- `$specsfy-specialist-supabase` quando o Postgres do projeto for gerenciado
  por Supabase.
- `$specsfy-specialist-application-security` para autenticação, autorização
  cross-tenant, upload e trilha de auditoria.
- `$specsfy-specialist-redis` quando cache, fila, broadcasting ou locks usarem
  Redis/Valkey (`redis`).
- `$specsfy-specialist-docker` para empacotamento multi-stage do binário
  `--release` com diretórios de runtime e políticas de contêiner.
- `$specsfy-specialist-observability` para tracing, logs estruturados, métricas
  de workers, filas e workflows.
- `$specsfy-specialist-testing` quando a estratégia de testes abranger pirâmide
  de testes, E2E ou contratos transversais além dos testes HTTP do framework.
- `$specsfy-specialist-research` para comparar documentação, versões `0.x` e
  fontes primárias quando a crate instalada não esclarecer uma dúvida.

Leia [references/standards.md](references/standards.md) para o checklist por
superfície (HTTP, domínio, models, validação, autorização, migrations,
operação, trade-offs de build e comandos de diagnóstico),
[references/async-and-workflows.md](references/async-and-workflows.md) para a
matriz de decisão entre concorrência, background tasks, filas e workflows
duráveis, e [references/packages.md](references/packages.md) para o contrato
das fichas em `docs/packages/`, feature unification e comandos Cargo.
