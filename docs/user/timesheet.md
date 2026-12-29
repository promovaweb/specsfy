# Folha de ponto

O Specsfy registra quanto tempo cada tarefa e cada etapa levou, e quem fez:
você ou um agente. O registro é automático e aparece na tela Folha de ponto
do [painel](panel.md) e no command `specsfy timesheet`.

## Como o tempo é registrado

Quando uma skill começa uma tarefa, ela muda o status:

```bash
specsfy tasks status 0003 T002 in_progress
```

Com a setting `time.autoTrack`, ligada por padrão, esse command abre a
entrada de tempo. Ao terminar, `specsfy tasks status 0003 T002 done` fecha
a tarefa e a entrada.

Trabalho de etapa, como escrever a spec, usa `--stage`:

```bash
specsfy time start 0003 --stage specify
specsfy time stop 0003 --stage specify
```

As etapas são `specify`, `validate`, `tasks`, `implement`, `review` e
`delivery`. Trabalho fora de uma spec, como a conversa do MVP, usa
`--scope mvp`, `setup`, `mockup` ou `project`.

## Consultar

```bash
specsfy timesheet --group week
specsfy timesheet --from 2026-12-01 --to 2026-12-06 --group agent
specsfy time list 0003
```

Os grupos são `day`, `week`, `spec`, `task`, `agent` e `role`. O fuso vem
da setting `time.timezone` ou de `--timezone`.

## Corrigir

Entrada que ficou aberta, porque o agente parou no meio, aparece em:

```bash
specsfy time gaps
```

O command sugere um fim para cada uma, a partir do próximo commit ou da
última alteração nos arquivos. Aceite ou ajuste com
`specsfy time fix <spec> <task> <entry>`, informando `--end` e `--source`:

```bash
specsfy time fix 0007 T003 t-20261206-124000-a1 --end 2026-12-06T13:25:10Z --source suggested
```

Use `-` em `<spec>` e `<task>` para corrigir uma entrada fora de uma spec
(salva em `.specsfy/time.json`). Para lançar um período que não foi
registrado, use `specsfy time add` com `--start` e `--end`.

## Quando uma tarefa para no meio

A skill grava onde parou numa flag curta, de até 160 caracteres:

```bash
specsfy tasks status 0003 T002 error --flag "Falta a chave da API de pagamento."
specsfy tasks flag 0003 T002 --text "Formulário pronto, falta a validação."
```

A linha da tarefa passa a `[!]` no primeiro caso e continua `[~]` no
segundo, e a flag aparece no painel.
