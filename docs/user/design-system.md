# Design system de interface

`DESIGNSYSTEM.MD` é o documento do projeto consumidor que guarda as orientações
gerais de interface. Ele orienta cada tela nova junto das regras de domínio,
das permissões, dos estados e das telas relacionadas.

## O Designfy sabe, o Specsfy conduz

O conhecimento de design vem do
[Designfy](https://github.com/promovaweb/designfy), o framework visual da
Promovaweb. Ele tem skills para cores, tipografia, componentes, telas de
aplicação, sites, movimento, responsivo, texto, acessibilidade e revisão, e
um catálogo com vários exemplos de componentes prontos em React e Astro.

O Specsfy usa esse conhecimento em cada etapa:

- **no setup**, confere se as skills do Designfy estão instaladas e, com a sua
  autorização, instala com
  `npx skills add promovaweb/designfy -a claude-code -a codex -a antigravity-cli -a opencode`;
- **na spec**, recomenda para cada tela os componentes e exemplos do catálogo
  (por exemplo, a tabela de dados `data-table`, com o exemplo em
  `registry/react/data-table`) e explica por que servem;
- **nas tarefas e no mockup**, a tela parte desses exemplos;
- **na revisão**, a tela é conferida com a skill de revisão do Designfy.

Sem o Designfy, o Specsfy continua funcionando com o `DESIGNSYSTEM.MD` e avisa
o que ficou de fora.

## O que fica no seu DESIGNSYSTEM.MD

O arquivo é curto e guarda só o que é do seu produto. Ele não instala código:
não cria CSS, tokens nem biblioteca de componentes.

- **Tema do projeto**: nome da marca, cor principal, fontes, cantos,
  densidade e modo claro ou escuro. No setup, o agente faz perguntas simples,
  como "a marca já tem uma cor?" ou "os cantos devem ser mais retos ou
  arredondados?", e preenche o bloco. O que você não souber responder recebe
  um valor padrão do Designfy, marcado como `default` para você trocar depois.
- **Componentes e exemplos adotados**: os itens do catálogo do Designfy que o
  produto usa, com o exemplo de partida e onde aparecem.
- **Regras do produto**: listas, detalhes, formulários, painéis, estados,
  mensagens e exceções combinadas com você.

Um exemplo completo, preenchido para a Clínica Bem Viver, fica em
`.specsfy/examples/DESIGNSYSTEM.MD`.

Para conferir se o documento do seu projeto está completo, rode:

```bash
node .agents/skills/specsfy-setup/scripts/check_design_system.mjs --project .
```

`PASS` quer dizer que o tema está preenchido e as seções obrigatórias
existem. `RECONCILE` avisa que o Specsfy trouxe um template novo: peça ao
agente para rodar o setup, que acrescenta o que falta sem mexer no seu tema,
nos seus componentes adotados, nas suas exceções e no seu histórico. Quando o
Designfy muda de versão, o setup também confere se os componentes adotados
ainda existem no catálogo.

## Onde fica

Depois de `specsfy install`, o template fica disponível em
`.specsfy/templates/DESIGNSYSTEM.MD`. Ao executar o setup, o Specsfy cria
`DESIGNSYSTEM.MD` na raiz somente se ele ainda não existir. O arquivo é humano,
pertence ao projeto e fica sob a manutenção da skill especialista, não do lock
do CLI.

Instale a skill quando for criar ou revisar uma interface:

```bash
specsfy skills install specsfy-specialist-interface
```

O mesmo especialista cobre a descoberta de interface, o design system, o UI, o
UX e a acessibilidade web. Os componentes visuais prontos ficam com
`specsfy-specialist-ui-components`.

## Como funciona

Antes de projetar uma tela, o agente lê `DESIGNSYSTEM.MD`. Sem uma direção
visual sua, os defaults do arquivo são aplicados e registrados como direção
padrão da entrega. Uma solicitação diferente entra em `Exceções da entrega`
com alcance definido. Uma exceção de tela não muda o
produto inteiro.

`INTERFACE.md` continua registrando componentes, blocos, telas, props, eventos,
estados e consumidores locais. Ele aponta para o design system e não repete as
orientações gerais.

## Defaults para CRUD

| Tela | Composição padrão |
| --- | --- |
| Lista | `PageHeader` compartilhado + resumo útil + `DataGrid` em largura total |
| Detalhe | `PageHeader` compartilhado + `DetailLists` |
| Criar | `PageHeader` compartilhado + seções de formulário em duas colunas responsivas |
| Editar | `PageHeader` compartilhado + seções de formulário em duas colunas responsivas |

O `PageHeader` é um componente único, configurado por props ou configuração
para título, descrição, breadcrumb e ações. Lista, detalhe, criação e edição
reutilizam essa mesma implementação; não duplicam sua marcação.

A lista mostra o `ID` em uma coluna visível do `DataGrid`. Cada linha
inteira é o link para o detalhe, com suporte a mouse e teclado. Os botões
`Editar` e `Apagar` ficam na própria linha como ações independentes e não
disparam a navegação do detalhe. A permissão e a confirmação da ação destrutiva
também fazem parte do contrato.

Formulários usam labels visíveis acima dos campos. Quando um campo falha, ele
fica com estado visual vermelho e mostra a mensagem abaixo do campo. O foco vai
para o primeiro erro, os outros valores permanecem preenchidos e o resumo de
erros oferece links quando há várias falhas.

Toda tela também exibe um `Breadcrumb` no shell global. A trilha mantém o nome
do team ativo visível entre a área inicial e o módulo, seguida do título da
tela atual. Em Laravel, o padrão deve reaproveitar o `Breadcrumb` ou
`Breadcrumbs` que já existir no layout, suas rotas e sua tipagem, sem criar uma
segunda implementação.

As linhas do `DataGrid` abrem o detalhe inteiro por clique ou teclado. Botões,
checkboxes e menus da linha permanecem ações independentes, acima do link de
detalhe.

Criar e editar são divididos em seções. Cada seção tem uma explicação à esquerda e
um painel de campos à direita; os campos relacionados usam duas colunas em telas
largas e uma coluna no mobile. Campos longos, uploads e erros podem ocupar toda
a largura.

## Defaults para dashboards e blocos

Dashboards começam com `PageHeader`, período ou escopo, filtros, indicadores
`KPI` contextualizados, uma visualização principal e uma lista ou `DataGrid`
para investigação. Use primitives do `shadcn/ui` para controles fundamentais e
blocos gratuitos do ReUI para composições comuns de CRUD e dashboard quando
forem compatíveis com a stack. Registre origem, estados, acessibilidade e
consumidores em `INTERFACE.md`.

## Cenários a cobrir

Uma entrega de interface registra os cenários do template que se aplicam a ela:

- lista com registros e lista vazia;
- detalhe com status, ações e relações relevantes;
- criação e edição válidas;
- criação ou edição com erro de campo;
- ausência de permissão;
- falha de carregamento;
- alteração pendente ao sair da tela;
- ação destrutiva e seu resultado.

Para cada cenário, descreva pré-condição, ação, resposta, estado visual, foco,
mensagem e próximo passo. A personalidade do produto vem das informações
exibidas, da linguagem, dos tokens, do ritmo e da hierarquia, não de uma
decoração genérica.

## Revisão visual durante o desenvolvimento

Toda tarefa que altera interface passa por uma revisão visual durante o
desenvolvimento, mesmo sem uma solicitação específica. Confira bordas, espaçamentos,
margens, padding e tipografia, incluindo família, peso, tamanho, altura de
linha, espaçamento entre letras, hierarquia e quebra de texto. Confira também
alinhamento, largura, overflow, foco, zoom e conteúdo curto ou longo nos
viewports e estados aplicáveis.

Registre no item `VISUAL` da tarefa o método usado, os viewports, os estados,
os ajustes feitos e o resultado. Quando a tarefa não tem interface, registre
`Não aplicável` e o motivo concreto.

## Quando não usar

O `DESIGNSYSTEM.MD` não lista props ou arquivos de um componente, assim como o
`INTERFACE.md` não substitui as orientações gerais. Uma tela CRUD também não
deve ser criada sem consultar a fonte, tratar os estados e registrar as
exceções ao default.

## Conferência

Antes de concluir uma tela, confira:

- `DESIGNSYSTEM.MD` existe, foi lido e o validador retorna `PASS`.
- A tela parte dos componentes e exemplos do Designfy citados na spec, usa só
  as cores do tema e mostra os estados que o catálogo pede para cada
  componente.
- A tela exibe `Breadcrumb` com team, módulo e tela atual. Em Laravel, o
  componente existente foi reaproveitado.
- A composição corresponde à superfície CRUD.
- Loading, vazio, erro, sucesso, permissão e alteração pendente foram cobertos
  quando aplicáveis.
- A direção padrão ou a exceção tem alcance registrado.
- `INTERFACE.md` recebeu os componentes e telas locais.
