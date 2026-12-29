---
name: specsfy-specialist-mockup-data
description: "Gerar e manter dados falsos deterministas para o mockup do Specsfy com @faker-js/faker e semente fixa: módulos em mockup/data/, variações (default, empty, many, error), props compartilhadas em mockup/shared.ts, configuração de mockup/routes.json, coerência entre telas (lista e detalhe com o mesmo registro) e tipos compartilhados com as páginas Inertia. Use quando package.json declara @faker-js/faker ou a tarefa envolve mockup/routes.json, mockup/data/, mockup/shared.ts ou variações de dados de tela. Para protocolo e páginas Inertia use specsfy-specialist-inertia; para stories de componentes use specsfy-specialist-storybook; para modelagem de tipos TypeScript avançada use specsfy-specialist-typescript."
---

# Mockup Data

Construa a camada de dados do mockup com `@faker-js/faker` e semente fixa para
que toda recarga de tela produza exatamente os mesmos registros, todas as
variações obrigatórias sejam exercitadas e o cliente exibido na lista seja o
mesmo aberto no detalhe e na edição.

## Quando usar

| Situação | Abra |
| --- | --- |
| Instância do `@faker-js/faker`, `faker.seed`, `faker.setDefaultRefDate`, locale e geração determinista sem `Math.random()` | [Determinismo com Faker](references/faker-determinism.md) |
| Estrutura de `mockup/routes.json`, variações (`default`, `empty`, `many`, `error`), `actions` de formulário e `specsfy gate mockup` | [Rotas e variações do mockup](references/variants-routes.md) |
| Props compartilhadas em `mockup/shared.ts` e coerência de IDs, nomes e totais entre listagem, detalhe e edição | [Props compartilhadas e coerência entre telas](references/shared-coherence.md) |
| Tipos compartilhados entre `resources/js/types/` e `mockup/data/` com `satisfies` para migrar ao back-end sem reescrita | [Contrato de tipos com a página](references/types-contract.md) |
| Descoberta de versão do Faker, estrutura da pasta `mockup/`, regras comuns e fontes oficiais | [Padrões e referências Mockup Data](references/standards.md) |

Não use para:

- Implementação de páginas React, layouts persistentes, formulários `useForm` ou cabeçalhos `X-Inertia`. Use `specsfy-specialist-inertia`.
- Stories isoladas de componentes em `*.stories.tsx` e ciclo de aprovação do Storybook. Use `specsfy-specialist-storybook`.
- Factories e seeders de banco de dados no servidor (PHP, Go ou Rust). Use `specsfy-specialist-laravel`, `specsfy-specialist-laravel-go` ou `specsfy-specialist-laravel-rust`.
- Modelagem de entidades persistentes, cardinalidade e migrations. Use `specsfy-specialist-modeling`.

Combine com `specsfy-specialist-inertia` ao ligar novas páginas em `mockup/routes.json` e com `specsfy-specialist-typescript` quando o contrato de props usar unions discriminadas ou tipos genéricos complexos.

## No Specsfy

1. **Fonte de entrada por fase**
   - Em `specsfy-02-backlog`, leia o item em `specs/backlog/` e registre ali
     as decisões e sinais do especialista, além das dúvidas abertas.
   - Em `specsfy-03-specify` e `specsfy-04-validate`, use a
     spec aberta e devolva a conclusão à seção trabalhada pela fase.
   - Em `specsfy-05-tasks`, ajude a sugerir e sincronizar especialistas
     entre o cabeçalho, a seção 8 e as tarefas. Só essa fase escreve a seção 14.
   - Em `specsfy-06-implement`, limite-se à tarefa indicada e ao passo carregado.

   Nas fases com spec, leia a spec aberta indicada pela skill chamadora ou
   localizada por `specsfy status`. Consulte a linha `| Especialistas |`,
   a subseção `#### Especialistas` em `### 8. Plano técnico` e a seção
   pertinente à fase. Leia também `.specsfy/STACK.md`, `.specsfy/RULES.md`
   e `INTERFACE.md` quando a tarefa tocar telas ou props de mockup.
2. Use o formato `Especialista: specsfy-specialist-mockup-data` na spec e na
   tarefa. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Em toda spec do fluxo `mockup-first`, confirme que cada tela declarada na
   seção de interface possui entrada em `mockup/routes.json`, função de dados
   em `mockup/data/<recurso>.ts`, variações mínimas `default`, `empty` e
   `error` (mais `many` em listagens) e vínculo com os tipos de
   `resources/js/types/`.

## Fluxo

1. Leia [references/standards.md](references/standards.md) e inspecione
   `package.json`, `mockup/routes.json` e `mockup/shared.ts` para confirmar a
   versão de `@faker-js/faker`, a semente raiz (`seed`) do projeto e o formato
   das props compartilhadas.
2. Defina ou importe os tipos de props da página seguindo
   [references/types-contract.md](references/types-contract.md): o módulo de
   dados em `mockup/data/` deve satisfazer exatamente o mesmo tipo consumido
   pela página em `resources/js/pages/`.
3. Implemente a geração determinista seguindo
   [references/faker-determinism.md](references/faker-determinism.md): crie uma
   instância local de `Faker` com `seed` derivada da semente raiz e fixe a data
   de referência com `faker.setDefaultRefDate(...)` para eliminar variação entre
   recargas ou entre dias diferentes.
4. Garanta a coerência entre telas seguindo
   [references/shared-coherence.md](references/shared-coherence.md): gere um
   conjunto base por recurso (por exemplo, `buildCustomersDataset`) para que
   `customers.index`, `customers.show` e `customers.edit` devolvam exatamente
   o mesmo registro para o mesmo `id`, e mantenha `mockup/shared.ts` como fonte
   única de `auth`, `team`, `flash` e `navigation`.
5. Declare cada variação (`default`, `empty`, `many`, `error`) e cada rota em
   `mockup/routes.json` seguindo
   [references/variants-routes.md](references/variants-routes.md), incluindo
   `actions` com redirecionamento e mensagem `flash` para formulários.
6. Compare a implementação com os exemplos completos em
   `examples/mockup/routes.json`, `examples/mockup/shared.ts` e
   `examples/mockup/data/customers.ts`.
7. Valide determinismo (duas chamadas com a mesma semente geram saída idêntica),
   checagem de tipos TypeScript e conformidade com `specsfy mockup check` e
   `specsfy gate mockup <spec>`.

## Padrões

- Todo gerador usa uma instância própria de `Faker` inicializada com
  `faker.seed(seed)` e `faker.setDefaultRefDate(FIXED_REF_DATE)`: nunca use o
  singleton global sem redefinir a semente antes de cada construção nem
  `Math.random()` ou `new Date()`.
- A semente raiz vive em `mockup/routes.json` (`"seed": 20261206`, por exemplo)
  e cada recurso deriva uma subsemente estável a partir dela, evitando que
  adicionar um recurso novo altere os dados dos recursos existentes.
- Toda tela de listagem implementa no mínimo as variações `default` (volume
  típico, ex.: 8 a 15 itens), `empty` (lista vazia com `total: 0`), `many`
  (volume alto para testar paginação, busca e rolagem, ex.: 60+ itens) e
  `error` (mensagem de falha tratada pela página).
- Telas de detalhe e formulário implementam pelo menos `default`, `empty` (ou
  estado inicial limpo em criação) e `error`, e resolvem registros pelo mesmo
  catálogo determinista da listagem: clicar em um cliente da lista abre o
  detalhe com o mesmo `id`, `name`, `email`, `company`, `plan` e valor mensal.
- `mockup/shared.ts` centraliza `auth`, `team`, `flash` e `navigation` em um
  único arquivo tipado com `SharedProps`, permitindo sobrescrever apenas o
  campo necessário (como `flash` após uma `action` de formulário). Para uma
  variação "salvo", a função de dados devolve `flash`; o da `action` vale por
  cima dele. Se o starter kit não compartilhar `flash` no servidor,
  adicione-o no middleware compartilhado. No Inertia 3, `<Form>` lê apenas os
  erros do próprio envio: para exibir a variação `error` no mockup, a página
  lê `usePage().props.errors`. Quando `app.tsx` já define `layout`, a página
  passa `Page.layout = { breadcrumbs }` em vez de envolver `<AppLayout>` de
  novo (detalhes em [references/variants-routes.md](references/variants-routes.md)).
- Os módulos em `mockup/data/` importam os tipos de `resources/js/types/` (ou
  declaram contratos idênticos verificados por `satisfies`): nunca importe
  arquivos de `mockup/` dentro de `resources/js/`. (regra da casa)
- Dinheiro e valores monetários são modelados em centavos inteiros
  (`monthlyValueCents: number`), nunca em ponto flutuante impreciso.
- Endereços de e-mail, domínios e telefones falsos usam domínios reservados
  (`.example`) ou geradores seguros do Faker para nunca coincidir com dados
  reais de pessoas ou clientes.

## Antipadrões

- Chamar `faker.person.fullName()` no singleton global sem `faker.seed`: a cada
  recarga da página ou mudança de ordem de rota, nomes, valores e IDs mudam e
  inviabilizam a revisão visual e o feedback de mockup.
- Usar `new Date()` ou `faker.date.recent()` sem `faker.setDefaultRefDate`:
  o mockup funciona hoje e produz datas diferentes amanhã, quebrando
  determinismo e capturas de tela.
- Criar geradores independentes para `customers.index` e `customers.show`:
  a pessoa clica em "Marina Silva" na tabela e abre "Carlos Souza" no detalhe,
  perdendo a confiança no protótipo.
- Duplicar interfaces TypeScript com nomes de campo divergentes entre
  `mockup/data/customers.ts` e `resources/js/pages/customers/index.tsx`:
  o mockup exibe props que o back-end nunca enviará e exige retrabalho na fase
  de servidor.
- Retornar sempre apenas 2 ou 3 registros na variação `many` ou omitir nomes
  longos: mascara problemas de truncamento, quebra de tabela e paginação em
  resoluções estreitas.
- Espalhar `auth` e `team` manualmente em cada arquivo de `mockup/data/` em vez
  de concentrá-los em `mockup/shared.ts`: cria equipes e menus diferentes
  conforme a rota visitada.

## Validação

- Verificar determinismo executando o gerador duas vezes com a mesma semente e
  confirmando `JSON.stringify(run1) === JSON.stringify(run2)`.
- Conferir coerência entre telas verificando que o primeiro item de
  `customers.index('default')` possui exatamente os mesmos campos que
  `customers.show('default', firstId)` e `customers.edit('default', firstId)`.
- Rodar `npm run types:check` (ou `npx tsc --noEmit`) sem erros em
  `mockup/shared.ts`, `mockup/data/*.ts` e nos tipos compartilhados.
- Rodar `specsfy mockup check` e `specsfy gate mockup <spec>` confirmando que
  todas as rotas da spec existem em `mockup/routes.json`, apontam para páginas
  válidas e expõem `default`, `empty` e `error`.
- Alternar todas as variações (`default`, `empty`, `many`, `error`) pela barra
  flutuante em `specsfy serve` e confirmar ausência de erros no console.
- Não declarar o mockup "determinista" ou "coerente entre telas" sem executar
  as verificações acima; linguagem absoluta sem evidência é proibida.

## Skills relacionadas

- `specsfy-specialist-inertia` define o protocolo HTTP, as páginas em
  `resources/js/pages/`, os layouts persistentes e o consumo das props geradas
  pelos módulos de `mockup/data/` e `mockup/shared.ts`.
- `specsfy-specialist-storybook` documenta e valida isoladamente os componentes
  que renderizam os mesmos modelos de dados e estados (`default`, `empty`,
  `loading`, `error`).
- `specsfy-specialist-typescript` orienta a definição estrita dos tipos em
  `resources/js/types/` compartilhados entre página, mockup e back-end.
- `specsfy-specialist-laravel`, `specsfy-specialist-laravel-go` e
  `specsfy-specialist-laravel-rust` implementam o servidor real que
  substituirá `mockup/data/` mantendo o mesmo contrato de props.
- `specsfy-specialist-modeling` define entidades, invariantes e estados de
  negócio refletidos nos registros falsos do mockup.
- `specsfy-specialist-react` define os componentes que recebem estas props e
  os estados vazio, carregando e erro que as variações exercitam.
- `specsfy-specialist-rails` para entregar no controller Rails as mesmas props fixadas pelo mockup via `inertia_rails`.
- `specsfy-specialist-django` para entregar nas views `inertia-django` as mesmas props fixadas pelo mockup.

Leia [references/standards.md](references/standards.md) como índice das
referências por assunto, estrutura da pasta `mockup/` e fontes oficiais do
Faker.
