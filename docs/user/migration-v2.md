# Migração para a versão 2

A versão 2 do Specsfy está em desenvolvimento na branch `v2`. Este guia é
para quem já usa a versão 1 num projeto e quer saber o que muda ao atualizar
o binário e as skills.

## O que muda sem você fazer nada

Nada novo é cobrado enquanto o projeto não tiver o arquivo
`.specsfy/project.json`. Sem ele, o projeto segue no fluxo `classic`, o mesmo
da versão 1: inbox, backlog, spec, validação, tarefas e implementação. Os
gates reprovam pelos mesmos motivos de antes, e as specs escritas só com
`[ ]` e `[x]` dão os mesmos números de progresso.

Algumas novidades aparecem sozinhas quando uma skill ou você usa os commands
novos:

- uma tarefa pode ficar `[~]` (em desenvolvimento) ou `[!]` (com erro), além
  de `[ ]` e `[x]`;
- cada spec pode ganhar um `spec.json` ao lado do `spec.md`, com o status, a
  flag e o tempo das tarefas;
- um comentário aberto numa spec aparece como aviso no `gate spec`, sem
  reprovar, enquanto o fluxo for `classic`;
- uma tarefa de revisão `R` aberta impede a entrega da spec até ser fechada.

Um binário da versão 1 que abrir uma spec da versão 2 conta as tarefas `[~]`
e `[!]` como abertas. O projeto não quebra.

## O que o `update` passa a gravar

Ao rodar `specsfy update` com o binário da versão 2, além de atualizar as
skills do Specsfy, o command:

- instala as skills do MVPfy, usadas pela etapa de MVP
  (`specsfy-00-mvp`), junto com as do Designfy;
- grava o servidor MCP do Specsfy (`specsfy mcp`) nos quatro agentes, cada um
  no arquivo que ele lê.

| Agente | Arquivo no projeto |
| --- | --- |
| Claude Code | `.mcp.json` |
| Codex | `.codex/config.toml` |
| OpenCode | `opencode.json` |
| Antigravity CLI | `.agents/plugins/specsfy/mcp_config.json` e `plugin.json` |

Só a entrada `specsfy` é gravada nesses arquivos. Os outros servidores que
você já tinha ficam como estavam, e um arquivo com JSON quebrado não é
alterado.

Para ver antes o que mudaria, sem gravar nada:

```bash
specsfy update --check
```

### Como dispensar

Para não instalar as skills do MVPfy, use `--no-mvpfy` no `install` e no
`update`:

```bash
specsfy update --no-mvpfy
```

O `specsfy doctor --project .` passa a mostrar um aviso `mvpfy` quando as
skills não estão instaladas. O aviso não impede nada.

A configuração do MCP não tem option para ser pulada. Se você não quiser os
arquivos no projeto, apague a entrada `specsfy` depois do `update`, ou deixe
os arquivos fora do Git. As skills continuam funcionando pelo CLI.

## Como adotar o status e o tempo

O status e o tempo valem também no fluxo `classic`. Para começar, basta usar
os commands numa tarefa. A primeira gravação cria o `spec.json` da spec:

```bash
specsfy tasks status 0003 T002 in_progress
specsfy tasks status 0003 T002 done
```

O status `in_progress` abre uma entrada de tempo, e `done` ou `error` a
fecham. O status `error` pede uma flag, uma frase curta sobre o que
aconteceu:

```bash
specsfy tasks status 0003 T002 error --flag "Falta a chave da API de pagamento."
```

As skills da versão 2 fazem essas trocas sozinhas. Para conferir o tempo:

```bash
specsfy timesheet
specsfy time gaps
```

O `time gaps` lista as entradas que ficaram abertas e sugere um fim para
cada uma. Os detalhes estão na [folha de ponto](timesheet.md).

Se você não quiser o tempo automático, desligue-o:

```bash
specsfy config set time.autoTrack false
```

Para uma única troca, use `--no-time` no `tasks status`.

Para dizer qual agente faz cada tipo de trabalho, crie o
`.specsfy/agents.json`:

```bash
specsfy agents init
specsfy agents show
```

Sem esse arquivo, todo papel fica com o agente em execução. Veja
[agentes por papel](agents.md).

## Como ligar o fluxo mockup-first num projeto existente

O fluxo `mockup-first` mostra as telas funcionando com dados falsos antes do
servidor. Ele foi pensado para aplicações Laravel (PHP, Go ou Rust) com
Inertia, React e Tailwind. Num projeto que já tem código, grave o fluxo com a
origem `existing`:

```bash
specsfy project init --flow mockup-first --origin existing --backend laravel-php
specsfy project show
```

Use `--backend laravel-go` ou `--backend laravel-rust` quando for o caso. O
fluxo começa na fase `mvp`. Com a origem `existing`, a etapa de MVP é
preenchida a partir do código que já existe (`--mvp code`, o padrão). Se você
não quer essa etapa, comece direto na especificação:

```bash
specsfy project init --flow mockup-first --origin existing --backend laravel-php --mvp skipped
```

Para conduzir o MVP por entrevista, use `--mvp interview`. A skill
`specsfy-setup` faz essas perguntas e roda o command por você.

O `project init` recusa um projeto que já tem `.specsfy/project.json`. Para
mudar de fase depois, use `specsfy project phase`.

Depois, prepare o mockup e o Storybook. Os dois commands mostram o plano com
`--dry-run` antes de gravar:

```bash
specsfy mockup init --dry-run
specsfy mockup init
specsfy storybook init --dry-run
specsfy storybook init
```

A partir daí, as regras do fluxo passam a valer:

- na fase `mockup`, as specs só aceitam tarefas de interface; tarefa que cria
  migration, model, controller ou rota de servidor fica para a fase
  `backend`;
- um comentário aberto reprova o `gate spec`;
- a passagem de `mockup` para `backend` pede o mockup aprovado e nenhuma
  sugestão aberta;
- a entrega pede os componentes aprovados no Storybook e o `compare` sem
  diferença nas rotas da spec.

A fase muda com `specsfy project phase <fase>`, que confere as condições.
O percurso completo está na [jornada mockup-first](v2-journey.md).

### Como voltar ao fluxo classic

Apague o `.specsfy/project.json`. Sem ele, o projeto volta ao fluxo
`classic`. As specs, o `spec.json`, o tempo e os comentários continuam onde estão.

## Painel no navegador

O command `specsfy serve` abre o [painel web](panel.md) do projeto, com specs,
comentários, folha de ponto, agentes, versões e o mockup. Ele funciona nos
dois fluxos e não pede login: use na sua máquina, na rede local ou na
tailnet.
