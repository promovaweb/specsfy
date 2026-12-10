# Agendamento online e reserva temporária

A spec **0011-agendamento-online-clinica** define o fluxo público `/booking/{slug}` sem criação de conta.

## Regras principais

- Reserva temporária (`hold`) de 10 minutos com proteção contra sobreposição (HTTP 409).
- Cancelamento pelo link assinado `/booking/{slug}/cancel/{token}` até 2 horas antes do atendimento.
- Limpeza automática de holds expirados a cada 5 minutos.