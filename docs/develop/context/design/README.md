# Design de interface

<!-- markdownlint-disable MD033 -->
<p align="center">
  <picture>
    <source srcset="../../../../brand/logo/icon.svg" type="image/svg+xml">
    <img src="../../../../brand/logo/icon.png" alt="Logo do Specsfy" width="128">
  </picture>
</p>
<!-- markdownlint-enable MD033 -->

<!-- markdownlint-disable MD013 -->

## Classificação

| Campo | Valor |
| --- | --- |
| Natureza | normativo |
| Escopo | interface dos projetos consumidores |
| Autoridade | template, especialista e documento `DESIGNSYSTEM.MD` do consumidor |

## Papel

Registrar como o Specsfy orienta interfaces SaaS sem transformar cada tela em
uma composição genérica. O projeto consumidor mantém `DESIGNSYSTEM.MD` na raiz
como fonte das regras macro. `INTERFACE.md` mantém o registro local de
componentes e telas.

## Como usar

Leia este contexto ao criar ou revisar o template `DESIGNSYSTEM.MD`, os
especialistas de interface, o catálogo ou o instalador. No projeto consumidor,
leia `DESIGNSYSTEM.MD` antes de escolher a composição de uma tela.

## Precedência

1. Regras de negócio, permissões e comportamento da spec.
2. `DESIGNSYSTEM.MD` do projeto consumidor.
3. `INTERFACE.md` para componentes e composição local.
4. Catálogo e tokens da stack observada.

Uma direção visual explícita pode alterar um default. Registre a exceção com
alcance na fonte do consumidor. O catálogo de assets não substitui a fonte
macro.

Para tela web no escopo da spec, o Designfy detalha o desenho no ViewSpec
ligado à seção 10. Leia o guia `VIEWSPEC.md` junto das regras do projeto.
Quando as fontes divergirem, confirme a regra vigente e registre a decisão
antes de fechar a definição. O plano liga tarefas e itens da checklist
visual, e a entrega reúne testes de comportamento e capturas.

## Padrões CRUD

- Lista, detalhe, criação e edição reutilizam o mesmo `PageHeader`, configurado
  por props ou configuração. A marcação do cabeçalho não é duplicada.
- Listas usam `DataGrid` em toda a largura disponível e exibem sempre uma
  coluna `ID`.
- A seção 10 da spec declara as operações incluídas em `Operações`.
  Quando listagem e detalhe estiverem no escopo, a linha de `DataGrid` abre o
  detalhe por clique e teclado. Controles internos ficam acima do link.
  `Editar` e `Apagar` são ações independentes quando declaradas. Em
  `listar, criar`, a grade tem linhas informativas e entrada de criação.
- O inventário de `INTERFACE.md` comprova uma composição existente com
  arquivo e uso observados. A política de composições gratuitas ReUI pode
  orientar uma seleção futura enquanto o item está pendente em `STACK.md`.
- Todas as telas exibem `Breadcrumb` com a equipe ativa, o módulo e a tela
  atual. Em Laravel, a implementação existente do layout é reaproveitada.
- Detalhes usam `PageHeader` e `DetailLists`.
- Criar e editar usam `PageHeader` e seções em duas colunas responsivas, com
  coluna de contexto e painel de campos.
- Labels ficam acima dos campos.
- Falha de campo usa estado vermelho e mensagem abaixo do campo, com associação
  semântica e foco no primeiro erro.
- Estados de loading, vazio, erro, sucesso, permissão, parcial e não salvo são
  tratados quando o fluxo os possuir.

## Revisão visual durante o desenvolvimento

Toda tarefa que puder alterar a interface passa por revisão visual durante o
desenvolvimento, mesmo sem pedido específico. A conferência cobre bordas,
espaçamentos, margens, padding, tipografia, alinhamento, largura, overflow,
foco, zoom e conteúdo curto ou longo nos viewports e estados aplicáveis. O
resultado, o método, os viewports, os estados e os ajustes ficam no item
`VISUAL` da tarefa. Para tarefa sem interface, registre `Não aplicável` com o
motivo concreto.

## Padrões de dashboard e catálogo

- Dashboards começam com pergunta, `PageHeader`, período ou escopo e filtros.
- Indicadores `KPI` mostram valor, unidade, período, comparação e fonte.
- A visualização principal tem alternativa textual ou tabular e é seguida por
  lista ou `DataGrid` para investigação.
- Primitives shadcn/ui atendem controles fundamentais; blocos gratuitos ReUI
  aceleram composições compatíveis de CRUD e dashboard.
- `INTERFACE.md` registra origem, estados, acessibilidade e consumidores de cada
  primitive ou bloco reaproveitado.

## Relação com o Designfy

O [Designfy](https://github.com/promovaweb/designfy) é o conhecimento de
design; o Specsfy é o processo. O template `skills/templates/DESIGNSYSTEM.MD`
não copia o Designfy: ele guarda o `Tema do projeto`, os `Componentes e
exemplos adotados` e as regras de produto da v1, e a seção `Conhecimento no
Designfy` aponta, por assunto, a skill e o command ou tool que o agente usa.

| Etapa do Specsfy | O que lê no Designfy | Command | Tool MCP |
| --- | --- | --- | --- |
| `specsfy-setup` | presença das skills `designfy*`; `designfy-design-system` para o tema | `designfy doctor`, `designfy palette generate`, `designfy theme check` | `doctor`, `palette_generate`, `theme_check` |
| `specsfy-00-mvp` | `designfy-webapps` e o catálogo, para os componentes de cada tela do mapa | `designfy catalog search` | `catalog_search` |
| `specsfy-03-specify` e `specsfy-update-spec` | `designfy-webapps`, `designfy-websites`, `designfy-components`, catálogo e exemplos | `designfy catalog search\|show`, `designfy components list` | `catalog_search`, `catalog_show`, `components_list` |
| `specsfy-05-tasks` | os itens que a spec recomendou e a skill que executa cada tarefa | `designfy catalog search` | `catalog_search` |
| `specsfy-06-implement` | o exemplo citado e `designfy-review` | `designfy components show`, `designfy capture run` | `components_show`, `capture_run` |
| `specsfy-mockup-review` | `designfy-review`, `designfy-responsive`, `designfy-accessibility` | `designfy catalog show`, `designfy capture run` | `catalog_show`, `capture_run` |

Na spec, a tabela `Componentes e exemplos do Designfy` da seção 10 registra,
por tela, o id do catálogo, o caminho do exemplo (`registry/react/<item>` ou
`registry/astro/<item>`) e por que serve. Ela é opcional para o
`validate_spec.mjs`; os itens novos sobem para `Componentes e exemplos
adotados` do `DESIGNSYSTEM.MD`.

Sem o Designfy no projeto, as skills seguem com o `DESIGNSYSTEM.MD`, escrevem
`Designfy ausente` na tabela da spec e avisam o que ficou sem consulta.

### Atualizar quando o Designfy mudar

1. Leia o `CHANGELOG.md` do Designfy desde a versão em `Designfy de
   referência` e procure skills renomeadas, commands e tools novos ou
   removidos e itens do catálogo ou do registro que mudaram de nome.
2. Atualize a tabela `Conhecimento no Designfy` do template, a tabela acima e
   os commands citados nas skills (`grep -rn "designfy " skills/`).
3. Confira os itens de `Componentes e exemplos adotados` do template e do
   exemplo com `designfy catalog show <id>` e `ls registry/react/<item>`.
4. Suba `Base do Specsfy` e `Designfy de referência` em `Classificação` e
   acrescente uma linha ao `Histórico` do template. Campo novo no tema entra
   também em `THEME_FIELDS` de
   `skills/specsfy-setup/scripts/check_design_system.mjs` e no exemplo.
5. Regenere o exemplo `skills/examples/DESIGNSYSTEM.MD` com o tema da Clínica
   Bem Viver e rode `npm run example:sync`.
6. Rode `npm test`: os contratos ficam em
   `tests/interface-design-system.test.mjs` e
   `skills/tests/design-system-contract.test.mjs`.

No consumidor, o validador acusa `RECONCILE` quando a base do projeto é
anterior à do template gerenciado, e a skill `specsfy-setup` acrescenta as
seções novas preservando tema, componentes adotados, exceções e histórico.

O exemplo `.specsfy/examples/DESIGNSYSTEM.MD` é espelhado no `example/` por
`scripts/sync-example.mjs`. O instalador do binário (`promovaweb/specsfy-cli`)
publica os exemplos pela mesma lista; enquanto ele não publicar esse arquivo,
o exemplo existe só no repositório do framework e no `example/`.

## Owners

| Fonte | Owner | Conteúdo |
| --- | --- | --- |
| `skills/templates/DESIGNSYSTEM.MD` | framework | tema do projeto, componentes e exemplos adotados, consulta ao Designfy, CRUD, dashboards e cenários canônicos |
| `skills/examples/DESIGNSYSTEM.MD` | framework | exemplo preenchido para a Clínica Bem Viver |
| `specsfy-setup` | framework | criação do arquivo na raiz quando ausente, conferência do Designfy, preenchimento do `Tema do projeto`, validador e reconciliação da base |
| `DESIGNSYSTEM.MD` | projeto consumidor | linguagem, exceções e regras macro locais |
| `INTERFACE.md` | projeto consumidor | componentes, blocos, telas e consumidores |
| `spec.md` | projeto consumidor | comportamento e aceite da entrega |
| `specialists/specsfy-specialist-*` | framework | orientação por etapa e tecnologia |

## Atualize quando

- um padrão macro de interface mudar.
- uma nova superfície CRUD entrar no contrato.
- um padrão comum de dashboard, primitive ou bloco de catálogo entrar no
  contrato.
- a relação entre `DESIGNSYSTEM.MD` e `INTERFACE.md` mudar.
- o instalador ou o catálogo alterar a disponibilidade das skills.
- um padrão macro, cenário CRUD ou owner da interface mudar.

## Validação

Use o contrato em `tests/features/interface_design_system.feature`, o teste
focal de design system, `npm run validate:skills`, `npm test` na raiz e os
testes do CLI. Confira também que o instalador publica o template e que o
catálogo resolve as dependências da interface.

## Não use para

- documentar uma tela específica do projeto consumidor.
- substituir a spec, `DESIGNSYSTEM.MD` ou `INTERFACE.md`.

## Fonte da verdade e precedência

O `AGENTS.md` do módulo orienta a execução. O template em
`skills/templates/DESIGNSYSTEM.MD` define os defaults publicados. O arquivo
`DESIGNSYSTEM.MD` do consumidor registra as regras ativas e as exceções com
alcance. A spec governa o comportamento da entrega e as fontes executáveis
comprovam o estado implementado.

<!-- markdownlint-enable MD013 -->
