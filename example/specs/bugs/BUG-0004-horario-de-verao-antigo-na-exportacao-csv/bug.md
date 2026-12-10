# BUG-0004 — Horário de verão antigo na exportação CSV

Tags: csv, fuso

## Descrição

Datas exportadas em novembro não aplicam o antigo fuso de horário de verão brasileiro.

## Passos para reproduzir

1. Exportar clientes cadastrados em novembro

## Esperado

Horário em UTC-3 (America/Sao_Paulo).

## Obtido

Horário já sai em UTC-3 conforme regra vigente.

## Frequência

Sempre.

## Impacto

Nenhum impacto real; comportamento esperado após o fim do horário de verão.

## Ambiente

_Não informado._

## Evidências

_Não informado._

## Hipótese de causa

_Não informado._

## Área suspeita

_Não informado._

## Critério de correção

_Não informado._
