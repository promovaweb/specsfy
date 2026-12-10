# BUG-0002 — Lembrete chega duas vezes no WhatsApp

Tags: whatsapp, worker

## Descrição

Clientes recebem o lembrete da consulta **duas vezes** quando o envio demora mais de um segundo.

## Passos para reproduzir

1. Agendar uma consulta para amanhã\n2. Esperar o worker de lembretes das 08:00

## Esperado

Um único lembrete 24h antes por agendamento.

## Obtido

Dois lembretes idênticos enviados com um segundo de diferença.

## Frequência

Às vezes: quando o provedor responde acima de 1s.

## Impacto

Clientes da Clínica Sorriso reclamam de mensagens duplicadas no WhatsApp.

## Ambiente

- Sistema: Debian 13 (worker)
- Versão: 0.42.2

## Evidências

O worker.log registra reprocessamento do job lembrete:8790 sem idempotency key.

## Hipótese de causa

_Não informado._

## Área suspeita

_Não informado._

## Critério de correção

_Não informado._

## Anexos

- [worker.log](attachments/worker.log)
