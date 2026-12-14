<!-- specsfy:blueprint:start -->
# Painel da clínica

> Módulo de produto do Blueprint · 3 de 3 itens construídos

## Visão geral

A tela inicial de cada clínica, com os números do dia e os próximos atendimentos.

| Telas | Tabelas | Rotas | Filas e agenda | Notificações |
| --- | --- | --- | --- | --- |
| 2 | 0 | 1 | 0 | 0 |

## Propósito e limites

Mostrar em um olhar como está o dia da clínica.

## Rotas

- `GET /{current_team}/dashboard` *construído · `routes/web.php`*

## Telas

- `/dashboard` *construído · `mockup/routes.json`*
- `/:current_team/dashboard` *construído · `mockup/routes.json`*

## Dependências

- Usa **Agendamentos**
  - Tabela `appointments`: Atendimentos do dia
- Usa **Clientes**
  - Tabela `customers`: Clientes novos
<!-- specsfy:blueprint:end -->
