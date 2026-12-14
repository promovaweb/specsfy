<!-- specsfy:blueprint:start -->
# Diretório

> Módulo de produto do Blueprint · 8 de 16 itens construídos

## Visão geral

A lista de profissionais e de clínicas cadastradas, com busca, filtros e página pública de cada um.

| Telas | Tabelas | Rotas | Filas e agenda | Notificações |
| --- | --- | --- | --- | --- |
| 4 | 0 | 4 | 0 | 0 |

## Propósito e limites

Achar um profissional ou uma clínica sem pedir o contato a ninguém.

## Rotas

- `GET /directory/users` *construído · `routes/web.php`*
- `GET /directory/users/{user}` *construído · `routes/web.php`*
- `GET /directory/teams` *construído · `routes/web.php`*
- `GET /directory/teams/{team}` *construído · `routes/web.php`*

## Telas

- `/directory/users` *construído · `mockup/routes.json`*
- `/directory/users/:user` *construído · `mockup/routes.json`*
- `/directory/teams` *construído · `mockup/routes.json`*
- `/directory/teams/:team` *construído · `mockup/routes.json`*

## Specs

- `0001-diretorio-global-usuarios` *planejado*
- `0002-busca-paginacao-usuarios` *planejado*
- `0003-perfil-publico-usuario` *planejado*
- `0004-diretorio-global-equipes` *planejado*
- `0005-detalhe-publico-equipe` *planejado*

## Backlog

- `0001-listagem-gestao-usuarios` *planejado*
- `0002-consulta-equipes-usuarios` *planejado*

## Bugs

- `BUG-0006-paginacao-do-diretorio-de-profissionais-perde-or` *planejado*

## Dependências

- Usa **Contas e acesso**
  - Tabela `users`: Lista os profissionais
- Usa **Equipes**
  - Tabela `teams`: Lista as clínicas
<!-- specsfy:blueprint:end -->
