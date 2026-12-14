<!-- specsfy:blueprint:start -->
# Clientes

> Módulo de produto do Blueprint · 5 de 11 itens construídos

## Visão geral

O cadastro dos pacientes da clínica, com contato, histórico e situação. É daqui que a recepção busca quem vai ser atendido.

| Telas | Tabelas | Rotas | Filas e agenda | Notificações |
| --- | --- | --- | --- | --- |
| 4 | 1 | 0 | 0 | 0 |

## Propósito e limites

Ter um só lugar com os dados de cada paciente.

## Tabelas

- `customers` *construído · origem 0007-cadastro-clientes · `database/migrations/2026_12_06_132110_create_customers_table.php`*

## Telas

- `/customers` *construído · origem 0007-cadastro-clientes · `mockup/routes.json`*
- `/customers/create` *construído · origem 0007-cadastro-clientes · `mockup/routes.json`*
- `/customers/:id` *construído · origem 0007-cadastro-clientes · `mockup/routes.json`*
- `/customers/:id/edit` *construído · origem 0007-cadastro-clientes · `mockup/routes.json`*

## Specs

- `0007-cadastro-clientes` *planejado*
- `0009-exportacao-clientes-csv` *planejado*

## Bugs

- `BUG-0004-horario-de-verao-antigo-na-exportacao-csv` *planejado*
- `BUG-0005-filtro-de-situacao-limpa-a-busca-por-telefone-na` *planejado*

## Regras

- **r01.** Telefone com DDD é obrigatório; é por ele que o lembrete sai. *planejado · origem 0007-cadastro-clientes*
- **r02.** Cliente só aparece para a clínica que o cadastrou. *planejado · origem 0007-cadastro-clientes*

## Dependências

- Usa **Equipes**
  - Tabela `teams`: Cada cliente pertence a uma clínica

É usado por:

- **Agendamentos**
- **Painel da clínica**
<!-- specsfy:blueprint:end -->
