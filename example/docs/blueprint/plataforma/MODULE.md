<!-- specsfy:blueprint:start -->
# Plataforma

> Módulo de plataforma do Blueprint · 7 de 7 itens construídos

## Visão geral

Fila de tarefas, cache e as tabelas internas do Laravel que mantêm o sistema rodando.

| Telas | Tabelas | Rotas | Filas e agenda | Notificações |
| --- | --- | --- | --- | --- |
| 0 | 0 | 0 | 0 | 0 |

## Propósito e limites

Rodar o que não pode travar a tela, como envio de lembretes e exportações.

## Integrações

- `AWS / S3` *construído · `config/services.php`*
- `Mail / SMTP` *construído · `config/services.php`*
- `postmark` *construído · `config/services.php`*
- `Redis` *construído · `config/services.php`*
- `resend` *construído · `config/services.php`*
- `ses` *construído · `config/services.php`*
- `slack` *construído · `config/services.php`*

É usado por:

- **Agendamentos**
- **Equipes**
<!-- specsfy:blueprint:end -->
