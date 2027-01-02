# Skills especialistas

<!-- markdownlint-disable MD013 -->

As skills base conduzem a metodologia. As
`specsfy-specialist-*` acrescentam orientação para a tecnologia encontrada no
projeto, como Laravel, Next.js, Postgres ou Redis. Assim, você instala
somente o conhecimento técnico usado pela aplicação.

Na interface, cada uma usa o padrão `Specsfy - Especialista - Nome`, como
`Specsfy - Especialista - Laravel`. O identificador de comando continua
`specsfy-specialist-laravel`.

Para criar ou alterar interfaces, `specsfy-specialist-interface` reúne a
experiência de interface, o design system, o UI design, o UX design e a
acessibilidade web. Ele examina a stack e o sistema atual, conduz as perguntas
sobre telas e menus, mantém as orientações gerais, os defaults e os cenários de
CRUD e garante uma fase específica de interface nas tarefas. Os componentes
visuais prontos ficam com `specsfy-specialist-ui-components`.

## Detectar e instalar

O comando `detect` lê o projeto e mostra recomendações sem instalar arquivos.
O catálogo local só deve ser alterado depois que você revisar os nomes
retornados:

```bash
specsfy skills detect
```

Depois da revisão, instale apenas os especialistas usados pela aplicação. A
instalação usa `npx skills add` e registra cada escolha no
`skills-lock.json`, permitindo conferir depois quais arquivos são gerenciados:

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-laravel \
  --skill specsfy-specialist-postgres \
  --skill specsfy-specialist-redis \
  --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

As skills base podem sugerir um especialista. Quando ele já estiver instalado,
a transição é anunciada e continua na mesma conversa. Quando estiver ausente, o
agente informa o especialista, a finalidade e as dependências, avisa que usará
`npx skills add` e solicita autorização específica para instalar. A transição
entre skills não instala o catálogo inteiro de forma automática.

## Instalação no setup

Ao iniciar o setup, você autoriza o Specsfy a detectar e instalar os
especialistas diretamente ligados à stack encontrada, além de um núcleo comum
de modelagem, arquitetura e componentes de interface. Ele mostra os
itens e usa `npx skills add` no projeto atual. Tecnologias sem sinal no código não entram na
instalação.

| Stack encontrada | Especialista |
| --- | --- |
| Laravel em PHP (arquivo `artisan`) | Laravel |
| `go.laravel.com` no `go.mod` | Laravel for Go |
| `termfy.toml` com `go.mod` | Termfy Go |
| `github.com/promovaweb/go-sdk` no `go.mod` | Promovaweb Go SDK |
| `laravel-rust` no `Cargo.toml` | Laravel for Rust |
| Supabase, PostgreSQL, MySQL, MongoDB ou Redis | banco ou plataforma correspondente |
| React, Next.js ou TypeScript | especialista correspondente |
| Tailwind CSS, shadcn/ui ou ReUI | Tailwind CSS ou componentes de interface |
| Docker, Swarm ou Ansible | Docker ou Servidor, conforme os arquivos detectados |
| Cloudflare, Workers ou wrangler | Cloudflare |
| n8n | n8n |
| OpenAPI, OpenTelemetry, Prometheus ou CI/CD | arquitetura, observabilidade ou entrega correspondente |
| `routes/ai.php` ou dependências MCP reconhecidas, como `laravel/mcp`, `@modelcontextprotocol/server`, `@modelcontextprotocol/sdk` e `mcp-handler` | MCP |
| Pest, Playwright ou Vitest | testes |

Traefik em uma spec sinaliza o modo `proxy` do especialista Docker. Para
detectar Docker no projeto, o catálogo usa arquivos como `Dockerfile`,
`compose.yaml` e `docker-stack.yml`.

## Instalação manual

Você pode instalar qualquer especialista do catálogo fora do setup. Essa opção
serve para uma necessidade pontual que a stack ainda não revela, como revisão,
acessibilidade ou pesquisa técnica:

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-interface --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

O setup não remove especialistas instalados manualmente. Eles permanecem no
projeto e podem ser usados quando a entrega precisar deles.

Para usar os componentes gratuitos do ReUI e as primitives shadcn/ui, instale o
especialista de componentes e suas dependências resolvidas pelo catálogo:

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-ui-components --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

Ele prepara o registry ReUI para React 19, Tailwind CSS v4 e shadcn/ui. Em
Laravel, atende projetos com Inertia e Vite, enquanto em outros frameworks
React preserva o padrão já existente. Nos CRUDs e dashboards compatíveis, o ReUI é a
base da consulta e dos filtros, dos formulários e dos indicadores, além das
ações contextuais e das mensagens de retorno. A
skill consulta o catálogo gratuito antes de permitir a criação de componente
manual equivalente.

## Pacotes Laravel

No modo de pacotes, `specsfy-specialist-laravel` recebe a URL de um repositório
GitHub, lê seu contrato Composer e sua documentação e compara o pacote com o
que já existe no projeto. Quando a solicitação autoriza a instalação, executa
`composer require` na raiz Laravel e confere o lockfile atualizado.

O resultado documental fica em `docs/packages/`:

- `README.md` é o índice dos pacotes Composer diretos, com versão, finalidade e
  link para cada ficha;
- `<vendor>-<nome>.md` explica instalação, configuração, uso local, testes e
  fontes consultadas;
- `.specsfy/PACKAGES.md` continua sendo a relação completa, incluindo
  dependências transitivas.

O especialista não repete uma instalação quando o pacote já aparece no
manifest, no lockfile ou em `vendor/`. Se o repositório não expuser um pacote
Composer compatível com Laravel, ele registra a lacuna e não altera os
arquivos.

## Contrato de interfaces React

Em Laravel com React, shadcn/ui e ReUI trabalham juntos: shadcn/ui fornece as
primitives e ReUI fornece as composições gratuitas. Toda tela é construída por
componentes React. A rota ou a página coordena as informações e compõe os
blocos. Grade, formulário e filtros ficam em componentes próprios, assim como
os diálogos e os cartões reutilizáveis.

O setup cria `INTERFACE.md` e `DESIGNSYSTEM.MD` na raiz do projeto quando eles
estão ausentes. O `INTERFACE.md` registra tokens e registries, além das telas
e de todos os blocos criados ou reaproveitados. O `DESIGNSYSTEM.MD` guarda as
orientações gerais, os defaults e os padrões de CRUD e dashboard, com estados e
exceções por alcance. O `specsfy-specialist-interface` mantém esse arquivo.

Cada bloco registrado informa:

- arquivo, origem e finalidade
- props, eventos e estados
- acessibilidade e consumidores
- a forma de reaproveitar ou estender o bloco

A seção 10 de cada spec com interface usa a mesma relação para declarar os
blocos React e os componentes shadcn/ui e ReUI escolhidos. As tarefas de
interface atualizam o `INTERFACE.md` antes de serem concluídas.

Antes de desenvolver uma tela React, o planejamento e a implementação carregam
`specsfy-specialist-ui-components`. A skill procura primeiro os blocos
existentes, orienta o reaproveitamento ou a adaptação e mantém `INTERFACE.md`
alinhado ao código. Se a skill estiver ausente, o agente propõe a instalação
e pede autorização antes de escrever JSX ou TSX.

Nas superfícies CRUD, listas usam `PageHeader` e `DataGrid`. A linha abre o
detalhe por clique ou teclado quando `consultar` consta no Contrato CRUD. Uma
grade de `listar, criar` tem linhas informativas. Detalhes usam `PageHeader`
e `DetailLists`, e os formulários usam `PageHeader` com seções em duas
colunas responsivas para criar e editar. Botões, checkboxes e menus internos
ficam independentes da navegação da linha. Erros de campo ficam vermelhos e
recebem mensagem abaixo do campo. Toda tela também exibe `Breadcrumb` com o
team ativo, o módulo e o título atual. Em Laravel, o padrão reaproveita o
`Breadcrumb` ou `Breadcrumbs` existente no layout.

## Catálogo por domínio

| Domínio | Especialistas |
| --- | --- |
| backend e banco de dados | Laravel, Supabase, PostgreSQL, MySQL, MongoDB, Redis e MCP |
| frontend | React, Next.js, TypeScript e Tailwind CSS |
| interface | interface e componentes de UI |
| plataforma | Docker com Traefik, servidor, Ansible, Cloudflare e entrega |
| automação | n8n |
| qualidade | segurança de aplicações, code review, testes e observabilidade |
| design técnico | arquitetura e modelagem |
| engenharia | debugging, pesquisa e Git |

Cada especialista explica o fluxo de trabalho e as validações próprias da sua
tecnologia. Uma mudança em Eloquent pode combinar Laravel e Postgres, por
exemplo, mas uma alteração isolada em uma página Astro não precisa carregar
orientações de todo o catálogo.

## Guia de cada especialista

Esta é a referência de entrada para os especialistas distribuídos pelo
Specsfy, com um guia do usuário para cada um. O Specsfy não supõe uma stack:
há um especialista para cada stack de servidor oferecida, e o setup instala o
da stack detectada. Use o nome de comando na
instalação. O setup instala o núcleo e os especialistas detectados; os demais
permanecem disponíveis para instalação manual quando a entrega pedir aquele
domínio.

| Especialista | Modos e quando usar |
| --- | --- |
| [Laravel](specialists/laravel.md) | Modos `app`, `packages` e `mcp`: domínio PHP, HTTP, filas, autorização, persistência, testes, pacotes Composer recebidos por URL GitHub e servidor MCP com `laravel/mcp`. |
| [Laravel for Go](specialists/laravel-go.md) | Sem modos: rotas, handlers, autorização, models, migrations, filas, workflows, agendamento, Inertia e testes com `go test`. |
| [Laravel for Rust](specialists/laravel-rust.md) | Sem modos: rotas, handlers tipados, policies, models, migrations, filas, workflows, agendamento, Inertia e testes com `cargo test`. |
| [Rails](specialists/rails.md) | Rails com React pelo Inertia (`inertia_rails` e `vite_rails`), Active Record, migrations, Solid Queue, Minitest e RSpec. |
| [Go](specialists/go.md) | Go puro, sem Laravel: `net/http`, `log/slog`, `database/sql` ou pgx, goose, `go test -race` e React embutido. |
| [Rust](specialists/rust.md) | Rust puro com axum, tokio, sqlx com migrations e `#[sqlx::test]`, `tracing`, `cargo test` e nextest. |
| [Bun](specialists/bun.md) | Bun como runtime, gerenciador, bundler e teste: `Bun.serve` com React, `bun:sqlite` e `bun test`. |
| [Hono](specialists/hono.md) | API em Hono no Bun, Node ou Workers, com validação, middleware, cliente RPC tipado e testes com `app.request`. |
| [Termfy Go](specialists/termfy.md) | Binário Go com CLI (`--json`, OpenCLI, `--skill`), TUI Bubble Tea v2, MCP stdio/HTTP, modo web (`/api/v1`, SPA em `web/`) e ponte `internal/sdkbridge/`. |
| [Promovaweb Go SDK](specialists/go-sdk.md) | Modos `foundation`, `surfaces` e `connectors`: blocos de fundação em stdlib pura, superfícies (`mcp`, `cli`, `tui`, `server`), conectores prontos e CLI `gosdk`. |
| [Cloudflare Workers](specialists/cloudflare-workers.md) | Aplicação full-stack em Workers com React e o plugin Vite oficial, bindings, D1 com migrations e testes no Vitest. |
| [TanStack Start](specialists/tanstack-start.md) | Rotas por arquivo em `src/routes/`, loaders e funções de servidor com React. |
| [React Router](specialists/react-router.md) | Modo framework, rotas em `app/routes/`, loaders e actions. |
| [Vite](specialists/vite.md) | SPA React com Vite: ambientes, proxy de desenvolvimento e build. |
| [Drizzle](specialists/drizzle.md) | Schema, migrations e consultas com Postgres, SQLite e D1. |
| [NestJS](specialists/nestjs.md) | Módulos, injeção, DTO e validação, guards, Prisma ou Drizzle, filas e OpenAPI. |
| [FastAPI](specialists/fastapi.md) | Pydantic, dependências, SQLAlchemy 2 com Alembic, `uv`, pytest e cliente TypeScript gerado do OpenAPI. |
| [Django](specialists/django.md) | Django com SPA React ou Inertia, ORM, migrations, permissões e pytest-django ou `manage.py test`. |
| [ASP.NET Core](specialists/dotnet.md) | Minimal APIs e controllers, EF Core com migrations, OpenAPI, xUnit e `WebApplicationFactory`. |
| [Spring Boot](specialists/spring-boot.md) | Java ou Kotlin, Spring MVC, Security, Data JPA, Flyway, Testcontainers e JUnit. |
| [MCP](specialists/mcp.md) | Modos `protocol`, `laravel` e `nextjs`: Streamable HTTP, capacidades, descoberta OAuth, servidores com `laravel/mcp` e Route Handlers do Next.js com o SDK oficial. |
| [Supabase](specialists/supabase.md) | Sem modos: Postgres gerenciado, Auth, RLS, Storage, Realtime e Edge Functions. |
| [PostgreSQL](specialists/postgres.md) | Sem modos: modelagem relacional, SQL, índices, concorrência, migrations e operação do banco. |
| [MySQL](specialists/mysql.md) | Modos `schema`, `queries` e `operation`: schema com utf8mb4, índices e tipos, `EXPLAIN` e locks InnoDB, backup, replicação e upgrade 8.x. |
| [MongoDB](specialists/mongodb.md) | Modos `modeling`, `queries` e `operation`: documento embutido ou referência, schema validation, aggregation, replica set, backup e transações. |
| [Redis](specialists/redis.md) | Sem modos: cache, filas, locks, rate limiting, estruturas e operação em memória. |
| [Modelagem](specialists/modeling.md) | Modos `domain` e `data`: linguagem do negócio, invariantes e transições no `domain`; tabelas, migrations, cardinalidade e cotas no `data`. |
| [Arquitetura](specialists/architecture.md) | Modos `system` e `web-api`: módulos, dependências e atributos de qualidade no `system`; contrato HTTP, erros, paginação e idempotência no `web-api`. |
| [Interface](specialists/interface.md) | Modos `discovery`, `system`, `ux`, `ui` e `accessibility`: do levantamento do sistema atual e do design system às telas, aos fluxos e à acessibilidade WCAG. |
| [Componentes de UI](specialists/ui-components.md) | Modos `components`, `reui` e `shadcn`: catálogo copiável de blocos React, composições gratuitas do ReUI e primitives com theming. |
| [React](specialists/react.md) | Sem modos: componentes, estado, efeitos, acessibilidade e testes de interface. |
| [Tailwind CSS](specialists/tailwind-css.md) | Sem modos: tokens, responsividade, variantes e CSS do design system. |
| [Inertia](specialists/inertia.md) | Sem modos: protocolo, páginas, layouts persistentes, formulários e o mockup servido pelo Specsfy. |
| [Storybook](specialists/storybook.md) | Sem modos: stories por variação e estado, interação, acessibilidade e aprovação dos componentes. |
| [Dados do mockup](specialists/mockup-data.md) | Sem modos: dados falsos com Faker e semente fixa, variações de tela e coerência entre páginas. |
| [Next.js](specialists/nextjs.md) | Sem modos: App Router, fronteiras server/client, cache, dados e deploy. |
| [TypeScript](specialists/typescript.md) | Sem modos: modelagem de tipos, strictness, módulos e contratos de API. |
| [Docker](specialists/docker.md) | Modos `compose`, `swarm` e `proxy`: imagens e ambiente local, stack Swarm com rollout e recuperação, e Traefik como reverse proxy. |
| [Servidor](specialists/server.md) | Modos `debian`, `ansible` e `report`: APT, systemd, SSH e nftables, automação com Ansible e relatório de servidor somente leitura. |
| [Ansible](specialists/ansible.md) | Sem modos: inventário com `inventory/group_vars/`, Ansible Vault com senha fora do Git, playbooks idempotentes em `--check` e sincronização versionada (`_vN`) de Docker Secrets. |
| [Cloudflare](specialists/cloudflare.md) | Modos `dns`, `workers` e `security`: DNS, proxy e TLS, Workers com wrangler, KV, D1, R2 e Pages, WAF, Access e Tunnel. |
| [Entrega](specialists/delivery.md) | `deploy` cobre Docker Swarm via Ansible. `versioning` cobre SEMVER e releases. `ci-cd` orienta workflows de build, testes e publicação. `pipeline` liga esses passos ao deploy automatizado, com staging, promoção e rollback. |
| [n8n](specialists/n8n.md) | Modos `workflows`, `self-hosting` e `integration`: nós, expressões, credenciais e retries, queue mode com Postgres e Redis, API e webhooks. |
| [Git](specialists/git.md) | Modos `gitflow` e `conflicts`: branches, merge e ciclo de release no `gitflow`; resolução de conflito preservando a intenção no `conflicts`. |
| [Observabilidade](specialists/observability.md) | Modos `signals` e `performance`: logs, métricas, traces, SLOs e alertas no `signals`; profiling, carga e regressão no `performance`. |
| [Testes](specialists/testing.md) | Modos `pest`, `playwright` e `vitest`: Pest e PHPUnit no Laravel, E2E no navegador e unidade e componente em TypeScript. |
| [Segurança de Aplicações](specialists/application-security.md) | Sem modos: ameaças, controles, segredos e verificação de autenticação, autorização, dado sensível e isolamento entre tenants. |
| [Code Review](specialists/code-review.md) | Sem modos: revisão técnica guiada pelo contrato, pelos padrões e pelos testes. |
| [Debugging](specialists/debugging.md) | Sem modos: diagnóstico de bugs, falhas intermitentes e regressões. |
| [Pesquisa](specialists/research.md) | Modos `sources` e `prototype`: pesquisa rastreável em fontes primárias e protótipo descartável para reduzir incerteza. |

Cada linha corresponde ao comando `specsfy-specialist-<nome-em-inglês>` do
catálogo. A listagem completa de nomes, tags, dependências e sinais de
detecção está em `specialists/catalog.json` no repositório do Specsfy.

## Especialistas dentro do fluxo

A linha `Especialistas` no cabeçalho da spec lista os nomes curtos separados
por vírgula, como `interface, laravel`. Na seção 8, a tabela `Especialistas`
registra o modo, o sinal observado e as fases em que a skill será carregada.
Uma spec sem demanda especializada deixa esses campos vazios.

Use `specsfy specialists suggest 0001` para consultar os sinais de uma spec.
Para especialistas que exigem confirmação de stack, o comando usa a detecção
do catálogo ou as tecnologias confirmadas em `.specsfy/STACK.md`. Declarar
o mesmo par de especialista e modo dispensa essa confirmação. Toda sugestão
exige evidência no conteúdo da spec, fora dos blocos de declaração.
O `specsfy verify` também avisa sobre declarações de especialistas
desconhecidos ou sem instalação, mesmo quando não há sugestões. Sinais
de um par ainda sem declaração também geram aviso.

- **Backlog** usa o próprio item em `specs/backlog/` para registrar decisões,
  sinais e especialistas prováveis.
- **Especificação (`specify`)** confirma os sinais, preenche o cabeçalho e a
  tabela e carrega a skill ao escrever a seção que depende dela.
- **Validação (`validate`)** confere a instalação, as exigências aplicáveis e
  os sinais cobertos e registra os achados no gate.
- **Planejamento de tarefas (`tasks`)** recebe sugestões dos especialistas e
  sincroniza nomes e modos entre cabeçalho, seção 8 e tarefas. Só essa fase
  escreve a seção 14. Cada tarefa recebe a indicação aplicável, por
  exemplo, `Especialista: specsfy-specialist-ui-components (components)`.
- **Implementação e testes (`implement`)** carregam os modos indicados e
  aplicam as orientações à tarefa e ao passo em execução.
- **Atualização da spec (`update-spec`)** atualiza o cabeçalho e a tabela da
  seção 8 quando a mudança traz um novo sinal.

A presença de um especialista não aprova nenhum gate do Specsfy, porque o Plan
Gate continua exigindo um RED válido e o Delivery Gate continua dependendo dos
testes e das comprovações registradas na spec.

## Justificativa de tamanho

Esta página reúne o índice, as regras de detecção e a tabela dos 29 guias de
especialista. A tabela precisa ficar no mesmo lugar que explica a instalação e
o filtro de stack, porque a escolha de um especialista nasce da comparação
entre domínios e modos. Repartir o índice em outras páginas obrigaria você a
saltar entre arquivos para decidir qual skill instalar.

<!-- markdownlint-enable MD013 -->
