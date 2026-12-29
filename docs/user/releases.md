# Versões e linha do tempo

O Specsfy junta o que foi entregue numa lista de mudanças por versão, o
changelog, e mostra a história do projeto numa linha do tempo.

## Changelog

O `CHANGELOG.md` da raiz é gerado de `.specsfy/changelog.json`, entre dois
marcadores. Texto fora dos marcadores é seu e não é tocado.

No fim de cada entrega, a skill
[`specsfy-changelog`](skills/specsfy-changelog.md) acrescenta os itens ao
bloco `Não lançado`:

```bash
specsfy changelog add --type added --text "Agenda semanal por profissional." --spec 0005
specsfy changelog show
```

Os tipos são `added`, `changed`, `removed`, `fixed` e `security`. Projeto
que já tinha um `CHANGELOG.md` importa com `specsfy changelog import`.

## Fechar uma versão

```bash
specsfy release plan
specsfy release cut --summary "Agenda pronta para a primeira clínica." --tag
specsfy release list
```

O `release plan` sugere a versão: major quando algo foi removido ou mudou de
forma incompatível, minor quando há algo novo, patch nos demais. O
`release cut` grava a data, atualiza o arquivo de versão do projeto e marca
a versão nas specs que entraram. Com `--tag`, cria a tag Git local. Push,
publicação e deploy ficam com você.

Para planejar uma versão futura com as milestones dela:

```bash
specsfy release target 0.4.0 --milestone M02 --date 2027-01-15
```

Sem `--date`, a versão futura fica sem data: o Specsfy não inventa prazo.

## Linha do tempo

```bash
specsfy timeline
```

A linha do tempo exibe os três blocos em inglês (`Done`, `Now` e `Next`), mesmo
com o projeto em `pt-BR`:

| Trecho | O que mostra |
| --- | --- |
| `Done` (feito) | versões, milestones concluídas, specs entregues, tarefas fechadas e mudanças de fase |
| `Now` (agora) | specs em andamento, tarefas abertas e revisões pendentes |
| `Next` (pela frente) | milestones e specs planejadas, backlog, itens do MVP e versões futuras |

O topo diz onde você está: fluxo, fase, quanto do MVP já foi entregue, a
milestone atual e a próxima versão. A mesma visão está nas telas Linha do
tempo e Versões do [painel](panel.md).

## Conferir os vínculos

```bash
specsfy trace map --check
```

O command segue a cadeia item do MVP → backlog → spec → tarefas → versão e
aponta o que ficou solto, como uma spec concluída sem versão.
