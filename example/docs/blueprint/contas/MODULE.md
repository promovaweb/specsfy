<!-- specsfy:blueprint:start -->
# Contas e acesso

> Módulo de plataforma do Blueprint · 12 de 13 itens construídos

## Visão geral

Cadastro, entrada, senha, passkey, verificação em duas etapas e as preferências de cada pessoa.

| Telas | Tabelas | Rotas | Filas e agenda | Notificações |
| --- | --- | --- | --- | --- |
| 10 | 2 | 0 | 0 | 0 |

## Propósito e limites

Garantir que só quem tem conta entra, e com segurança.

## Tabelas

- `users` *construído · `database/migrations/0001_01_01_000000_create_users_table.php`*
- `passkeys` *construído · `database/migrations/2024_01_01_000000_create_passkeys_table.php`*

## Telas

- `/` *construído · `mockup/routes.json`*
- `/login` *construído · `mockup/routes.json`*
- `/register` *construído · `mockup/routes.json`*
- `/forgot-password` *construído · `mockup/routes.json`*
- `/reset-password/:token` *construído · `mockup/routes.json`*
- `/user/confirm-password` *construído · `mockup/routes.json`*
- `/two-factor-challenge` *construído · `mockup/routes.json`*
- `/settings/profile` *construído · `mockup/routes.json`*
- `/settings/security` *construído · `mockup/routes.json`*
- `/settings/appearance` *construído · `mockup/routes.json`*

## Regras

- **r01.** Senha com no mínimo 8 caracteres; passkey e duas etapas são opcionais. *planejado*

É usado por:

- **Equipes**
- **Diretório**
<!-- specsfy:blueprint:end -->
