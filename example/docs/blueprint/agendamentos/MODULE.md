<!-- specsfy:blueprint:start -->
# Agendamentos

> Módulo de produto do Blueprint · 0 de 14 itens construídos

## Visão geral

A agenda da clínica: horários por profissional, marcação, remarcação e cancelamento. O paciente agenda pelo link da clínica e recebe lembrete no WhatsApp.

| Telas | Tabelas | Rotas | Filas e agenda | Notificações |
| --- | --- | --- | --- | --- |
| 0 | 1 | 0 | 0 | 1 |

```mermaid
flowchart LR
  %% Legenda: o que acontece quando Paciente agenda pelo link público
  s0["Paciente agenda pelo link público"]
  s1["valida o horário livre"]
  s2["cria o agendamento"]
  s3["avisa a recepção"]
  s4["agenda o lembrete"]
  s0 --> s1
  s1 --> s2
  s2 --> s3
  s3 --> s4
```

## Propósito e limites

Tirar a marcação de consultas do caderno e do telefone e evitar faltas.

## Tabelas

- `appointments` *planejado · origem 0011-agendamento-online-clinica*

## Specs

- `0011-agendamento-online-clinica` *planejado*

## Backlog

- `0004-multiplas-unidades` *planejado*
- `0005-pagamento-antecipado-pix` *planejado*
- `0003-avaliacao-pos-atendimento` *planejado*

## Bugs

- `BUG-0001-horario-some-da-agenda-ao-remarcar` *planejado*
- `BUG-0002-lembrete-chega-duas-vezes-no-whatsapp` *planejado*

## Regras

- **r01.** Um profissional não tem dois atendimentos no mesmo horário. *planejado · origem 0011-agendamento-online-clinica*
- **r02.** O horário respeita a duração do serviço escolhido. *planejado · origem 0011-agendamento-online-clinica*

## Ciclos de vida

### appointments (lc01)

*planejado · origem 0011-agendamento-online-clinica*

```mermaid
stateDiagram-v2
  %% Legenda: estados de appointments
  [*] --> n_agendado
  n_agendado : agendado
  n_confirmado : confirmado
  n_remarcado : remarcado
  n_atendido : atendido
  n_cancelado : cancelado
  n_faltou : faltou
  n_agendado --> n_confirmado : paciente confirma pelo WhatsApp
  n_agendado --> n_remarcado : recepção ou paciente troca o horário
  n_confirmado --> n_atendido : profissional encerra o atendimento
  n_agendado --> n_cancelado : paciente ou recepção cancela
  n_confirmado --> n_faltou : horário passa sem atendimento
```

- **agendado → remarcado:** só com 2 horas de antecedência

## O que acontece quando

### Paciente agenda pelo link público (ev01)

*planejado · origem 0011-agendamento-online-clinica*

1. valida o horário livre
2. cria o agendamento
3. avisa a recepção
4. agenda o lembrete

## Notificações

| Id | Canal | Quando | Para quem | Mensagem | Estado |
| --- | --- | --- | --- | --- | --- |
| nt01 | whatsapp | 24 horas antes do atendimento | Paciente | Olá, {nome}! Lembrete do seu atendimento amanhã às {hora} na {clinica}. Responda 1 para confirmar. | planejado |

## Papéis

- **Recepção:** ver a agenda de todos; marcar; remarcar e cancelar *planejado*
- **Profissional:** ver a própria agenda; encerrar atendimento *planejado*

## Dependências

- Usa **Clientes**
  - Tabela `customers`: Cada agendamento é de um paciente
- Usa **Serviços**
  - Tabela `services`: A duração do serviço define o horário
- Usa **Equipes**
  - Tabela `teams`: A agenda é da clínica
- Usa **Plataforma**
  - Integração `Redis`: Fila dos lembretes

É usado por:

- **Painel da clínica**
<!-- specsfy:blueprint:end -->
