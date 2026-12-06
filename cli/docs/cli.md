# CLI

## Convenções

- `{{bin}} <command> [subcommand] [arguments] [options]`.
- Options aceitam `--key value` e `--key=value`. Não há agrupamento de flags
  curtas (`-abc`).
- `--` encerra a leitura de options; o que vem depois é argument.
- Options globais valem em qualquer posição, antes ou depois do command.
- Sem argumentos, em terminal interativo, o binário abre a TUI. Sem TTY,
  imprime o help e sai com exit code 2.
- Toda saída de dados vai para stdout. Avisos, progresso e erros em modo
  texto vão para stderr.
- Nomes de commands, subcommands, options, arguments, keys e campos de saída
  são em inglês. Mensagens do binário também.

## Projeto e identificador da spec

Todo command de projeto aceita `--project <dir>`. Sem a option, o binário
sobe a partir da pasta atual até encontrar `specs/`, `.specsfy/` ou
`skills-lock.json`, o que permite rodar de qualquer subpasta. Um Hub com
vários repositórios filhos continua sendo um projeto quando a raiz tem um
desses marcadores.

Onde o command pede `<spec>`, valem quatro formas:

| Forma | Exemplo |
| --- | --- |
| número | `1` ou `0001` |
| nome da pasta | `0001-recuperar-senha` |
| slug sem número | `recuperar-senha` |
| caminho | `specs/in-progress/0001-recuperar-senha/spec.md` |

O binário resolve a forma recebida para o caminho absoluto do `spec.md`
antes de chamar o domínio ou o script do framework.

## Options globais

| Option | Efeito |
| --- | --- |
| `-h`, `--help` | Help do command atual. Exit code 0. |
| `-V`, `--version` | Imprime `{{bin}} <version>`. Exit code 0. |
| `--json` | Saída em JSON com envelope estável. Erros também saem em JSON, em stdout. |
| `--skill [topic]` | Documentação embutida. Topics: `cli`, `tui`, `mcp`, `config`, `exit-codes`, `reference`. |
| `--opencli` | Descrição OpenCLI 0.1 da árvore de commands em JSON. |
| `--no-color` | Desliga cores ANSI. `NO_COLOR=1` tem o mesmo efeito. |

## Saída em texto e em JSON

Texto é o padrão quando `output.format` em settings.json é `text`. Com
`--json`, ou com `output.format = json`, a saída segue este envelope:

```json
{ "ok": true, "command": "{{bin}} config get", "data": { "key": "tui.theme", "value": "terminal" } }
```

`ok` acompanha o exit code. Quando o command termina com código diferente de
0 e ainda produz dados, o envelope traz `ok: false`, o `code` numérico e o
`data` do command. Um gate reprovado, por exemplo, sai com 10 e mostra os
problemas encontrados:

```json
{
  "ok": false,
  "command": "{{bin}} gate spec",
  "code": 10,
  "data": {
    "project": "/home/pessoa/app",
    "script": "specsfy-04-validate/scripts/validate_spec.mjs",
    "exitCode": 1,
    "ok": false,
    "result": { "status": "failed", "findings": ["FR-002 has no BDD scenario"] },
    "stderr": ""
  }
}
```

Falha prevista que interrompe o command antes de produzir `data` usa o
envelope de erro:

```json
{
  "ok": false,
  "command": "{{bin}} credentials get",
  "error": { "code": 4, "name": "CREDENTIALS", "message": "Credential \"x\" not found.", "details": { "name": "x" } }
}
```

O exit code do processo é sempre o mesmo de `error.code` ou de `code`. Um
agente deve ler os dois: o envelope para a mensagem e a lista de problemas, o
code para a classe da falha.

No CI, o `verify` roda a política inteira e falha o job quando encontra
problemas:

```bash
{{bin}} verify --boundary ci --json
```

Com `--attestation .specsfy/attestation.json`, o payload fica gravado para a
etapa seguinte do pipeline.

## Commands

### Projeto

Leitura do estado do projeto. Nenhum command deste grupo altera arquivos.

| Command | Função | Options principais |
| --- | --- | --- |
| `tui` | Abre a interface de terminal. Exige TTY. | `--tab <tab>`, `--project <dir>` |
| `status` | Visão geral: specs por estado, progresso, gates, backlog e inbox. | `--project <dir>` |
| `specs list` | Lista specs com estado, gates e progresso das tarefas. | `--state <state>`, `--project <dir>` |
| `specs show` | Mostra uma spec com metadados, gates e tarefas. | `<spec>`, `--content`, `--project <dir>` |
| `backlog list` | Lista os itens de `specs/backlog/`. | `--project <dir>` |
| `inbox list` | Lista as capturas de `specs/inbox/`. | `--all`, `--project <dir>` |
| `progress` | Progresso de todas as specs ou de uma spec; `--watch` atualiza a cada mudança. | `--spec <spec>`, `--watch`, `--project <dir>` |

### Ciclo da spec

Criação, captura e movimentação do trabalho pelo método.

| Command | Função | Options principais |
| --- | --- | --- |
| `specs new` | Cria uma spec em `specs/draft/` com o próximo número, a partir do template instalado. | `--title <title>`, `--slug <slug>`, `--project <dir>` |
| `specs transition` | Move a spec para uma pasta de estado vizinha e atualiza o Status e os vínculos do backlog. Ordem: `draft`, `defined`, `planned`, `in-progress`, `review`, `completed`. | `<spec>`, `<state>`, `--project <dir>` |
| `specs effort` | Registra o esforço estimado de 1 a 10 com uma justificativa. | `<spec>`, `<effort>`, `--reason <text>`, `--project <dir>` |
| `specs migrate` | Move specs dos layouts antigos para as pastas de estado, pelo Status. | `--project <dir>` |
| `specs research` | Lista e carrega a pesquisa local indexada pela spec e confere as afirmações. | `<spec>`, `--emit-content`, `--max-bytes <bytes>`, `--project <dir>` |
| `specs change` | Compara a spec no Git com a versão do worktree: IDs e seções alterados e gates a reabrir. | `<spec>`, `--base <rev>`, `--mode impact\|changelog`, `--project <dir>` |
| `inbox capture` | Registra uma captura em `specs/inbox/` a partir do texto original, sem interação. | `--input <text>`, `--title <title>`, `--slug <slug>`, `--summary`, `--problem`, `--people`, `--value`, `--signals`, `--data`, `--risks`, `--directions`, `--review`, `--session`, `--turn`, `--sources`, `--project <dir>` |
| `inbox process` | Move a captura para `specs/inbox/processed/` quando specs com o Definition Gate aprovado a cobrem. Atualiza os vínculos em specs, backlog, `PROJECT.md` e documentos Markdown de `.specsfy/`. | `<capture>`, `--spec <ids>`, `--project <dir>` |
| `backlog start` | Cria um item numerado em `specs/backlog/` sem promover uma spec. | `--title <title>`, `--idea <text>`, `--problem`, `--person`, `--result`, `--context`, `--slug <slug>`, `--project <dir>` |
| `tasks next` | Mostra a próxima tarefa pronta da spec com o próximo item da checklist. | `<spec>`, `--all`, `--phase red`, `--project <dir>` |
| `tasks check` | Marca ou desmarca uma tarefa, ou um item da checklist, no `spec.md`. | `<spec>`, `<task>`, `[item]`, `--undo`, `--project <dir>` |
| `tasks delivery` | Monta o resumo de entrega: gates, IDs entregues, tarefas, provas e rollback. | `<spec>`, `--format markdown\|json`, `--preview`, `--project <dir>` |

`specs transition` e `specs migrate` atualizam o campo `Spec promovida` do
backlog. O campo aceita um caminho relativo à raiz do projeto, com ou sem
crases, ou um link Markdown relativo ao arquivo de backlog. A atualização
mantém o formato da célula. Uma nova transição, inclusive para o estado
atual, corrige vínculos que ainda apontam para pastas anteriores da spec.

`tasks next 0001 --phase red` seleciona a primeira tarefa aberta com as tags
`[TEST]` e `[TDD]` cujas dependências estejam concluídas. A ordem é a da seção
14. Use em Defined com Definition Gate aprovado e Plan Gate pendente. Nesse
modo, `--all` também devolve no máximo uma tarefa pronta. A saída inclui as
tarefas RED bloqueadas e retorna 1 se nenhuma tarefa aberta estiver pronta.

`tasks check` aceita como `[item]` uma key de checklist (`PREP`, `EXECUTE`,
`VERIFY`, `VISUAL`, `EVIDENCE`, `IMPROVE`) ou a posição do item, contando a
partir de 1. Sem `[item]`, a própria linha da tarefa muda. `tasks delivery` sem
`--preview` exige Delivery Gate aprovado, nenhuma tarefa aberta e nenhuma
tarefa de revisão `R` aberta (esta última sai com 10).

### Programa v2: fases, status, tempo, agentes e comentários

O que a v2 acrescenta é opcional por projeto e entra por arquivo novo. Um
projeto sem `.specsfy/project.json`, sem `spec.json` e sem
`.specsfy/agents.json` se comporta exatamente como na v1: fluxo `classic`,
nenhuma etapa nova cobrada e nenhum gate novo reprovando. Todo JSON da v2
leva `schema` com nome e versão (`specsfy.project/1`, `specsfy.spec/1`,
`specsfy.time/1`, `specsfy.agents/1`, `specsfy.comments/1`), é gravado de
forma atômica (arquivo temporário e `rename`) com indentação de dois
espaços e preserva as chaves que o binário não conhece. Um arquivo com
versão de schema maior que a conhecida é lido, mas não é regravado.

Tudo vale igual no Claude Code, no Codex, no Antigravity CLI (`agy`) e no
OpenCode. O agente que executa o binário vem de `--agent`, de
`SPECSFY_AGENT` ou do processo pai (`claude` → `claude-code`, `codex`,
`agy` → `antigravity-cli`, `opencode`); sem nenhum deles, `human`. O modelo
vem de `--model` ou de `SPECSFY_MODEL`.

| Command | Função | Options principais |
| --- | --- | --- |
| `project init` | Cria `.specsfy/project.json` com fluxo, origem e stack. O `mockup-first` começa em `mvp` (ou `specification` com `--mvp skipped`). | `--flow classic\|mockup-first`, `--backend laravel-php\|laravel-go\|laravel-rust`, `--origin new\|existing`, `--mvp interview\|code\|skipped`, `--name <name>`, `--project <dir>` |
| `project show` | Mostra nome, fluxo, fase, stack e as condições da próxima fase. O nome vem do campo `name` do `project.json` (gravado por `project init --name`) ou, sem ele, da pasta; `nameSource` diz qual. | `--project <dir>` |
| `project phase` | Muda a fase quando as condições passam; `--force` registra a exceção com o motivo no `history`. | `<phase>`, `--force`, `--reason <text>`, `--project <dir>` |
| `tasks status` | Troca o status da tarefa (`T`) ou da tarefa de revisão (`R`): `open`, `in_progress`, `done`, `error`. | `<spec>`, `<task>`, `<status>`, `--flag <text>`, `--parallel`, `--no-time`, `--dismiss <reason>`, `--agent <agent>`, `--model <model>`, `--project <dir>` |
| `tasks flag` | Grava (ou com `--clear` remove) a flag da tarefa, de até 160 caracteres. | `<spec>`, `<task>`, `--text <text>`, `--clear`, `--project <dir>` |
| `specs repair` | Alinha os marcadores do `spec.md` com os status do `spec.json`. | `<spec>`, `--project <dir>` |
| `specs rename` | Troca o slug da pasta da spec, mantendo o número, e atualiza os arquivos que citam o nome antigo. | `<spec>`, `<slug>`, `--dry-run`, `--project <dir>` |
| `specs review list` | Lista as revisões registradas no `spec.json`. | `<spec>`, `--project <dir>` |
| `specs review add` | Registra uma revisão: quem, tipo, resultado, resumo e tarefa. | `<spec>`, `--kind spec\|code\|interface\|mockup\|storybook`, `--result approved\|changes\|rejected`, `--summary <text>`, `--task <id>`, `--by <agent>`, `--project <dir>` |
| `time start` | Abre uma entrada de tempo numa tarefa, numa etapa da spec ou num escopo fora de spec. | `[spec]`, `[task]`, `--stage <stage>`, `--scope mvp\|setup\|mockup\|project`, `--agent`, `--model`, `--note`, `--project <dir>` |
| `time stop` | Fecha a entrada aberta do alvo. | `[spec]`, `[task]`, `--stage`, `--scope`, `--agent`, `--note`, `--project <dir>` |
| `time add` | Lança uma entrada retroativa com início e fim (`source: "manual"`). | `[spec]`, `[task]`, `--start <iso>`, `--end <iso>`, `--stage`, `--scope`, `--project <dir>` |
| `time fix` | Grava o fim de uma entrada, sugerido pelo `time gaps` ou digitado. | `<spec>`, `<task>`, `<entry>`, `--end <iso>`, `--source suggested\|manual`, `--project <dir>` |
| `time gaps` | Lista as entradas sem término e sugere um fim para cada uma. | `--project <dir>` |
| `time list` | Lista as entradas do projeto ou de uma spec. | `[spec]`, `--open`, `--project <dir>` |
| `timesheet` | Folha de ponto por dia, semana, spec, tarefa, agente ou papel, com a repartição por agente. | `--from <date>`, `--to <date>`, `--group day\|week\|spec\|task\|agent\|role`, `--timezone <zone>`, `--project <dir>` |
| `agents show` | Lista cada papel com agente, modelo, esforço e comando de lançamento, mais as exceções. | `--project <dir>` |
| `agents set` | Atribui agente, modelo e esforço a um papel. | `<role>`, `--agent <agent>`, `--model <model>`, `--effort <effort>`, `--command <text>`, `--project <dir>` |
| `agents unset` | Remove a atribuição de um papel, que volta a resolver para o agente em execução. | `<role>`, `--project <dir>` |
| `agents override` | Grava (ou com `--remove` apaga) a exceção de uma spec ou tarefa. | `<spec>`, `[task]`, `--role <role>`, `--agent`, `--model`, `--effort`, `--command`, `--remove`, `--project <dir>` |
| `agents resolve` | Diz quem deve executar uma spec ou tarefa: papel, agente, modelo e comando. | `<spec>`, `[task]`, `--role <role>`, `--project <dir>` |
| `agents init` | Cria `.specsfy/agents.json` com todos os papéis num agente (padrão: o agente em execução). | `--agent`, `--model`, `--effort`, `--force`, `--project <dir>` |
| `comments list` | Lista os comentários do projeto, de uma spec ou de um documento. | `[spec]`, `--file <path>`, `--status open\|planned\|applied\|dismissed`, `--project <dir>` |
| `comments show` | Mostra um comentário com âncora, tarefa de revisão, resolução e conversa. | `<id>`, `--project <dir>` |
| `comments add` | Comenta a spec ou um documento inteiro, uma seção, uma tarefa ou um trecho citado. | `[spec]`, `--file <path>`, `--text <text>`, `--heading`, `--task`, `--quote`, `--prefix`, `--suffix`, `--author`, `--project <dir>` |
| `comments reply` | Responde a um comentário. | `<id>`, `--text <text>`, `--author`, `--project <dir>` |
| `comments set` | Muda estado, texto ou resolução; a tarefa de revisão acompanha. | `<id>`, `--status`, `--text`, `--resolution`, `--project <dir>` |

#### Fluxo e fase do projeto

`.specsfy/project.json` guarda `flow` (`classic` ou `mockup-first`),
`phase`, `origin`, `stack`, `mvp`, `mockup` e `history`. No `mockup-first`
as fases andam `mvp` → `specification` → `mockup` → `backend` →
`delivered`. `project phase` aceita um passo à frente quando as condições
passam: MVP concluído (`mvp.completedAt`) ou dispensado; ao menos uma spec
com Definition Gate aprovado; mockup aprovado (`mockup.approvedAt`); todas
as specs completas. Qualquer outro movimento, ou condição que falha, sai com
10 (`GATE_FAILED`); com `--force --reason` a mudança é gravada e o `history`
registra `forced: true`, o motivo, o agente e a data.

Na fase `mockup` o `gate tasks` reprova tarefa aberta que cria migration,
model, controller, rota de servidor ou fila: ela fica para a fase
`backend`. A regra só vale no fluxo `mockup-first`.

#### Status, flag e `spec.json`

Cada spec pode ter um `spec.json` ao lado do `spec.md`, com `tasks`
(status, flag, papel, agente e entradas de tempo), `stages`, `reviews` e
`comments`. O arquivo nasce na primeira gravação e acompanha a pasta nas
transições. A linha da tarefa aceita quatro marcadores: `[ ]` aberta, `[~]`
em desenvolvimento, `[x]` fechada e `[!]` com erro; os itens da checklist
seguem só com `[ ]` e `[x]`. Quando marcador e JSON divergem, o Markdown
vale para `open` e `done` e o JSON distingue `in_progress` e `error`;
`specs repair` grava o status efetivo nos dois.

#### Renomear uma spec

`specs rename <spec> <slug>` dá um slug novo à pasta da spec e mantém o
número: `specs rename 0001 cadastro-de-pacientes` move
`specs/<estado>/0001-<antigo>/` para `specs/<estado>/0001-cadastro-de-pacientes/`
e o item `specs/backlog/0001-<antigo>.md` para
`specs/backlog/0001-cadastro-de-pacientes.md`. Em seguida troca o nome
antigo da pasta, como nome inteiro, nos arquivos de texto que o citam: tudo
em `specs/` (spec, backlog, milestones, inbox e pesquisa), `specs.md`, os
JSON de `.specsfy/` (fora `.specsfy/run/`) e `mockup/routes.json`. O
`spec.json`, a folha de ponto, as sugestões e os comentários apontam a spec
pelo número, que não muda. Slug fora do kebab-case ASCII, igual ao atual ou
com destino já existente sai com 2 (`USAGE`); `--dry-run` lista a mudança
sem gravar. O uso típico é encurtar o nome das specs importadas de um
`MVP.md` sem título curto (`0001-mvp-001-a-recepcao-cadastra-...`). Os
movimentos aparecem no Git como arquivos renomeados.

`tasks status ... error` exige flag. Só uma tarefa por spec fica
`in_progress` por agente; outra pede o fechamento da anterior ou
`--parallel`. `tasks check` continua valendo `done` (e `--undo`, `open`) e,
quando o `spec.json` existe, grava o mesmo status nele. `progress`,
`status` e `specs show` devolvem `task_status` e `review` com os totais
`open`, `in_progress`, `done` e `error`; `specs show` lista as tarefas com
`status`, `flag`, `role` e `agent`. Um binário 0.x que lê uma spec da v2
não reconhece `[~]` e `[!]`.

#### Registro de tempo e folha de ponto

Uma entrada é `{ id, start, end, agent, model, role, source, note }`, com
`end: null` enquanto aberta e `source` em `recorded`, `suggested` ou
`manual`. As entradas de tarefa e de etapa ficam no `spec.json`; o trabalho
fora de spec fica em `.specsfy/time.json` com `scope`. Abrir uma entrada
fecha a entrada aberta do mesmo agente em outro alvo, com aviso. Com
`time.autoTrack`, `tasks status ... in_progress` abre a entrada e `done` ou
`error` fecha, salvo com `--no-time`; `done` numa tarefa que já estava
`done` também fecha a entrada que ficou aberta. Fechar a tarefa de revisão
`R` por `comments set` ou `feedback set` fecha a entrada aberta dela.

`time gaps` sugere o fim de cada entrada aberta, nesta ordem: o próximo
commit do Git que toca a pasta da spec ou cita a tarefa, a última
modificação dos arquivos da spec e do worktree depois do início, o início da
entrada seguinte do mesmo agente. A sugestão nunca passa de
`time.maxEntryHours` depois do início. `time fix <spec> <task> <entry>`
grava o valor aceito; `<task>` aceita também o nome da etapa, e `-` nos dois
primeiros argumentos aponta para `.specsfy/time.json`.

`timesheet` devolve `{ range, timezone, group, totals, groups[], entries[], open[] }`.
Os dias seguem `time.timezone` (ou `--timezone`); entrada que atravessa a
meia-noite é repartida entre os dias. `groups[].seconds` soma as entradas;
`agents` conta uma vez os intervalos sobrepostos do mesmo agente, e
`totals.overlap_seconds` mostra a diferença. Entradas sobrepostas saem com
`overlap: true`.

#### Agentes por tipo de trabalho

`.specsfy/agents.json` guarda um papel por tipo de trabalho
(`orchestrator`, `specification`, `code`, `interface`, `documentation`,
`tests`, `review`) e exceções por spec ou tarefa. Os quatro agentes
(`claude-code`, `codex`, `antigravity-cli`, `opencode`) valem em qualquer
papel; outro nome exige `--command`. Sem o arquivo, todo papel resolve para
o agente em execução. `agents resolve` usa, nesta ordem, a exceção da
tarefa, a exceção da spec para o papel e o papel. O papel da tarefa vem de
`tasks.<id>.role` no `spec.json` ou é deduzido: fase de interface ou `[UI]`
→ `interface`, `[TEST]` → `tests`, `[DOC]` → `documentation`, tarefa `R` →
`review`, as demais `code`. O binário só informa o comando de lançamento,
sem flags de permissão; quem lança é a skill ou a pessoa.

#### Comentários e tarefas de revisão

Um comentário de spec fica na chave `comments` do `spec.json`; de outro
documento (backlog, inbox, `MVP.md`, `PROJECT.md`), em
`.specsfy/comments/<caminho-com-traços>.json`. A âncora é `document`,
`section`, `task` ou `selection`; a seleção é reencontrada pela citação com
o prefixo e o sufixo, dentro da seção do `heading`, sem número de linha.
Quando o trecho muda ou some, o comentário continua, com `detached: true` e
a citação original. Estados: `open`, `planned`, `applied` e `dismissed`;
`applied` e `dismissed` exigem `--resolution`.

Todo comentário de spec cria, no mesmo momento, uma tarefa de revisão na
seção `Comentários e revisão` (criada no fim do `spec.md` quando falta, com o
número livre seguinte ao da última seção, `19.` no template; specs antigas com
`15. Comentários e revisão` continuam lidas):
`- [ ] R001 [comentário c-…] texto`. A tarefa segue o comentário (`open` é
`[ ]`, `planned` é `[~]`, `applied` é `[x]`, `dismissed` é `[x]` com
`(descartado: motivo)`) e o contrário também: `tasks status` numa tarefa
`R` muda o comentário, e `--dismiss <motivo>` fecha como descartado. As
sugestões do mockup (`feedback.json`, spec 0033) ganham a mesma tarefa,
`[sugestão f-…]`, com a rota e a resolução da tela. As tarefas `R` contam no
total `review`, separado das tarefas `T`.

`gate spec` reprova spec com comentário `open` ou `planned` no fluxo
`mockup-first`; no `classic`, a mesma regra vira aviso em `data.policy`.
`tasks delivery` sem `--preview` e `gate evidence --delivery` reprovam com
tarefa de revisão aberta. O autor de um comentário feito pelo CLI ou pelo
MCP é o agente em execução; uma pessoa assina com `comments.author` ou com
o usuário do sistema.

### Servidor local, painel e portas

`serve` sobe o painel web, a API `/api/v1` e o canal de eventos
(`/api/v1/events`) do projeto, e controla as portas do mockup, do Storybook
e da aplicação. O servidor escuta em `0.0.0.0` e **não tem autenticação**:
use-o na sua máquina, na rede local ou na tailnet. O painel vem embutido no
binário; nenhuma instalação extra é necessária. A página de conceito, com a
API, os eventos, o `.specsfy/servers.json` e o supervisor, é
[serve.md](serve.md) (spec 0030).

| Command | Função | Options principais |
| --- | --- | --- |
| `serve` | Sobe painel, API e eventos em primeiro plano; sobe também o mockup (quando existe `mockup/routes.json`) e o Storybook (quando existe `.storybook/`). Ctrl+C encerra o painel e o que ele abriu. | `--host <host>`, `--port <port>`, `--only panel\|all`, `--open`, `--no-open`, `--project <dir>` |
| `serve status` | Lista cada servidor com porta, PID, estado e endereço (mesma definição de `servers list`). | `--project <dir>` |
| `serve stop` | Encerra um servidor aberto pelo Specsfy, ou todos sem nome (mesma definição de `servers stop`). | `[name]`, `--project <dir>` |
| `servers list` | Lista os servidores `panel`, `mockup`, `storybook` e `app`. | `--project <dir>` |
| `servers start` | Sobe um servidor em segundo plano na porta preferida ou na próxima livre. | `<name>`, `--port <port>`, `--project <dir>` |
| `servers stop` | Encerra o que o Specsfy abriu; processo alheio na porta fica intocado. | `[name]`, `--project <dir>` |
| `servers restart` | Encerra e sobe de novo um servidor gerenciado. | `<name>`, `--project <dir>` |
| `servers logs` | Mostra as últimas linhas de `.specsfy/run/logs/<name>.log`. | `<name>`, `--lines <n>`, `--project <dir>` |

A porta preferida de cada servidor fica em `.specsfy/servers.json`; quando
ela está ocupada, o supervisor tenta as 49 seguintes e grava a escolhida em
`.specsfy/run/servers.json`. Sem porta livre, sem comando para o servidor ou
com processo que morre antes de abrir a porta, o command sai com 11
(`SERVER_UNAVAILABLE`). O mockup sobe com o Vite do kit
(`.specsfy/run/mockup/vite.config.ts`, regravado antes de cada partida) e o
Storybook com `storybook dev`; os dois recebem `SPECSFY_BIN` no ambiente,
para a barra do mockup gravar sugestões pelo mesmo binário.

### Versões, changelog e linha do tempo

O changelog do projeto vive em `.specsfy/changelog.json`
(`specsfy.changelog/1`) e o `CHANGELOG.md` da raiz é gerado dele, entre os
marcadores `<!-- specsfy:changelog:start -->` e `<!-- specsfy:changelog:end -->`.
`release cut` fecha o bloco aberto numa versão SemVer, grava o arquivo de
versão do projeto e registra `release` no `spec.json` das specs envolvidas;
nunca faz push nem publica. A linha do tempo junta MVP, milestones, specs,
tarefas e versões em Feito, Agora e Pela frente, sem inventar data no
futuro. A página de conceito é [releases.md](releases.md) (specs 0040 e
0041).

| Command | Função | Options principais |
| --- | --- | --- |
| `changelog show` | Bloco aberto, versões planejadas e lançadas. | `--version <v>\|unreleased`, `--project <dir>` |
| `changelog add` | Acrescenta um item ao bloco aberto e regrava o `CHANGELOG.md`; com `--spec`, milestone e MVP vêm da spec. | `--type added\|changed\|removed\|fixed\|security`, `--text <text>`, `--spec <spec>`, `--milestone <id>`, `--mvp <ids>`, `--breaking`, `--project <dir>` |
| `changelog remove` | Remove um item do bloco aberto; item lançado é histórico (sai com 2). | `<id>`, `--project <dir>` |
| `changelog check` | Acusa divergência entre o JSON e o Markdown (sai com 10). | `--project <dir>` |
| `changelog import` | Monta o JSON a partir de um `CHANGELOG.md` existente e acrescenta os marcadores. | `--force`, `--project <dir>` |
| `changelog build` | Regrava o `CHANGELOG.md` a partir do JSON. | `--project <dir>` |
| `release plan` | Itens não lançados, specs, milestones, versão sugerida e arquivo de versão. | `--project <dir>` |
| `release cut` | Fecha a versão (sugerida quando omitida); `--tag` cria a tag local. | `[version]`, `--tag`, `--summary <text>`, `--date <YYYY-MM-DD>`, `--project <dir>` |
| `release list` | Versões com data, itens, specs, milestones e tempo gasto nas specs. | `--project <dir>` |
| `release show` | Uma versão, ou `unreleased`, com itens, specs e tempo. | `<version>`, `--project <dir>` |
| `release target` | Liga milestones a uma versão futura, com dia-alvo opcional. | `<version>`, `--milestone <ids>`, `--date <YYYY-MM-DD\|none>`, `--summary <text>`, `--clear`, `--project <dir>` |
| `timeline` | Linha do tempo em `done`, `now` e `next`, com o resumo "você está aqui". | `--zone <zone>`, `--milestone <id>`, `--release <version>`, `--project <dir>` |
| `trace map` | Cadeia MVP → backlog → spec → tarefas → versão e os elos soltos; `--check` sai com 10 quando há elo solto. | `--check`, `--project <dir>` |

A versão sugerida é major com item `breaking` ou spec com
`breaking: true`; minor com item `added` ou `removed`; patch nos demais. Com
`--tag`, o `release cut` faz o commit `release: <versão>` com os arquivos do
corte antes de criar a tag. O arquivo de
versão vem do `versionFile` do `changelog.json`, da setting
`release.versionFile` ou do primeiro que existir entre `composer.json`,
`package.json`, `Cargo.toml` e `VERSION`.

### Mockup, sugestões e Storybook

No fluxo `mockup-first`, o mockup é a própria interface React da aplicação
servida por um Vite com dados falsos (`mockup/routes.json`,
`mockup/data/`), com uma barra flutuante para trocar resolução, variação e
tema e para registrar sugestões presas a um elemento da tela. Cada sugestão
fica no `feedback.json` da spec e cria a tarefa de revisão `R`. O Storybook
documenta os componentes, e a aprovação de cada um guarda o hash do
componente e da story. A página de conceito é [mockup.md](mockup.md) (specs
0033 e 0034).

| Command | Função | Options principais |
| --- | --- | --- |
| `mockup init` | Grava o kit em `.specsfy/run/mockup/`, cria `mockup/` e o que falta em `resources/js/` e acrescenta as dependências ao `package.json`. Não instala nada. | `--dry-run`, `--project <dir>` |
| `mockup routes` | Lista as rotas com página, dados, variações, spec e ações. | `[spec]`, `--project <dir>` |
| `mockup check` | Valida `mockup/routes.json` (sai com 10 quando reprova). | `--project <dir>` |
| `mockup approve` | Registra a aprovação do mockup no `project.json`; recusa com sugestão aberta, tarefa de interface aberta ou componente sem aprovação. Com `--spec`, aprova uma rodada só com as specs citadas e grava `mockup.rounds` e `mockup.specs`; na fase `mockup`, move o projeto para `backend`. | `--spec <specs>`, `--by <name>`, `--note <text>`, `--project <dir>` |
| `feedback list` | Lista as sugestões. | `[spec]`, `--status open\|planned\|applied\|dismissed`, `--route <path>`, `--project <dir>` |
| `feedback show` | Mostra uma sugestão. | `<id>`, `--project <dir>` |
| `feedback add` | Grava uma sugestão e a tarefa `R`; a barra do mockup usa este command. | `--route <path>`, `--text <text>`, `--kind <kind>`, `--spec <spec>`, `--variant <name>`, `--viewport <name>`, `--payload <json>`, `--author <name>`, `--project <dir>` |
| `feedback set` | Muda o estado da sugestão; a tarefa `R` acompanha. | `<id>`, `--status`, `--resolution <text>`, `--task <id>`, `--project <dir>` |
| `storybook init` | Cria `.storybook/main.ts` e `preview.tsx` e acrescenta as dependências. | `--dry-run`, `--project <dir>` |
| `storybook scan` | Lista componentes, stories, stories faltando e estado da aprovação. | `--project <dir>` |
| `storybook scaffold` | Cria a story inicial ao lado do componente. | `<component>`, `--project <dir>` |
| `storybook approve` | Aprova o componente com o hash atual. | `<component>`, `--spec <spec>`, `--by <name>`, `--project <dir>` |
| `storybook revoke` | Remove a aprovação do componente. | `<component>`, `--project <dir>` |

`gate mockup` e `gate storybook`, na seção [Gates](#gates), conferem o
mockup e as stories de uma spec.

### Fase de servidor e comparação

Na fase `backend` do fluxo `mockup-first`, o servidor é construído pelo
contrato que o mockup aprovado já fixou: as props de cada página, deduzidas
dos módulos de dados de `mockup/`, e as rotas de escrita das ações. O
`compare` pede cada rota à aplicação rodando como visita Inertia e confere
página, chaves e tipos das props; o último resultado fica em
`.specsfy/compare.json` e o gate de entrega exige as rotas da spec sem
diferença. O `serve` sobe a aplicação pelo comando da stack (`laravel-php`,
`laravel-go` ou `laravel-rust`), lido do campo `v2` do catálogo de
especialistas. A página de conceito é [backend.md](backend.md) (specs 0032
e 0035).

| Command | Função | Options principais |
| --- | --- | --- |
| `backend contract` | Contrato de servidor das rotas da spec (ou de todas): rota, página, formato das props e ações de escrita. Roda os módulos de dados do projeto. | `[spec]`, `--project <dir>` |
| `compare` | Compara o mockup com a aplicação por dado e grava `.specsfy/compare.json`; rota diferente ou com erro sai com 10, sem endereço da aplicação sai com 11. | `--route <rota>`, `--spec <spec>`, `--url <base>`, `--project <dir>` |

Com o `MVP.md` estruturado da skill `specsfy-00-mvp`, o
`milestones import-mvp` importa pelo próprio binário: `existente` não gera
backlog nem spec, `[negócio]` fica só no `MVP.md` e, no `mockup-first`,
cada spec nasce com as fases separadas.

### Agentes Hermes, achados e abas do Herdr

A equipe opcional de agentes [Hermes](https://hermes-agent.nousresearch.com)
do projeto vem da pasta `hermes/` do monorepo: sete perfis
`<projeto>-<agente>`, cada um com uma checklist no cron e o MCP
`specsfy mcp`. O que um agente encontra vira achado em
`.specsfy/findings.json`, nunca mudança direta; aprovado, o achado vira
captura no inbox ou comentário na spec. O padrão de abas do projeto no
Herdr fica em `.specsfy/herdr.json`. Tudo é opcional: projeto sem esses
arquivos se comporta como antes. A página de conceito é
[hermes.md](hermes.md) (spec 0042).

| Command | Função | Options principais |
| --- | --- | --- |
| `hermes` | Grupo dos agentes Hermes do projeto. | — |
| `hermes list` | Agentes da pasta `hermes/` com descrição, checklist e skills. | `--project <dir>` |
| `hermes status` | Perfis do projeto com versão instalada, se estão atrás do framework, última execução de cada checklist e achados abertos. | `--project <dir>` |
| `hermes install` | Mostra o plano, confirma e instala os perfis. Sem o Hermes, informa o comando oficial e sai com zero. | `--agents <lista>`, `--yes`, `--project <dir>` |
| `hermes update` | Reinstala os perfis na versão do framework, preservando memória e dados. | `--agents <lista>`, `--yes`, `--project <dir>` |
| `hermes remove` | Remove os perfis com confirmação; `.specsfy/findings.json` fica. | `--agents <lista>`, `--yes`, `--project <dir>` |
| `findings list` | Achados, do mais novo ao mais antigo, e as últimas execuções. | `--status`, `--agent`, `--severity`, `--project <dir>` |
| `findings show` | Um achado com detalhe, locais, execução, resultado e resolução. | `<id>`, `--project <dir>` |
| `findings add` | Grava um achado aberto; com `--run`, soma na execução. | `--agent`, `--title`, `--run`, `--area`, `--severity`, `--detail`, `--evidence`, `--spec`, `--project <dir>` |
| `findings run` | Grava uma execução de checklist, inclusive sem achado. | `--agent`, `--checklist`, `--checked`, `--summary`, `--project <dir>` |
| `findings approve` | Aprova: vira captura no inbox ou comentário na spec. | `<id>`, `--spec`, `--resolution`, `--project <dir>` |
| `findings dismiss` | Descarta com o motivo. | `<id>`, `--resolution <motivo>`, `--project <dir>` |
| `findings resolve` | Marca como resolvido. | `<id>`, `--resolution`, `--project <dir>` |
| `herdr` | Grupo do padrão de abas do projeto no Herdr. | — |
| `herdr layout` | Mostra o padrão de abas; `--apply` abre só as que faltam no espaço atual e, fora do Herdr ou sem resposta do `hc`/`herdr`, grava o arquivo de layout, avisa e sai com 11. | `--apply`, `--project <dir>` |
| `herdr sync` | Lê as abas no Herdr e grava `.specsfy/run/herdr.json`. | `--project <dir>` |
| `herdr show` | Mostra o estado gravado, sem chamar o Herdr. | `--project <dir>` |

`hermes install`, `update` e `remove` só existem no CLI: mudam perfis fora
do projeto e pedem confirmação. Sem terminal interativo, passe `--yes`; sem
ele a operação é cancelada com exit code 130. Os executáveis externos vêm de
`SPECSFY_HERMES_BIN`, `SPECSFY_HC_BIN` e `SPECSFY_HERDR_BIN`
([configuration.md](configuration.md#variáveis-de-ambiente)).

### Migração da v1 para a v2

Quem tem um projeto na v1 leva o projeto inteiro para a v2 com
`migrate v2` (spec 0043). O command lê o projeto, monta um plano arquivo
por arquivo, mostra o plano e pede confirmação. Cada linha do plano traz a
ação (`create`, `update`, `current` ou `skip`) e o motivo.

| Command | Função | Options principais |
| --- | --- | --- |
| `migrate` | Grupo do migrador. Sem subcommand, continua sendo o alias da v1 de `specs migrate`. | `--project <dir>` |
| `migrate v2` | Mostra o plano da migração e aplica depois da confirmação. | `--flow <classic\|mockup-first>`, `--time-from-git`, `--check`, `--yes`, `--project <dir>` |

O que o migrador grava:

- `.specsfy/project.json`, quando falta, com `origin: "existing"`, a
  stack detectada pelo código e o fluxo pedido (`classic` por padrão). Um
  `project.json` presente mantém o fluxo, e um `--flow` diferente é
  recusado com exit code 2.
- `.specsfy/agents.json`, quando falta, como o `agents init`.
- o `spec.json` de cada spec sem ele ou incompleto: status de cada tarefa
  pelo marcador (`[ ]`, `[x]`, `[~]`, `[!]`), papel deduzido como no
  `agents resolve`, etapas `specify`, `validate`, `tasks` e
  `implement` concluídas pela pasta e pelos gates, milestones, itens de
  backlog e `MVP-NNN` citados, e as tarefas de revisão `R`. Quando o
  marcador do `spec.md` diverge do `spec.json`, vale o `spec.md` e o
  caso aparece nos avisos do plano.
- a importação do `CHANGELOG.md`, igual ao `changelog import`, quando
  `.specsfy/changelog.json` falta.
- a versão de cada spec concluída: a menor tag SemVer com o prefixo
  `release.tagPrefix` que contém o commit que moveu a spec para
  `specs/completed/`. Sem essa tag, a spec fica sem versão.
- a entrada `specsfy` do MCP nos arquivos dos quatro agentes.

Com `--time-from-git`, cada tarefa concluída sem tempo ganha no máximo uma
entrada `source: "suggested"`. A tarefa citada junto com a spec em dois ou
mais commits (`0006 ... T003`) fica com a janela desses commits. As outras
dividem, em partes iguais e seguidas e na ordem do ID, o maior trecho da
janela dos commits que tocaram só a pasta dessa spec que nenhuma dessas
janelas cobre, então as entradas não se sobrepõem. Commit que mexeu em
várias specs de uma vez (importação, movimentação em lote) fica fora. Toda
janela é limitada por `time.maxEntryHours`. O agente vem do autor do commit
e fica `human` quando não é um agente conhecido. Sem a option, nenhum tempo
é criado.

Com `--flow mockup-first` num projeto sem `project.json`, a fase é
calculada: `delivered` com todas as specs concluídas, `mockup` quando
alguma spec passou o Definition Gate e `specification` nos demais casos,
com a transição no `history` (`reason: "migrate v2"`). As specs abertas
ganham o bloco `#### Fases do fluxo mockup-first` abaixo de
`### 14. Tarefas` e `phases` no `spec.json`; essa é a única escrita no
`spec.md`, e só nesse fluxo. A etapa de MVP fica `skipped` quando não
existe `MVP.md`.

O plano também lista as skills do framework que faltam em
`.agents/skills/` e `.claude/skills/`, com o command que resolve
(`update`); o migrador não instala skills. Nada é apagado. Uma falha no
meio restaura todos os arquivos que a execução gravou, com a mesma reversão
do instalador. O command roda quantas vezes a pessoa quiser: num projeto
migrado, o plano só tem `current` e nada é gravado.

`--check` só mostra o plano e sai com 10 quando há algo a criar ou
atualizar, e com 0 quando o projeto já está migrado. Sem terminal
interativo e sem `--yes`, o command imprime o plano no stderr e sai com 2,
com a mensagem que pede `--yes` ou `--check`; recusar a confirmação num
terminal sai com 130. Num projeto nativo da v2 (com `project.json`), o
`spec.json` gravado pelos próprios commands (`specs new`, `transition`,
`tasks status`) conta como `current`: registro de tarefa ausente segue o
marcador do `spec.md`, e papéis, etapas, links e versão são lidos do
`spec.md`, então só um registro que contradiz o marcador pede `update`. O
`data.v1` vale `true` só sem `project.json` e com spec sem `spec.json`; é
esse o critério da rota `/migration`, do painel, da TUI e do `doctor`.
Pasta sem `specs/` nem `.specsfy/` sai com 6. Em `--json`, `data`
traz `project`, `agents`, `specs`, `changelog`, `releases`, `mcp`,
`skills`, `warnings`, `totals` e `needed`; depois de aplicar, também
`applied`, `written` e `remaining`.

```bash
{{bin}} migrate v2 --check
{{bin}} migrate v2 --yes
{{bin}} migrate v2 --flow mockup-first --time-from-git --yes
```

### Gates

Cada gate sai com 0 quando aprova e com 10 quando encontra problemas. O
`--json` traz a lista em `data.result`. As regras nativas da v2 (fase
`mockup`, comentários abertos e tarefas de revisão) aparecem em
`data.policy`, cada uma com `rule`, `fail`, `messages` e `details`; só
aparecem quando o projeto usa os arquivos da v2.

| Command | Função | Options principais |
| --- | --- | --- |
| `gate spec` | Valida a estrutura da spec no contrato Specsfy/2.0: cabeçalho, seções obrigatórias, IDs US/FR/NFR/AC, cenários BDD e contrato de interface. | `<spec>`, `--allow-draft`, `--project <dir>` |
| `gate tasks` | Valida as tarefas da seção 14: contrato, dependências, cobertura dos IDs e migrations. | `<spec>`, `--allow-draft`, `--project <dir>` |
| `gate interface` | Valida a fase de interface das tarefas de uma spec com interface para pessoas. | `<spec>`, `--project <dir>` |
| `gate trace` | Confere a rastreabilidade entre os IDs da spec e os marcadores dos testes. | `<spec>`, `--kinds <kinds>`, `--full-chain`, `--minimum-tests <n>`, `--project <dir>` |
| `gate acceptance` | Confere se cada item de aceite (AC) tem um resultado aprovado: a coluna Evidência da seção 12 traz `Passed` ou começa por `Aprovado`, `Aprovada` ou `Passou`; quando falta, `hints` explica o formato. | `<spec>`, `--attestation <file>`, `--project <dir>` |
| `gate evidence` | Confere as provas materiais das tarefas no Evidence Contract 1. | `<spec>`, `--delivery`, `--task <id>`, `--attestation <file>`, `--project <dir>` |
| `gate findings` | Valida os achados de produto, arquitetura e segurança registrados na spec. | `<spec>`, `--project <dir>` |
| `gate database` | Confere que os testes usam um banco separado e que um comando não apaga dados. | `--command <command>`, `--project <dir>` |
| `gate mockup` | Confere rota, dados e as variações `default`, `empty` e `error` de cada tela da spec em `mockup/routes.json` (spec 0033). | `<spec>`, `--project <dir>` |
| `gate storybook` | Confere story, stories mínimas e aprovação válida de cada componente citado na spec (spec 0034). | `<spec>`, `--project <dir>` |
| `verify` | Roda a política do projeto ou diagnostica uma spec. | `--spec <id>`, `--boundary local\|git\|ci`, `--attestation <file>`, `--timeout-seconds <seconds>`, `--max-output-bytes <bytes>`, `--self-test`, `--project <dir>` |

`gate interface` exige `Especialista: specsfy-specialist-ui-components (components)`
no bloco de cada tarefa que implementa uma tela React. O diagnóstico indica o
ID da tarefa que precisa da anotação.

`verify` usa os scripts de `.agents/skills/` do projeto. Quando essa pasta
não existe, usa os scripts embutidos no binário e a checagem de skills falha.
O Node.js não é necessário. O `--self-test` exercita a política e os canários
sem olhar as specs.

Use `verify --spec 0001` para aplicar as checagens do estado a uma única
spec. O resultado inclui o caminho em `data.result.spec`. A consulta focal
dispensa a checagem geral das skills e gera avisos só para a spec selecionada.
O uso no CI continua com `verify` sem filtro.

Para cada spec verificada, o relatório avisa se um especialista declarado é
desconhecido no catálogo ou não está instalado em `.agents/skills/`, e se um
sinal encontrado indica um par nome e modo ainda sem declaração. Em texto, os
avisos vão para stderr. Com `--json`, aparecem em `data.warnings` com
`severity: "warning"`, `kind`, `message` e, para avisos de uma spec, `spec`,
`name`, o modo quando houver e `signals` com as evidências. A stack é calculada uma vez por
execução. Se a detecção falhar, o aviso `stack-detection-failed` informa que a
análise continua com as declarações disponíveis em `.specsfy/STACK.md`. Um
sinal do especialista `laravel` num projeto Laravel for Go ou Laravel for
Rust aparece como `specsfy-specialist-laravel-go` ou
`specsfy-specialist-laravel-rust`, o especialista que a stack usa; um caminho
de módulo como `go.laravel.com/db/sqlite` no STACK.md não declara o Laravel
PHP. O resultado dos gates, o código de saída e o arquivo de atestação seguem a
política de verificação.

### Contexto

| Command | Função | Options principais |
| --- | --- | --- |
| `context setup` | Cria o contexto mínimo do projeto (`PROJECT.md`, `.specsfy/STACK.md`, `RULES.md`, `DATABASE.md`) e os blocos em `AGENTS.md` e `CLAUDE.md`, sem sobrescrever arquivos existentes. | `--project <dir>` |
| `context inspect` | Resume as fontes relevantes por grupo: instruções, manifests, rotas, persistência e testes. | `--project <dir>` |
| `context interface` | Resume a stack de interface e as rotas e componentes atuais. | `--project <dir>` |
| `context monitor` | Aponta os documentos de contexto que precisam de revisão para os arquivos alterados. | `--check`, `--paths <paths>`, `--acknowledge-project-no-change`, `--acknowledge-rules-no-change`, `--project <dir>` |
| `context stack` | Atualiza o bloco de stack detectada em `.specsfy/STACK.md`, preservando linhas e notas humanas. Detecta também Inertia, Tailwind CSS, Vite, Vite Plus, Storybook e Faker no `package.json` e, no Laravel for Go, o driver do banco importado (`go.laravel.com/db/<driver>`). | `--project <dir>` |
| `context rule` | Acrescenta uma regra confirmada a uma seção de `.specsfy/RULES.md`. | `--section <title>`, `--rule <text>`, `--project <dir>` |
| `context database` | Atualiza o bloco de estruturas detectadas em `.specsfy/DATABASE.md` a partir de migrations (Laravel PHP e Laravel for Go), SQL e schemas Prisma; o banco principal vem de `DB_CONNECTION` ou do esquema de `DATABASE_URL` no `.env.example`. | `--project <dir>` |
| `context data` | Registra no mapa de dados uma informação confirmada em conversa, uma linha por nome. | `--name <text>`, `--purpose`, `--store`, `--format`, `--links`, `--access`, `--lifecycle`, `--sources`, `--project <dir>` |
| `context usage` | Estima o tamanho do contexto de uma spec por seção ou ingere o uso de tokens medido em JSON. | `<spec>`, `--usage-json <file>`, `--compare <file>`, `--project <dir>` |

`context monitor` sem `--paths` lê o diff do Git, incluindo staged e arquivos
não rastreados. Com `--check`, um documento pendente sai com 10.

### Entrega

| Command | Função | Options principais |
| --- | --- | --- |
| `test` | Detecta o runner e executa a suíte do projeto, exigindo `.env.testing` com `APP_ENV=testing` e um banco separado. | `--project <dir>` |
| `milestones sync` | Reconstrói o progresso de `specs/milestones/` e o índice de `specs.md`. | `--project <dir>` |
| `milestones import-mvp` | Importa os requisitos de `MVP.md` como itens de backlog, specs em Draft e o milestone M01. | `--project <dir>` |
| `docs build` | Reconstrói a documentação do projeto em `docs/` e `.specsfy/PACKAGES.md`; `--check` só confere. | `--check`, `--project <dir>` |

`test` sem a prova do banco separado sai com 10 antes de o PHP iniciar; sem
runner conhecido, sai com 6. Uma suíte que falha sai com 1 e mantém o código
do runner em `data.exitCode`.

### Framework

O grupo instala e mantém o próprio framework no projeto. `install` publica as
skills base, a pasta `.specsfy/` e os blocos gerenciados de `AGENTS.md` e
`CLAUDE.md`. Com `--detected`, instala também os especialistas que
correspondem aos arquivos e às dependências do projeto. Use
`--specialist <name>` para indicar um especialista e `--force` para
substituir arquivos gerenciados com alterações locais.
`install` e `update` também reconciliam o Designfy. O instalador baixa a
release compatível de `promovaweb/designfy` e verifica o `SHA256SUMS` quando
não encontra um executável compatível. As skills ficam no projeto, e o
binário baixado fica no cache de usuário do Specsfy. O primeiro acesso
exige credenciais com permissão no repositório do Designfy.
`update` preserva arquivos alterados. Com `--force`, atualiza também esses
arquivos.
`install` e `update` também instalam as skills `mvpfy-*` na tag fixada
(`--no-mvpfy` pula) e gravam a entrada `specsfy` do MCP no formato de cada
agente: `.mcp.json` (Claude Code), `.codex/config.toml` (Codex),
`opencode.json` (OpenCode) e `.agents/plugins/specsfy/mcp_config.json` com
`plugin.json` (Antigravity CLI). Só a entrada `specsfy` é escrita; os
outros servidores e chaves ficam como estavam, e um JSON que não abre é
deixado intacto. O command da entrada segue `mcp.command`, depois o que o
arquivo já tem, depois o nome com que o binário foi chamado ([mcp.md](mcp.md)).
O `update --check` lista em `plan.files` os
arquivos de agente que faltam ou divergem. As skills vão para
`.agents/skills/` e `.claude/skills/`, para os quatro agentes
(`skills.agents`, padrão `claude-code,codex,antigravity-cli,opencode`).
Com `claude-code` na lista, uma skill gerenciada cuja cópia em
`.claude/skills/<nome>/SKILL.md` falta ou difere de `.agents/skills/<nome>`
conta como pendente: o `install` refaz a cópia, o `update` a coloca em
`plan.update` e o `update --check` sai com 10. Vale para as skills base, os
especialistas instalados, o Designfy e o MVPfy. Com `antigravity-cli` na
lista, o `install` e o `update` devolvem o campo `agy_mcp` e avisam no
stderr que o `agy` atual pode exigir a entrada no arquivo global do usuário,
com o trecho pronto para colar ([mcp.md](mcp.md)).
`upgrade` troca o binário em uso pela última release; `--check` apenas
consulta a versão publicada. O grupo `skills` consulta o catálogo, detecta
e instala especialistas, remove skills do Specsfy e atualiza o framework.
Um especialista que entra só como requisito de outro aparece em
`data.required` (`name` e `by`) e num aviso no stderr. Quando uma skill do
inventário deste binário falta na fonte (a tag `v<versão>` ainda não existe
no repositório e o ramo padrão foi usado, ou a tag é de uma linha mais
antiga), o erro diz isso e sugere `--latest`.

| Command | Função | Options principais |
| --- | --- | --- |
| `install` | Instala as skills base, `.specsfy/` e os blocos gerenciados do projeto. | `--detected`, `--specialist <name>`, `--latest`, `--force`, `--project <dir>` |
| `update` | Deixa as skills do projeto iguais ao inventário do framework: instala as que faltam, atualiza as que mudaram e remove as renomeadas e as aposentadas. | `--check`, `--latest`, `--force`, `--project <dir>` |
| `upgrade` | Troca o executável pela última versão publicada. | `--check` |
| `skills list` | Lista o catálogo de especialistas do repositório remoto do framework. | |
| `skills detect` | Detecta especialistas compatíveis com os arquivos e as dependências do projeto. | `--project <dir>` |
| `skills install` | Instala especialistas do catálogo e suas dependências. Com `--force`, substitui arquivos gerenciados com alterações locais. | `<names...>`, `--force`, `--project <dir>` |
| `skills remove` | Remove skills do namespace Specsfy, incluindo as da base e os especialistas. Preserva skills externas. Com `--force`, remove também skills do Specsfy com alterações locais. | `<names...>`, `--force`, `--project <dir>` |
| `skills update` | Igual ao `update` do nível principal. | `--check`, `--latest`, `--force`, `--project <dir>` |
| `specialists suggest` | Sugere especialistas a partir das palavras-chave encontradas na spec. | `<spec>`, `--project <dir>`, `--json` |
| `skills suggest` | Também executa `specialists suggest`. | `<spec>`, `--project <dir>`, `--json` |

Use `{{bin}} specialists suggest 0001` ao revisar o plano de uma spec. O
comando aceita número, slug, pasta ou caminho. Cada linha reúne os sinais de
um par nome e modo e mostra a primeira linha e o trecho da spec que sustentam
cada sinal. A declaração do modo vem da subseção Especialistas do plano
técnico ou das anotações da seção Tarefas. O cabeçalho também permite declarar
um especialista sem modo. `suggest` e os avisos de `verify` buscam evidências
no conteúdo da spec e ignoram essas três fontes de declarações, o texto
negado, as seções fora de escopo e os exemplos em blocos de código.
Descrições da inspeção do shell e das telas existentes podem sugerir
`interface/discovery`. Contratos e respostas Inertia podem sugerir
`architecture/web-api`. Um rollback associado a deploy pode sugerir
`delivery/deploy`. Um rollback de migration fica fora desse sinal.

A instalação é conferida em `.agents/skills/`. Para especialistas com
`stack: true`, o sinal precisa de confirmação da tecnologia pela detecção ou
por um alias em `.specsfy/STACK.md`. Uma declaração do mesmo par na spec
também permite a sugestão. Interface e Arquitetura podem ser sugeridas pelo
sinal. Entradas ausentes, pendentes e alternativas em `STACK.md` ficam fora
da confirmação. Em `--json`, cada item em `data.suggestions` inclui
`name`, `mode` quando houver, `signals` (com `signal` e `evidence.line`
e `evidence.text`), `declared` e `installed`. O campo `signal` no nível do
item contém o primeiro sinal para compatibilidade. O comando sai com 0
ao ler a spec, mesmo com uma lista vazia, e com 6 caso ela esteja ausente
ou ilegível.

O catálogo padrão para analisar specs está embutido. Um arquivo indicado por
`SPECSFY_SPECIALISTS_CATALOG` ou um `catalog.repository` personalizado pode
substituí-lo. Se a origem configurada falhar, o binário usa o catálogo embutido
e informa o fallback em stderr ou no campo `catalogWarning` da saída JSON.
Se a detecção da stack falhar, a consulta continua com `.specsfy/STACK.md`
quando disponível e informa o aviso em stderr ou em `stackWarning` no JSON.

`update` reconcilia o projeto com `skills/inventory.json` do framework, lido
da tag `v<versão>` do binário (`--latest` usa a branch padrão). O `--json`
devolve `in_sync`, `updated` e o `plan`, com `install`, `update`, `rename`,
`retire`, `files`, `current` e `kept` (skills com alteração local, mantidas
sem `--force`). `--check` não escreve nada e sai com 10 quando há diferença.
Projeto sem o framework não é alterado. `install` aceita o mesmo `--latest`.
`update` não migra o projeto: num projeto da v1 ele avisa em stderr e em
`data.migration` que o plano está em `migrate v2 --check`.

Este grupo pertence às specs 0002 (instalação e skills) e 0011 (upgrade do
binário). Quando uma versão ainda não trouxer um dos commands, o `--help`
daquela versão é a lista efetiva.

### Utilitários

| Command | Função | Options principais |
| --- | --- | --- |
| `scripts list` | Lista os scripts do framework embutidos no binário. | nenhuma |
| `scripts run` | Executa um script embutido pelo nome, repassando os arguments. | `<script>`, `[args]`, `--project <dir>` |
| `config list` | Lista cada key de settings.json com o valor efetivo. | nenhuma |
| `config get` | Mostra o valor de uma key. | `<key>` |
| `config set` | Grava um valor em settings.json, convertendo o tipo pelo schema. | `<key>`, `<value>` |
| `config unset` | Remove uma key do arquivo; a key volta ao padrão. | `<key>` |
| `config path` | Imprime a pasta de dados e os caminhos dos arquivos. | nenhuma |
| `config schema` | Lista as keys conhecidas com tipo, padrão e descrição. | nenhuma |
| `credentials set` | Salva ou substitui uma credencial, lendo sem eco ou do stdin. | `<name>`, `--stdin` |
| `credentials get` | Mostra uma credencial mascarada; `--reveal` mostra em claro. | `<name>`, `--reveal` |
| `credentials list` | Lista os nomes salvos, sem valores. | nenhuma |
| `credentials remove` | Remove uma credencial do cofre. | `<name>` |
| `credentials status` | Mostra arquivo, origem da master key e quantidade de credenciais. | nenhuma |
| `credentials clear` | Apaga credentials.json e mantém master.key. | `-y`, `--yes` |
| `credentials rotate-key` | Recifra o cofre com uma chave nova. | `--from-env` |
| `about` | Mostra versão, executável, runtime, plataforma e créditos. | nenhuma |
| `mcp` | Inicia o servidor MCP via stdio. | `--list` |
| `skill` | Imprime a documentação embutida, inteira ou por topic. | `[topic]` |
| `doctor` | Confere runtime, terminal, settings, origem da chave e leitura do cofre. | `--project <dir>` |
| `completion` | Gera o script de completion para um shell. | `<bash\|zsh\|fish>` |

`scripts run` usa o nome impresso por `scripts list`
(`specsfy-04-validate/validate_spec`). Prefira os commands dedicados
(`gate`, `specs`, `tasks`, `context`), que resolvem o identificador da spec e
mapeiam os exit codes. `doctor` não cria arquivos nem mostra segredos; uma
verificação com `fail` sai com 3.

## Diagnóstico e completion

`{{bin}} doctor` confere Bun 1.4.4 ou superior, TTY de stdin/stdout, pasta de
dados com 0700, leitura de settings.json, origem da master key, decifragem do
cofre, versão e plataforma. Cada linha usa ✓, ! ou ✗. Em JSON, `data` contém
`{ checks, ok }`; cada check tem `name`, `status` e `detail`. Ausência de TTY
ou de arquivos ainda não criados gera `warn`. Com a pasta de dados noutro
modo, o detalhe cita o modo encontrado, o esperado e o comando
(`Mode 0775 found, 0700 expected: run chmod 700 <pasta>`). Uma verificação com `fail`
produz exit code 3; as demais retornam 0. O diagnóstico não cria arquivos nem
mostra segredos. Com `--project`, o check `inventory` compara os nomes do
`skills-lock.json` com o inventário de skills do binário e avisa quando falta
skill ou sobra nome renomeado ou aposentado. Quando `claude-code` está em
`skills.agents`, o check `claude-skills` avisa quantas skills do lock não têm
a cópia igual em `.claude/skills/`; com `antigravity-cli`, o check
`agy-mcp` fica `ok` quando o arquivo global do `agy` já tem a entrada
`specsfy` e avisa com o trecho para colar nos outros casos. O check
`migration` avisa quando o projeto tem specs sem `spec.json` e não tem
`.specsfy/project.json`, com o command `migrate v2 --check`.

`{{bin}} completion <shell>` imprime o script em stdout. O argument `shell`
aceita `bash`, `zsh` ou `fish`; subcommands, options locais e globais e
valores de enum vêm do registry. Com `--json`, `data` contém
`{ shell, script }`. O script Zsh usa `compdef` e `compadd`, sem
`bashcompinit`. Instale na sessão atual ou acrescente a linha ao arquivo de
inicialização:

```bash
eval "$({{bin}} completion bash)"
eval "$({{bin}} completion zsh)"
# fish
{{bin}} completion fish | source
```

`{{bin}} --skill reference` retorna somente a referência gerada, com
commands, arguments, options e exit codes. `skill reference` tem o mesmo
resultado, sem os capítulos da documentação.

## Como adicionar um command

1. Para um command apoiado em script do framework, declare um
   `ScriptCommandDef` em `src/cli/commands/<grupo>.ts` com `name`, `tool`,
   `script`, `project`, `params`, `effect` e `gate`. A mesma definição gera o
   command CLI e a tool MCP, então os dois não divergem.
2. Para um command nativo, copie `template/command/example.ts` para
   `src/cli/commands/<name>.ts` e preencha `name`, `description`,
   `arguments`, `options`, `examples` e `exitCodes`. Toda option precisa de
   `description`; é ela que aparece no `--help`, no `--skill` e no OpenCLI.
3. Implemente `run(ctx)` devolvendo `{ data, text }`. `data` é o que sai em
   `--json`; `text` é o que sai para humanos. Lance `AppError` (ou use
   `error.*`) para falhas previstas, com o exit code certo.
4. Registre o command em `src/cli/commands.ts` e, quando houver tool, no
   grupo correspondente de `src/mcp/`.
5. Rode `bun test`, `bun run opencli` e confira `docs/opencli.json`.

Segredos nunca entram por argument de linha de comando. Leia pelo stdin ou
por `readSecret()`; grave com `setCredential()`; recupere com
`getCredential()`, que encerra com exit code 4 quando o valor não existe.
