# Design system do produto

> Exemplo não normativo, preenchido para a Clínica Bem Viver, o projeto de
> exemplo do Specsfy v2. Um projeto real recebe o template pelo setup e
> preenche o próprio `Tema do projeto`.

<!-- markdownlint-disable MD013 -->

Este documento é a fonte normativa das escolhas macro de interface do projeto.
Ele orienta a composição de todas as telas antes do registro de componentes em
`INTERFACE.md`. Uma tela nova deve consultar este arquivo, as regras do domínio,
as permissões e as telas relacionadas.

O conhecimento de design vem integrado ao Specsfy 2.0: o motor `specsfy theme`
e as skills `specsfy-design-*` cobrem tema OKLCH, contraste WCAG 2.2 e APCA,
tipografia, componentes (shadcn/ui, ReUI, Kokonut UI e registries gratuitos de
React + Tailwind 4), telas de sistema, conteúdo, movimento, responsivo,
acessibilidade e revisão visual. Este arquivo cita essas skills e os contratos
em `.agents/skills/specsfy-design-system/data/` em vez de repeti-los. Aqui ficam
só o `Tema do projeto`, os componentes e exemplos adotados e as regras do
produto. Este arquivo é só texto: não instala tokens, CSS nem biblioteca de
componentes.

## Sumário

1. [Classificação](#classificação)
2. [Skills e motor visual do Specsfy](#skills-e-motor-visual-do-specsfy)
3. [Política de direção](#política-de-direção)
4. [Tema do projeto](#tema-do-projeto)
5. [Componentes e exemplos adotados](#componentes-e-exemplos-adotados)
6. [Linguagem visual SaaS](#linguagem-visual-saas)
7. [Dashboard canônico](#dashboard-canônico)
8. [Primitives e blocos comuns](#primitives-e-blocos-comuns)
9. [Boas práticas de interface](#boas-práticas-de-interface)
10. [Shell global](#shell-global)
11. [CRUD canônico](#crud-canônico)
12. [Estados e mensagens](#estados-e-mensagens)
13. [Regras de negócio expostas na interface](#regras-de-negócio-expostas-na-interface)
14. [Cenários canônicos](#cenários-canônicos)
15. [Tokens e componentes](#tokens-e-componentes)
16. [Revisão visual obrigatória](#revisão-visual-obrigatória)
17. [Exceções da entrega](#exceções-da-entrega)
18. [Histórico](#histórico)

## Classificação

| Campo | Valor |
| --- | --- |
| Escopo | Produto inteiro |
| Status | Ativo |
| Versão | 2.0.0 |
| Base do Specsfy | 2.0.0 |
| Motor visual | Specsfy 2.0 (`specsfy theme` + `specsfy-design-*`) |
| Atualizado em | 2026-12-09 |
| Responsável | Administração da clínica |

## Skills e motor visual do Specsfy

Para cada assunto, o agente carrega a skill nativa da família `specsfy-design-*`
instalada em `.agents/skills/` e usa o motor `specsfy theme` (command e tool MCP
lado a lado). Sem o binário, consulta diretamente os arquivos em
`.agents/skills/specsfy-design-system/data/`.

| Assunto | Skill do Specsfy | Command | Tool MCP |
| --- | --- | --- | --- |
| orquestração e ViewSpec da tela | `specsfy-design`, `specsfy-design-viewspec` | `specsfy status --json` | `project_status` |
| cores por papel, tokens, tipografia, raios, claro e escuro | `specsfy-design-system` | `specsfy theme propose`, `specsfy theme options`, `specsfy theme set`, `specsfy theme check`, `specsfy theme write` | `theme_propose`, `theme_options`, `theme_set`, `theme_check`, `theme_write` |
| componentes, estados e acessibilidade (shadcn/ui, ReUI, Kokonut UI) | `specsfy-design-components` | `specsfy theme show` | `theme_show` |
| padrões de tela de aplicação | `specsfy-design-screens` | `specsfy theme show` | `theme_show` |
| páginas de conteúdo e documentação | `specsfy-design-content` | `specsfy theme show` | `theme_show` |
| movimento | `specsfy-design-motion` | `specsfy theme set --motion <preset>` | `theme_set` |
| responsivo | `specsfy-design-responsive` | `node .agents/skills/specsfy-design-review/scripts/capture.mjs` | sem tool |
| acessibilidade | `specsfy-design-accessibility` | `specsfy theme check` | `theme_check` |
| revisão visual da tela pronta | `specsfy-design-review` | `node .agents/skills/specsfy-design-review/scripts/capture.mjs` | sem tool |

- As skills `specsfy-design-*` e o motor `specsfy theme` vêm integrados ao
  Specsfy 2.0 (`specsfy install` / `specsfy update`), sem instalar pacote
  externo.
- `Base do Specsfy` diz qual versão do template este arquivo segue. Quando o
  template gerenciado em `.specsfy/templates/DESIGNSYSTEM.MD` trouxer uma base
  mais nova, a skill `specsfy-setup` reconcilia: acrescenta as seções que
  faltam e preserva o `Tema do projeto`, os `Componentes e exemplos adotados`,
  as `Exceções da entrega` e o `Histórico`.
- O tema concreto (`.specsfy/theme.json`, CSS gravado por `specsfy theme write`
  e componentes instalados) mora no código e no `INTERFACE.md`. Este arquivo
  registra o tema escolhido; o código o materializa.
- O ViewSpec de cada tela (`viewspec/<id>-<slug>/VIEWSPEC.md`) detalha a tela
  com as skills `specsfy-design-*` e não pode contrariar este documento sem uma
  linha em `Exceções da entrega`.

## Política de direção

- Quando a pessoa não informa direção visual, os defaults deste documento ficam
  ativos para a entrega.
- Uma direção explícita pode substituir um default. Registre a alteração em
  `Exceções da entrega`, informe o alcance e não transforme uma exceção local em
  regra do produto sem confirmação.
- Regras de negócio, permissões, estados e linguagem do produto orientam a
  interface junto dos tokens. A aparência nunca deve esconder a ação principal,
  o estado do dado ou o caminho de recuperação.
- `INTERFACE.md` registra componentes, blocos, telas e composição local. Ele não
  duplica as escolhas macro deste arquivo.
- Só o `Tema do projeto` muda entre projetos. Um pedido para mudar um padrão de
  componente ou de tela vira exceção com alcance, não edição da base.

## Tema do projeto

A skill `specsfy-setup` preenche este bloco no setup, a partir de perguntas
curtas em linguagem cotidiana. Cada linha guarda o valor e de onde ele veio
(resposta da pessoa, marca existente, código ou default do Specsfy). Nenhuma
linha fica com `A preencher` depois do setup; o que a pessoa não souber
responder recebe o default do `specsfy theme propose` e a origem `default`.

| Campo | Valor | Origem |
| --- | --- | --- |
| Marca | Clínica Bem Viver | resposta da pessoa |
| Tipo de produto | saúde e bem-estar | resposta da pessoa |
| Clima | acolhedor, limpo e confiável | resposta da pessoa |
| Cor base | `oklch(0.52 0.11 185)` verde-água | marca existente em `resources/css/app.css` |
| Harmonia | `analogous` | default do `specsfy theme propose` para saúde e bem-estar |
| Primária no claro | `primary` `oklch(0.52 0.11 185)` sobre `primary-foreground` `oklch(0.985 0.01 180)` | derivada pela roda de cores |
| Primária no escuro | `primary` `oklch(0.7 0.12 185)` sobre `primary-foreground` `oklch(0.18 0.03 200)` | derivada pela roda de cores |
| Neutros | matiz de 180 a 230 com croma de 0.004 a 0.02; `background` `oklch(0.985 0.004 180)`, `foreground` `oklch(0.21 0.02 230)` | derivados da cor base |
| Estados | `success` `oklch(0.6 0.13 150)`, `warning` `oklch(0.75 0.14 75)`, `destructive` `oklch(0.58 0.2 27)`; `info` a criar com par medido | código e default do `specsfy theme` |
| Fonte de títulos | Inter | código; par “neutro, uma família só” |
| Fonte de texto | Inter | código; par “neutro, uma família só” |
| Fonte mono | mono do sistema | default do `specsfy theme` |
| Raio base | `0.625rem` | resposta da pessoa: cantos médios |
| Densidade | média: a recepção usa o dia inteiro no computador e o profissional consulta no celular | resposta da pessoa |
| Modo | claro e escuro, com troca pela pessoa | resposta da pessoa |
| Arquivo de tokens | `resources/css/app.css` | código |

Como cada campo é preenchido:

| Campo | Pergunta à pessoa | Valores aceitos |
| --- | --- | --- |
| Marca | Qual é o nome que aparece no sistema? | nome curto |
| Tipo de produto | Para que tipo de negócio é o sistema? | descrição livre ou segmento do produto (usado para propor semente e harmonia no `specsfy theme propose`) |
| Clima | Como você quer que o sistema pareça para quem usa? | duas ou três palavras (confiável, acolhedor, técnico) |
| Cor base | A marca já tem uma cor? Se tiver, qual é o código ou um exemplo? | hex ou `oklch()`; sem marca, a cor base do tipo de produto |
| Harmonia | Escolhida pelo agente pela roda de cores | `monochromatic`, `analogous`, `complementary`, `split-complementary`, `triadic`, `tetradic` |
| Primária no claro e no escuro | Derivadas pela roda de cores | `oklch()` com contraste medido nos dois modos |
| Neutros | Derivados da cor base | croma entre 0.004 e 0.02, com o matiz da base |
| Estados | Derivados | sucesso, aviso, erro e informação, com par de texto |
| Fonte de títulos e de texto | O texto deve parecer mais sério, mais amigável ou mais técnico? | um dos 12 pares curados em `.agents/skills/specsfy-design-system/data/fonts.json` |
| Fonte mono | Derivada | JetBrains Mono ou a mono do sistema |
| Raio base | Os cantos devem ser mais retos, médios ou arredondados? | `0.25rem`, `0.625rem` (padrão) ou `1rem` |
| Densidade | O sistema é usado de vez em quando, toda semana ou o dia inteiro? | arejada, média ou compacta |
| Modo | Prefere o sistema claro, escuro, os dois ou seguir o aparelho da pessoa? | `claro`, `escuro`, `claro e escuro`, `segue o sistema` |
| Arquivo de tokens | Lido do projeto | caminho do CSS do tema ou `A criar na primeira tarefa de interface` |

Com o binário do Specsfy, derive as cores com `specsfy theme propose --save`
(tool `theme_propose`), ajuste com `specsfy theme set` (tool `theme_set`) e
confira o contraste com `specsfy theme check` (tool `theme_check`). A skill
`specsfy-design-system` explica os papéis de cor, os contratos em
`.agents/skills/specsfy-design-system/data/` e os 12 pares tipográficos.

## Componentes e exemplos adotados

Cada linha registra um padrão ou componente de interface que o produto usa, com
a referência de partida (shadcn/ui, ReUI, Kokonut UI ou componente próprio) e o
motivo. As skills `specsfy-03-specify` e `specsfy-05-tasks` acrescentam linhas
quando uma tela pede um item novo; a spec cita o mesmo id. Estados,
acessibilidade e composição ficam nas skills `specsfy-design-components` e
`specsfy-design-screens`, sem copiar documentação para este arquivo.

| Item do catálogo | Referência adotada | Onde o produto usa | Motivo |
| --- | --- | --- | --- |
| `app-shell` | shadcn/ui `sidebar` + layout próprio | todas as telas internas | menu lateral com Agenda, Pacientes e Resumo |
| `page-header` | componente próprio sobre shadcn/ui | cabeçalho de todas as telas | `PageHeader` único do CRUD |
| `filter-bar` | shadcn/ui `input` + `select` | Pacientes | busca por nome sem acento e filtro por situação |
| `data-table` | ReUI / shadcn/ui `table` | Pacientes | `DataGrid` em largura total com coluna `ID` |
| `description-list` | componente próprio sobre shadcn/ui | Ficha do paciente | `DetailLists` de contato e alergias |
| `activity-feed` | componente próprio sobre shadcn/ui | Ficha do paciente | histórico de consultas |
| `form-layout` | shadcn/ui `field` + grid responsivo | Cadastro de paciente | seções Dados de contato e Observações |
| `confirm-dialog` | primitive `alert-dialog` do shadcn/ui | Cancelar consulta | confirmação com motivo obrigatório |
| `empty-state` | ReUI / componente próprio | Pacientes e Agenda do dia vazias | botão para cadastrar ou marcar |
| `stat-card` | shadcn/ui `card` / ReUI | Resumo da semana | `KPI` de consultas, faltas e ocupação |
| `chart-card` | shadcn/ui `chart` + `card` | Resumo da semana | consultas por dia |
| `card` | shadcn/ui `card` | Minha agenda no celular | um cartão por horário, com atendida e falta ao alcance do polegar |

Na clínica, a stack é React com Inertia e Tailwind 4, com primitives shadcn/ui e
composições ReUI. Adapte a coluna `Referência adotada` conforme os registries e
componentes escolhidos no projeto e apague as linhas que o produto não usa.

## Linguagem visual SaaS

A interface deve ser informativa, reconhecível e operacional. A personalidade
vem da combinação de tipografia, contraste, ritmo, linguagem, hierarquia dos
dados e tratamento dos estados. Não dependa de decoração para criar identidade.

- Mostre primeiro a pergunta que a tela responde, depois os dados e as ações.
- Use densidade suficiente para trabalho recorrente, com respiro entre grupos e
  leitura clara em telas pequenas.
- Prefira nomes do domínio a rótulos genéricos como “Item”, “Dados” ou “Ação”.
- Exiba unidade, período, origem, atualização e consequência quando o dado
  precisar desse contexto.
- Preserve a posição, filtros e valores preenchidos depois de erro ou retorno.
- Diferencie ação primária, ação secundária e ação destrutiva por posição,
  hierarquia e cor semântica.

## Dashboard canônico

Um dashboard responde a uma pergunta operacional do produto. Ele não é uma
coleção de cartões sem contexto.

- Comece com `PageHeader`, período ou escopo visível e filtros próximos da
  região que eles alteram.
- Use uma faixa curta de indicadores `KPI` para mostrar valor, unidade,
  período, comparação, fonte e ação possível.
- Depois dos indicadores, mostre a tendência ou distribuição principal e uma
  `DataGrid` ou lista para investigação detalhada.
- Cada visualização informa loading, vazio, erro e atualização. Gráficos têm
  alternativa textual ou tabular e não dependem apenas de cor.
- Preserve filtros, período e posição ao atualizar ou retornar de um detalhe.
- Em telas pequenas, empilhe as informações na ordem da tarefa e evite
  overflow horizontal sem necessidade. A responsividade preserva leitura,
  controles e ações nos breakpoints suportados.

```text
┌ PageHeader: Resumo da semana · 01 a 07/12 · [Exportar] ───────┐
│ [KPI Consultas 128 +12%] [KPI Faltas 6 −2] [KPI Ocupação 81%] │
│ ┌ chart-card: ocupação por dia ─────────────────────────────┐ │
│ └───────────────────────────────────────────────────────────┘ │
│ DataGrid: consultas da semana (filtro, ordenação, paginação)  │
└───────────────────────────────────────────────────────────────┘
```

## Primitives e blocos comuns

Use a base disponível no projeto antes de criar uma composição nova. Primitives
do `shadcn/ui` atendem controles e superfícies fundamentais, como `Button`,
`Input`, `Label`, `Select`, `Dialog`, `Drawer`, `Tabs`, `Table`, `Card`,
`Badge`, `Alert`, `Skeleton`, `Tooltip`, `Pagination` e `Breadcrumbs`.

Blocos gratuitos do ReUI podem acelerar `PageHeader`, navegação, filtros,
`DataGrid`, cartões de indicadores, painéis e estados de feedback. Adapte o
bloco aos tokens, dados, permissões e linguagem do produto. Não adicione uma
dependência somente pela aparência de um exemplo.

Ao reutilizar um primitive ou bloco, registre em `INTERFACE.md` sua origem,
arquivo, API, estados, comportamento de teclado e telas consumidoras. Uma
composição de catálogo serve como base; ela não substitui as regras deste
documento nem a arquitetura da aplicação.

## Boas práticas de interface

- Dê a cada tela um título orientado à tarefa, uma ação principal e um caminho
  claro de retorno.
- Use hierarquia visual consistente, alinhamento previsível, contraste
  suficiente, áreas de toque confortáveis e texto legível em zoom.
- Garanta navegação por teclado, foco visível, ordem de foco coerente,
  mensagens associadas aos campos e nomes acessíveis para controles.
- Não use cor, ícone ou posição como único meio de comunicar estado; combine
  texto, semântica e indicação visual.
- Mantenha feedback próximo da ação, evite bloquear o fluxo sem necessidade e
  respeite `prefers-reduced-motion`.
- Teste conteúdo curto e longo, telas pequenas e grandes, loading, vazio, erro,
  sucesso, disabled e ausência de permissão.

## Shell global

Todas as páginas autenticadas seguem o shell do produto, salvo exceção
registrada abaixo.

- O shell possui navegação persistente, área de trabalho, retorno de foco e
  caminho de navegação coerente.
- Cada tela começa com `PageHeader`, contendo contexto, título orientado à
  tarefa, descrição útil e ação primária quando houver.
- Ações secundárias ficam próximas do título ou da região que afetam. A ação
  destrutiva exige distinção visual e confirmação com consequência explícita.
- A página deve declarar loading, vazio, erro, sucesso, ausência de permissão,
  conteúdo parcial e alterações não salvas quando esses estados fizerem parte
  do fluxo.

### Breadcrumb obrigatório

- Toda tela da aplicação exibe um `Breadcrumb` dentro do shell global. A trilha
  usa nomes reais do produto e termina no título da tela atual.
- A hierarquia sempre inclui a equipe ativa antes do módulo e da tela, com o
  nome da equipe visível e um link para o contexto inicial dela. Nenhuma tela
  autenticada pode ocultar a equipe por reduzir a trilha.
- Em Laravel, procure primeiro o `Breadcrumb` ou `Breadcrumbs` existente, o
  layout que já o renderiza e o tipo de seus itens. Reaproveite essa estrutura,
  suas rotas e seus tokens; não crie uma segunda implementação paralela.
- Preserve a equipe e a tela atual em viewport estreito. Se os itens do meio
  precisarem ser recolhidos, use elipse acessível, sem remover os dois extremos
  nem o nome da equipe.
- O item atual usa estado sem link, `aria-current="page"` e nome acessível. Os
  itens anteriores são links reais, respeitam permissão e não dependem apenas
  de ícones ou cor.

## CRUD canônico

| Superfície | Composição obrigatória | Regras de uso |
| --- | --- | --- |
| Lista | `PageHeader` + resumo útil + `DataGrid` | Usar para comparação densa, busca, filtros, ordenação e paginação. Seleção e ações por registro seguem as operações declaradas. |
| Detalhe | `PageHeader` + `DetailLists` | Organizar atributos por assunto, destacar status e próxima ação. Adicionar atividade, relações ou histórico quando o domínio exigir. |
| Criar | `PageHeader` + seções de formulário em duas colunas responsivas | Cada seção tem coluna de contexto, painel de campos, labels visíveis, ajuda junto do campo e submit com estado de envio. |
| Editar | `PageHeader` + seções de formulário em duas colunas responsivas | Reaproveitar a estrutura de criar, exibir valores atuais, preservar alterações após falha e informar o resultado da gravação. |

### Reuso e ações por operação do CRUD

- Todas as telas de um CRUD usam o mesmo componente `PageHeader` reutilizável.
  Lista, detalhe, criação e edição variam título, descrição, breadcrumbs e
  ações por props ou configuração, sem duplicar markup.
- Componentes recorrentes de tabela, linha, ações, formulário, estados e
  feedback são criados uma vez, registrados em `INTERFACE.md` e reaproveitados
  por todas as telas compatíveis.
- O `DataGrid` da listagem ocupa toda a largura disponível. A coluna `ID` fica
  visível sempre, inclusive com outras colunas de negócio.
- Siga `Operações:` no Contrato CRUD. Se incluir `consultar`, a linha inteira
  é um link para o detalhe por mouse e teclado. Exiba ação de edição se incluir
  `editar` e ação de exclusão se incluir `apagar`, ambas independentes do
  link da linha. Em `listar, criar`, mantenha linhas informativas e a ação
  de criação no cabeçalho.
- Apagar respeita permissão, mostra o registro alvo e confirma a consequência
  antes da execução.

### Navegação da lista

- Quando `Operações:` inclui `consultar`, a linha inteira é uma ação de
  navegação para o detalhe. O clique em qualquer célula e a ativação por
  teclado têm o mesmo resultado.
- Use um link acessível sobre a área da linha, como `data-row-link`, sem colocar
  um link dentro de outro ou transformar o `tr` em um elemento inválido.
- Checkboxes, menus, botões e outros controles da própria linha ficam dentro de
  `TableRowAction` ou equivalente, acima do link da linha, e não navegam para o
  detalhe ao serem usados.
- A linha só é clicável quando existe um destino claro. O estado hover, foco e
  seleção devem permanecer perceptíveis sem depender apenas de cor.

### Estrutura dos formulários

Criar e editar usam seções separadas para reduzir a carga de leitura e tornar a
revisão do registro previsível.

- Cada seção usa uma coluna de contexto à esquerda, com título e descrição, e
  um painel de formulário à direita.
- O painel organiza campos relacionados em duas colunas nos breakpoints largos,
  usando `grid-cols-2` ou a composição equivalente, e em uma coluna no mobile.
- Campos longos, ajuda extensa, upload, tabelas internas e mensagens de erro
  ocupam a largura total quando a tarefa exigir.
- Campos dependentes permanecem próximos e seguem a ordem natural de leitura;
  a grade nunca deve separar label, ajuda e erro do campo.
- O rodapé da seção ou do formulário mantém cancelar, salvar, loading, sucesso e
  erro próximos da ação. Em edição, alterações não salvas ficam protegidas.

### Formulários

- Labels são visíveis e não dependem de placeholder.
- Campos obrigatórios, formato aceito e origem do valor ficam claros antes do
  envio.
- A validação aponta o campo com borda, fundo ou ícone semântico vermelho e
  mostra a mensagem de erro abaixo do campo. O texto também deve ser anunciado
  por tecnologia assistiva.
- Quando houver vários erros, um resumo no início oferece links para cada campo.
- O foco vai para o primeiro erro após o envio. O valor digitado permanece salvo
  sempre que o servidor permitir nova tentativa.
- O botão de envio informa carregamento, sucesso ou falha sem duplicar pedidos.

## Estados e mensagens

| Estado | Conteúdo mínimo |
| --- | --- |
| Loading | Estrutura próxima do conteúdo final e indicação do que está sendo carregado. |
| Vazio | Motivo, orientação e ação para começar, quando existir. |
| Erro | O que falhou, ação de recuperação e suporte para contato quando necessário. |
| Sem permissão | Explicação curta sem expor dados protegidos e caminho para solicitar acesso. |
| Sucesso | Resultado concreto, próximo passo e retorno ao contexto anterior. |
| Parcial | Dados disponíveis, parte ausente e forma de atualizar. |
| Não salvo | Alterações pendentes, saída protegida e opção clara de continuar ou descartar. |
| Desabilitado | Controle visível com o motivo ao lado ou na dica; nunca some sem explicação. |
| Foco | Anel `ring` visível em todo controle alcançado pelo teclado. |

## Regras de negócio expostas na interface

- Ações visíveis respeitam papel, permissão e estado do registro.
- Transições de status exibem estado atual, próximo estado possível e efeito da
  operação.
- Exclusão, cancelamento e ações irreversíveis mostram consequência, alvo e
  confirmação antes de executar.
- Duplicidade, conflito de versão e falha de validação retornam à tela com os
  dados preservados.
- Histórico, autoria e data aparecem quando a atividade altera a leitura do
  registro.

## Cenários canônicos

### Lista com registros

```gherkin
Dado que a pessoa tem permissão para consultar registros
Quando abre a rota de lista
Então vê um PageHeader com contexto e ação principal
E vê um Breadcrumb com o nome da equipe e o título da tela
E vê os registros em um DataGrid com busca, filtros e ordenação adequados
E consegue identificar status, atualização e ação disponível por linha
```

### Lista vazia

```gherkin
Dado que não há registros para o escopo atual
Quando a pessoa abre a lista
Então vê uma mensagem que explica o motivo do vazio
E vê a ação para criar o primeiro registro quando a operação criar está no escopo e a pessoa tem permissão
```

### Visualização de detalhe

```gherkin
Dado que a pessoa tem acesso a um registro
Quando abre seu detalhe
Então vê o PageHeader com identificação, status e ações possíveis
E vê os atributos organizados em DetailLists
E encontra relações ou atividade quando o domínio exigir
```

### Criação válida

```gherkin
Dado que a pessoa tem permissão para criar
Quando preenche as seções do formulário em duas colunas e envia
Então vê o resultado da gravação
E é levada ao detalhe ou à lista conforme o fluxo definido
```

### Criação ou edição com erro de campo

```gherkin
Dado que a pessoa enviou um campo inválido
Quando o servidor retorna a falha
Então o campo fica com estado visual vermelho
E a mensagem aparece abaixo do campo
E o foco chega ao primeiro erro
E os demais valores permanecem preenchidos
```

### Sem permissão

```gherkin
Dado que a pessoa não possui a permissão necessária
Quando tenta abrir ou executar a ação
Então vê uma mensagem sem dados protegidos
E não recebe controles que não pode usar
```

### Erro de carregamento

```gherkin
Dado que a fonte de dados falhou
Quando a pessoa abre a tela
Então vê o estado de erro com causa compreensível
E encontra uma ação para tentar novamente
```

### Ação destrutiva

```gherkin
Dado que a pessoa pode apagar um registro
Quando escolhe apagar
Então vê a confirmação com o registro alvo e a consequência
E o foco começa na opção de voltar
E o registro só é apagado depois da confirmação
```

## Tokens e componentes

Tokens de cor, tipografia, espaçamento, raio, foco e movimento devem ser
reaproveitados antes de criar valores locais. Componentes acessíveis e
composições de catálogo devem ser registrados em `INTERFACE.md` com origem,
props, eventos, estados e consumidores reais. A revisão visual precisa
confirmar bordas, espaçamentos, margens, padding e tipografia contra esses
tokens antes do item `EVIDENCE` da tarefa.

- Os valores dos tokens saem do `Tema do projeto`; o arquivo de tokens indicado
  ali é o único lugar com cor, fonte e raio literais.
- Componente que precisa de uma cor nova pede um papel novo no tema, com par
  medido, e registra a mudança no `Histórico`.

## Revisão visual obrigatória

A revisão visual acontece durante o desenvolvimento de toda interface, mesmo
sem pedido da pessoa. Em cada tarefa, compare a tela renderizada ou
inspecionada com este sistema e com `INTERFACE.md`.

- Conferir bordas, espaçamentos, margens e padding entre shell, regiões,
  componentes, campos, ações e estados.
- Conferir tipografia: família, peso, tamanho, altura de linha, espaçamento de
  letras, hierarquia e quebra de texto.
- Conferir alinhamento, largura, overflow, foco, zoom, conteúdo curto e
  conteúdo longo nos viewports suportados.
- Conferir que só papéis semânticos do tema (`.specsfy/theme.json` validado por
  `specsfy theme check`) aparecem nos componentes e que cada item citado na
  tarefa cobre os estados e a acessibilidade definidos no ViewSpec. Revisar a
  tela com a skill `specsfy-design-review` e capturas do Playwright.
- Registrar método, viewport, estados, ajustes e resultado no item `VISUAL` da
  tarefa. Para uma tarefa sem superfície visual, registrar `Não aplicável` e o
  motivo concreto.

Essa conferência é parte da entrega e não depende de a pessoa solicitar uma
revisão visual.

## Exceções da entrega

| Data | Tela ou fluxo | Default substituído | Nova regra | Alcance | Motivo | Autor |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-09 | Agenda do dia | `DataGrid` na lista | grade de horários com uma coluna por profissional, horário livre com texto “Livre” além da cor | Tela | a recepção compara horários entre profissionais, não registros soltos | Administração da clínica |

## Histórico

| Versão | Data | Alteração | Alcance |
| --- | --- | --- | --- |
| 1.0.0 | 2026-11-20 | Criação dos defaults de SaaS e dos cenários CRUD | Produto |
| 2.0.0 | 2026-12-09 | Tema do projeto, componentes e exemplos adotados e consulta às skills nativas specsfy-design-* | Produto |

<!-- markdownlint-enable MD013 -->
