# Reportar, triar e encaminhar bugs com `specsfy-bug-report`

Esta skill transforma o que você conta sobre um defeito num bug report
completo, no padrão do projeto. Depois ela faz a triagem e coloca o bug na
rodada de bugs de uma spec aberta.

Bug report é a ficha do defeito: o que acontece, como repetir, o que
deveria acontecer e como saber que foi corrigido.

## Quando usar

Use quando encontrar algo errado no sistema, quando colar uma mensagem de
erro ou um log, quando mandar um print, ou quando quiser saber em que spec
um bug deve entrar.

Ela tem três modos:

| Modo | O que faz |
| --- | --- |
| reportar | escreve o `bug.md` a partir do seu relato, pergunta só o que falta e anexa prints e logs |
| triar | tenta reproduzir, procura duplicados, define a severidade, a causa provável e os arquivos suspeitos |
| encaminhar | sugere a spec aberta mais adequada e coloca o bug nela quando você confirma |

## Como descrever a tarefa

```text
Use a skill specsfy-bug-report. A agenda do dia fica em branco quando um
horário está vago. Segue o print e o erro do console.
```

Para triar o que já foi reportado:

```text
Use a skill specsfy-bug-report para triar os bugs abertos.
```

## Exemplo passo a passo

1. Você conta o defeito e cola o erro do console.
2. A skill procura um bug parecido com `specsfy bugs list --query "agenda"`.
3. Ela monta o rascunho e pergunta só o que falta, uma coisa por vez, por
   exemplo: "Isso acontece sempre ou só às vezes?".
4. Com as respostas, cria o bug com todas as seções e os anexos:

   ```bash
   specsfy bugs new --title "Agenda do dia quebra quando um horário está vago" \
     --steps "1. Abrir Agenda\n2. Escolher um dia com horário vago" \
     --expected "O horário aparece como Livre" \
     --actual "Tela em branco com Algo deu errado" \
     --frequency "Sempre: todo dia com horário vago" \
     --impact "A recepção não vê a agenda dos dias com cancelamento" \
     --fix-criterion "Com um horário vago, a agenda abre e mostra Livre" \
     --attach agenda.png --attach erro.log --severity high
   ```

5. Confere o padrão com `specsfy bugs lint 1`.
6. Na triagem, lê o código, escreve a hipótese de causa e a área suspeita e
   leva o bug a `triaged`.
7. Sugere a spec 0004, da mesma área e da milestone atual. Com o seu sim,
   roda `specsfy bugs assign 1 0004`, que cria a tarefa `R` na spec.

## O que esperar

- um `bug.md` que qualquer pessoa consegue seguir para ver o defeito.
- prints e logs anexados, citados pelo nome nas Evidências.
- uma severidade explicada pela tabela do padrão.
- nenhuma atribuição sem a sua confirmação e nunca para spec concluída.

## Erros comuns

- título com a causa ("Corrigir null no HorarioLinha") em vez do que se vê.
- passos sem os dados usados: "abrir um paciente" em vez de "abrir a ficha
  de Ana Souza".
- critério de correção vago, como "funcionar direito".
- mudar à mão o `bug.json` ou o status de um bug que já está numa spec.

## Próximo passo

A correção é da skill [`specsfy-bug-fix`](specsfy-bug-fix.md), chamada pela
[`specsfy-06-implement`](specsfy-06-implement.md) quando a tarefa da rodada
chega. Veja também [Bug reports](../bugs.md).
