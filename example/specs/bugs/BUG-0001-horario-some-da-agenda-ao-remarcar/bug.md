# BUG-0001 — Horário some da agenda ao remarcar

Tags: agenda, painel

## Descrição

Ao remarcar um agendamento pela agenda semanal, o horário **desaparece** da grade até recarregar a página. Acontece só quando o novo horário cai em outro dia da mesma semana.

## Passos para reproduzir

1. Abrir a agenda semanal da Clínica Sorriso\n2. Arrastar o agendamento de terça 09:00 para quarta 14:00\n3. Confirmar a remarcação

## Esperado

O agendamento aparece na quarta às 14:00 sem recarregar a página.

## Obtido

O agendamento some da grade e o console exibe TypeError em slotKey.

## Frequência

Sempre: toda remarcação para outro dia da mesma semana.

## Impacto

A recepção perde o horário de vista e pode marcar outro paciente por cima; contorno: recarregar a página.

## Ambiente

- Navegador: Chrome 131
- Sistema: macOS 15.2
- Versão: 0.42.2

Conta com perfil Recepção na Clínica Sorriso.

## Evidências

O console.log mostra o TypeError em slotKey ao processar o retorno do PATCH.

## Hipótese de causa

slotKey usa o evento anterior ao PATCH e não encontra o novo dia na grade.

## Área suspeita

resources/js/components/booking/slot-picker.tsx

## Critério de correção

Depois de remarcar para quarta 14:00, o agendamento aparece na quarta sem recarregar.

## Anexos

- [console.log](attachments/console.log)
