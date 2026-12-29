# Contexto dos fluxos

<!-- markdownlint-disable MD033 -->
<p align="center">
  <picture>
    <source srcset="../../../../brand/logo/icon.svg" type="image/svg+xml">
    <img src="../../../../brand/logo/icon.png" alt="Logo do Specsfy" width="128">
  </picture>
</p>
<!-- markdownlint-enable MD033 -->

## Classificação

| Campo | Valor |
| --- | --- |
| Natureza | índice |
| Escopo | fluxos que atravessam módulos |
| Autoridade | regras e navegação de fluxos transversais |

## Papel

Indexar fluxos que atravessam módulos e explicar como documentá-los sem criar uma
segunda fonte de requisitos.

## Como usar

Consulte quando uma jornada depender de três ou mais componentes ou quando a
ordem de eventos for difícil de compreender apenas por texto linear.

## Atualize quando

- um fluxo transversal for criado, movido ou removido.
- seus componentes ou links para specs mudarem.
- o contrato de documentação de fluxos mudar.

## Não use para

- copiar Gherkin, regras e exceções de uma feature.
- documentar chamadas internas triviais.
- manter fluxo sem spec ou fonte executável relacionada.

## Fonte da verdade e precedência

`specs/<estado>/<NNNN>-<slug>/spec.md` governa comportamento, erros e aceite.
Código e testes demonstram a execução. Um documento de fluxo apenas mostra
sequência, responsabilidades e links para essas fontes.

## Fluxos transversais

- [Release do framework](release.md): grava `VERSION`, sincroniza o
  `example/`, reconstrói o ebook, cria a tag no commit validado e publica a
  GitHub Release com as notas do `CHANGELOG.md` e o ebook. O binário tem
  release própria no `specsfy-cli`.

O fluxo canônico do método permanece na
[visão arquitetural](../architecture/README.md) porque é uma invariante do
projeto, não uma feature independente.

Antes dos quatro atos, o fluxo de entrada é:

```text
input → inbox → backlog → spec
```

Inbox preserva sem perguntar. Backlog registra o item e refina as decisões.
Somente a spec governa comportamento, gates, tarefas e evidência. A captura
fica em `specs/inbox/` até que specs com Definition Gate aprovado cubram o
pedido inteiro; então `validate` a move para `specs/inbox/processed/` com
`specsfy inbox process`, sem apagar texto nem vínculos.

Durante os quatro atos, as etapas são bidirecionais:

<!-- markdownlint-disable MD013 -->
```text
inbox → backlog → specify ↔ validate → tasks ↔ implement (tests ↔ implement) → documentator
                         ↑       ↑            ↑
                         └──── update-spec ───┘
```
<!-- markdownlint-enable MD013 -->

Cada skill resolve pendências pertencentes ao próprio escopo. Quando o estado
exigir outra responsabilidade, ela anuncia origem, destino, motivo e resultado
esperado e carrega automaticamente a skill responsável na mesma conversa, sem
pedir confirmação. O mesmo protocolo governa avanço, retorno e retomada.
`inbox` conclui a gravação antes de qualquer transição e não faz perguntas. Ela
apenas oferece backlog como próximo passo opcional.
Depois de cada tarefa de código, `implement` entrega o estado observado a
`documentator`, que reconstrói `<projeto>/docs/` e
`<projeto>/.specsfy/PACKAGES.md` antes de a tarefa ou o gate final ser
concluído. A pessoa também pode acionar `documentator` diretamente, sem spec ou
implementação recente.

Pedido surgido depois da definição retorna a `update-spec`. A skill chama
`backlog` quando faltar decisão, `validate` quando mudar comportamento e
`tasks` quando mudar somente o plano. Teste ou RED ausente chama o modo
`tests` de `implement` com o plano pendente. Em `Defined`, o passo `prepare`
usa `specsfy tasks next <spec> --phase red`. O seletor padrão atende à
execução depois do Plan Gate. Uma asserção que depende de schema registra
no checklist e na evidência do AC qual migration a libera e qual tarefa
a verifica, preservando o RED válido exigido para aprovar o plano.
Se o plano já estava aprovado,
`tasks` reabre o Ato II antes de chamar esse modo. O progresso sai do command
`specsfy progress`, sem skill própria. Depois da correção, a etapa que detectou a pendência é
retomada automaticamente. Handoffs não autorizam instalação, deploy, publicação
ou ação destrutiva, que continuam exigindo autorização específica.

Bugs entram pelo binário: `specs/bugs/BUG-NNNN-<slug>/` guarda `bug.md`,
`bug.json` (`specsfy.bug/1`) e os anexos, e `specsfy bugs assign|unassign`
põe ou tira a linha `RNNN [bug BUG-NNNN]` da seção `Rodada de bugs`. O
template de spec não traz a seção: o binário a cria no fim e a remove vazia,
então template e validadores não conhecem texto de seção vazia. A numeração
`R` é a de `Comentários e revisão`. `parseReviewTasks`
(`skills/specsfy-05-tasks/scripts/parse_tasks.mjs`) e o `openReviewTasks`
de `verify_evidence.mjs` leem as duas seções, e uma tarefa `R` aberta de
qualquer uma reprova o Delivery Gate. `specify` usa o bug como origem dos
AC, `tasks` planeja correção e regressão, `implement` entrega a tarefa à
`bug-fix`, que fecha a tarefa e o bug segue o status dela, e `update-spec`
muda a definição quando o bug a contradiz. `bug-report` escreve, tria e
encaminha o bug antes da rodada.

O texto do bug segue `skills/templates/Bug.md`, resolvido como os outros
templates (`custom/`, gerenciado, embutido). O binário preenche os tokens
`{{BUG_ID}}`, `{{TITLE}}` e um por seção, regrava o arquivo inteiro a cada
mudança e preserva as seções que o template customizado acrescentar. O
exemplo é `skills/examples/Bug.md`. A conferência é
`skills/specsfy-bug-report/scripts/validate_bug.mjs`, servida pelo binário
como `specsfy bugs lint` (tool `bugs_lint`). Detalhes em `docs/bugs.md` do
`specsfy-cli`.

Dentro de `backlog`, cada resposta provoca nova análise do contexto completo.
O ciclo faz no máximo oito perguntas por área. Cada rodada
contém exatamente uma pergunta numerada, com três ou mais opções numeradas,
`Escrever outra resposta`, `Gere outras opções` e `Avançar` desde a primeira
rodada. Depois do
avanço, a próxima rodada confirma se a pessoa encerra a área,
responde depois ou retoma agora. O fluxo registra áreas encerradas e não volta
a elas sem reabertura explícita. Áreas adiadas preservam os pontos abertos, que
continuam impedindo a aprovação do Definition Gate quando forem aplicáveis.

Crie um arquivo somente quando o fluxo tiver gatilho de leitura e atualização
próprio. Ao criá-lo, adicione a rota neste índice e no
[roteador de contexto](../README.md).

## Contrato de um fluxo

Cada fluxo deve declarar:

- gatilho e estado inicial.
- componentes e responsabilidade de cada etapa.
- ordem, resultado e falha transversal.
- spec ou specs que governam o comportamento.
- testes ou fontes executáveis que demonstram a sequência.
- condição que exige atualização do fluxo.
