# Changelog

Todas as mudanças relevantes do framework Specsfy ficam registradas aqui:
skills base, especialistas, agentes Hermes, guia do usuário, ebook e scripts
do repositório. O formato segue o
[Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e as versões
seguem o [SemVer](https://semver.org/lang/pt-BR/), com o número de `VERSION`.

O binário `specsfy` (CLI, TUI, servidor MCP e painel web) tem versão e
changelog próprios no repositório
[`promovaweb/specsfy-cli`](https://github.com/promovaweb/specsfy-cli). O
histórico das versões publicadas até a 0.42.2, quando os dois viviam juntos,
continua no `CHANGELOG.md` daquele repositório.

## [Unreleased]

## [2.0.0-beta.2] - 2027-01-01

### Adicionado

- **Suporte a Termfy Go e Promovaweb Go SDK:** dois novos especialistas no catálogo (`specsfy-specialist-termfy` com metadados `v2` para `backend: "termfy"` e `specsfy-specialist-go-sdk` nos modos `foundation`, `surfaces` e `connectors`), detecção em `specsfy-setup` (`termfy.toml` + `go.mod`, `github.com/promovaweb/go-sdk` e driver `go-sdk/db`), páginas no guia (`docs/user/specialists/{termfy,go-sdk}.md` e `docs/user/stacks/termfy.md`), tabelas de sinais sincronizadas e referências recíprocas entre especialistas.
- Ação `Manter` na tabela de dados da spec, para colunas que não mudam.
- Exemplos de spec por stack em `specsfy-03-specify/references/stack-examples.md`.
- **Specsfy em qualquer stack:** o método, o guia e os validadores deixam de
  supor Laravel. A stack é detectada pelos manifests ou declarada em
  `.specsfy/project.json`, com `stack.paths` e `stack.commands` para pastas e
  comandos próprios. Todas as stacks oferecidas usam React na interface.
- **Ajustes do ensaio completo em Laravel:** o Contrato CRUD aceita o componente
  de cabeçalho do projeto; a tarefa `[MIGRATION]` lembra o comentário
  `SPEC-NNNN`; o guia cobre `flash`, erros e `layout` no Inertia 3, build antes do teste HTTP e
  sessão para o `compare`.
- **15 especialistas novos:** Rails, Go, Rust, Bun, Hono, Cloudflare Workers,
  TanStack Start, React Router, Vite, Drizzle, NestJS, FastAPI, Django,
  ASP.NET Core e Spring Boot, cada um com página no guia.
- **Proteção do banco de teste por stack:** Rails, Django, Prisma, Drizzle,
  sqlx, EF Core, Spring Boot, Workers, Go e Python têm regra própria. O nome do
  banco precisa trazer a palavra `test` separada, e binding remoto do Workers
  interrompe os testes.
- Páginas `docs/user/stacks/` com o começo de cada stack, além de
  `skills-manager.md` e `deploy-cloudflare.md`.
- Banner da StayCloud, patrocinadora do projeto, no README.
- Logo do Specsfy na versão vertical e só com o nome, em SVG e PNG, e a arte
  `brand/logos.png` com todas as variações no README da marca.
- `specsfy-design-review/scripts/capture.mjs`: captura a tela com o Playwright
  do projeto em vários tamanhos e temas e grava um `manifest.json` com
  transbordo horizontal, erros do console e imagens que não carregaram.
- Instalação da versão beta da 2.0 no README e no guia, pelo instalador de
  `media.promovaweb.com/specsfy/install.sh`.
- `paths` em `.specsfy/migrations.json` declara a pasta própria de migrations,
  lida pelos validadores de tarefas e de evidência (#57).
- Migrations do Rails (`db/migrate`, #58) e do Alembic (`alembic/versions`,
  proposta no PR #60) reconhecidas sem configuração.
- `Status: Archived` no backlog, para o item encerrado sem spec, e saída da
  captura pela Inbox com `--backlog` (#63).
- Rails e RSpec na stack detectada pelo `Gemfile` (parte da #59).

- **Fusão das skills de MVP, Marca e Design no Specsfy 2.0 (29 skills novas no inventário):**
  - Família `specsfy-mvp-*` (10 skills fundidas do MVPFy): `specsfy-mvp-problem`, `specsfy-mvp-audience`, `specsfy-mvp-product`, `specsfy-mvp-market`, `specsfy-mvp-pricing`, `specsfy-mvp-saas`, `specsfy-mvp-technology`, `specsfy-mvp-marketing`, `specsfy-mvp-progress` e `specsfy-mvp-document` (schema `.specsfy/mvp.json` e `MVP.md` com 37 seções e marcadores estáveis).
  - Família `specsfy-brand*` (9 skills fundidas do Brandfy): orquestradora `specsfy-brand` e especialistas `specsfy-brand-strategy`, `specsfy-brand-naming`, `specsfy-brand-voice`, `specsfy-brand-identity`, `specsfy-brand-logo`, `specsfy-brand-applications`, `specsfy-brand-manual` e `specsfy-brand-audit`.
  - Família `specsfy-design*` (10 skills fundidas do Designfy, voltadas exclusivamente a React + Tailwind 4 + shadcn/ui, ReUI e Kokonut UI): orquestradora `specsfy-design` e especialistas `specsfy-design-system`, `specsfy-design-components`, `specsfy-design-screens`, `specsfy-design-motion`, `specsfy-design-responsive`, `specsfy-design-accessibility`, `specsfy-design-review`, `specsfy-design-viewspec` e `specsfy-design-content`, mais os 6 arquivos JSON de regras como dados em `skills/specsfy-design-system/data/` (`color-rules.json`, `fonts.json`, `type-scale.json`, `radius.json`, `density.json`, `motion.json`).
- **6 novas skills auxiliares do Specsfy 2.0** registradas em `skills/inventory.json` (total de 51 skills): `specsfy-tasks`, `specsfy-git`, `specsfy-docs`, `specsfy-system`, `specsfy-testing` e `specsfy-collab`.
- **Kit padrão de 12 agentes em `agents/`:** `agents/catalog.json` (bilíngue `pt-BR`/`en`), `agents/README.md`, 3 skills compartilhadas em `agents/_shared/skills/` (`specsfy-agent-autonomy`, `specsfy-agent-findings`, `specsfy-agent-memory`) e os 12 perfis (`coder`, `specs`, `produto`, `dados`, `interface`, `arquitetura`, `seguranca`, `revisor`, `gestor`, `geral`, `marca`, `docs`) na estrutura compatível com o Hermes e prontos para execução direta pelo `herdr-core`.
- **Guia do usuário do Specsfy 2.0 (`docs/user/`):** 9 páginas novas (`areas.md`, `collaboration.md`, `tasks.md`, `mvp.md`, `brand.md`, `theme.md`, `pdf.md`, `code.md`, `languages.md`) e 7 páginas reescritas ou atualizadas (`README.md`, `method.md`, `method-reference.md`, `agents.md`, `migration-v2.md`, `installation.md`, `getting-started.md`).
- `npm run example:sync` e `npm run example:sync:check`
  (`scripts/sync-example.mjs`): a sincronia das skills do `example/` em Node,
  com o mesmo resultado do script do CLI.
- `npm run cli:assets` e `npm run cli:assets:check`
  (`scripts/sync-cli-assets.mjs`): copiam os prints da TUI do `specsfy-cli`
  (`SPECSFY_CLI_DIR`, padrão `../specsfy-cli`) para `docs/user/assets/`; sem a
  pasta do CLI, a conferência avisa e sai com 0.
- Fixtures `laravel-go` e `laravel-rust` em `skills/tests/fixtures/`, usadas
  pelos testes de segurança de banco e de stack.
- Guia do painel (`docs/user/panel.md`) com os recursos do painel v2 do
  [`specsfy-cli`](https://github.com/promovaweb/specsfy-cli): Inbox com item
  de menu e tela própria, Backlog em duas colunas, Specs no modo Lista, barra
  de progresso acima das abas da spec, ordem do menu (Visão geral, Inbox,
  Backlog, Specs), tela Mockup com as abas Prévia e Sugestões, prévia em tela
  cheia em `/mockup/preview` na prancha blueprint, com tela, spec de destino,
  resolução, girar, dados, tema, ferramentas no topo ou ao lado e barra do
  topo recolhível.
- Barra flutuante do mockup documentada: Selecionar, Marcações, Aprovar a
  tela e recolher, seleção com fumê, janela com veredito, tipo da mudança em
  chips e comentário, e os parâmetros `__variant`, `__theme` e `__spec`.
- Veredito por elemento (`approved`, `rejected`, `review`) no guia, no
  contexto técnico (`docs/develop/context/v2.md`, seção `feedback.json`) e na
  skill `specsfy-mockup-review`: `specsfy feedback add --verdict`, o campo
  `verdict` do `feedback.json` e a regra de que o aprovado nasce `applied`,
  sem tarefa `R`.
- Página nova do guia, `docs/user/herdr.md` (Agentes no painel com o Herdr),
  com a tela Herdr do painel do
  [`specsfy-cli`](https://github.com/promovaweb/specsfy-cli): espaço do
  projeto (escolher ou criar), abas e sub-abas, terminal ao vivo, modo
  Painéis, tela cheia e `/herdr/terminal/<id>`, Digitar no terminal, caixa
  de mensagem com rascunho, recolher e posição Abaixo ou Ao lado, barra de
  teclas, Encerrar terminal só no que o Specsfy abriu, menu Novo agente
  (Claude Code, Codex, Antigravity, OpenCode), janela da pergunta do agente
  com o limite do Codex, botão Implementar da spec com Em implementação,
  Parar e `.specsfy/run/herdr-control.json`, e o aviso
  `Verifique as correções da spec NNNN` ao agente nos vereditos Reprovado e
  Revisar. Entra na ordem de leitura logo depois do painel.
- Guia do painel com o topo (ícones dos agentes ativos e aviso de versão
  nova do painel), a Visão geral nova (indicadores, horas por dia e por
  agente, specs por estado, tarefas e portões, marcações, em
  desenvolvimento agora e servidores com Ativar, Desativar e abrir), as abas
  Ato I, II e III da spec, a aba Editar de Markdown na spec, no backlog e no
  inbox, o Apresentar do quadro e o botão Painel ao lado ou Painel no topo
  da prévia do mockup.
- `docs/develop/context/v2.md` registra `.specsfy/run/herdr-control.json`
  (`specsfy.herdr-control/1`, `domain/v2/herdr-space.ts`) e o aviso de
  correção do `feedback add`.
- Skill `specsfy-06-implement`: seção Sessão aberta pelo painel, para o
  agente aberto pelo Implementar (tarefa inicial do orquestrador, mensagens
  da pessoa no terminal, aviso de correção levado ao modo `aplicar` da
  `specsfy-mockup-review`, perguntas pelo contrato numerado e flag antes de
  pausar). Skill `specsfy-mockup-review` e as páginas das duas skills no
  guia explicam o aviso ao agente.
- Atualização de projetos existentes: `specsfy mockup init` reescreve o kit
  do mockup com a barra nova, citado no guia do painel, na migração para a
  v2 e na referência de mockup da `specsfy-06-implement`.
- `Mockup Gate` no modelo da spec, com `Skipped` para spec sem interface.
- Receita do `.env.testing` para projeto Laravel novo, com a chave de teste.

### Alterado

- **Contrato CRUD adequado ao produto:** a listagem pode ser tabela, cartões, lista ou quadro, declarada na
  spec e cobrada na tarefa do Ato III. DataGrid com coluna ID segue como padrão administrativo.
- **Ato I sem tarefa de código:** a validação da definição e do mockup não exige mais tarefa `[CODE]`.
- **Mudança tardia nos quatro atos:** mudança de tela reabre o Mockup Gate, e o impacto lista todo ID alterado.
- `Spec.md` e `Tasks.md` sem exemplos presos ao Laravel.
- `specsfy-mvp-technology` apresenta opções de stack conforme o produto, com a
  recomendada justificada, no lugar de uma stack padrão fixa.
- O modo `workers` de `specsfy-specialist-cloudflare` virou o especialista
  `specsfy-specialist-cloudflare-workers`; o primeiro fica com DNS e segurança.
- **Novo logo do Specsfy (Encaixe):** o símbolo agora é um S formado por duas peças iguais, a especificação e o código provado, em verde-floresta e lima. O nome aparece em minúsculas e em curvas, sem depender de fonte instalada, e há versões em uma cor. As cores da interface não mudaram.
- **Ícone nas skills:** as 53 skills base e os 33 especialistas levam o ícone e a cor da marca no `agents/openai.yaml`.
- **Skills do método atualizadas para o Specsfy 2.0:** `specsfy-01-inbox` a `specsfy-06-implement`, `specsfy-milestones`, `specsfy-mockup-review` e `specsfy-documentator` reescritas em inglês com saída no idioma configurado em `.specsfy/project.json`, alinhadas aos quatro atos (`I Definir`, `II Mockup`, `III Planejar`, `IV Entregar`), aos 10 blocos de `spec.json#contract` com marcadores estáveis no `spec.md`, às fases da milestone (`definition`, `mockup`, `construction`, `launch`), ao protocolo MCP de perguntas (`questions_ask`) e à paridade entre Laravel PHP, Laravel for Go e Laravel for Rust.
- O binário `specsfy` e o painel web saem deste repositório para o
  [`promovaweb/specsfy-cli`](https://github.com/promovaweb/specsfy-cli), com
  versão, changelog, release e pacote npm próprios. As pastas `cli/` e `web/`,
  os workflows `CLI` e `CLI Release` e o `scripts/install-cli.sh` (no
  `specsfy-cli`, `scripts/install.sh`) deixam o framework.
- `VERSION` passa a valer só para o framework: skills, especialistas, agentes
  Hermes, guia e ebook. O `make verify-version` deixa de olhar para o CLI.
- `scripts/release.mjs` prepara e publica só o framework: `VERSION`, sincronia
  do `example/`, sinais dos especialistas, ebook, testes, tag e GitHub Release
  com o PDF e o EPUB do ebook.
- Guia, `README.md`, `CONTRIBUTING.md`, `AGENTS.md` e `docs/develop/` citam o
  repositório do binário por link; a página de referência do CLI continua no
  guia.
- O `spec.md` é a fonte de todas as seções da spec. O `spec.json` guarda só o
  que o binário grava: tarefas, tempos, revisões, histórico e aprovações.
- O modelo da spec tem quatro atos: Definir, Mockup, Planejar, Entregar e validar.
- `RefreshDatabase` e `DatabaseMigrations` são aceitos com SQLite em memória. O
  gate lê `.env.testing`, `phpunit.xml`, terminal, configuração em cache e
  código, e recusa se algum apontar para outro banco.
- Tela sem cadastro declara `Contrato CRUD: Não aplicável` com o motivo. O gate
  recusa quando a spec grava, edita ou apaga registros.
- Tarefas `[DESIGN]` do mockup são concluídas e aprovadas antes do plano e dos
  testes. Tarefa `[CODE]` continua exigindo o teste em vermelho antes.

### Removido

- Dependência externa do Designfy e do MVPfy nas skills do método e no guia de
  instalação: as capacidades de MVP, Marca e Design passam a fazer parte do
  próprio inventário do Specsfy.

### Corrigido

- **D1 sem `--local`:** a proteção do banco recusa comando do `cf` e do Wrangler que grava sem `--local` explícito.
- **Documentação do banco:** `docs/database.md` e o contexto leem o SQL real, com renomeação, remoção e relações.
- **Monitor de contexto:** o reconhecimento sem mudança passa a valer nas próximas conferências.
- O `vault.mjs` do especialista de entrega remove do ambiente as fontes
  herdadas do Vault; o Ansible não avisa mais que a senha é um diretório (#65,
  correção proposta no PR #66).
- `check_traceability.mjs` separa em `foreign_markers` o marcador de outra
  spec que declara o mesmo arquivo de teste (#67).
- `build_documentation.mjs --check` não depende de `node_modules` nem da
  plataforma, e regravar conserva as descrições já registradas (#64).
- Dependências do `example/` atualizadas no npm e no Composer, sem
  vulnerabilidades conhecidas em 28/12/2026.
- Os validadores não tomam mais a pasta pessoal como raiz do projeto quando existe
  `~/.specsfy`, a pasta de dados do CLI.
- A stack que nega o React ("sem React") não exige componentes React, e a
  proteção do banco recusa mais comandos do Rails que apagam dados (#59).
- **CI da branch `v2`:** o job do exemplo instala o executável público do CLI,
  porque o código dele é privado; o `example/` passa para o Storybook 10,
  compatível com o Vite 8; e a skill `specsfy-mockup-review` volta a passar no
  validador.
- **Skills que citavam comandos inexistentes:** `viewspec`, `catalog`,
  `components`, `capture`, `palette`, `agents resolve`, `mockup approve
  --milestone` e nomes de tools que o binário não tem. Todas passam a usar os
  comandos reais, e um teste do `specsfy-cli` confere cada citação.
- **Regras perdidas na tradução das skills para o inglês** voltaram: preparação
  pelo `specsfy-setup`, transição entre skills na mesma conversa, retomada,
  reserva sem MCP e registro de tempo por etapa.
- Skills citavam comandos inexistentes, o Designfy externo e caminhos antigos.
- A revisão visual aceita os cinco assuntos no singular, sem acento e em
  qualquer ordem, e só é cobrada em tarefa de teste que confere aparência.
- As mensagens dos validadores dizem o que escrever, com um exemplo.
- Guia: 22 agentes, 17 abas da TUI, códigos de saída 11 a 15, os dois
  `migrate --check` e os comandos do mockup no primeiro projeto.
- `specs change` encontra a versão anterior de uma spec que mudou de pasta.
- Migration com SQLite em memória é comprovada pelos testes que recriam o banco.
- Especialista de Inertia: não repete o layout que o `app.tsx` já aplica.
- Guia do primeiro projeto: começo sem MVP, banco de teste, build, instalação dos
  pacotes do mockup e comparação da tela com o app antes da entrega.
- `specsfy-05-tasks` traz um exemplo completo da tela ao código de servidor.
- `capture.mjs` aceita um navegador já instalado por `--executable-path`.
- `mvp-json.md` diz quais campos são listas de textos.
