# MCP

`{{bin}} mcp` transforma o processo em um servidor Model Context Protocol
sobre stdio. Nada mais é escrito em stdout; diagnósticos vão para stderr.
Qualquer client MCP pode chamar as tools, ler as resources e usar o prompt
registrado.

## Configuração no cliente

A entrada genérica de um servidor MCP é:

```json
{ "command": "{{bin}}", "args": ["mcp"] }
```

No Claude Code, o bloco fica em `mcpServers`:

```json
{
  "mcpServers": {
    "{{bin}}": { "command": "{{bin}}", "args": ["mcp"] }
  }
}
```

O caminho curto é `claude mcp add {{bin}} -- {{bin}} mcp`.

No Codex, o arquivo `~/.codex/config.toml` recebe:

```toml
[mcp_servers.{{bin}}]
command = "{{bin}}"
args = ["mcp"]
```

No OpenCode, o `opencode.json` do projeto ou o arquivo global recebe o
servidor local com o command em lista:

```json
{
  "mcp": {
    "{{bin}}": { "type": "local", "command": ["{{bin}}", "mcp"], "enabled": true }
  }
}
```

No Antigravity CLI (`agy`), o plugin do projeto fica em
`.agents/plugins/{{bin}}/mcp_config.json`, no mesmo formato `mcpServers` do
Claude Code, ao lado de um `plugin.json` com `{ "name": "{{bin}}" }`.

O `install` e o `update` do Specsfy gravam essas quatro entradas no
projeto (spec 0026), sem apagar os outros servidores: `.mcp.json`,
`.codex/config.toml`, `opencode.json` e o plugin do `agy`. O command é um
nome do PATH, então os arquivos podem ser versionados: a key `mcp.command`
quando definida (no projeto, com `config set --project`, ou no usuário);
senão o command que a entrada já tem em cada arquivo, para que `install`,
`update` e `migrate v2` não troquem um nome que a pessoa ajustou; senão o
nome com que o binário foi chamado (`specsfy2` numa cópia instalada com
esse nome). O conselho `agy-mcp` do `doctor` usa o mesmo nome.

### Aviso do `agy` e o arquivo global

O Antigravity CLI 1.5.25 não descobre o plugin do projeto (`agy plugin list`
responde "No plugins installed") e lê só o arquivo global do usuário,
`~/.gemini/config/mcp_config.json`. O Specsfy continua gravando apenas o
plugin do projeto e nunca grava no arquivo global. Quando
`antigravity-cli` está em `skills.agents`, o `install`, o `update` e o
`doctor --project` avisam onde está o MCP do projeto e trazem o trecho
pronto para colar em `mcpServers` do arquivo global:

```json
{
  "mcpServers": {
    "{{bin}}": { "command": "{{bin}}", "args": ["mcp"] }
  }
}
```

O command só lê o arquivo global, para saber se já existe um servidor
`{{bin}}` lá. O resultado vai no campo `agy_mcp` do `--json` do `install`
e do `update` (no `update`, só quando o framework é planejado) e no check
`agy-mcp` do `doctor --project`. O aviso também sai no stderr.

| Campo de `agy_mcp` | Conteúdo |
| --- | --- |
| `project_plugin` | pasta do plugin no projeto, `.agents/plugins/{{bin}}/` |
| `global_config` | arquivo global lido para detectar colisão |
| `status` | `configured` (a mesma entrada já está lá, check `ok`), `missing` (sem entrada) ou `collision` (outro servidor `{{bin}}` já está lá) |
| `server` | nome a usar; na colisão, `{{bin}}-<pasta do projeto>`, como `{{bin}}-meu-app` |
| `snippet` | JSON pronto para colar em `mcpServers` |
| `message` | o aviso em uma frase, com o trecho |

Se já houver um servidor `{{bin}}` diferente no arquivo global, troque o nome
da entrada colada (o aviso já sugere `{{bin}}-<pasta>`). A variável
`SPECSFY_AGY_MCP_CONFIG` troca o caminho do arquivo global; os testes a
apontam para um arquivo temporário.

| Variável | Uso |
| --- | --- |
| `SPECSFY_AGY_MCP_CONFIG` | caminho do arquivo global de MCP do `agy` lido pelo aviso; padrão `~/.gemini/config/mcp_config.json` |

Para desenvolvimento, sem compilar, use
`"command": "bun", "args": ["run", "src/main.ts", "mcp"]`.

## Orientação para o agente

1. Comece por `project_status`. Ele devolve specs por estado, progresso,
   gates, backlog e inbox em uma chamada.
2. Aprofunde com `specs_list` e `spec_get`. Use `spec_get` com `content: true`
   quando precisar do Markdown inteiro da spec.
3. Antes de alterar, leia a tool e confirme o efeito. As tools de escrita
   mudam arquivos do projeto e não pedem confirmação.
4. Rode os gates pela tool correspondente. Um gate reprovado devolve
   `isError: true` com os achados no payload; leia o conteúdo antes de tentar
   corrigir.
5. `verify` roda a política inteira e também usa `isError` quando falha. É a
   mesma chamada do CI.

Nenhuma tool devolve o valor de uma credencial. Segredos ficam no cofre, no
CLI, onde há confirmação humana.

## Tools

A coluna Arquivos diz se a tool só lê, altera arquivos do projeto, ou lê e
grava apenas quando uma option pede.

| Tool | Função | Arquivos |
| --- | --- | --- |
| `about` | Versão, executável, runtime, plataforma e créditos do binário. | só lê |
| `exit_codes` | Tabela de exit codes do processo. | só lê |
| `skill` | Documentação embutida, inteira ou por topic. | só lê |
| `config_list` | Cada key de settings.json com o valor efetivo. | só lê |
| `config_get` | Valor de uma key de settings.json. | só lê |
| `credentials_status` | Nomes salvos e origem da master key, sem valores. | só lê |
| `doctor` | Diagnóstico de runtime, terminal e configuração. Devolve `checks` e `ok`, sem valores de credenciais. | só lê |
| `project_status` | Visão geral: specs por estado, progresso, gates, backlog e inbox. | só lê |
| `specs_list` | Lista specs com estado, gates e progresso das tarefas. | só lê |
| `spec_get` | Uma spec com metadados, gates, tarefas e, opcionalmente, o Markdown. | só lê |
| `backlog_list` | Itens de `specs/backlog/`. | só lê |
| `inbox_list` | Capturas de `specs/inbox/`. | só lê |
| `scripts_list` | Scripts do framework embutidos no binário. | só lê |
| `inbox_capture` | Registra uma captura em `specs/inbox/` a partir do texto original, sem interação. | altera |
| `backlog_start` | Cria um item numerado em `specs/backlog/` sem promover uma spec. | altera |
| `spec_create` | Cria uma spec em `specs/draft/` com o próximo número, a partir do template instalado. | altera |
| `spec_research` | Lista e carrega a pesquisa local indexada pela spec e confere as afirmações. | só lê |
| `spec_change_analyze` | Compara a spec no Git com a versão do worktree: IDs e seções alterados e gates a reabrir. | só lê |
| `task_next` | Próxima tarefa pronta e próximo item da checklist. `all` lista todas. Com `phase: "red"`, seleciona até uma tarefa TDD elegível antes do Plan Gate. | só lê |
| `delivery_render` | Resumo de entrega: gates, IDs entregues, tarefas, provas e rollback. | só lê |
| `inbox_process` | Move a captura para `specs/inbox/processed/` quando specs com o Definition Gate aprovado a cobrem. Atualiza os vínculos em specs, backlog e contexto. | altera |
| `spec_transition` | Move a spec para uma pasta de estado vizinha e atualiza o Status e os vínculos do backlog. | altera |
| `spec_effort` | Registra o esforço de 1 a 10 com uma justificativa. | altera |
| `specs_migrate` | Move specs dos layouts antigos para as pastas de estado, pelo Status. | altera |
| `task_check` | Marca ou desmarca uma tarefa, ou um item da checklist, no `spec.md`. | altera |
| `gate_spec` | Valida a estrutura da spec no contrato Specsfy/2.0. | só lê |
| `gate_tasks` | Valida as tarefas da seção 14. | só lê |
| `gate_interface` | Valida a fase de interface das tarefas de uma spec com interface para pessoas. | só lê |
| `gate_trace` | Confere a rastreabilidade entre os IDs da spec e os marcadores dos testes. | só lê |
| `gate_acceptance` | Confere se cada item de aceite (AC) tem um resultado aprovado. | só lê |
| `gate_evidence` | Confere as provas materiais das tarefas no Evidence Contract 1. | só lê |
| `gate_findings` | Valida os achados de produto, arquitetura e segurança registrados na spec. | só lê |
| `gate_database` | Confere que os testes usam um banco separado e que um comando não apaga dados. | só lê |
| `verify` | Roda a política do projeto ou diagnostica uma spec com `spec`. Retorna o resultado e os avisos de especialistas com sinais e evidências em `warnings`. | só lê; grava o atestado com `attestation` |
| `context_setup` | Cria o contexto mínimo do projeto e os blocos em `AGENTS.md` e `CLAUDE.md`, sem sobrescrever arquivos existentes. | altera |
| `context_inspect` | Resume as fontes relevantes por grupo: instruções, manifests, rotas, persistência e testes. | só lê |
| `context_interface` | Resume a stack de interface e as rotas e componentes atuais. | só lê |
| `context_monitor` | Aponta os documentos de contexto que precisam de revisão para os arquivos alterados. | só lê; grava acknowledgment com as options |
| `context_stack` | Atualiza o bloco de stack detectada em `.specsfy/STACK.md`. | altera |
| `context_rule` | Acrescenta uma regra confirmada a uma seção de `.specsfy/RULES.md`. | altera |
| `context_database` | Atualiza o bloco de estruturas detectadas em `.specsfy/DATABASE.md`. | altera |
| `context_data` | Registra uma informação confirmada no mapa de dados de `.specsfy/DATABASE.md`. | altera |
| `context_usage` | Estima o tamanho do contexto de uma spec por seção ou ingere o uso de tokens em JSON. | só lê |
| `project_test` | Executa a suíte do projeto com a proteção de banco de testes separado. | só lê; executa processos |
| `milestones_sync` | Reconstrói o progresso dos milestones e o índice de `specs.md`. | altera |
| `milestones_import_mvp` | Importa os requisitos de `MVP.md` como itens de backlog, specs em Draft e o milestone M01. | altera |
| `docs_build` | Reconstrói a documentação do projeto em `docs/` e `.specsfy/PACKAGES.md`; `check` só confere. | altera; `check` só lê |
| `skills_list` | Lista o catálogo de especialistas do repositório remoto do framework. | só lê |
| `skills_detect` | Detecta especialistas compatíveis com os arquivos e as dependências do projeto e dos subprojetos. | só lê |
| `specialists_suggest` | Sugere especialistas por nome e modo, com sinais, linhas de evidência, declaração, instalação e avisos opcionais `catalogWarning` e `stackWarning`. | só lê |
| `framework_install` | Instala as skills base, `.specsfy/` e os blocos gerenciados do projeto. | altera |
| `framework_update` | Deixa as skills do projeto iguais ao inventário do framework; `check` devolve só o plano. | altera |
| `skills_install` | Instala um ou mais especialistas do catálogo. | altera |
| `skills_remove` | Remove skills do namespace Specsfy, incluindo as da base e os especialistas. Preserva skills externas. Com `force`, remove também skills do Specsfy com alterações locais. | altera |
| `update_check` | Consulta a última versão publicada do binário, sem trocar o executável. | só lê |
| `project_show` | Fluxo, fase e stack do projeto e as condições da próxima fase (spec 0026). | só lê |
| `project_phase` | Muda a fase quando as condições passam; `force` com `reason` registra a exceção. Condição que falha devolve `isError`. | altera |
| `project_init` | Cria `.specsfy/project.json` com fluxo, origem, stack e etapa de MVP. | altera |
| `tasks_status` | Troca o status de uma tarefa `T` ou de revisão `R` (`open`, `in_progress`, `done`, `error`), com flag, tempo automático e sincronização do comentário ou da sugestão. | altera |
| `tasks_flag` | Grava ou remove (`clear`) a flag de uma tarefa, até 160 caracteres. | altera |
| `spec_reviews` | Revisões registradas no `spec.json`. | só lê |
| `spec_review_add` | Registra uma revisão: `kind`, `result`, `summary`, `task` e `by`. | altera |
| `spec_rename` | Troca o slug da pasta da spec, mantendo o número, e atualiza backlog, milestones, `specs.md` e os demais arquivos que citam o nome antigo; `dry-run` só lista. | altera |
| `time_start` | Abre uma entrada de tempo numa tarefa, etapa ou escopo; fecha a entrada aberta do mesmo agente em outro alvo. | altera |
| `time_stop` | Fecha a entrada aberta de um alvo. | altera |
| `time_add` | Lança uma entrada retroativa com `start` e `end`. | altera |
| `time_fix` | Grava o fim de uma entrada (`source` `suggested` ou `manual`). | altera |
| `time_gaps` | Entradas sem término com o fim sugerido pelo Git, pelos arquivos e pela entrada seguinte. | só lê |
| `timesheet` | Folha de ponto agrupada por dia, semana, spec, tarefa, agente ou papel, com a repartição por agente. | só lê |
| `agents_show` | Papéis com agente, modelo, esforço e comando de lançamento, e as exceções. | só lê |
| `agents_set` | Atribui agente, modelo e esforço a um papel; aceita os quatro agentes em qualquer papel. | altera |
| `agents_override` | Grava ou remove (`remove`) a exceção de uma spec ou tarefa. | altera |
| `agents_resolve` | Quem deve executar uma spec ou tarefa: papel, agente, modelo, comando e a regra que decidiu. | só lê |
| `comments_list` | Comentários do projeto, de uma spec (`spec`) ou de um documento (`file`), com filtro por `status` e `detached`. | só lê |
| `comments_add` | Cria um comentário com âncora; na spec, cria também a tarefa de revisão `R`. | altera |
| `comments_reply` | Responde a um comentário. | altera |
| `comments_set` | Muda estado, texto ou resolução; a tarefa de revisão acompanha. | altera |
| `servers_status` | Servidores do projeto (`panel`, `mockup`, `storybook`, `app`) com porta, PID, estado e endereços (spec 0030). | só lê |
| `servers_start` | Sobe um servidor pelo nome em segundo plano; `panel` sobe o painel e a API. Sem porta livre ou sem comando, devolve `isError` com `SERVER_UNAVAILABLE`. | executa processos |
| `servers_stop` | Encerra um servidor aberto pelo Specsfy, ou todos; processo alheio na porta fica intocado. | executa processos |
| `changelog_show` | Bloco aberto, versões planejadas e lançadas de `.specsfy/changelog.json` (spec 0040). | só lê |
| `changelog_add` | Acrescenta um item ao bloco aberto e regrava o `CHANGELOG.md`. | altera |
| `changelog_check` | Divergência entre `.specsfy/changelog.json` e `CHANGELOG.md`; `isError` quando há. | só lê |
| `release_plan` | Itens não lançados, specs e milestones envolvidas e a versão SemVer sugerida. | só lê |
| `release_cut` | Fecha a versão: move os itens, grava o arquivo de versão e registra `release` nas specs; `tag` cria a tag local. Nunca faz push. | altera |
| `release_list` | Versões com data, itens, specs, milestones e tempo gasto nas specs. | só lê |
| `timeline` | Linha do tempo em `done`, `now` e `next`, com MVP, milestones, specs, tarefas e versões ligadas (spec 0041). | só lê |
| `trace_map` | Cadeia MVP → backlog → spec → tarefas → versão e os elos soltos; `isError` com `check: true` e elo solto. | só lê |
| `mockup_routes` | Rotas de `mockup/routes.json` com página, dados, variações, spec e ações (spec 0033). | só lê |
| `mockup_check` | Valida `mockup/routes.json`. | só lê |
| `mockup_approve` | Registra a aprovação do mockup; recusa com sugestão aberta, tarefa de interface aberta ou componente sem aprovação. | altera |
| `gate_mockup` | Rota, dados e variações `default`, `empty` e `error` de cada tela da spec. | só lê |
| `feedback_list` | Sugestões do mockup, por spec, estado ou rota. | só lê |
| `feedback_set` | Muda o estado de uma sugestão; a tarefa de revisão `R` acompanha. | altera |
| `storybook_scan` | Componentes, stories, stories faltando e estado da aprovação (spec 0034). | só lê |
| `storybook_scaffold` | Cria a story inicial ao lado do componente. | altera |
| `storybook_approve` | Aprova um componente com o hash atual do componente e da story. | altera |
| `gate_storybook` | Story, stories mínimas e aprovação válida de cada componente da spec. | só lê |
| `backend_contract` | Contrato de servidor das rotas de `mockup/routes.json`: props deduzidas dos módulos de dados e rotas de escrita (spec 0035). | executa código do projeto; não grava |
| `compare_routes` | Compara o mockup com a aplicação rodando, por dado; `isError` com rota diferente ou com erro, e `SERVER_UNAVAILABLE` sem endereço. | executa requisições; grava `.specsfy/compare.json` |
| `findings_add` | Grava um achado aberto de um agente Hermes (spec 0042). | altera |
| `findings_run` | Grava uma execução de checklist, inclusive sem achado. | altera |
| `findings_list` | Achados e as últimas execuções, por estado, agente ou severidade. | só lê |
| `findings_set` | Muda o estado do achado (`open`, `approved`, `dismissed`, `resolved`); aprovado vira captura ou comentário. | altera |
| `herdr_layout` | Padrão de abas do projeto no Herdr, sem abrir nada. | só lê |
| `herdr_state` | Lê as abas no Herdr e grava `.specsfy/run/herdr.json`. | grava estado local |
| `hermes_status` | Perfis Hermes do projeto, versão, última execução e achados abertos. | só lê |
| `migrate_v2` | Plano da migração da v1 para a v2 e, com `yes: true`, a aplicação (spec 0043). Com `check: true`, só lê e devolve `isError` quando há algo a migrar. | altera só com `yes: true` |

As tools `framework_install`, `framework_update`, `skills_list`,
`skills_detect`, `skills_install`, `skills_remove` e `update_check` pertencem
às specs 0002 e 0011. Quando uma versão ainda não as registrar, `mcp --list`
continua sendo a lista efetiva daquela versão. `framework_install` e
`framework_update` aceitam `mvpfy: false`, igual ao `--no-mvpfy`, para não
instalar as skills do MVPfy (spec 0032).

As tools da fase de servidor (`backend_contract`, `compare_routes`), dos
achados (`findings_*`), do Herdr (`herdr_*`) e `hermes_status` nascem das
definições dos commands e devolvem o mesmo `data` do `--json`. Ficam só no
CLI `findings show`, `herdr show` e `hermes install`, `update` e
`remove`, que mudam perfis fora do projeto e pedem confirmação. Os
conceitos estão em [backend.md](backend.md) e [hermes.md](hermes.md).

As tools da v2 (specs 0026 a 0029 e 0039) nascem da mesma definição dos
commands `project`, `tasks status`, `tasks flag`, `specs review`, `time`,
`timesheet`, `agents` e `comments`: recebem os mesmos parâmetros, com
`project` opcional, e devolvem o mesmo `data` do `--json`. Funcionam igual
no Claude Code, no Codex, no Antigravity CLI e no OpenCode; passe `agent`
quando o processo pai não identificar o agente. Os gates `gate_spec`,
`gate_tasks` e `gate_evidence` e a tool `delivery_render` devolvem as regras
nativas da v2 em `policy`, quando alguma se aplica.

As tools do servidor local (`servers_*`), das versões (`changelog_*`, `release_*`, `timeline`, `trace_map`), do mockup (`mockup_*`, `feedback_*`, `gate_mockup`) e do Storybook (`storybook_*`, `gate_storybook`) também nascem das definições dos commands e devolvem o mesmo `data` do `--json`. O `serve` em primeiro plano não é tool: um agente sobe o painel com `servers_start` e o nome `panel`. Ficam só no CLI `changelog remove`, `changelog import`, `changelog build`, `release show`, `release target`, `mockup init`, `feedback show`, `feedback add`, `storybook init`, `storybook revoke`, `servers restart` e `servers logs`. Os conceitos estão em [serve.md](serve.md), [releases.md](releases.md) e [mockup.md](mockup.md).

`specialists_suggest` recebe `spec` (número, slug, nome da pasta ou caminho)
e `project` opcional. Retorna os dados de `specialists suggest --json`. Só
sugere especialista de tecnologia quando a stack do projeto confirma a
tecnologia, pela detecção do catálogo ou pelo `.specsfy/STACK.md`; uma declaração do mesmo par nome e modo na spec também permite a sugestão.

## Resources

| URI | Conteúdo |
| --- | --- |
| `{{bin}}://about` | identidade e runtime do binário em JSON |
| `{{bin}}://exit-codes` | tabela de exit codes em JSON |
| `{{bin}}://skill` | documentação completa em Markdown |
| `{{bin}}://agents` | papéis do projeto encontrado a partir do diretório do servidor, com agente, modelo, esforço, comando de lançamento e exceções, em JSON |
| `{{bin}}://skill/{topic}` | uma seção; os topics são `cli`, `tui`, `mcp`, `config`, `exit-codes` e `reference` |

## Prompts

| Prompt | Arguments | Função |
| --- | --- | --- |
| `operate` | `task` | orienta o agente a ler a documentação e conduzir a tarefa pelo CLI com `--json` |

## Listar sem iniciar

```bash
{{bin}} mcp --list
{{bin}} mcp --list --json
```

## Testar

```bash
npx @modelcontextprotocol/inspector {{bin}} mcp
```

O Inspector abre uma página local para chamar tools, ler resources e
inspecionar as mensagens JSON-RPC.

## Como adicionar uma tool

1. Para uma tool apoiada em script do framework, declare um
   `ScriptCommandDef` no arquivo do grupo. `registerScriptTools` cria a tool a
   partir do mesmo `name`, `tool`, `params` e `effect` que geram o command
   CLI.
2. Para uma tool nativa, copie `template/tool/example.ts` para
   `src/mcp/tools/<name>.ts`.
3. Declare `inputSchema` com Zod e descreva cada campo com `.describe()`. A
   description da tool diz quando usar e o que ela devolve.
4. Devolva `content` em texto e, quando a saída for estruturada,
   `structuredContent` com o mesmo objeto. Use `isError: true` quando a
   operação falhar.
5. Acrescente a tool ao `catalog.tools` para que `mcp --list` a enxergue.
6. Registre a função em `registerAll` em `src/mcp/server.ts`.
7. Teste com o Inspector e com `bun test`.

Nomes de tools usam `snake_case`. Tools que gravam ou chamam APIs externas
precisam dizer isso na description e nunca devem ecoar segredos na resposta.

A tool `doctor` usa a mesma coleta do command CLI: confere runtime, terminal,
permissões da pasta, settings, origem da chave e leitura do cofre. Não grava
arquivos e não retorna valores de credenciais. Cada check traz `name`,
`status` (`ok`, `warn` ou `fail`) e `detail`.
