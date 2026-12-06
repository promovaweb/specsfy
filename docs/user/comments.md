# Comentários e revisão

Você pode comentar uma spec ou um documento do projeto, inteiro ou num
trecho. Cada comentário numa spec vira uma tarefa de revisão, para que o
agente trate o assunto e responda o que mudou.

## Comentar

No [painel](panel.md), abra a spec, selecione o trecho e escreva. Pelo
terminal:

```bash
specsfy comments add 0004 --text "O prazo de cancelamento é de 48 horas, não 24."
specsfy comments add 0004 --heading "Regras" --quote "24 horas" --text "Aqui são 48 horas."
specsfy comments list 0004
```

Também dá para comentar o backlog, a inbox, o `MVP.md` ou o `PROJECT.md`
com `--file`.

## A tarefa de revisão

No mesmo momento, o Specsfy acrescenta ao fim da spec a seção
`Comentários e revisão`, com o número livre seguinte ao da última seção
(`19.` no template), e uma linha por comentário:

```text
- [ ] R001 [comentário c-20261206-150200-p9] O prazo de cancelamento é de 48 horas, não 24.
```

As sugestões deixadas na barra do mockup entram na mesma seção, com
`[sugestão f-…]`, a rota e o tamanho da tela. Só as marcações com veredito
Reprovado ou Revisar viram tarefa; a marcada como Aprovado fica registrada
como `applied`, sem tarefa (veja [a barra flutuante do mockup](panel.md#a-barra-flutuante-do-mockup)).

A tarefa acompanha o comentário: `[ ]` aberto, `[~]` planejado, `[x]`
aplicado e `[x]` com `(descartado: motivo)` quando recusado.

## Quem trata

- [`specsfy-update-spec`](skills/specsfy-update-spec.md) trata os
  comentários sobre regras e comportamento, mesmo numa spec já concluída.
- [`specsfy-mockup-review`](skills/specsfy-mockup-review.md) trata as
  sugestões do mockup.

Cada uma responde primeiro, com `specsfy comments reply`, muda a spec quando
preciso e fecha com a resolução:

```bash
specsfy comments set c-20261206-150200-p9 --status applied --resolution "Prazo trocado para 48 horas na regra FR-004."
```

## O que trava

- No `mockup-first`, spec com comentário aberto ou planejado não passa na
  validação. No `classic`, isso vira aviso.
- Nenhuma spec é entregue com tarefa de revisão aberta.
