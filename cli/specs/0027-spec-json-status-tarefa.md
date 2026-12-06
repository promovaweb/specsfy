# 0027 JSON de apoio da spec, status de tarefa e flag

Status: draft

## Goal

Cada spec ganha um `spec.json` ao lado do `spec.md`, para os dados
estruturados que o Markdown não guarda bem. A tarefa passa a ter quatro
status visíveis no Markdown e uma flag curta que explica o que acontece nela.

## Behavior

- O marcador da tarefa na seção de tarefas do `spec.md` aceita quatro
  valores: `[ ]` aberta, `[~]` em desenvolvimento, `[x]` fechada e `[!]` com
  erro. Os itens da checklist interna da tarefa seguem só com `[ ]` e `[x]`.
- `specsfy tasks status <spec> <task> <open|in_progress|done|error>` troca o
  marcador e grava o status no `spec.json`. `tasks check` continua
  funcionando e equivale a `done`; `tasks check --undo` equivale a `open`.
- Só uma tarefa por spec fica `in_progress` por agente. Abrir outra com o
  mesmo agente pede o fechamento da anterior ou `--parallel`.
- `specsfy tasks flag <spec> <task> --text <texto>` grava a flag (até 160
  caracteres); `--clear` remove. A flag aparece no painel web e na TUI ao
  lado da tarefa. Status `error` exige flag.
- Contadores de progresso tratam `in_progress` e `error` como não
  concluídas. O resumo passa a informar os quatro totais.
- O `spec.json` acompanha a pasta da spec nas transições de estado. Spec sem
  `spec.json` é lida como antes; o arquivo nasce na primeira gravação.
- Marcador e JSON divergentes: o Markdown vale para `open` e `done`; o JSON
  vale para distinguir `in_progress` e `error`. `specsfy specs repair <spec>`
  alinha os dois.

## Design

### `specs/<estado>/<NNNN>-<slug>/spec.json`

```json
{
  "schema": "specsfy.spec/1",
  "spec": "0007",
  "tasks": {
    "T003": {
      "status": "in_progress",
      "flag": "Aguardando a story do componente DataTable",
      "role": "interface",
      "updatedAt": "2026-12-06T12:40:00Z",
      "time": []
    }
  },
  "stages": {
    "specify": { "time": [] },
    "validate": { "time": [] },
    "tasks": { "time": [] }
  },
  "reviews": [
    { "at": "2026-12-06T13:00:00Z", "by": "codex", "kind": "code", "result": "changes", "summary": "Faltou o estado vazio da lista", "task": "T003" }
  ]
}
```

- `tasks.<id>.time` e `stages.<etapa>.time` são arrays de entradas de tempo
  (spec 0028). `role` é o tipo de trabalho da tarefa (spec 0029).
- `reviews` registra cada revisão: `kind` em `spec`, `code`, `interface`,
  `mockup`, `storybook`; `result` em `approved`, `changes`, `rejected`.
- Gravação atômica: arquivo temporário e `rename`. Leitura tolera chaves
  desconhecidas e as preserva na regravação.

### Código

- `src/domain/v2/spec-file.ts`: leitura, gravação e reparo.
- `src/domain/progress.ts`: `CHECKLIST_ITEM` aceita `~` e `!` só na linha da
  tarefa; `TaskEntry` ganha `status`; `checked` continua existindo
  (`status === "done"`).

## Surface

- Commands `tasks status`, `tasks flag`, `specs repair`, `specs review add`.
- Tools MCP `tasks_status`, `tasks_flag`, `spec_reviews`, `spec_review_add`.
- `specs show` e `progress` passam a devolver `status`, `flag` e os totais.

## Tasks

- [x] Parser e gravação dos quatro marcadores, com `checked` preservado.
- [x] `spec.json`: leitura, gravação atômica, reparo e transição junto da
  pasta.
- [x] Commands e tools de status, flag e revisões.
- [x] Totais novos no resumo de progresso.

## Tests

- [x] Specs da v1 (só `[ ]` e `[x]`) dão os mesmos contadores de antes.
- [x] Cada troca de status reflete no Markdown e no JSON.
- [x] Status `error` sem flag é recusado; reparo alinha divergência.

## Notes

- 2026-12-06: o Luiz pediu o status no Markdown (aberta, em desenvolvimento,
  fechada, com erro) e a flag explicativa na interface.
