---
name: specsfy-specialist-laravel-rust
description: "Implementar, revisar e operar aplicações Laravel for Rust: rotas, handlers por recurso, entrada validada por tipo, models com macros, migrations só de avanço, policies, filas, workflows duráveis, eventos, agendamento, Inertia e testes com cargo test. Use quando o `Cargo.toml` depende de `laravel-rust` e a tarefa toca `src/app.rs`, `src/routes/`, `src/http/handlers/`, `src/models/`, `src/jobs/`, `src/workflows/`, `database/migrations/` ou `tests/`. Não use para Laravel em PHP: use a skill `specsfy-specialist-laravel`. Não use para Rust sem o framework nem para Axum puro. Para schema, índice e plano de query use a skill `specsfy-specialist-postgres`; para páginas React do Inertia use a skill `specsfy-specialist-react`; para autenticação, upload e dado sensível como assunto principal use a skill `specsfy-specialist-application-security`."
---

# Laravel for Rust

Oriente a aplicação pelo contrato real do projeto: a versão de `laravel-rust`
e as features habilitadas no `Cargo.toml`, a documentação Markdown que o
crate instalado carrega, as convenções dos arquivos vizinhos e a configuração
em `src/app.rs`. O framework tem os nomes do Laravel e uma API própria.
Nenhuma API de Laravel em PHP nem de outro framework Rust vale como fonte.

## Quando usar

| Situação | Abra |
| --- | --- |
| Rota, handler, middleware, validação, model, relação, migration, policy, job, workflow, evento, comando agendado ou teste em projeto com `laravel-rust` | [Padrões por superfície](references/standards.md) |
| Dúvida de API, macro, assinatura ou comportamento do framework | [Como localizar a documentação instalada](references/standards.md#documentação-instalada) |
| Teste que grava no banco, `src/testing.rs` ou `migrate:fresh` | [Banco de testes e migrations](references/standards.md#banco-de-testes) |
| Fase `backend` do fluxo `mockup-first`: handler que assume as props do mockup, `specsfy backend contract` e `specsfy compare` | [Laravel for Rust no mockup-first](references/mockup-first.md) |

Não use para:

- Laravel em PHP, com `artisan` e `composer.json`. Use
  `specsfy-specialist-laravel`. Octane, Pest e Composer não existem aqui.
- Rust sem `laravel-rust` no `Cargo.toml`, inclusive serviço Axum puro.
- Escolha pura de schema, índice ou plano de query. Use
  `specsfy-specialist-postgres` e traga o resultado para o model.
- Componentes e estado das páginas em `resources/js/pages/`. Use
  `specsfy-specialist-react`; a fronteira com o servidor, que são as props
  do `inertia::render`, fica aqui.
- Autenticação, upload ou dado sensível como assunto principal. Combine com
  `specsfy-specialist-application-security`.
- Teste E2E no navegador das páginas Inertia. Use
  `specsfy-specialist-testing` no modo `playwright`. O teste de feature
  com `cargo test` fica aqui.

## No Specsfy

1. **Fonte de entrada por fase**
   - Em `specsfy-02-backlog`, leia o item em `specs/backlog/` e registre ali
     as decisões e sinais do especialista, além das dúvidas abertas.
   - Em `specsfy-03-specify` e `specsfy-04-validate`, use a
     spec aberta e devolva a conclusão à seção trabalhada pela fase.
   - Em `specsfy-05-tasks`, ajude a sugerir e sincronizar especialistas
     entre o cabeçalho, a seção 8 e as tarefas. Só essa fase escreve a seção 14.
   - Em `specsfy-06-implement`, limite-se à tarefa indicada e ao passo carregado.

   Nas fases com spec, leia a spec aberta indicada pela skill chamadora ou
   localizada por `specsfy status`. Consulte a linha `| Especialistas |`,
   a subseção `#### Especialistas` em `### 8. Plano técnico` e a seção
   pertinente à fase. Leia também `.specsfy/STACK.md` e `.specsfy/RULES.md`.
   Ao tocar migrations, models ou dado persistido, leia `.specsfy/DATABASE.md`.
2. Use o formato `Especialista: specsfy-specialist-laravel-rust` na spec e
   na tarefa. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico, leve migrations e models para as
   subseções `Migrations` e `Models` da seção 8, com o nome do arquivo em
   `database/migrations/` e o arquivo do model em `src/models/`. Na linha de
   runtime da spec, registre o binário de release e os processos que ele
   exige (servidor HTTP, `queue:work`, agendador), além das features do
   `laravel-rust` que a mudança habilita.

## Fase backend do mockup-first

No fluxo `mockup-first`, as páginas Inertia com React e Tailwind em
`resources/js/pages/`, os componentes com stories e os dados falsos de
`mockup/data/` já foram aprovados quando o servidor começa. O servidor
entrega as mesmas props; as páginas não são reescritas.

1. Rode `specsfy backend contract <spec>` e use o mapa de props de cada
   rota como contrato: mesma página, mesmas chaves, mesmos tipos.
2. Responda cada rota com `inertia::render("customers/index", props! {...})`, usando o adaptador Inertia do próprio framework (`laravel::inertia`).
   Listas vazias saem como `[]` e `error` sai nulo quando deu certo.
3. Escrita valida os campos do formulário do mockup, devolve os erros por
   campo e redireciona com o flash declarado em `mockup/routes.json`.
4. A variação `loading` corresponde à prop principal ausente: prop
   adiada ou recarga parcial no servidor.
5. Suba a aplicação com `cargo run` (campo `v2.server` do catálogo, usado
   pelo `specsfy serve`), teste com `cargo test` (campo `v2.test`) e rode
   `specsfy compare --spec <spec>` até nenhuma rota mostrar diferença.

O que falta em relação ao Laravel em PHP está listado na referência: não há Wayfinder, e o exemplo pede o `rust-version` do esqueleto.

O exemplo completo do recurso `Customers` fica em `examples/`: página,
componente, story, dados, `src/http/handlers/customers.rs` e `tests/customers.rs`. O passo a passo, as
variações e as fontes estão em
[references/mockup-first.md](references/mockup-first.md).

## Fluxo

1. Ler o `AGENTS.md` do projeto e o `Cargo.toml` para confirmar a versão de
   `laravel-rust`, as features habilitadas (`database-postgres`,
   `database-sqlite`, `database-mysql`, `redis`, `sqs`, `s3`, `ses`,
   `opentelemetry`) e a versão do Rust. Localizar a documentação instalada
   pelo caminho de [references/standards.md](references/standards.md#documentação-instalada)
   e abrir o guia do assunto antes de escrever qualquer chamada do framework.
2. Quando o projeto tiver `.agents/skills/` do esqueleto oficial
   (`writing-laravel-rust-apps`, `database-and-models`,
   `validation-and-input`, `auth-and-authorization`, `queues-and-workflows`,
   `testing-laravel-rust-apps`, `inertia-frontend`), carregar a skill do
   assunto. Ela acompanha a versão do esqueleto e vale mais que este texto
   quando houver diferença de API.
3. Ler os arquivos vizinhos (handler, model e teste do mesmo recurso) e
   seguir o padrão que já existe.
4. Mapear a requisição: struct de entrada e regras, autorização, operação
   de domínio, efeitos assíncronos e resposta. Definir o modo de falha de
   jobs e workflows antes de escrever o código.
5. Escrever o teste de feature em `tests/` com `#[laravel::test]`, ver a
   falha, implementar a menor fatia que o faz passar e então refatorar.
6. Se a tarefa criar ou alterar tabela, coluna, índice, relação ou model
   persistente, exigir a tarefa `[MIGRATION]` e gerar o arquivo com
   `laravel make:migration <nome>` (ou `cargo run -- make:migration <nome>`).
7. Declarar todo módulo novo: `mod` em `src/lib.rs` para o módulo e em
   `mod.rs` para o submódulo. Sem a linha, o Rust não compila o arquivo e
   nada do que está nele roda.
8. Rodar `cargo test`, `cargo clippy --all-targets` e `cargo fmt --check`.
   Quando a tarefa tocar páginas, rodar também `npm run types:check` e
   `npm run check`.
9. Registrar o efeito operacional: migration em produção com `--force`,
   worker de fila, agendador, feature nova do crate e o binário de release
   que o deploy precisa compilar.

## Padrões

- Consultar a documentação do crate instalado antes de usar uma API ou
  macro. O framework está em versão `0.x` e muda entre versões menores; o
  `UPGRADE.md` lista as quebras.
- Organizar `src/http/handlers/` por recurso, com as ações `index`,
  `create`, `store`, `show`, `edit`, `update` e `destroy`. Operação que não
  cabe nessas ações vira um recurso novo (publicar um post vira
  `src/http/handlers/published_posts.rs` com `store` e `destroy`).
- Manter o handler curto: receber as entradas tipadas pelos argumentos,
  autorizar, executar a operação e devolver a resposta. Operação de vários
  passos usada em mais de um lugar vira função `async` em `src/actions/`.
- Ler o corpo com `Valid<T>` sobre uma struct `#[laravel::input]` e a query
  string com `Query<T>` sobre uma struct `#[laravel::query]`. Nunca usar os
  extratores `Form<T>`, `Json<T>` e `Query<T>` do Axum: eles pulam o
  tratamento de erro do framework.
- Pôr `Valid<T>` como último argumento do handler, porque ele consome o
  corpo. Quando o handler também precisa de `Request`, usar
  `ValidRequest<T>`.
- Declarar em toda struct `#[laravel::input]` validada numa requisição quem
  pode enviá-la: `#[validate(anyone)]`, `#[validate(authenticated)]` ou o
  hook `ValidatesRequest::authorize`. Sem isso o código não compila.
- Usar `#[laravel::input(fills = Model)]` quando o formulário grava num
  model, para que `create!` e `update!` preencham só os campos declarados.
- Autorizar toda ação protegida com `user.authorize(PostPolicy::update, &post)`
  e uma policy `#[policy]` que confere o dono do registro. Middleware de
  autenticação e validação não autorizam. Entre tenants, responder `404`.
- Manter `#[serde(skip)]` em `PasswordHash`, `RememberToken` e em todo campo
  secreto do model de usuário.
- Filtrar e ordenar com as colunas tipadas do model (`Post::votes.gt(100)`,
  `Post::published_at.desc()`), que o compilador confere.
- Carregar relações com `.with(...)` em toda listagem que as usa. O
  framework não faz lazy loading. Contar com `with_count` e paginar com
  `order_by` determinístico.
- Ler a hora com `laravel::now()`, nunca `SystemTime::now()`, para o teste
  controlar o relógio com `app.travel`.
- Usar `laravel::numeric::Decimal` para dinheiro e valor decimal exato,
  nunca `f64`.
- Tratar migrations como só de avanço. Não existe `down` nem rollback:
  migration já aplicada em ambiente compartilhado não se edita, corrige-se
  com outra migration. Em mudança incompatível, seguir expandir, migrar o
  dado e contrair em deploys separados.
- Receber `&mut AnyTransaction<'_>` na migration, para que ela rode em
  transação. `&AnyConnection` só quando o comando não aceita transação, como
  índice concorrente em PostgreSQL.
- Em MySQL e MariaDB, deixar uma mudança de tabela por arquivo de migration,
  porque a DDL confirma a transação de forma implícita.
- Projetar job idempotente, com valores próprios ou IDs na struct, nunca
  referências emprestadas. Derivar `Queueable` em jobs e workflows e `Event`
  em eventos. Em workflow, todo efeito e toda leitura não determinística
  ficam dentro de `run.step("nome", ...)`.
- Conferir no `Cargo.toml` a feature do driver antes de usar banco, Redis,
  SQS, S3 ou SES. Manter `[lib] name = "app"`: os testes importam de `app::*`.
- Manter `.refresh_database()` em `src/testing.rs`. Com ele cada teste usa
  uma cópia numerada do banco (`<banco>_test_N`) e desfaz a transação; sem
  ele, o teste grava no banco de `DATABASE_URL`.
  (regra da casa: o `specsfy gate database` recusa a suíte sem essa chamada)
- Não rodar `laravel migrate:fresh` nem `db:wipe` em tarefa do Specsfy. O
  comando apaga todas as tabelas do banco de `DATABASE_URL`, inclusive as
  que nenhuma migration criou. (regra da casa)
- Ler variável de ambiente pelas structs de `src/config/`, nunca dentro de
  handler.

## Antipadrões

- Escrever chamada do framework de memória, a partir do Laravel em PHP ou de
  Axum, Actix ou Rocket: o nome coincide e a assinatura não.
- Criar verbo próprio no handler (`publish`, `archive`, `resend`) em vez de
  um recurso novo.
- Criar trait de repositório ou camada de gerência sem um segundo consumidor
  real.
- Criar arquivo com `#[job]`, `#[listener]` ou `#[command]` e esquecer a
  linha `mod`: o projeto compila, o código nunca roda e nenhum aviso aparece.
- Escrever `let _ = mail::fake();`: o guard é descartado na hora e o fake
  deixa de valer. O retorno fica numa variável com nome.
- Derivar de novo `Clone`, `Debug` ou `Serialize` num `#[model]`, que já os
  deriva.
- Remover `.refresh_database()` para "acelerar" a suíte ou limpar tabela
  dentro do teste.
- Fixar ID `1` numa asserção: a transação desfeita não reinicia a sequência.
- Chamar `schedule:run` no teste em vez de invocar o job com `app.job(...)`
  ou a função direto.
- Bloquear a thread do worker com `tokio::time::sleep` dentro de workflow em
  vez de `run.sleep`.
- Tratar o guia do Octane ou a regra do Pest como válidos aqui: a aplicação
  é um binário e o runner é o `cargo test`.

## Validação

- `cargo test` com saída zero, depois de ver o teste novo falhar pelo motivo
  esperado.
- Para cada endpoint novo ou alterado: requisição sem autenticação,
  requisição sem permissão ou de outro tenant, entrada inválida com o erro
  no campo esperado e caminho feliz com a resposta, o estado do banco e o
  trabalho despachado.
- Efeitos colaterais conferidos por fake do subsistema (`queue::fake()`,
  `mail::fake()`, `event::fake()`, `client::fake()`), guardado em variável
  antes da requisição.
- Job testado com `app.job(...)` e a asserção do resultado
  (`assert_succeeded`, `assert_released`, `assert_failed_with`), inclusive
  `.attempt(n)` quando a idempotência importar.
- Antes de concluir `[MIGRATION]`: arquivo em `database/migrations/`,
  `cargo test` verde (o framework reconstrói a cópia de teste com a
  migration nova) e `laravel migrate:status` com a migration listada.
- `cargo clippy --all-targets` sem aviso novo e `cargo fmt --check` sem
  diferença.
- `specsfy gate database --project <raiz>` com `SAFE` antes de qualquer
  execução de teste.
- Não declarar "idempotente", "isolado por tenant" ou "sem N+1" sem o teste
  que exercita o caso.

## Deploy

Para levar a aplicação Laravel for Rust ao Docker Swarm, use a skill `specsfy-deploy` e os commands `specsfy deploy` (MCP `deploy_*`). O empacotamento compila o binário com `cargo build --release` em estágio multi-stage para imagem final slim enxuta e separa os três processos (HTTP, `queue:work` e `schedule:run`) em serviços distintos do stack, com credenciais entregues por Docker Secrets em `/run/secrets/`.

## Skills relacionadas

- `specsfy-specialist-laravel` para aplicação Laravel em PHP. As duas não
  se combinam no mesmo serviço.
- `specsfy-specialist-modeling` para entidades, relações e ciclo de vida
  antes de criar migrations ou models.
- `specsfy-specialist-postgres` para schema, índice e plano de query por
  trás do model.
- `specsfy-specialist-application-security` para autenticação, upload,
  dado sensível e trilha de auditoria.
- `specsfy-specialist-interface` para a decisão de tela e fluxo antes da
  página Inertia.
- `specsfy-specialist-react` para os componentes das páginas em
  `resources/js/pages/`.
- `specsfy-specialist-delivery` para a imagem do binário, a stack com
  `app`, `worker` e `scheduler` e a migration no deploy.
- `specsfy-specialist-observability` para logs, métricas e traces dos três
  processos.
- `specsfy-specialist-inertia` para o protocolo, as páginas e as props que o
  handler entrega às páginas Inertia.
- `specsfy-specialist-mockup-data` para o contrato de props fixado pelos dados
  falsos do mockup, que o servidor passa a entregar na fase `backend`.
- `specsfy-specialist-rust` para serviços em Rust puro (`axum`, `tokio`, `tower`, `sqlx`) sem `laravel-rust` no `Cargo.toml`.

Leia [references/standards.md](references/standards.md) para a estrutura do
projeto, os comandos, o banco de testes, o checklist por superfície e as
fontes oficiais.
Leia [references/mockup-first.md](references/mockup-first.md) para a fase
`backend` do fluxo `mockup-first`.
