<!-- specsfy:blueprint:start -->
# Equipes

> Módulo de produto do Blueprint · 10 de 15 itens construídos

## Visão geral

A clínica como equipe: membros, papéis, convites e o histórico do que cada um fez. Uma pessoa pode estar em mais de uma clínica.

| Telas | Tabelas | Rotas | Filas e agenda | Notificações |
| --- | --- | --- | --- | --- |
| 2 | 4 | 2 | 1 | 1 |

## Propósito e limites

Dar a cada clínica o seu espaço e controlar quem acessa o quê.

## Tabelas

- `teams` *construído · `database/migrations/2026_01_27_000001_create_teams_table.php`*
- `team_members` *construído · `database/migrations/2026_01_27_000001_create_teams_table.php`*
- `team_invitations` *construído · `database/migrations/2026_01_27_000001_create_teams_table.php`*
- `team_activities` *planejado · origem 0008-historico-atividades-equipe*

## Rotas

- `GET /invitations/{invitation}/accept` *construído · `routes/web.php`*
- `DELETE /invitations/{invitation}` *construído · `routes/web.php`*

## Telas

- `/settings/teams` *construído · `mockup/routes.json`*
- `/settings/teams/:team` *construído · `mockup/routes.json`*

## Agendamentos

- `call:function (` — Apaga todo dia os convites vencidos *construído · `routes/console.php`*

## Specs

- `0008-historico-atividades-equipe` *planejado*
- `0010-lembrete-convite-pendente` *planejado*

## Ciclos de vida

### team_invitations (lc01)

*construído · `app/Models/TeamInvitation.php`*

```mermaid
stateDiagram-v2
  %% Legenda: estados de team_invitations
  [*] --> n_pendente
  n_pendente : pendente
  n_aceito : aceito
  n_recusado : recusado
  n_vencido : vencido
  n_pendente --> n_aceito : convidado aceita
  n_pendente --> n_recusado : convidado recusa
  n_pendente --> n_vencido : passa a validade
```

- **pendente → vencido:** apagado pela rotina diária

## Notificações

| Id | Canal | Quando | Para quem | Mensagem | Estado |
| --- | --- | --- | --- | --- | --- |
| nt01 | email | Convite criado | Pessoa convidada | {equipe} convidou você para a Agenda Clara. Aceite o convite em até 7 dias. | construído |

## Papéis

- **Dono:** convidar e remover membros; trocar papéis; apagar a equipe *planejado*
- **Membro:** usar a agenda e os clientes da equipe; sair da equipe *planejado*

## Dependências

- Usa **Contas e acesso**
  - Tabela `users`: Membros são contas de usuário
- Usa **Plataforma**
  - Integração `Mail / SMTP`: Envio dos convites

É usado por:

- **Agendamentos**
- **Clientes**
- **Serviços**
- **Diretório**
<!-- specsfy:blueprint:end -->
