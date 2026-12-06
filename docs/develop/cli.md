# O CLI e o framework

O binário `specsfy`, a ferramenta do método, vive no repositório próprio
[`promovaweb/specsfy-cli`](https://github.com/promovaweb/specsfy-cli). Ele é um
único executável em Bun, escrito em TypeScript sobre o Termfy Starter Kit do
framework [Termfy](https://github.com/promovaweb/termfy). Instala e atualiza
o framework, lê e altera o estado das specs dentro das regras, roda os gates,
abre a TUI e o painel web e serve essas operações a agentes. Ele não define
requisitos nem aprova gates por conta própria.

Este documento descreve o contrato entre os dois repositórios: o que o
binário lê daqui e o que uma mudança no framework exige do lado do CLI. A
arquitetura interna do binário (camadas, registry de commands, TUI, MCP,
painel, build e release) é documentada no próprio `specsfy-cli`: no
`AGENTS.md`, em `docs/`, nas specs e no histórico de `docs/legacy/`. Em caso
de divergência, elas prevalecem.

## Entradas

O mesmo executável tem três modos:

| Modo | Como abre | Uso |
| --- | --- | --- |
| TUI | `specsfy` sem argumentos, em um TTY | acompanhar specs, gates, testes e skills ao vivo |
| CLI | `specsfy <command> [subcommand]` | saída em texto ou envelope `--json` para pessoas e CI |
| MCP | `specsfy mcp` | servidor Model Context Protocol via stdio para agentes |

O guia do usuário cobre o uso: [`docs/user/cli.md`](../user/cli.md) e a
[referência dos comandos](../user/cli-reference.md). Mudança de interface no
binário atualiza essas páginas aqui, na mesma janela da release do CLI.

## Como o binário enxerga o framework

O `specsfy-cli` registra em `framework.json`, na raiz dele, o repositório
(`https://github.com/promovaweb/specsfy`) e o `ref` (branch ou tag) do
framework com que cada versão do binário foi construída. Para compilar e
testar, ele procura a pasta do framework nesta ordem:

1. a variável `SPECSFY_FRAMEWORK_DIR`;
2. a pasta `.framework/` na raiz do `specsfy-cli`, fora do Git, preenchida por
   `bun run framework:fetch`;
3. a pasta irmã `../specsfy`.

Daqui o binário usa:

| Fonte do framework | Uso no binário |
| --- | --- |
| `skills/` | embutida no executável; os scripts `.mjs` rodam com o próprio Bun do binário |
| `skills/inventory.json` | lista de skills, nomes trocados (`renamed`) e aposentados (`retired`) para `install`, `update`, `doctor` e a aba Skills |
| `specialists/` e `specialists/catalog.json` | especialistas instaláveis e o catálogo |
| `hermes/` | perfis, checklists e skills dos agentes Hermes |
| `example/` | fixture de testes do binário |
| `docs/` | só leitura em testes que conferem o guia |

Os módulos gerados no `specsfy-cli` a partir dessas pastas ficam versionados
lá e têm conferências `:check` próprias. Uma mudança em `skills/`,
`specialists/` ou `hermes/` chega ao binário quando o `specsfy-cli` regenera
esses módulos com o `ref` novo.

## Instalação nos projetos consumidores

`install` e `update` materializam as skills pelo CLI oficial `skills`
(`npx skills`), a partir de `catalog.repository` no `ref` de
`framework.json`; `--latest` usa a branch padrão. O instalador recusa a raiz
oficial deste monorepo, mantém o `skills-lock.json`, os fingerprints e os
blocos gerenciados de `AGENTS.md` e `CLAUDE.md` e registra o servidor MCP
`specsfy` nos quatro agentes.

Conteúdo gerenciado recebe fingerprint. Se a cópia local divergir do último
fingerprint registrado, atualização e remoção recusam a operação sem
`--force`. Os templates publicados em `.specsfy/templates/` têm digest próprio,
então a customização de um deles impede somente a substituição desse arquivo.
`.specsfy/templates/custom/` pertence ao usuário: fica fora do lock, prevalece
sobre o homônimo gerenciado e nunca é alterado por atualização, remoção ou
`--force`.

`specsfy update` reconcilia o projeto com `skills/inventory.json`: instala as
skills que faltam, atualiza as que mudaram, remove nomes antigos e atualiza os
especialistas instalados. Um `renamed` aponta sempre para uma skill atual: ao
renomear de novo, atualize as entradas antigas.

O [`scripts/sync-example.mjs`](../../scripts/sync-example.mjs) deste
repositório repete essa reconciliação, em modo `--force` e com o agente
`universal`, a partir das pastas locais `skills/` e `specialists/`. Ele mantém o
`example/` em dia antes do commit: rode `npm run example:sync` depois de
alterar uma skill e `npm run example:sync:check` para conferir.

## Catálogo

`specialists/catalog.json` é a fonte executável do catálogo de especialistas.
O binário lê o arquivo pela API de conteúdo do GitHub quando
`catalog.repository` aponta para o GitHub e por clone raso nos demais
repositórios Git. `SPECSFY_SPECIALISTS_CATALOG` aponta para um arquivo local e
dispensa a rede. O token do GitHub vem do cofre (`github.token`), de
`GH_TOKEN`, de `GITHUB_TOKEN` ou de `gh auth token`, e nunca é impresso.

## Prints da TUI

Os prints das telas da TUI nascem no `specsfy-cli` e são copiados para o guia
por `npm run cli:assets`. O fluxo está em [`showcase.md`](showcase.md).
