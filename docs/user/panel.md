# Painel web com `specsfy serve`

O painel mostra o projeto no navegador: inbox, backlog, specs, milestones, linha do
tempo, versões, folha de ponto, agentes, mockup, Storybook e servidores. Ele
vem dentro do binário `specsfy`; não há nada extra para instalar.

## Abrir o painel

Na raiz do projeto:

```bash
specsfy serve
```

O command imprime o endereço, que por padrão começa na porta 4310. Quando o
projeto tem `mockup/routes.json`, o mockup sobe junto (porta 4311); quando
tem `.storybook/`, o Storybook também (porta 4312). Porta ocupada leva à
próxima livre. Ctrl+C encerra o painel e o que ele abriu.

Outras formas úteis:

```bash
specsfy serve --open
specsfy serve --only panel --port 4400
specsfy serve status
specsfy serve stop
```

O painel não tem senha. Use-o na sua máquina, na rede local ou numa rede
privada como a tailnet.

## As telas

| Grupo | Tela | Para que serve |
| --- | --- | --- |
| Projeto | Visão geral | fase do projeto, progresso e próximo passo |
| Projeto | Inbox | capturas ainda não tratadas, com o botão **Capturar** |
| Projeto | Backlog | itens escolhidos para refinamento |
| Projeto | Specs | quadro ou lista das specs; dentro de cada uma, progresso, tarefas, status e comentários |
| Projeto | Milestones | marcos e as specs de cada um |
| Projeto | Linha do tempo | o que foi feito, o que está em andamento e o que vem pela frente |
| Projeto | Versões | changelog e versões lançadas ou planejadas |
| Trabalho | Arquivos | documentos do projeto, com comentários |
| Trabalho | Folha de ponto | tempo por dia, semana, spec, tarefa, agente ou papel |
| Trabalho | Agentes | qual agente executa cada papel |
| Interface | Mockup | prévia do sistema com dados falsos e a lista de sugestões |
| Interface | Storybook | componentes, stories e aprovações |
| Operação | Servidores | painel, mockup, Storybook e aplicação, com portas e logs |

A tela atualiza sozinha quando um agente muda algo no projeto.

## Inbox, Backlog e Specs

As três telas do começo do trabalho seguem a mesma ordem do método: o que
chegou (Inbox), o que foi escolhido para refinar (Backlog) e o que virou
spec (Specs).

- **Inbox** tem item próprio no menu. À esquerda fica a lista das capturas,
  uma por linha, com o estado e há quanto tempo chegou; à direita, a captura
  escolhida por inteiro. O botão **Capturar** pede um título e o texto do
  pedido e grava `specs/inbox/<data>-<slug>.md` sem perguntas. Quem trata a
  captura depois é a skill [`specsfy-02-backlog`](skills/specsfy-02-backlog.md).
- **Backlog** usa as mesmas duas colunas: os itens à esquerda e o item
  escolhido por inteiro à direita. As capturas não aparecem aqui; elas ficam
  no Inbox.
- **Specs** abre no modo **Quadro**, com uma coluna por estado. O botão
  **Lista** troca para a tela inteira em duas colunas: as specs à esquerda,
  com os filtros de estado, milestone e status de tarefa no topo, e a spec
  escolhida por inteiro ao lado, com as abas, as tarefas e o histórico. O
  modo fica no endereço (`/specs?view=list`), então um link reproduz a
  mesma vista.

Dentro de uma spec, a barra **Progresso** fica acima das abas: mostra
quantas tarefas foram fechadas do total e o percentual, que fica verde em
100%.

## Revisar o mockup no painel

A tela **Mockup** tem duas abas e o botão **Abrir em outra aba**:

- **Prévia** mostra o mockup dentro de uma prancha de desenho, no estilo
  blueprint: o aparelho escolhido aparece centralizado e reduzido para
  caber, com a largura e a altura cotadas em pixels e um carimbo embaixo
  com a tela, a página, a spec, os dados e a resolução.
- **Sugestões** lista tudo o que foi marcado na barra flutuante, com filtro
  por estado e um selo com o veredito de cada item (Aprovado, Reprovado ou
  Revisar). O número ao lado do nome da aba conta as sugestões abertas.

**Abrir em outra aba** leva à mesma prévia em tela cheia, fora do painel,
no endereço `/mockup/preview`. As escolhas da prévia ficam no endereço
(`route`, `viewport`, `rotate`, `variant`, `theme` e `spec`), então o
link abre a mesma tela no mesmo tamanho.

As ferramentas da prévia são:

| Ferramenta | O que faz |
| --- | --- |
| Tela | escolhe a rota do mockup; as setas passam para a tela anterior e a próxima |
| Spec que recebe as marcações | por padrão, a spec dona da rota (**Da tela**); escolha outra spec para gravar nela as marcações desta visita |
| Resolução | Tela cheia, Full HD, Notebook, Tablet, Dobrável aberto, Dobrável fechado ou Celular |
| Girar o aparelho | deita o aparelho escolhido, trocando largura e altura (não vale para Tela cheia) |
| Dados | a variação dos dados falsos, como Padrão, Vazio, Muitos itens, Erro ou Carregando |
| Tema | claro ou escuro |
| Recarregar | carrega o mockup de novo |
| Ferramentas no topo ou ao lado | põe as ferramentas na barra do topo ou num painel à direita, com a lista de marcações da tela |

A barra do topo recolhe pela seta para cima, no fim dela, e volta por **Mostrar a barra**,
deixando a área inteira para o mockup. A posição das ferramentas e a barra
recolhida ficam lembradas entre as visitas.

### A barra flutuante do mockup

Marcar e aprovar acontecem na própria página do mockup, numa pílula que
flutua sobre ela. A pílula tem:

| Botão | O que faz |
| --- | --- |
| **Selecionar** | liga a seleção: passe o mouse e clique num elemento da página |
| **Lista** (Marcações) | abre os itens marcados nesta página, agrupados em Aprovados, Reprovados e Para revisar |
| **Aprovar** (Aprovar a tela) | abre a aprovação da tela, com o seu nome e uma observação opcional |
| Recolher | esconde os botões e deixa só a marca do Specsfy; o mesmo botão abre de novo |

Com a seleção ligada, a página escurece com um fumê e só o elemento
escolhido fica em destaque. Acima da pílula abre a janela **O que você
achou deste elemento?**, com:

1. o veredito: **Aprovado**, **Reprovado** ou **Revisar** (o padrão);
2. o tipo da mudança em chips com ícone: cor, layout, componente, estilo,
   tipografia, espaçamento, texto ou outro. Os chips somem quando o
   veredito é Aprovado, porque não há mudança a pedir;
3. o comentário. Em Revisar ele diz o que deve mudar e em Reprovado, por
   que foi reprovado; nos dois casos é obrigatório. Em Aprovado é opcional.

**Enviar** grava a marcação e mostra o código dela e a tarefa de revisão
criada. Cada elemento aprovado ou ainda aberto ganha na página um contorno e
um selo com o sinal do veredito: `✓` aprovado, `✕` reprovado e `?`
revisar. Quando a sugestão é aplicada ou descartada, o selo sai.

O que cada veredito faz no projeto:

| Veredito | Estado da sugestão | Tarefa `R` na spec |
| --- | --- | --- |
| Aprovado | já nasce `applied`, com a resolução "Approved in the mockup preview" | não cria |
| Reprovado | `open` | cria, para refazer o elemento |
| Revisar | `open` | cria, para ajustar o elemento |

O aprovado serve como registro de que aquele elemento está certo; ele não
segura a aprovação do mockup. Reprovado e Revisar seguram até serem
tratados pela skill [`specsfy-mockup-review`](skills/specsfy-mockup-review.md).

A pessoa ou um agente também pode marcar pelo terminal:

```bash
specsfy feedback add --route /customers --verdict rejected --kind spacing \
  --text "Os cartões estão colados na borda no celular." --viewport phone
specsfy feedback add --route /customers --verdict approved --text "Cabeçalho certo."
```

Sem `--verdict`, vale `review`. Para conferir, rode
`specsfy feedback list --route /customers`: o aprovado aparece como
`applied` e os outros como `open`.

A prévia passa para a página do mockup três parâmetros de endereço:
`__variant` (a variação dos dados), `__theme` (`light` ou `dark`) e
`__spec` (a spec que recebe as marcações; vazio significa a spec da
rota). Você só precisa deles para abrir uma página do mockup direto, sem a
prévia, como em `http://localhost:4311/customers?__variant=empty&__theme=dark`.

### Atualizar a barra num projeto existente

A barra é gerada pelo `specsfy mockup init` em `.specsfy/run/mockup/` e
reescrita a cada execução. Num projeto que já tinha mockup, atualize o
binário `specsfy` e rode, na raiz do projeto:

```bash
specsfy mockup init --dry-run
specsfy mockup init
```

O command não apaga `mockup/routes.json`, as páginas nem os dados falsos:
ele só cria o que falta e reescreve o kit. Suba o painel de novo com
`specsfy serve` e a página do mockup já mostra a barra nova. Sugestões
gravadas antes dos vereditos continuam valendo e são lidas como Revisar.

## Comparar o mockup com a aplicação

Na fase `backend`, o botão **Comparar com a aplicação** da tela Mockup
abre os dois frames lado a lado, com a rolagem sincronizada, e a lista
**Comparação por dado**: cada rota aparece como igual, diferente, pulada ou
com erro, e as rotas diferentes mostram as chaves que divergem (o que falta,
o que sobra e o tipo esperado contra o que veio). **Comparar agora** roda a
mesma conferência de `specsfy compare` e guarda o resultado em
`.specsfy/compare.json`. Clicar numa rota da lista abre essa rota nos dois
frames.

## Servidores pelo terminal

```bash
specsfy servers list
specsfy servers start storybook
specsfy servers logs storybook --lines 100
specsfy servers stop
```

O Specsfy só encerra o que ele mesmo abriu. Um programa que já ocupava a
porta continua intocado.

Veja também a [jornada mockup-first](v2-journey.md).
