# BUG-0001 — Agenda do dia quebra quando um horário está vago

Tags: agenda, recepção

## Descrição

A tela Agenda do dia fica em branco e mostra "Algo deu errado" quando o dia
tem um horário sem paciente marcado. Os outros dias abrem normalmente.

## Passos para reproduzir

1. Entrar com a conta `recepcao@clinica.test`.
2. Abrir Agenda e escolher o dia 2026-12-09.
3. Deixar vago o horário das 14h (cancelar a consulta das 14h, se houver).
4. Recarregar a página.

## Esperado

A agenda mostra os horários do dia, com o das 14h marcado como "Livre".

## Obtido

A tela fica em branco com a mensagem "Algo deu errado". O console do
navegador mostra `TypeError: Cannot read properties of null (reading 'nome')`.

## Frequência

Sempre: todo dia que tem pelo menos um horário vago.

## Impacto

A recepção não consegue ver a agenda dos dias com cancelamento, que são quase
todos. O contorno é marcar um paciente fictício no horário vago.

## Ambiente

- Navegador: Firefox 133
- Sistema: Debian 13
- Versão: 0.1.0

Conta de recepção, base de demonstração.

## Evidências

O print `agenda.png` mostra a tela em branco. O log `erro.log` traz o erro do
console:

```text
TypeError: Cannot read properties of null (reading 'nome')
    at HorarioLinha (agenda/horario-linha.tsx:18:31)
```

## Hipótese de causa

`HorarioLinha` lê `consulta.paciente.nome` sem conferir se o horário tem
consulta. Horário vago chega com `consulta: null`.

## Área suspeita

`src/agenda/horario-linha.tsx` e o endpoint `GET /agenda/:dia`.

## Critério de correção

Com um horário vago no dia, a Agenda do dia abre sem erro e mostra o horário
como "Livre". O teste de regressão monta a agenda com um horário de
`consulta: null` e confere o texto "Livre".

## Anexos

Seção gerada pelo binário a partir do `bug.json`: cada print vira uma imagem
e cada log, um link para o arquivo em `attachments/`. Neste exemplo, os
anexos são:

- `attachments/agenda.png`
- `attachments/erro.log`
