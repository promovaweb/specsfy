# 0039 Comentários nas specs pelo painel

Status: draft

## Goal

A pessoa comenta a spec direto no painel web: na spec inteira, numa seção,
numa tarefa ou num trecho selecionado do texto. Os comentários ficam
gravados na pasta da spec e voltam para o agente, que responde e altera a
spec. É o par, para o texto, das sugestões que a barra do mockup recolhe da
interface (spec 0033).

## Behavior

- Na tela Spec do painel, a pessoa seleciona um trecho do Markdown
  renderizado, ou clica no ícone de comentário de uma seção ou de uma
  tarefa, e escreve. Um comentário sem âncora vale para a spec inteira.
- Os comentários aparecem na margem, ao lado do trecho, e numa lista com
  filtro por estado. Trecho comentado fica destacado no texto.
- Cada comentário tem uma conversa: a pessoa e os agentes respondem. A
  resposta do agente aparece no painel em tempo real.
- Estados: `open`, `planned` (o agente aceitou e vai alterar a spec),
  `applied` (a spec mudou, com o resumo da mudança) e `dismissed` (com o
  motivo). A pessoa pode reabrir.
- A skill `specsfy-update-spec` lê os comentários abertos da spec, responde
  cada um, altera o `spec.md` dentro das regras do método (mudança de
  comportamento reabre os gates) e marca `applied`. Ela não fecha
  comentário sem resposta.
- Todo comentário de spec e toda sugestão da interface (spec 0033) vira uma
  tarefa de revisão no `spec.md`, na seção `15. Comentários e revisão`,
  criada pelo binário no momento em que o comentário nasce. A linha segue o
  estilo das tarefas: `- [ ] R003 [comentário c-…] Prazo de cancelamento no
  plano básico é de 48 horas`, ou `[sugestão f-…]` quando vem da interface,
  com a rota e a resolução.
- A tarefa de revisão usa os mesmos quatro marcadores da spec 0027 e segue
  o estado do comentário: `open` é `[ ]`, `planned` é `[~]`, `applied` é
  `[x]`, e `dismissed` é `[x]` com `(descartado: motivo)` no fim da linha.
  Trocar o status da tarefa pelo CLI, pela TUI ou pelo painel muda o
  comentário, e o contrário também.
- Tarefas de revisão recebem status, flag, agente e entradas de tempo como
  qualquer tarefa. No progresso elas contam num total próprio
  (`review`), separado das tarefas `T`, e o gate de entrega reprova com
  tarefa de revisão aberta.
- O painel mostra a área Comentários e revisão na tela Spec, abaixo das
  tarefas, com a mesma apresentação: status, flag, relógio e a conversa.
- Quando o texto ancorado muda ou some, o comentário continua existindo,
  marcado como `detached`, com a citação original guardada.
- Backlog, inbox, `MVP.md` e `PROJECT.md` também aceitam comentário, pelo
  mesmo componente; nesses casos o arquivo de comentários fica em
  `.specsfy/comments/`.
- Spec com comentário `open` ou `planned` não passa do gate de definição
  (`gate spec`) no fluxo `mockup-first`; no fluxo `classic` vira aviso.
- `specsfy comments list` mostra os comentários do projeto ou de uma spec;
  a TUI mostra a contagem por spec.

## Design

### Onde ficam

- Spec: chave `comments` do `spec.json` (spec 0027).
- Outros documentos: `.specsfy/comments/<caminho-com-traços>.json`, com
  `{ "schema": "specsfy.comments/1", "file": "MVP.md", "comments": [] }`.

### Comentário

```json
{
  "id": "c-20261206-150200-p9",
  "createdAt": "2026-12-06T15:02:00Z",
  "author": "luiz",
  "anchor": {
    "type": "selection",
    "heading": "5. Regras de negócio",
    "task": null,
    "quote": "o cliente pode cancelar até 24 horas antes",
    "prefix": "No plano básico, ",
    "suffix": ", sem custo."
  },
  "text": "No plano básico o prazo é de 48 horas.",
  "status": "open",
  "detached": false,
  "replies": [
    { "at": "2026-12-06T15:10:00Z", "author": "claude-code", "text": "Ajustei a regra RN-04 e o critério AC-07." }
  ],
  "resolution": null
}
```

- `anchor.type`: `document`, `section`, `task` ou `selection`. A seleção é
  encontrada pela citação com o prefixo e o sufixo, dentro da seção do
  `heading`; não usa número de linha, que muda a cada edição.
- `author` vem de `comments.author` nas settings (padrão: o usuário do
  sistema) quando o comentário nasce no painel, e do nome do agente quando
  nasce pelo CLI ou pelo MCP.
- `src/domain/v2/comments.ts` guarda leitura, gravação, reancoragem e as
  trocas de estado; CLI, MCP, API e painel usam o mesmo módulo.

### API e eventos (acréscimo à spec 0030)

| Método e rota | Função |
| --- | --- |
| `GET /comments?spec=&file=&status=` | lista |
| `POST /comments` | cria (`spec` ou `file`, `anchor`, `text`) |
| `POST /comments/:id/replies` | responde |
| `PATCH /comments/:id` | muda estado, texto ou resolução |

Eventos `comment.created` e `comment.changed`.

## Surface

- Commands `comments list|show|add|reply|set`.
- Tools MCP `comments_list`, `comments_add`, `comments_reply`,
  `comments_set`.
- Setting `comments.author`.
- Painel: margem de comentários na tela Spec e no visualizador de
  Arquivos; contador na Visão geral.

## Tasks

- [x] Módulo de comentários com âncora por citação e reancoragem.
- [x] Tarefa de revisão `R` criada e sincronizada com o comentário e com a
  sugestão, na seção `15. Comentários e revisão`.
- [x] Commands, tools, rotas e eventos.
- [x] Margem de comentários, seleção de trecho e conversa no painel.
- [x] `specsfy-update-spec` lê, responde e aplica os comentários.
- [x] Regra no gate de definição e contagem na TUI.

## Tests

- [x] Comentário de seleção reencontrado depois de editar outro parágrafo.
- [x] Trecho apagado marca `detached` e preserva a citação.
- [x] Resposta criada pelo MCP chega ao painel por evento.
- [x] Gate de definição com comentário aberto nos dois fluxos.
- [x] Comentário criado gera a linha `R`; marcar a linha como fechada muda o
  comentário para `applied`; total `review` separado no progresso.

## Notes

- 2026-12-06: pedido do Luiz: comentar as specs pela interface e comentar
  a interface pelo front-end. O segundo caso é a barra do mockup da spec
  0033; esta spec cobre o primeiro.
- 2026-12-06: o Luiz pediu que comentários e revisões virem tarefa na spec,
  numa área própria, no estilo das tarefas, gravados nos JSON de apoio.
