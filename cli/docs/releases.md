# Releases, changelog e linha do tempo

Esta página cobre as specs 0040 e 0041: o changelog do projeto
consumidor, o corte de versões, a linha do tempo do sistema e o mapa de
vínculos entre MVP, backlog, specs, tarefas e versões. Tudo é opcional por
projeto: quem não usa esses commands não ganha arquivo novo nenhum.

O Specsfy controla as versões do sistema que a pessoa constrói, não as do
próprio Specsfy (essas seguem [`release.md`](release.md)). Ele grava
arquivos e, a pedido, cria uma tag Git local. Nunca faz `push`, não publica
pacote e não faz deploy.

## Changelog

`.specsfy/changelog.json` é a fonte estruturada. O `CHANGELOG.md` da raiz do
projeto é escrito a partir dele, no formato
[Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), em português,
com a versão mais nova no topo. Os dois mudam na mesma operação.

A parte gerada fica entre os marcadores
`<!-- specsfy:changelog:start -->` e `<!-- specsfy:changelog:end -->`.
Texto escrito à mão fora deles (título, introdução, rodapé, links de
comparação) é preservado. Quem precisa corrigir um item edita o JSON pelos
commands, não o Markdown: `changelog check` acusa edição manual dentro do
bloco.

A renderização é determinística: o mesmo JSON gera sempre o mesmo Markdown.
As seções seguem a ordem `Adicionado`, `Alterado`, `Removido`, `Corrigido` e
`Segurança`; o bloco aberto aparece como `## [Não lançado]` e cada versão
como `## [0.2.0] - 2026-12-06`, com o resumo logo abaixo do título.

```json
{
  "schema": "specsfy.changelog/1",
  "versionFile": null,
  "releases": [
    { "version": null, "status": "unreleased", "date": null, "target": null, "summary": null, "milestones": ["M01"],
      "items": [{ "id": "i-0004-01", "type": "added", "text": "Cadastro de clientes com busca.", "spec": "0004", "milestone": "M01", "mvp": ["MVP-012"], "at": "2026-12-06T16:00:00Z" }] },
    { "version": "0.2.0", "status": "planned", "date": null, "target": "2027-02-01", "summary": null, "milestones": ["M02"], "items": [] },
    { "version": "0.1.0", "status": "released", "date": "2026-12-01", "target": null, "tag": "v0.1.0", "cutAt": "2026-12-01T18:00:00Z", "summary": "Primeira versão navegável.", "milestones": [], "items": [] }
  ]
}
```

| Campo | Significado |
| --- | --- |
| `status` | `unreleased` (o bloco aberto), `planned` (versão com alvo, ainda sem corte) ou `released`. |
| `target` | Dia-alvo definido pela pessoa com `release target --date`; é a única data que a linha do tempo mostra no futuro. |
| `cutAt` | Instante do corte, em UTC. |
| `tag` | Tag local criada com `release cut --tag`, ou `null`. |
| `items[].type` | `added`, `changed`, `removed`, `fixed` ou `security`. |
| `items[].breaking` | Mudança incompatível declarada no item; pede versão major. |
| `items[].spec`, `milestone`, `mvp` | Vínculos do item com a spec de origem, a milestone e os itens do MVP. |
| `versionFile` | Arquivo de versão do projeto; vence a setting `release.versionFile`. |

O `changelog import` lê um `CHANGELOG.md` que já existia: cada `## [x.y.z]`
vira uma versão, `## [Unreleased]` ou `## [Não lançado]` vira o bloco aberto,
os títulos `###` em português ou inglês dão o tipo, e o que não der para
classificar entra como `changed`. O texto antes do primeiro `###` de uma
versão vira o resumo. Depois da importação o Markdown é regravado com os
marcadores, preservando o que estava fora das seções de versão.

## Versões

`release plan` mostra o que está em `Não lançado`, as specs e milestones
envolvidas e a versão sugerida pelo SemVer, a partir da última versão
lançada (ou `0.0.0`):

| Itens no bloco aberto | Versão sugerida |
| --- | --- |
| item com `breaking` (`changelog add --breaking`) ou spec com `breaking: true` no `spec.json` | major |
| algum `added` ou `removed` | minor |
| só `changed`, `fixed` ou `security` | patch |

`release cut [<versão>]` fecha a versão: move os itens para ela com a data,
grava a versão no arquivo de versão do projeto, grava `release` no
`spec.json` de cada spec citada nos itens e regrava os dois arquivos do
changelog. A versão precisa ser maior que a última lançada. Uma versão
`planned` com o mesmo número é absorvida, com milestones, alvo e resumo.

O arquivo de versão é escolhido nesta ordem: `versionFile` do
`changelog.json`, a setting `release.versionFile`, e o primeiro que existir
entre `composer.json`, `package.json`, `Cargo.toml` e `VERSION`. Sem nenhum,
o corte cria `VERSION`. Em JSON o campo `version` entra logo depois de
`name`, com a indentação do arquivo; no `Cargo.toml` muda a linha `version`
da seção `[package]`; nos demais o arquivo recebe só a versão.

Um item `removed` sozinho pede minor: remover algo que ninguém usava não
quebra quem depende do projeto. Para pedir major, marque o item com
`changelog add --breaking` ou a spec com `breaking: true`.

Com `--tag`, o corte grava os arquivos, faz um commit só com eles (arquivo
de versão, `CHANGELOG.json`, `CHANGELOG.md` e os `spec.json` das specs) com a
mensagem `release: <versão>` e cria a tag local `<release.tagPrefix><versão>`
nesse commit, então a tag carrega a versão e o changelog. Outros arquivos
modificados ou já preparados no índice ficam fora do commit. A conferência
(repositório Git com commit e tag livre) acontece antes de qualquer gravação.
O resultado traz `commit` com o hash. Se o commit falhar (sem identidade Git,
por exemplo), os arquivos já estão gravados e a mensagem pede o commit e a
tag manuais. Tags não são movidas.

`release target <versão> --milestone M02 [--date 2027-02-01]` liga
milestones a uma versão futura. A linha do tempo usa esse alvo.

## Linha do tempo

`timeline` calcula a linha do tempo a cada chamada, a partir dos arquivos;
não existe arquivo próprio para ela. As fontes são o `changelog.json`, o
`project.json` (`history` de fases e aprovação do mockup), o `spec.json` de
cada spec (`history`, tempo, status das tarefas, `release`, `mvp`), as
pastas de estado, o backlog, as milestones e o `MVP.md`.

| Trecho | Eventos |
| --- | --- |
| `done` (Feito) | `release`, `milestone.done`, `spec.delivered`, `spec.state`, `task.done`, `phase`, `mockup.approved`, em ordem de data. |
| `now` (Agora) | `spec.active` (specs em `in-progress` e `review`), `task.active` (com `running` quando o relógio está aberto), `review.open` (tarefas R abertas). |
| `next` (Pela frente) | `milestone.planned`, `spec.planned`, `backlog`, `mvp.pending`, `release.planned`, na ordem das milestones. |

Cada evento tem `at`, `zone`, `type`, `title`, `spec`, `milestone`,
`release`, `mvp`, `seconds` e `estimated`. No trecho `next`, `at` é `null`
salvo quando a pessoa definiu um alvo com `release target --date`: o
Specsfy não inventa data. Os eventos futuros trazem `remaining` com a
quantidade de specs e tarefas que faltam.

O bloco `summary` é o "você está aqui": fluxo e fase do projeto,
porcentagem do MVP entregue (item com todas as specs concluídas), a
milestone atual (a primeira ainda não concluída) e a próxima versão (a
primeira `planned`, ou a sugerida para o bloco aberto) com o que falta para
ela.

### `history` no `spec.json`

Cada transição de estado (`specs transition`) acrescenta
`{ "at", "from", "to", "by" }` ao `history` do `spec.json`, quando a spec já
tem `spec.json` ou o projeto tem `.specsfy/project.json`. Projeto da v1 sem
esses arquivos não ganha arquivo novo. Spec sem `history` usa a data do
último commit do `spec.md` (`git log --follow`), ou a data de modificação do
arquivo fora do Git, e o evento sai com `estimated: true` (o texto marca a
data com `~`).

## Mapa de vínculos

A cadeia é item do MVP → item de backlog → spec → tarefas → versão, com a
milestone agrupando specs. Cada elo guarda a referência do vizinho:

| Elo | Onde fica |
| --- | --- |
| Item do MVP | Número `MVP-001` num título ou item de lista do `MVP.md`. |
| Backlog → MVP | Linha `\| MVP \| MVP-001 \|` da tabela do item de backlog. |
| Backlog → spec | Linha `Spec promovida` do item de backlog. |
| Spec → MVP e versão | `mvp` e `release` no `spec.json`. |
| Spec → milestone | Linha `Milestones` do cabeçalho da spec. |
| Item do changelog | `spec`, `milestone` e `mvp`. |

O `milestones import-mvp` grava o número `MVP-NNN` de cada funcionalidade
importada no backlog e no `spec.json` da spec Draft criada, e devolve os
vínculos em `data.mvp_links`. O número vem do título importado; sem número
no título, vale o item do `MVP.md` com o mesmo título.

`trace map` mostra a cadeia e acusa os elos soltos:

| Tipo | Quando |
| --- | --- |
| `mvp.no_spec` | Item numerado do `MVP.md` sem spec. |
| `spec.no_milestone` | Spec sem milestone no cabeçalho. |
| `spec.no_release` | Spec em `completed` sem `release` no `spec.json` (só com `.specsfy/changelog.json`). |
| `release.no_spec` | Versão lançada sem spec (só com `.specsfy/changelog.json`). |

## Commands

| Command | Efeito | Descrição |
| --- | --- | --- |
| `changelog show [--version <v>]` | leitura | Bloco aberto, versões planejadas e lançadas; `--version unreleased` mostra só o bloco aberto. |
| `changelog add --type <t> --text <texto> [--spec <s>] [--milestone <M>] [--mvp <ids>] [--breaking]` | escrita | Acrescenta um item ao bloco aberto. Com `--spec`, milestone e MVP vêm da spec. |
| `changelog remove <id>` | escrita | Remove um item do bloco aberto. Item de versão lançada é histórico (exit code 2). |
| `changelog check` | leitura | Acusa divergência entre JSON e Markdown (exit code 10). |
| `changelog import [--force]` | escrita | Monta o JSON a partir de um `CHANGELOG.md` existente e acrescenta os marcadores. |
| `changelog build` | escrita | Regrava o `CHANGELOG.md` a partir do JSON. |
| `release plan` | leitura | Itens não lançados, specs, milestones, versão sugerida e arquivo de versão. |
| `release cut [<versão>] [--tag] [--summary <texto>] [--date <AAAA-MM-DD>]` | escrita | Fecha a versão; `--tag` faz o commit `release: <versão>` com os arquivos do corte e cria a tag local nele. |
| `release list` | leitura | Versões com data, itens, specs, milestones e tempo gasto nas specs. |
| `release show <versão>` | leitura | Uma versão (ou `unreleased`) com itens, specs e tempo. |
| `release target <versão> [--milestone <ids>] [--date <AAAA-MM-DD\|none>] [--summary <texto>] [--clear]` | escrita | Liga milestones a uma versão futura, com dia-alvo opcional. |
| `timeline [--zone <z>] [--milestone <M>] [--release <v>]` | leitura | Linha do tempo em `done`, `now` e `next`, com o resumo "você está aqui". |
| `trace map [--check]` | leitura | Cadeia de vínculos e elos soltos; `--check` sai com 10 quando há elo solto. |

Todos aceitam `--project <dir>` e `--json`.

## Tools MCP

Cada tool vem da mesma definição do command e recebe os mesmos parâmetros,
mais `project`.

| Tool | Command | Efeito |
| --- | --- | --- |
| `changelog_show` | `changelog show` | leitura |
| `changelog_add` | `changelog add` | escrita |
| `changelog_check` | `changelog check` | leitura; `isError` quando há divergência |
| `release_plan` | `release plan` | leitura |
| `release_cut` | `release cut` | escrita |
| `release_list` | `release list` | leitura |
| `timeline` | `timeline` | leitura |
| `trace_map` | `trace map` | leitura; `isError` com `check: true` e elo solto |

## Settings

| Key | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `release.versionFile` | string | `""` | Arquivo de versão gravado pelo `release cut`, relativo ao projeto. Vazio detecta `composer.json`, `package.json`, `Cargo.toml` ou `VERSION`; o `versionFile` do `changelog.json` vence. |
| `release.tagPrefix` | string | `v` | Prefixo da tag local criada por `release cut --tag`. |

## Exit codes

Estas specs não criam família nova; usam as da tabela de
[`exit-codes.md`](exit-codes.md):

| Code | Quando |
| --- | --- |
| `2` (`USAGE`) | Tipo de item, versão SemVer, data ou zona inválidos; corte sem itens, versão repetida ou menor que a última; `--tag` fora do Git ou com tag existente; remoção de item já lançado; importação sobre JSON existente sem `--force`. |
| `6` (`NOT_FOUND`) | Spec, item, versão ou `CHANGELOG.md` inexistente. |
| `10` (`GATE_FAILED`) | `changelog check` com divergência; `trace map --check` com elo solto. |
