# Painel web com `specsfy serve`

O painel mostra o projeto no navegador: inbox, backlog, specs, milestones, linha do
tempo, versões, folha de ponto, agentes, os terminais do Herdr, mockup,
Storybook e servidores. Ele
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
| Projeto | Visão geral | números do projeto, horas, specs por estado, quem está trabalhando agora e servidores |
| Projeto | Inbox | capturas ainda não tratadas, com o botão **Capturar** |
| Projeto | Backlog | itens escolhidos para refinamento |
| Projeto | Specs | quadro ou lista das specs; dentro de cada uma, progresso, tarefas, os quatro atos, histórico, edição e o botão **Implementar** |
| Projeto | Database | tabelas, campos, relações, índices e views do projeto, com o que está aplicado, previsto ou divergente ([seção Database](#database)) |
| Projeto | Milestones | marcos e as specs de cada um |
| Projeto | Linha do tempo | o que foi feito, o que está em andamento e o que vem pela frente |
| Projeto | Versões | changelog e versões lançadas ou planejadas |
| Trabalho | Arquivos | documentos do projeto, com comentários |
| Trabalho | Folha de ponto | tempo por dia, semana, spec, tarefa, agente ou papel |
| Trabalho | Agentes | qual agente executa cada papel |
| Trabalho | Herdr | os terminais do projeto no Herdr Desktop, ao vivo, com mensagem, teclas e perguntas dos agentes ([guia da tela Herdr](herdr.md)) |
| Interface | Mockup | prévia do sistema com dados falsos e a lista de sugestões |
| Interface | Storybook | componentes, stories e aprovações |
| Operação | Servidores | painel, mockup, Storybook e aplicação, com portas e logs |

A tela atualiza sozinha quando um agente muda algo no projeto.

## O topo do painel

No topo de toda tela aparecem os ícones dos agentes que estão trabalhando ou
aguardando resposta no espaço do projeto no Herdr, no máximo seis e um
`+N` para os demais. A dica de cada ícone diz o agente, o status e a spec ou
a aba; o clique leva ao terminal na [tela Herdr](herdr.md). Um ícone com
marca indica um agente aguardando resposta. Os ícones só aparecem quando o
herdr-core está disponível e o projeto tem um espaço escolhido.

Quando o `specsfy` é atualizado e o painel passa a servir uma versão nova,
a aba que já estava aberta mostra **Há uma versão nova do painel**, com o
botão **Atualizar**. Ela não recarrega sozinha, então nada que você estava
escrevendo se perde.

## Visão geral

A Visão geral resume o projeto numa tela:

| Bloco | O que mostra |
| --- | --- |
| Indicadores | progresso das tarefas, horas de hoje, da semana e do projeto, specs concluídas e revisões `R` fechadas |
| Horas por dia | as horas dos últimos dias, separadas por agente, com o caminho para a folha de ponto |
| Quem trabalhou | as horas do projeto por agente e por papel |
| Em desenvolvimento agora | as specs com agente aberto pelo Herdr, com o tempo desde que ele abriu, e as tarefas com o relógio aberto |
| Servidores | painel, mockup, Storybook e aplicação, com **Ativar**, **Desativar** e abrir no navegador |
| Specs por estado | quantas specs há em cada estado, com o caminho para o quadro |
| Tarefas e portões | tarefas fechadas, em desenvolvimento, abertas e com erro, e quantas specs passaram nos portões de definição, plano e entrega |
| Marcações do mockup | as marcações por veredito (aprovadas, para revisar, reprovadas) e as filas do projeto |

Sem espaço escolhido no Herdr, o bloco **Em desenvolvimento agora** oferece
**Escolher o espaço**; com espaço, **Escolher uma spec** leva às specs para
entregar uma a um agente.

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

No modo Quadro, o botão **Apresentar** mostra só o kanban em tela cheia, com
o nome do projeto, a contagem por estado, os dados ao vivo e a marca **Em
implementação**. Use numa reunião ou numa tela de acompanhamento. Sair, Esc
ou Voltar encerram a apresentação, e o endereço `/specs?present=1` abre o
quadro já apresentando.

### As abas da spec

A spec tem as abas **Tarefas**, **Ato I · Definir**, **Ato II · Mockup**,
**Ato III · Planejar**, **Ato IV · Entregar**, **Histórico e tempo**,
**Editar** e **Banco de dados**. Cada aba de ato mostra no rótulo o portão
daquele ato (Definition, Mockup, Plan e Delivery Gate), com símbolo, cor e
palavra, e quantos comentários abertos ele tem.

- **Ato I** mostra problema e resultado em destaque, as histórias em
  cartões, os cenários BDD com o Gherkin realçado e os requisitos com os
  cenários que os cobrem.
- **Ato II** mostra as telas do mockup, os estados de interface e a aprovação
  visual (ou `Skipped` em specs sem interface).
- **Ato III** mostra plano e contratos, as tabelas de TDD e de
  rastreabilidade com o estado de cada comprovação e um resumo das tarefas
  com o botão **Ver as tarefas**.
- **Ato IV** mostra dependências, riscos com a mitigação, suposições, a
  Definition of Done como checklist e o Delivery Gate.

O painel corta o `spec.md` pelos títulos `## Ato I`, `## Ato II`, `## Ato III`
e `## Ato IV`. Uma spec sem esses títulos abre numa aba **Documento**, com o
texto inteiro. Cada ato tem **Comentar o documento**, o ícone de comentar em
cada seção e o comentário de um trecho selecionado. A aba fica no endereço
(`?tab=act-1`, `act-2`, `act-3`, `act-4`, `tasks`, `history` ou `edit`).

A aba **Banco de dados** mostra o diagrama pequeno das tabelas que a spec
toca e a lista do que ela cria ou muda, lida do bloco `#### Banco de dados`
da seção 9 ([formato do bloco](database.md)).

## Database

A tela Database lê o cache `.specsfy/database.json`, que junta três fontes:
as migrations do projeto (aplicado), o bloco `#### Banco de dados` de cada
spec (previsto) e o `.specsfy/DATABASE.md`. Uma tabela ou um campo aparece
como divergente quando a spec contradiz a migration, por exemplo com outro
tipo ou com a remoção de um campo que a migration ainda cria. O botão
**Atualizar** grava o cache de novo, como `specsfy database sync` (tool
`database_sync`). O binário não abre conexão com o banco: ele lê os arquivos.

### Editar o Markdown

A aba **Editar** existe na spec (também na spec aberta ao lado da lista), no
item do backlog e na captura do inbox. Ela abre o Markdown do arquivo num
editor com destaque e prévia, lado a lado ou alternada:

- **Salvar** (`Ctrl+S` ou `Cmd+S`) grava o arquivo e atualiza as outras
  abas e listas; **Descartar** volta ao texto salvo.
- Um sinal mostra que há alterações não salvas. O texto fica como rascunho
  no navegador até você salvar, e o painel avisa antes de sair da aba ou da
  tela com mudanças.
- Se o arquivo mudou no disco enquanto você editava, por exemplo porque um
  agente gravou nele, o painel mostra o conflito e oferece **Recarregar** ou
  **Sobrescrever**, este com confirmação.
- No celular, o editor ocupa a tela.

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
| Painel ao lado ou Painel no topo | com **Painel ao lado**, todas as ferramentas e a lista de marcações da tela ficam numa lateral à direita e a barra do topo some, deixando a altura para o mockup; **Painel no topo** volta à barra |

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

Quando a spec da marcação tem um agente implementando, aberto pelo botão
**Implementar** da spec, Reprovado e Revisar também avisam esse agente no
terminal dele, com a mensagem `Verifique as correções da spec NNNN`. Veja
a seção "Correções do mockup chegam ao agente" no [guia da tela Herdr](herdr.md).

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

Veja também a [tela Herdr](herdr.md) e a [jornada mockup-first](v2-journey.md).

## Justificativa de tamanho

Esta página percorre o painel tela por tela, na ordem do menu: topo, Visão
geral, Inbox, Backlog e Specs com as abas da spec e a edição, mockup com a
barra flutuante, comparação e servidores. Separar as telas obrigaria a pessoa
a trocar de página a cada item do menu. A tela Herdr, que tem uso próprio,
fica na página [Agentes no painel com o Herdr](herdr.md).
