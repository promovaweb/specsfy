# 0028 Registro de tempo e folha de ponto

Status: draft

## Goal

Todo trabalho de agente numa tarefa ou etapa da spec registra início e fim.
O projeto ganha uma folha de ponto: tempo por tarefa, por spec, por agente e
por dia.

## Behavior

- Uma tarefa ou etapa guarda um array de entradas de tempo, porque o mesmo
  trabalho pode acontecer em várias sessões.
- `specsfy time start <spec> [<task>] [--stage <etapa>]` abre uma entrada.
  `specsfy time stop <spec> [<task>]` fecha a entrada aberta daquele alvo.
  `tasks status ... in_progress` abre a entrada sozinho e `done` ou `error`
  fecha (spec 0027), salvo com `--no-time`.
- Entrada aberta de outro alvo do mesmo agente é fechada antes de abrir a
  nova, com aviso na saída.
- `specsfy time gaps` lista entradas sem término e sugere um fim para cada
  uma. A sugestão olha, nesta ordem: o próximo commit do Git que toca os
  arquivos da spec ou cita a tarefa, a última modificação dos arquivos
  tocados depois do início, o início da entrada seguinte do mesmo agente. A
  sugestão nunca passa de `time.maxEntryHours` (padrão 8).
  `specsfy time fix <spec> <task> <entry> --end <iso>` grava o valor aceito,
  com `source: "suggested"` ou `"manual"`.
- `specsfy time add` lança uma entrada retroativa com início e fim.
- `specsfy timesheet [--from <data>] [--to <data>] [--group day|week|spec|task|agent|role]`
  devolve a folha de ponto. Os dias seguem o fuso de `time.timezone`
  (padrão: o da máquina). Entrada que atravessa a meia-noite é repartida
  entre os dias.
- Intervalos sobrepostos do mesmo agente contam uma vez no total do agente
  e aparecem marcados como sobreposição.

## Design

### Entrada de tempo

```json
{
  "id": "t-20261206-124000-a1",
  "start": "2026-12-06T12:40:00Z",
  "end": "2026-12-06T13:25:10Z",
  "agent": "claude-code",
  "model": "claude-opus-5-5",
  "role": "code",
  "source": "recorded",
  "note": null
}
```

- `end: null` é entrada aberta. `source`: `recorded`, `suggested` ou
  `manual`.
- `agent` vem de `--agent`, de `SPECSFY_AGENT` ou da detecção do processo
  pai (`claude`, `codex`, `agy`, `opencode`); sem nada disso, `human`.
- As entradas vivem no `spec.json` da spec (spec 0027). O trabalho fora de
  spec (MVP, setup, mockup geral) vai para `.specsfy/time.json`, com a mesma
  entrada mais o campo `scope` (`mvp`, `setup`, `mockup`, `project`).

### Folha de ponto

`timesheet` devolve `{ range, timezone, totals, groups[], entries[], open[] }`.
Cada grupo traz `key`, `seconds`, `entries` e a repartição por agente. O
mesmo cálculo serve ao CLI, ao MCP, à TUI e ao painel web
(`src/domain/v2/time.ts`, sem dependência de servidor).

## Surface

- Commands `time start|stop|add|fix|gaps|list` e `timesheet`.
- Tools MCP `time_start`, `time_stop`, `time_add`, `time_fix`, `time_gaps`,
  `timesheet`.
- Settings `time.timezone`, `time.maxEntryHours`, `time.autoTrack`
  (padrão `true`).

## Tasks

- [x] Entradas no `spec.json` e em `.specsfy/time.json`.
- [x] Início e fim automáticos pela troca de status.
- [x] Sugestão de fim pelas fontes do Git e dos arquivos.
- [x] Folha de ponto com os agrupamentos e a repartição por dia.

## Tests

- [x] Duas sessões na mesma tarefa somam e ficam como duas entradas.
- [x] Entrada que cruza a meia-noite aparece em dois dias.
- [x] Sugestão de fim em repositório de teste com commits datados.
- [x] Sobreposição do mesmo agente contada uma vez.

## Notes

- 2026-12-06: o Luiz pediu folha de ponto total, em array porque uma tarefa
  tem mais de uma entrada, com sugestão de data e hora quando falta o fim.
