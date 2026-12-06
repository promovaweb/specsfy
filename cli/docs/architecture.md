# Arquitetura

```text
src/
  main.ts                 entry point: decide TUI, CLI ou help
  app/
    manifest.ts           identidade do binário (name, version, author, links)
    exit-codes.ts         tabela de exit codes
    errors.ts             AppError e atalhos error.*
  config/
    paths.ts              ~/.<bin>/ e variáveis de ambiente
    settings.ts           settings.json e SETTINGS_SCHEMA
    crypto.ts             AES-256-GCM e master key
    credentials.ts        cofre cifrado
  core/
    project.ts            descoberta da raiz do projeto
    overview.ts           leitura do projeto: specs, progresso, backlog e inbox
  domain/
    lifecycle.ts          mudanças de estado e migrações de specs
    spec-paths.ts         varredura de layouts e resolução de seletores de spec
    progress.ts           progresso, gates e leitura das tarefas
    red-tasks.ts          seleção de teste TDD com Plan Gate pendente
    backlog.ts            itens de specs/backlog/
    inbox.ts              capturas de specs/inbox/
    installer.ts          instalação das skills, .specsfy/ e blocos gerenciados
    designfy.ts           resolução, verificação e cache do binário Designfy
    catalog.ts            catálogo de especialistas
    spec-specialists.ts   declarações, sinais e instalação de especialistas
    skill-lock.ts         skills-lock.json
    prerequisites.ts      checagens de ambiente
    github.ts             API do GitHub e resolução do token
    updater.ts            troca do próprio binário
    project-testing.ts    runner da suíte do projeto
    milestones.ts         milestones e índice de specs.md
    clickupfy.ts          ponte com o ClickUpfy
    v2/                   dados da v2: project.json, spec.json, tempo, agentes, comentários, versões, mockup e Storybook
      json-file.ts        leitura e gravação atômica dos JSON com schema versionado
      project-file.ts     fluxo, fases e regra da fase mockup (spec 0026)
      spec-file.ts        spec.json: status, flag, revisões e reparo (spec 0027)
      task-status.ts      troca de status com tempo automático e tarefas R (specs 0027, 0028, 0039)
      time.ts             entradas de tempo, sugestão de fim e folha de ponto (spec 0028)
      agents-file.ts      agents.json, detecção do agente e resolução (spec 0029)
      comments.ts         comentários, âncoras, tarefas R e sugestões do mockup (spec 0039)
      policies.ts         regras da v2 somadas aos gates
      changelog.ts        changelog.json, SemVer e o CHANGELOG.md gerado entre marcadores (spec 0040)
      releases.ts         sugestão de versão, plan, list, show, corte, arquivo de versão e tag local (spec 0040)
      mvp-items.ts        itens MVP-NNN do MVP.md e vínculo do backlog (spec 0041)
      trace-map.ts        leitura única das fontes, mapa de vínculos e elos soltos (spec 0041)
      timeline.ts         linha do tempo em done, now e next e o resumo "você está aqui" (spec 0041)
      mockup.ts           mockup/routes.json, kit do servidor, gate, aprovação e comandos do supervisor (spec 0033)
      feedback.ts         sugestões do mockup em feedback.json, com a tarefa R (spec 0033)
      storybook.ts        varredura, stories mínimas, hash e aprovação dos componentes (spec 0034)
      migrate-v1.ts       plano e aplicação do migrador da v1 para a v2, com a reversão do instalador (spec 0043)
      mockup-kit/         modelos .tpl do servidor do mockup, da barra e do Storybook, importados como texto
  engine/
    script-command.ts     ScriptCommandDef, toCommand e registerScriptTools
    runner.ts             materializa skills/ e executa os scripts .mjs
    verify-spec.ts        checagens de política para a spec selecionada
    skills.gen.ts         árvore de ../skills/ embutida (gerada)
  cli/
    index.ts              runCli(argv): parse, options globais, envelope JSON
    registry.ts           tipos Command, OptionDefinition, Context, Result
    parser.ts             argv → command, arguments e options
    help.ts               renderização do --help a partir do registry
    opencli.ts            descrição OpenCLI a partir do registry
    format.ts             cores, tabelas e seções da saída de texto
    input.ts              leitura de segredos e confirmações
    commands.ts           raiz da árvore de commands
    commands/             um arquivo por grupo de commands
  mcp/
    server.ts             McpServer, stdio e catalog para `mcp --list`
    tools/                uma função de registro por grupo de tools
    resources/            resources e templates
    prompts.ts            prompts
  server/                 specsfy serve (spec 0030): painel, API /api/v1 e eventos
    index.ts              startPanelServer (Bun.serve) e runServe, o serve em primeiro plano
    contract.ts           cópia fiel de ../web/src/api/contract.ts: rotas, eventos e tipos
    router.ts             roteador de /api/v1 com :param, 404 e 405
    http.ts               envelopes { ok, data } e { ok: false, error } e mapa exit code → erro HTTP
    api.ts                tabela de rotas (reais antes, pendentes no fim)
    routes/               um arquivo por grupo de rotas; pending.ts responde 501 (spec 0042)
    views.ts              projeção domínio → contrato das rotas da spec 0030
    projections.ts        projeção domínio → contrato de versões, linha do tempo, trace, mockup e Storybook
    files.ts              regra de caminho, etag e gravação com conflito
    events.ts             vigia do disco, fotografia do projeto e eventos SSE
    ports.ts              porta livre, IP da rede e tailnet
    processes.ts          supervisor de painel, mockup, Storybook e app (.specsfy/servers.json)
    static.ts             painel: proxy de desenvolvimento, web/dist ou o módulo embutido
    web.gen.ts            painel compilado de ../web/dist em base64 (gerado, versionado)
  tui/
    index.ts              montagem: header, tabs, content, status bar
    theme.ts              paletas terminal, night e day
    screen.ts             contrato Screen e ScreenContext
    components.ts         panel, keyValueTable, list, heading, dim
    screens/              uma aba por arquivo
  skill/
    index.ts              docs/ embutida + referência gerada do registry
docs/                     documentação do binário; entra no --skill
scripts/
  embed-skills.ts         gera src/engine/skills.gen.ts a partir de ../skills/
  embed-web.ts            compila ../web/ e gera src/server/web.gen.ts
  check-docs.ts           confere a cobertura de commands, screens, tools e keys
  build.ts                compila o executável com bun build --compile
template/                 stubs de command, screen, tool e banco SQLite opcional
.agents/skills/           skills do framework Termfy, instaladas via npx skills
tests/                    bun test
```

## Camadas do domínio

`src/core/` lê o projeto. `project.ts` encontra a raiz a partir de `specs/`,
`.specsfy/` ou `skills-lock.json`. `domain/spec-paths.ts` resolve o seletor
da spec (número, pasta, slug ou caminho). `overview.ts` monta a visão de leitura usada por
`status`, `specs list`, `specs show`, as tools MCP e as screens da TUI. Nada
em `core/` escreve arquivos.

`src/domain/` guarda as regras portadas do CLI anterior: estados da spec,
transições aceitas, escrita de inbox e backlog, instalação e atualização do
framework, catálogo de especialistas, lock, testes do projeto, milestones e
GitHub. Os commands nativos chamam essas funções diretamente, sem passar por
um script.

Transições e migrações usam um lock SQLite por projeto, em um arquivo no
diretório temporário do sistema. `BEGIN IMMEDIATE` adquire a trava antes de
procurar a spec. A mesma trava cobre a movimentação, a escrita do status e
dos vínculos no backlog, a atualização dos milestones e a leitura do
vínculo com o ClickUp. A espera por uma trava ocupada tem limite de 30
segundos. O sistema libera a trava se o processo terminar abruptamente.
Com a pasta como fonte do estado atual, a transição seguinte pode reescrever
referências aos layouts legados e a qualquer estado anterior da mesma spec.

`src/engine/` executa os scripts do framework embutidos. A árvore de
`../skills/` é importada como texto em `skills.gen.ts`, gerado por
`scripts/embed-skills.ts` com `bun run embed`. Na primeira execução de cada
versão, `runner.ts` grava a árvore em
`~/.specsfy/runtime/<version>-<digest>/skills/` e roda cada `.mjs` com o
próprio executável e `BUN_BE_BUN=1`, sem Node.js na máquina. Quando um script
chama `node` por conta própria, `ensureNodeShim()` coloca no `PATH` um shim
que reexecuta o binário como Bun, inclusive para processos netos. A variável
`SPECSFY_SKILLS_DIR` aponta para uma árvore já existente, usada nos testes do
framework.

## ScriptCommandDef

`ScriptCommandDef` é a ponte declarativa entre os scripts e os três modos. Uma
definição diz qual script roda, quais parâmetros ele recebe, como a raiz do
projeto chega e qual é o efeito (`read` ou `write`). A partir dela:

- `toCommand` monta o `Command` do CLI, com arguments, options, exemplos e
  exit codes;
- `registerScriptTools` monta a tool MCP com o mesmo `inputSchema`;
- `executeScriptCommand` resolve a spec para o caminho do `spec.md`, roda o
  script com a raiz do projeto como diretório de trabalho e mapeia o código
  de saída (0 sucesso; gate diferente de 0 vira `GATE_FAILED`; 2 vira
  `USAGE`).

Assim o command e a tool nunca divergem: os dois nascem da mesma definição.

Comandos nativos como `specialists suggest` usam `NativeProjectCommandDef`.
O mesmo adaptador gera argumentos, opções e schema MCP, e chama a função
de execução nativa após resolver o projeto. O filtro de stack fica nessa
função: o especialista de tecnologia só é sugerido quando o catálogo ou o
`.specsfy/STACK.md` confirma a tecnologia, e uma declaração do mesmo modo permite sugerir o par. A análise preserva
os números das linhas do Markdown e agrupa as ocorrências pelo par nome e modo.

`verify` sem filtro usa a política de projeto de `verify_repo.mjs`. Com
`--spec`, o CLI resolve a spec antes de executar os scripts de validação
aplicáveis ao seu estado. A seleção por estado é coberta pelos testes de
política, e cada script recebe a mesma raiz e os mesmos argumentos de gate.

## Dados da v2

`src/domain/v2/` guarda os arquivos opcionais da v2. Cada módulo lê e grava
um JSON com `schema` versionado, por arquivo temporário e `rename`, e
preserva as chaves desconhecidas. Projeto sem esses arquivos segue o fluxo
da v1. CLI, MCP, TUI e o futuro painel web usam as mesmas funções, sem
dependência de servidor. As regras da v2 que tocam os gates entram pelo
campo `augment` de `ScriptCommandDef`: a função roda depois do script e
grava o resultado em `data.policy`; quando reprova, o exit code vira
`GATE_FAILED`.

Na onda 3, `domain/v2/` ganhou a importação nativa do `MVP.md`
estruturado (`mvp-import.ts`), o contrato e a comparação da fase de
servidor (`backend.ts`, `compare.ts`), as stacks (`stacks.ts`, que lê o
campo `v2` do catálogo de especialistas e detecta `laravel-php`,
`laravel-go` ou `laravel-rust` pelo `project.json`, `artisan`, `go.mod` ou
`Cargo.toml`) e os achados dos agentes Hermes (`findings.ts`). Os perfis
Hermes e as abas do Herdr ficam em `domain/v2/hermes.ts` e
`domain/v2/herdr.ts`; a árvore de `../hermes/` entra no binário por
`src/engine/hermes.gen.ts` (`bun run embed:hermes`). Os executáveis externos
(`hermes`, `hc`, `herdr`) só são chamados por esses módulos, pelo caminho de
`SPECSFY_HERMES_BIN`, `SPECSFY_HC_BIN` e `SPECSFY_HERDR_BIN`.

`domain/agent-mcp.ts` grava a entrada `specsfy` do MCP nos arquivos dos
quatro agentes (`.mcp.json`, `.codex/config.toml`, `opencode.json` e o
plugin do `agy` em `.agents/plugins/specsfy/`), chamado pelo `install` e
pelo `update` dentro da mesma reversão das skills.

## Servidor local e painel

`src/server/` é a camada do `specsfy serve` (spec 0030). Ela importa de
`app/`, `config/`, `core/` e `domain/`, como `cli/` e `mcp/`, e nenhuma
outra camada importa dela, salvo o command `serve` e as tools `servers_*`.
As rotas não guardam regra de negócio: cada uma chama a mesma função do
domínio usada pelo command e pela tool, e `views.ts` e `projections.ts`
só renomeiam e somam campos para o formato de `contract.ts`. O contrato é
escrito em `../web/src/api/contract.ts` e copiado sem edição; um teste
compara as duas cópias.

As rotas não emitem eventos. O vigia de `events.ts` observa `specs/`,
`.specsfy/`, `docs/` e os Markdown da raiz, compara uma fotografia do
projeto antes e depois de cada mudança e emite os eventos tipados
(`spec.changed`, `task.status`, `comment.*`, `feedback.*`,
`release.changed`, `servers.changed` e os demais). Assim uma mudança feita
pelo painel, pelo CLI, pelo MCP ou num editor chega igual ao painel.

O painel compilado entra no binário por `web.gen.ts`, gerado por
`bun run embed:web` e importado de forma estática pelo `static.ts`; o
`embed:web:check` do `validate` confere o digest das fontes de `../web`.
O supervisor de `processes.ts` sobe o mockup e o Storybook com os comandos
de `domain/v2/mockup.ts` quando `mockup/routes.json` e `.storybook/`
existem, regrava o kit do mockup antes de subir e passa `SPECSFY_BIN` no
ambiente.

## Fluxo de execução

1. `main.ts` lê `argv`. Sem argumentos e com TTY, chama `runCli(["tui"])`.
   Sem TTY, imprime o help e sai com 2. Com argumentos, passa adiante.
2. `parser.ts` caminha pela árvore do registry, separa options e arguments e
   valida contra as definições. Falhas viram `AppError(2)`.
3. `index.ts` trata `--version`, `--opencli`, `--skill` e `--help`. Depois
   chama `run(ctx)` do command.
4. O command devolve `{ data, text }`. `index.ts` imprime texto ou o
   envelope JSON e devolve o exit code.
5. `main.ts` encerra o processo com esse code.

`mcp` e `tui` são commands como os demais; eles só não devolvem antes de o
transporte ou o renderer fechar.

## Regras de dependência

- `app/` não importa de nenhuma outra camada.
- `config/` importa só de `app/`.
- `domain/` importa de `app/` e não conhece CLI, MCP ou TUI.
- `core/` importa de `app/` e `domain/`.
- `cli/`, `mcp/` e `tui/` importam de `app/`, `config/`, `core/` e `domain/`.
  `mcp/` e `tui/` podem reutilizar funções de `cli/commands/*` que coletam
  dados (como `aboutData`), nunca o contrário.
- `engine/` importa de `core/` e usa os tipos de `cli/registry.ts` e
  `mcp/server.ts` para gerar command e tool da mesma definição.
- `skill/` importa de `cli/registry.ts` para gerar a referência.
- `server/` importa de `app/`, `config/`, `core/` e `domain/`; só o command
  `serve` e as tools `servers_*` importam de `server/`.

## Idioma do código

Todo o código é em inglês: nomes de arquivos, identificadores, comentários,
mensagens do binário, commands, options, keys e campos do `--json`. A
documentação em `docs/`, o `README.md`, o `AGENTS.md` e as skills são em
português do Brasil com os termos técnicos em inglês.

## Build

`bun run build` compila `src/main.ts` em `dist/<bin>` para a plataforma atual
com `bun build --compile`. `bun run build:all` gera linux-x64, linux-arm64,
darwin-x64, darwin-arm64 e windows-x64. O OpenTUI embute a biblioteca nativa
no executável; o `docs/` entra como texto; o `package.json` entra como JSON;
`skills.gen.ts` carrega a árvore de skills; `web.gen.ts` carrega o painel web.
