# Corrigir um bug da rodada com `specsfy-bug-fix`

Esta skill corrige um bug que já está na rodada de bugs de uma spec. Ela
transforma o próprio bug report num teste de regressão, corrige o código e
fecha a tarefa da rodada.

Teste de regressão é o teste que reproduz o defeito, para ele não voltar
sem ninguém perceber.

## Quando usar

A skill [`specsfy-06-implement`](specsfy-06-implement.md) chama esta skill
sozinha quando chega a uma tarefa `RNNN [bug BUG-NNNN]`. Use também quando
quiser corrigir um bug específico que já está numa spec, ou desistir da
correção com um motivo.

## Como descrever a tarefa

```text
Use a skill specsfy-bug-fix para corrigir o BUG-0001 da spec 0004.
```

## Exemplo passo a passo

1. A skill lê o bug com `specsfy bugs show 1`, abre o print e o log.
2. Abre a tarefa: `specsfy tasks status 0004 R008 in_progress`. O bug fica
   `fixing`.
3. Confere se o bug mostra um erro de definição da spec. Se mostrar, passa
   antes pela [`specsfy-update-spec`](specsfy-update-spec.md).
4. Escreve o teste a partir dos passos e do critério de correção ("com um
   horário vago, a agenda mostra Livre") e vê o teste falhar.
5. Corrige o código na área suspeita, vê o teste passar e roda os outros
   testes do projeto.
6. Comenta no bug a causa, a correção e o nome do teste.
7. Fecha: `specsfy tasks status 0004 R008 done`. O bug fica `fixed`.

## O que esperar

- um teste novo com o id do bug, que falhou antes e passa depois.
- os outros testes do projeto verdes.
- um comentário no bug explicando o que foi feito.
- o status do bug mudando sozinho, pela tarefa.

## Erros comuns

- corrigir sem ver o teste falhar antes.
- mudar o status do bug direto: ele segue a tarefa.
- corrigir um bug de spec concluída: ele precisa ir antes para outra spec
  aberta.
- descartar sem motivo: use `--dismiss "<motivo>"`.

## Próximo passo

A `specsfy-06-implement` segue para a próxima tarefa da spec. Com todas
fechadas, o Delivery Gate pode passar. Veja [Bug reports](../bugs.md).
