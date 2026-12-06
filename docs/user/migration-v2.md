# Migração para a versão 2

A versão 2 do Specsfy está em desenvolvimento na branch `v2`. Este guia é
para quem já usa a versão 1 num projeto e quer levar o projeto para a
versão 2.

## O jeito mais curto: um command

Um command faz a migração inteira:

```bash
specsfy migrate v2
```

Ele lê o projeto, mostra o plano arquivo por arquivo e pergunta se pode
aplicar. Nada é apagado, e o `spec.md` de cada spec continua como está.

Para só olhar o plano, sem gravar nada, use `--check`:

```bash
specsfy migrate v2 --check
```

Num projeto com cinco specs entregues e uma definida, o plano fica assim
(trecho):

```text
Project and agents
  create   .specsfy/project.json         classic flow, origin existing, backend laravel-php
  create   .specsfy/agents.json          every role with claude-code, as agents init

Specs (6)
  create   specs/completed/0001-diretorio-global-usuarios/spec.json 6 tasks, stages specify, validate, tasks, implement (6/6 done; v0.1.0)
  create   specs/defined/0006-produtos/spec.json  0 tasks, stages specify, validate (0/0 done)

Changelog and versions
  skip     .specsfy/changelog.json       no CHANGELOG.md at the root
  create   spec 0001 → v0.1.0            tag v0.1.0 contains the commit that moved the spec to specs/completed/

MCP of the four agents
  current  .mcp.json                     specsfy MCP entry present

8 to create, 0 to update, 5 current, 1 skipped.
Nothing is deleted; spec.md stays as it is.
```

Cada linha diz o que vai acontecer com um arquivo:

| Palavra | O que quer dizer |
| --- | --- |
| `create` | o arquivo ainda não existe e vai ser criado |
| `update` | o arquivo existe, mas falta alguma coisa nele |
| `current` | o arquivo já está certo e não muda |
| `skip` | não há o que fazer, e o motivo aparece ao lado |

Quando o plano estiver bom, aplique. Sem terminal (num script ou no CI),
passe `--yes` para confirmar:

```bash
specsfy migrate v2 --yes
```

Depois, o `--check` sai com o código 0 e avisa que o projeto já está
migrado. Enquanto falta algo, ele sai com 10. Você pode rodar o command
quantas vezes quiser: num projeto já migrado, nada muda.

### O que o migrador grava

- `.specsfy/project.json`, com o fluxo `classic` (o mesmo da versão 1) e a
  stack que ele encontra no código;
- `.specsfy/agents.json`, com o agente de cada tipo de trabalho
  ([agentes por papel](agents.md));
- um `spec.json` ao lado de cada `spec.md`, com o status de cada tarefa
  lido das caixinhas (`[ ]`, `[x]`), as etapas já feitas, as milestones,
  os itens de backlog e do MVP que a spec cita;
- o `.specsfy/changelog.json`, quando o projeto tem `CHANGELOG.md`;
- a versão de cada spec entregue, pela tag do Git (`v0.1.0`, por exemplo)
  que veio depois da entrega;
- a entrada `specsfy` do MCP nos arquivos dos quatro agentes.

Se o `spec.json` de uma spec disser uma coisa e o `spec.md` outra, vale o
`spec.md`, e o plano mostra o caso em `Warnings`. Se algo der errado no
meio, tudo o que a execução gravou volta como estava.

O migrador não instala skills. Quando faltam skills, o plano avisa e
indica `specsfy update`.

### Tempo pelo histórico do Git

Por padrão, o migrador não cria tempo nenhum. Para ter uma estimativa do
tempo das tarefas já feitas, use `--time-from-git`:

```bash
specsfy migrate v2 --time-from-git
```

Cada tarefa concluída ganha uma entrada marcada como sugestão
(`suggested`), tirada das datas dos commits. A tarefa citada nos commits
(`0006 T003 ...`) fica com o intervalo desses commits; as outras dividem o
tempo dos commits da spec, sem uma entrada passar por cima da outra.
Nenhuma entrada passa de 8 horas (`time.maxEntryHours`). Confira o
resultado na [folha de ponto](timesheet.md).

### Já começar no mockup-first

Para migrar e já ligar o fluxo `mockup-first`:

```bash
specsfy migrate v2 --flow mockup-first --time-from-git
```

O migrador calcula a fase pelo estado das specs (`delivered` com todas
entregues, `mockup` quando alguma já passou da validação, `specification`
nos outros casos) e acrescenta às specs abertas o bloco
`#### Fases do fluxo mockup-first`, logo abaixo de `### 14. Tarefas`. Esse
bloco é a única mudança num `spec.md`, e só nesse fluxo.

### Onde aparece o aviso

Enquanto o projeto não for migrado, três lugares lembram você:

- o `specsfy doctor --project .` mostra o aviso `migration`;
- o `specsfy update` avisa no fim;
- a Visão geral do [painel](panel.md) e a Overview da TUI mostram uma faixa
  com o command `specsfy migrate v2 --check`.

A skill `specsfy-setup` também percebe um projeto da versão 1 e mostra o
plano antes de aplicar.

## O que muda sem migrar

Migrar não é obrigatório. Nada novo é cobrado enquanto o projeto não
tiver o arquivo `.specsfy/project.json`. Sem ele, o projeto segue no fluxo `classic`, o mesmo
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

## Como adotar o status e o tempo sem o migrador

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

O caminho mais curto é o `specsfy migrate v2 --flow mockup-first`, visto
acima. Para gravar só o arquivo de projeto, sem o restante da migração:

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

O `specsfy mockup init` também serve para atualizar um projeto que já tem
mockup: ele reescreve o kit em `.specsfy/run/mockup/`, com a barra
flutuante da versão instalada do binário, e não mexe nas rotas, nas páginas
nem nos dados falsos. Veja [a barra flutuante do mockup](panel.md#a-barra-flutuante-do-mockup).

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

## Justificativa de tamanho

Esta página reúne num só lugar o caminho de quem vem da versão 1: o
migrador com um exemplo de plano, o que muda sem migrar, o que o `update`
grava e como adotar o status, o tempo e o fluxo `mockup-first` por partes.
Separar esses trechos obrigaria a pessoa a pular entre páginas no meio da
migração.
