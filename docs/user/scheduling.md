# Agendamento de specs

Você pode marcar uma data e uma hora para o Specsfy rodar uma etapa de uma
spec sozinho: especificar, validar, planejar tarefas, implementar ou tirar
dúvidas. Na hora marcada, o binário abre o agente pela mesma via do
[painel](panel.md), sem você precisar estar na frente do computador.

A referência completa fica no
[`docs/schedule.md` do binário](https://github.com/promovaweb/specsfy-cli/blob/main/docs/schedule.md).
Esta página resume o que muda na sua rotina.

## A data aparece na spec

A agenda do projeto fica em `.specsfy/schedule.json`, e cada spec mostra a
sua no cabeçalho:

```markdown
| Agendamento | 2026-12-09 09:00 -03:00 · Implementar · Agendado |
```

A linha traz data, hora, fuso, ação e status. O status passa por
`Agendado`, `Rodando`, `Concluído`, `Falhou`, `Perdido` ou `Cancelado`.
Uma spec nova nasce com `Sem agendamento`. Uma spec antiga sem a linha
continua válida: o binário só grava a linha quando há agendamento.

As skills não editam essa linha nem o `schedule.json`. Quando você pede ao
agente para agendar, remarcar ou cancelar, ele usa o binário:

| Ação | Command | Tool MCP |
| --- | --- | --- |
| agendar | `specsfy schedule add 0003 --action implement --at "2026-12-09 09:00"` | `schedule_add` |
| mudar data ou ação | `specsfy schedule update <id> --at "2026-12-10 09:00"` | `schedule_update` |
| cancelar | `specsfy schedule cancel <id>` | `schedule_cancel` |
| ver a agenda | `specsfy schedule list` | `schedule_list` |

Se você escrever a data à mão na linha `Agendamento`, `specsfy schedule
sync` a incorpora, e `specsfy schedule check` aponta a diferença até lá.
No painel, a tela Calendário mostra as entradas por mês e por semana.

## Deixe o agendador no ar

O agendador roda dentro do `specsfy serve`. Para ele seguir funcionando
depois de fechar o terminal, instale o Specsfy como serviço do usuário:

```bash
specsfy service install
specsfy service status
```

No Linux o serviço usa o `systemctl --user`; no macOS, o `launchctl`.

## Máquina desligada na hora marcada

O agendador aceita até 15 minutos de atraso. Se a máquina estava desligada
ou o serviço parado por mais tempo que isso, a entrada vira `missed`
(`Perdido` na spec) e o agente não abre fora de hora. Para rodar mesmo
assim, remarque com `specsfy schedule update` ou dispare na hora com
`specsfy schedule run <id>`.
