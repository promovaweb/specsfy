# Jornada mockup-first

Na versão 2, o Specsfy oferece dois jeitos de conduzir um projeto. O
`classic` é o fluxo de sempre: inbox, backlog, spec, validação, tarefas e
implementação. O `mockup-first` mostra o sistema funcionando antes de existir
servidor: você navega pelas telas com dados falsos, comenta, ajusta e só
depois o servidor é construído para entregar exatamente o que você aprovou.

Projeto sem `.specsfy/project.json` segue o `classic`, igual à versão 1.
Nada novo é cobrado.

## Escolha o fluxo

A `specsfy-setup` pergunta se o sistema começa do zero ou já tem código e
qual fluxo você prefere. Com a resposta, ela grava o fluxo:

```bash
specsfy project init --flow mockup-first --origin new --backend laravel-php
```

O `--backend` é o id da stack (`laravel-php`, `rails`, `nextjs`,
`cloudflare-workers`, `go`, `fastapi` e outros); sem ele, o binário detecta a
stack pelos manifests ou grava `backend: null` até você declarar.

Para conferir a qualquer momento:

```bash
specsfy project show
```

O command mostra o fluxo, a fase atual e o que falta para a próxima.

## As cinco fases

| Fase | O que você faz | Skill que conduz |
| --- | --- | --- |
| `mvp` | conta o que o sistema precisa fazer na primeira versão | [`specsfy-00-mvp`](skills/specsfy-00-mvp.md) |
| `specification` | refina cada funcionalidade e aprova as specs | [`specsfy-02-backlog`](skills/specsfy-02-backlog.md), [`specsfy-03-specify`](skills/specsfy-03-specify.md), [`specsfy-04-validate`](skills/specsfy-04-validate.md) |
| `mockup` | navega pelo sistema com dados falsos e deixa sugestões | [`specsfy-05-tasks`](skills/specsfy-05-tasks.md), [`specsfy-06-implement`](skills/specsfy-06-implement.md) no modo `mockup`, [`specsfy-mockup-review`](skills/specsfy-mockup-review.md) |
| `backend` | o servidor real passa a entregar os mesmos dados | [`specsfy-05-tasks`](skills/specsfy-05-tasks.md), [`specsfy-06-implement`](skills/specsfy-06-implement.md) no modo `servidor` |
| `delivered` | entrega, changelog e versões | [`specsfy-changelog`](skills/specsfy-changelog.md) |

A fase só muda com `specsfy project phase <fase>`, que confere as condições:
MVP concluído ou dispensado, ao menos uma spec aprovada, mockup aprovado e
todas as specs completas. As skills rodam esse command por você.

## Um exemplo do começo ao fim

1. Você diz: "Quero uma agenda para clínicas pequenas". A `specsfy-00-mvp`
   conversa, escreve o `MVP.md` e cria as specs em rascunho na milestone
   `M01`.
2. Cada spec é refinada e validada. No `mockup-first`, a spec separa a
   parte de interface (telas, rotas, dados falsos, variações e componentes)
   da parte de servidor.
3. A `specsfy-06-implement`, no modo `mockup`, cria as páginas, os
   componentes, as stories e os dados falsos.
4. Você abre o [painel](panel.md) com `specsfy serve`, navega pelo mockup e
   deixa sugestões na barra flutuante.
5. A `specsfy-mockup-review` trata as sugestões e, quando você aprova,
   registra a aprovação do mockup.
6. A `specsfy-06-implement`, no modo `servidor`, cria banco, controllers e
   regras, entregando às mesmas páginas as props que o mockup entregava. O
   contrato vem de `specsfy backend contract <spec>`, e
   `specsfy compare --spec <spec>` confere rota por rota se a aplicação
   entrega as mesmas chaves e tipos. Os campos que valem para todas as
   páginas, o `errors` e o `head` que o Laravel for Go acrescenta ficam de
   fora, e os tipos escritos nas páginas contam: um campo declarado
   `string | null` aceita os dois valores. No [painel](panel.md), o modo Comparar
   da tela Mockup mostra cada rota como igual ou diferente, com as chaves
   que divergem, ao lado dos dois frames.
7. No fim de cada entrega, a `specsfy-changelog` registra o que mudou, e
   você fecha a versão quando quiser.

## O que vale nos dois fluxos

Mesmo no `classic`, a versão 2 acrescenta três coisas, todas automáticas:

- a [folha de ponto](timesheet.md), com o tempo de cada tarefa e etapa;
- o status de cada tarefa: `[ ]` aberta, `[~]` em desenvolvimento, `[x]`
  fechada e `[!]` com erro;
- os [agentes por papel](agents.md), que dizem qual agente executa cada
  tipo de trabalho.

Os [comentários](comments.md) e as [versões](releases.md) também funcionam
nos dois fluxos.

Nenhuma skill edita à mão os arquivos JSON de `.specsfy/` ou o `spec.json`:
tudo passa pelo binário `specsfy`.
