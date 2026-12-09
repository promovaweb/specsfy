---
name: specsfy-mockup-review
description: Trata o que a pessoa disse sobre o mockup e sobre as specs em três modos. Modo triar, lê as sugestões abertas da barra do mockup e os comentários abertos das specs, agrupa por tela e por spec, responde o que é dúvida e transforma o que pede mudança em tarefa de revisão R. Modo aplicar, executa as tarefas R na spec e nas telas do mockup, com tempo e status registrados, e fecha cada sugestão ou comentário com a resolução. Modo aprovar, confere que não sobrou sugestão aberta, que as telas têm as variações e que os componentes estão aprovados no Storybook, e registra a aprovação do mockup que libera a fase de servidor. Use quando houver sugestão ou comentário aberto no painel, quando a pessoa disser que revisou o mockup, ou antes de passar o projeto para a fase backend. Não use para criar tela nova fora de spec, implementar servidor ou aprovar o mockup sem a palavra da pessoa.
---

# Revisão do mockup e das specs

No fluxo `mockup-first`, a pessoa revisa o sistema navegando no mockup e
lendo as specs no painel. O que ela escreve chega por dois caminhos: a barra
flutuante do mockup grava sugestões em `feedback.json`, e o painel grava
comentários no `spec.json`. Os dois viram tarefa de revisão `R` na seção
`Comentários e revisão` da spec. Esta skill leva cada um até o fim.

## Preparação obrigatória

Antes de executar esta skill, carregue obrigatoriamente a skill `specsfy-setup` na
raiz do projeto. Em handoff automático, carregue-o de novo antes desta etapa.
Reutilize a raiz confirmada na conversa e não prossiga se o setup apontar uma
pendência.

## Modo de interação

Modo de interação: `perguntas`.
Antes de formular qualquer pergunta, leia e aplique o
`Contrato de perguntas numeradas` de `.specsfy/Spec.md`.

## Escolher o modo

| Modo | Quando o pedido indica | Leia e siga |
| --- | --- | --- |
| `triar` | há sugestão ou comentário em `open` | [references/triagem.md](references/triagem.md) |
| `aplicar` | há tarefa `R` aberta ou em `planned` | [references/aplicacao.md](references/aplicacao.md) |
| `aprovar` | a pessoa terminou a revisão e quer liberar o servidor | [references/aprovacao.md](references/aprovacao.md) |

Sem modo claro, rode `specsfy feedback list --status open` e
`specsfy comments list --status open`: com item aberto, o modo é `triar`;
sem item aberto e com `R` pendente, `aplicar`; sem nenhum dos dois,
`aprovar`.

## Commands

| Ação | Command | Tool MCP |
| --- | --- | --- |
| listar sugestões | `specsfy feedback list [<spec>] [--status <estado>] [--route <rota>]` | `feedback_list` |
| ver uma sugestão | `specsfy feedback show <id>` | só CLI |
| registrar uma marcação | `specsfy feedback add --route <rota> --text <texto> [--verdict approved\|rejected\|review] [--kind <tipo>] [--viewport <viewport>] [--variant <variação>]` | `feedback_add` (mesmos campos) |
| mudar o estado de uma sugestão | `specsfy feedback set <id> --status <estado> --resolution <texto>` | `feedback_set` |
| listar comentários | `specsfy comments list [<spec>] [--status <estado>]` | `comments_list` |
| responder um comentário | `specsfy comments reply <id> --text <texto>` | `comments_reply` |
| mudar o estado de um comentário | `specsfy comments set <id> --status <estado> --resolution <texto>` | `comments_set` |
| trocar o status da tarefa R | `specsfy tasks status <spec> <R> <status> [--flag <texto>] [--dismiss <motivo>]` | `tasks_status` |
| quem executa a tarefa | `specsfy agents resolve <spec> <R>` | `agents_resolve` |
| rotas do mockup | `specsfy mockup routes [<spec>]`, `specsfy mockup check` | `mockup_routes`, `mockup_check` |
| gates | `specsfy gate mockup <spec>`, `specsfy gate storybook <spec>` | `gate_mockup`, `gate_storybook` |
| componentes | `specsfy storybook scan`, `specsfy storybook approve <componente>` | `storybook_scan`, `storybook_approve` |
| aprovar o mockup | `specsfy mockup approve --by <nome> [--note <texto>]` | `mockup_approve` |
| passar de fase | `specsfy project phase backend` | `project_phase` |

Estados de sugestão e de comentário: `open`, `planned`, `applied`,
`dismissed`. Comentário cujo trecho sumiu da spec aparece como `detached`.
Viewports aceitos em `--viewport` (e em `feedback_add`): `full-hd`,
`notebook`, `tablet`, `foldable-open`, `foldable-closed` e `phone`.
Rodar `specsfy feedback set <id> --status planned` (tool `feedback_set`) cria
a tarefa `R` na seção `Comentários e revisão` sem abri-la (`open`, `[ ]`): ela
só passa a `in_progress` quando o modo `aplicar` executar
`specsfy tasks status <spec> <R> in_progress`.

## Veredito da marcação

Cada sugestão da barra traz o campo `verdict` no `feedback.json`, escolhido
pela pessoa ao marcar o elemento:

| `verdict` | Nasce como | Tarefa `R` | Leitura |
| --- | --- | --- | --- |
| `approved` | `applied`, resolução "Approved in the mockup preview" | não | o elemento está certo; não há o que tratar |
| `rejected` | `open` | sim | o elemento deve ser refeito; o texto diz por quê |
| `review` | `open` | sim | o elemento precisa de ajuste; o texto diz o quê |

Quando a spec tem um agente implementando, aberto pelo botão Implementar do
painel, uma marcação `rejected` ou `review` também chega a esse agente no
terminal, com `Verifique as correções da spec NNNN`, a rota, o componente,
o resumo e o id da sugestão. Quem recebe a mensagem trata a sugestão nesta
skill, no modo `aplicar`, que executa a tarefa `R` criada pela marcação;
`approved` não avisa.

Item sem `verdict`, gravado antes do campo, vale como `review`. O
`approved` não aparece em `feedback list --status open` e não segura a
aprovação do mockup. Use-o como registro do que a pessoa já aceitou: não
altere um elemento aprovado ao aplicar outra sugestão da mesma tela sem
avisar. Ao registrar em nome da pessoa, passe `--verdict` com o que ela
disse; sem a opção, o padrão é `review`.

## Limites

- A aprovação do mockup é da pessoa. A skill confere as condições e registra
  quando ela diz que aprova; não aprova por conta própria.
- Sugestão descartada leva o motivo na resolução. Nada é fechado em
  silêncio.
- Mudança que altera regra de negócio passa pela spec antes de passar pela
  tela.
- Toda tela é revisada com a skill `designfy-review` contra o tema do
  `DESIGNSYSTEM.MD` e os componentes e exemplos do Designfy citados na spec
  antes da aprovação; o roteiro está em
  [references/aprovacao.md](references/aprovacao.md#revisão-contra-o-design-system).
- Na fase `mockup`, nenhuma tarefa de servidor é criada: sugestão que pede
  servidor fica registrada na spec, na fase de servidor.
- Não edite `feedback.json`, `spec.json` nem a seção 15 à mão.
