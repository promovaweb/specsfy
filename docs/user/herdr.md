# Agentes no painel com o Herdr

O Herdr Desktop é o programa que abre vários terminais em abas, cada um com
um agente de código trabalhando. O painel do Specsfy (`specsfy serve`) tem uma
tela **Herdr** que mostra esses terminais dentro do navegador: você vê o
agente trabalhando ao vivo, manda mensagens, responde perguntas e entrega uma
spec para um agente implementar, sem sair do painel.

A tela conversa com o Herdr pelo herdr-core, o programa de fundo do Herdr
Desktop, cujo comando é `hc`. Sem o `hc` na máquina, ou com o core parado, a
tela explica o que falta e o resto do painel continua normal. Quando o `hc`
fica fora do `PATH`, aponte o caminho completo em `SPECSFY_HC_BIN` antes de
rodar `specsfy serve`.

## Escolher o espaço do projeto

No Herdr, um **espaço** agrupa as abas de um trabalho. Na primeira visita à
tela Herdr, o painel pede o espaço do projeto:

- **Escolher** um espaço que já está aberto no Herdr; ou
- **Criar** um espaço novo. Ele nasce com um terminal na pasta do projeto, e
  a janela do Herdr dá a ele o nome dessa pasta.

A escolha fica gravada em `.specsfy/run/herdr-control.json`, um arquivo que
não entra no Git, porque o id de um espaço só vale na máquina que o criou.
Para trocar de espaço, use o menu do espaço no topo da tela.

## O que a tela mostra

Cada aba do espaço vira uma aba da tela. Uma aba com mais de um terminal
mostra os terminais como **sub-abas**. Toda aba aberta pelo painel tem um
terminal só.

Por padrão aparecem só três coisas: a faixa de abas, o terminal e a caixa de
mensagem. À direita da faixa ficam ícones com dica:

| Ícone | O que faz |
| --- | --- |
| Painéis | desenha a aba como ela está no Herdr Desktop, cada terminal no seu lugar e no seu tamanho; aparece só em aba com mais de um terminal e em janela larga |
| Digitar no terminal | manda o teclado direto para o terminal (veja abaixo) |
| Posição da mensagem | põe a caixa de mensagem **Abaixo** do terminal ou **Ao lado** |
| Tela cheia | mostra só o terminal, com a mensagem e as teclas; Esc ou **Sair** voltam |
| Detalhes | abre a lateral com endereço do terminal, onde ele está no Herdr, pasta, tamanho, origem, specs em implementação e **Encerrar terminal** |

O menu **Novo agente**, no mesmo lugar, abre um agente numa aba nova do
espaço. A lateral de detalhes começa fechada e o painel lembra se você a
abriu.

### Terminal ao vivo

O terminal aparece de borda a borda e se atualiza enquanto o agente
trabalha. O painel só assiste: ele não muda o tamanho do terminal real nem
digita por esse canal. A linha sob o terminal diz agente, status, aba,
terminal e spec. O status acompanha o Herdr: parado, trabalhando, concluiu,
aguardando resposta ou com erro.

No modo **Painéis**, um clique num painel escolhe o terminal que recebe a
mensagem. Quando o Herdr não informa o desenho da aba, os terminais saem numa
grade uniforme e a linha sob o terminal avisa. No celular, o modo Painéis
volta às sub-abas.

### Abrir um terminal em outra janela

O endereço `/herdr/terminal/<id>` abre um terminal sozinho, fora do menu do
painel, com a mensagem e as teclas. Use para deixar um agente num segundo
monitor. O id é o endereço do terminal no Herdr, como `t3p2`, mostrado na
lateral de detalhes.

## Falar com o agente

### Caixa de mensagem

Escreva na caixa e envie: o texto vai para o agente como se você digitasse no
terminal e apertasse Enter. Enquanto o servidor não confirma o envio, o texto
fica guardado como **rascunho** daquele terminal, então trocar de aba não
perde o que você escreveu. As mensagens enviadas aparecem acima da caixa.

A caixa recolhe pelo botão ou por `Ctrl+.`. Na posição **Ao lado**, ela vira
uma coluna à direita do terminal, que você pode alargar. No celular, fica
sempre abaixo. O painel lembra a posição escolhida, separada para a tela
Herdr e para o terminal aberto em outra janela.

### Barra de teclas

O botão **Teclas** abre uma barra com as teclas que um agente costuma pedir:
setas, Espaço, Enter, Tab, Shift+Tab, Esc, Backspace, Ctrl+C, Ctrl+D,
Ctrl+L, Ctrl+R, Ctrl+Z, PgUp, PgDn, Home, End, os números de 1 a 9 e os
atalhos de Claude Code, Codex, Antigravity e OpenCode, em grupos que
recolhem. Os modificadores ficam travados até a próxima tecla. No celular, a
barra já abre aberta.

### Digitar no terminal

Com **Digitar no terminal** ligado, o teclado e o colar vão direto ao
terminal, em tempo real, no tamanho atual dele. Uma faixa avisa que o teclado
está capturado; Esc duas vezes ou o botão **Soltar** devolvem o teclado ao
painel. Se o terminal mudar de tamanho no Herdr Desktop com a digitação
ligada, desligue e ligue de novo para o painel acompanhar. Este modo não
existe no Windows.

## Quando o agente faz uma pergunta

Um agente às vezes para e espera uma resposta: confiar na pasta, escolher
uma opção, autorizar um passo. Quando um terminal do espaço fica **aguardando
resposta**, o painel avisa em qualquer tela, com um aviso e uma marca no
ícone daquele agente no topo. Na tela Herdr abre a janela da pergunta, com:

- quem pergunta e a pergunta em destaque;
- as opções lidas da tela do terminal, como cartões numerados. Escolha pelo
  clique, pelos números de 1 a 9 ou pelas setas e Enter. Quando a tela do
  agente traz uma descrição embaixo de cada opção, como na pergunta de
  múltipla escolha do Claude Code, ela aparece no cartão. Uma opção só sai
  marcada como recomendada quando a própria tela do agente marca;
- o trecho do terminal, recolhido, para conferir o contexto;
- resposta livre, com rascunho, para quando nenhuma opção serve;
- **Depois**, que adia, e **Abrir no Herdr**.

Com mais de uma pergunta ao mesmo tempo, elas entram numa fila. No celular a
janela vira uma folha que sobe do rodapé. Nada é respondido sem você.

Limite: o Codex não informa ao Herdr que está aguardando resposta. A pergunta
dele aparece só no próprio terminal; responda pela caixa de mensagem ou pela
barra de teclas.

## Abrir um agente

O menu **Novo agente** abre Claude Code, Codex, Antigravity ou OpenCode numa
aba nova do espaço, com as permissões liberadas, pelo comando completo:

| Agente | Comando |
| --- | --- |
| Claude Code | `claude --permission-mode=auto --dangerously-skip-permissions` |
| Codex | `codex --yolo --no-daemon` |
| Antigravity | `agy --dangerously-skip-permissions` |
| OpenCode | `opencode --auto` |

Agente que a máquina não tem aparece desligado no menu.

## Encerrar um terminal

**Encerrar terminal**, na lateral de detalhes, pede confirmação e diz qual
terminal, agente e spec serão encerrados. O painel só encerra terminal que ele
mesmo abriu para este projeto. Nos outros terminais do espaço você manda
mensagem e teclas normalmente, mas o botão aparece desligado, com o motivo, e
o terminal fecha pelo Herdr.

## Entregar uma spec a um agente

Na tela de uma spec, o botão **Implementar com Claude Code** abre um agente
numa aba nova do espaço com a tarefa de implementar aquela spec até a
entrega. A seta ao lado do botão troca o agente (Claude Code, Codex,
Antigravity ou OpenCode); os que não estão instalados aparecem desligados.
Sem espaço escolhido, o botão leva à tela Herdr; sem o herdr-core, aparece
desligado.

O agente recebe uma tarefa inicial com o número e o título da spec. Ela vai
numa linha só; aqui aparece quebrada para facilitar a leitura:

```text
Você é o orquestrador do Specsfy neste projeto. Implemente a spec 0004
(Cadastro de clientes) até a entrega.
Leia .specsfy/Spec.md, execute a skill specsfy-setup e siga a skill
specsfy-06-implement; se o plano de tarefas ainda não existir, comece pela
skill specsfy-05-tasks.
Registre o trabalho pelo binário specsfy (agents resolve, tasks status,
time), como o contrato pede.
Esta sessão foi aberta pelo painel do Specsfy: as correções da pessoa chegam
aqui como mensagens. Ao receber uma, confira os comentários e as sugestões
abertas da spec antes de continuar.
```

Quando o agente escolhido é o mesmo do papel `orchestrator` em
`.specsfy/agents.json`, ele abre com o modelo e o esforço desse papel.

Enquanto o terminal existir, a spec, a lista de specs, o quadro, o backlog e
a Visão geral mostram a marca **Em implementação**, com o caminho para a aba.
Na tela da spec, o botão vira três controles: a marca, **Abrir no Herdr** e
**Parar**, que encerra o agente daquela spec. Uma spec só tem um agente
implementando por vez.

A execução fica registrada em `.specsfy/run/herdr-control.json`, com a spec, o
terminal, a aba, o agente, o início e o estado (`running` ou `ended`). Uma
execução termina por **Parar** (`stopped`) ou porque o terminal sumiu do
Herdr (`terminal-gone`); o painel confere os terminais a cada leitura.

### Correções do mockup chegam ao agente

Quando você marca um elemento do mockup como **Reprovado** ou **Revisar**
numa spec que tem agente implementando, o painel manda a esse agente, no
próprio terminal, uma mensagem que começa por
`Verifique as correções da spec 0004`, com a rota, o componente, o resumo e o
código da sugestão. O agente trata a correção sem você precisar repetir o
pedido. **Aprovado** não avisa. O aviso também sai quando a marcação vem do
terminal, por `specsfy feedback add`.

## Confirmar que funcionou

1. Rode `specsfy serve` e abra a tela **Herdr**: o espaço do projeto aparece
   com as abas.
2. Abra um agente pelo menu **Novo agente**: uma aba nova surge no Herdr
   Desktop e na tela, com o terminal ao vivo.
3. Numa spec, clique em **Implementar com Claude Code**: a marca **Em
   implementação** aparece na spec e no quadro, e
   `.specsfy/run/herdr-control.json` ganha uma entrada `running`.
4. Clique em **Parar**: a marca some e a entrada passa a `ended`.

Veja também o [painel web](panel.md).
