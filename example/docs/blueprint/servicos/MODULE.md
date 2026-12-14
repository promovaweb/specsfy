<!-- specsfy:blueprint:start -->
# Serviços

> Módulo de produto do Blueprint · 0 de 3 itens construídos

## Visão geral

O que a clínica oferece: cada serviço com duração e preço. A agenda usa a duração para montar os horários.

| Telas | Tabelas | Rotas | Filas e agenda | Notificações |
| --- | --- | --- | --- | --- |
| 0 | 1 | 0 | 0 | 0 |

## Propósito e limites

Padronizar o catálogo de atendimentos e os tempos da agenda.

## Tabelas

- `services` *planejado · origem 0006-produtos*

## Specs

- `0006-produtos` *planejado*

## Regras

- **r01.** Todo serviço tem duração em minutos, múltipla de 15. *planejado · origem 0006-produtos*

## Dependências

- Usa **Equipes**
  - Tabela `teams`: Cada clínica tem o seu catálogo

É usado por:

- **Agendamentos**
<!-- specsfy:blueprint:end -->
