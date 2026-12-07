# Revisar o mockup com `specsfy-mockup-review`

Esta skill cuida do que você escreveu sobre o sistema enquanto navegava no
mockup e lia as specs no painel. Ela organiza as sugestões, aplica as
mudanças e, quando você aprova, registra a aprovação do mockup, que libera a
construção do servidor.

Mockup é a interface do sistema funcionando com dados falsos, antes de
existir banco de dados ou servidor de verdade.

## Quando usar

Use quando houver sugestão ou comentário aberto no painel, quando você
disser que terminou de revisar o mockup ou antes de passar o projeto para a
fase `backend`.

Ela tem três modos:

| Modo | O que faz |
| --- | --- |
| `triar` | lê as sugestões da barra do mockup e os comentários das specs, agrupa por spec e por tela, responde dúvidas e decide o destino de cada uma |
| `aplicar` | executa as tarefas de revisão `R` na spec e nas telas e fecha cada sugestão com a explicação do que mudou |
| `aprovar` | confere que nada ficou aberto, entrega o roteiro do passeio final e registra a aprovação quando você aprova |

Comentários sobre regras de uma spec já concluída ficam com
[`specsfy-update-spec`](specsfy-update-spec.md).

## Como descrever a tarefa

```text
Use a skill specsfy-mockup-review para tratar as sugestões que deixei no
mockup.
```

Para aprovar:

```text
Revisei tudo. Use a skill specsfy-mockup-review para aprovar o mockup.
```

## Exemplo passo a passo

1. Você abre o painel com `specsfy serve`, entra na tela Mockup e navega
   pelo sistema.
2. Na barra flutuante, clica em **Selecionar**, clica nos cartões da lista
   de clientes, escolhe o veredito **Revisar**, o tipo **Espaçamento** e
   escreve: "Os cartões estão colados na borda no celular."
3. O Specsfy grava a sugestão e cria na spec uma tarefa de revisão:

   ```text
   - [ ] R004 [sugestão f-20261206-131500-k3] Os cartões estão colados na borda no celular. — rota /customers, phone 390x844
   ```

4. No modo `triar`, a skill classifica a sugestão como ajuste de tela e a
   marca como planejada (`planned`).
5. No modo `aplicar`, ela abre a tarefa com `specsfy tasks status`, ajusta o
   componente, confere a tela no celular e fecha a sugestão com a
   resolução: "Os cartões ganharam margem de 16 px em telas de até 820 px."
6. Sem nada aberto, no modo `aprovar`, ela confere `specsfy gate mockup` e
   `specsfy gate storybook` de cada spec, mostra a lista de rotas para o
   passeio final e, quando você aprova, roda `specsfy mockup approve` e
   `specsfy project phase backend`.

## Vereditos da barra

Cada marcação da barra leva um veredito, gravado no campo `verdict` do
`feedback.json`:

| Veredito | O que a skill faz |
| --- | --- |
| Aprovado (`approved`) | nada a tratar: a sugestão já nasce `applied`, sem tarefa `R`, e serve de registro do que está certo |
| Reprovado (`rejected`) | trata como pedido para refazer o elemento, com o motivo escrito no comentário |
| Revisar (`review`) | trata como ajuste do elemento; é o veredito das sugestões antigas, gravadas antes dos vereditos |

Um agente também marca pelo terminal com
`specsfy feedback add --route <rota> --verdict <veredito> --text <texto>`.
Os detalhes da barra estão no [painel](../panel.md#a-barra-flutuante-do-mockup).

Quando a spec tem um agente implementando, aberto pelo botão **Implementar**
do painel, Reprovado e Revisar também mandam a esse agente a mensagem
`Verifique as correções da spec NNNN`. Ele aplica a correção por esta skill,
no modo `aplicar`, e depois volta à entrega. Veja a
[tela Herdr](../herdr.md).

## O que esperar

- cada sugestão e cada comentário com resposta e resolução escrita.
- sugestão recusada sempre com o motivo.
- mudança de regra passando primeiro pela spec.
- a aprovação do mockup registrada só com a sua palavra.
- o projeto pronto para a fase `backend`.

## Erros comuns

- esperar que a skill aprove sozinha: a aprovação é sua.
- pedir servidor na fase de mockup: a sugestão fica registrada para a fase
  `backend`.
- escrever sugestões vagas ("melhorar"): diga o que mudar e onde.
- editar `feedback.json` ou a seção 15 da spec à mão.

## Próximo passo

Com o mockup aprovado, o servidor é planejado por
[`specsfy-05-tasks`](specsfy-05-tasks.md) e construído por
[`specsfy-06-implement`](specsfy-06-implement.md) no modo `servidor`. Veja
também [Comentários e revisão](../comments.md).
