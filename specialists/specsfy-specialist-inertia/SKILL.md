---
name: specsfy-specialist-inertia
description: "Projetar, implementar e revisar front-ends com Inertia.js e React: protocolo HTTP (HTML inicial, X-Inertia, versão de assets, redirecionamento 303), páginas em resources/js/pages/, layouts persistentes, formulários com useForm, props compartilhadas, recarga parcial e integração com o mockup do Specsfy via mockup/routes.json. Use quando package.json declara @inertiajs/react ou a tarefa envolve navegação, formulários, props de página ou servidor de mockup Inertia. Para estado interno de componentes React, use specsfy-specialist-react; para dados falsos deterministas, use specsfy-specialist-mockup-data; para stories de componentes, use specsfy-specialist-storybook."
---

# Inertia

Oriente a camada de páginas e navegação pelo protocolo do Inertia e pela versão real de `@inertiajs/react` instalada no `package.json`. As páginas em `resources/js/pages/` servem tanto ao mockup servido pelo Specsfy quanto ao back-end em Laravel (PHP, Go ou Rust), sem reescrita de tela quando o servidor entra.

## Quando usar

| Situação | Abra |
| --- | --- |
| Primeira visita HTML, cabeçalho `X-Inertia`, `X-Inertia-Version`, `409 Conflict` ou redirecionamento `303` | [Protocolo do Inertia](references/protocol.md) |
| Estrutura de `resources/js/pages/`, `createInertiaApp`, layouts persistentes, `<Link>`, `<Head>` ou `usePage` | [Páginas, layouts e props compartilhadas](references/pages-layouts.md) |
| Envio com `useForm`, erros de validação, `processing`, `preserveScroll`, upload ou recarga parcial (`only`, `except`, `router.reload`) | [Formulários e recarga parcial](references/forms-partial.md) |
| Configuração de `mockup/routes.json`, respostas de ação de formulário, variações e contrato entre mockup e servidor real | [Mockup do Specsfy com Inertia](references/mockup-server.md) |
| Visão geral, descoberta de versão (v2 vs v3), regras comuns e fontes oficiais | [Padrões e referências Inertia](references/standards.md) |

Não use para:

- Composição interna de componentes React, hooks locais, context ou efeitos fora do protocolo de página. Use `specsfy-specialist-react`.
- Geração de dados falsos com Faker, sementes, variações em `mockup/data/` e `mockup/shared.ts`. Use `specsfy-specialist-mockup-data`.
- Documentação isolada de componentes, stories CSF e gate do Storybook. Use `specsfy-specialist-storybook`.
- Handlers, controllers, Form Requests, policies e testes de servidor. Use `specsfy-specialist-laravel`, `specsfy-specialist-laravel-go` ou `specsfy-specialist-laravel-rust`.
- Roteamento App Router, Server Components ou cache do Next.js. Use `specsfy-specialist-nextjs`.

Combine com `specsfy-specialist-mockup-data` ao criar rotas no modo `mockup-first` e com `specsfy-specialist-react` e `specsfy-specialist-typescript` ao definir o contrato de props de páginas novas.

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
   e `INTERFACE.md` quando a tarefa tocar telas ou rotas.
2. Use o formato `Especialista: specsfy-specialist-inertia` na spec e na
   tarefa. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. No fluxo `mockup-first`, confirme para cada tela da spec o nome do
   componente em `resources/js/pages/`, o layout persistente, as props
   esperadas, as props compartilhadas consumidas, as ações de formulário e a
   entrada correspondente em `mockup/routes.json`.

## Fluxo

1. Leia [references/standards.md](references/standards.md) e inspecione
   `package.json`, `resources/js/app.tsx` e `mockup/routes.json` (se existir)
   para confirmar a versão de `@inertiajs/react` (v2 ou v3), o formato de
   nomes de página (kebab-case ou PascalCase) e a estratégia de layouts
   adotada no projeto.
2. Mapeie o contrato da rota em [references/protocol.md](references/protocol.md):
   URL, nome da página, props de entrada, props compartilhadas, redirecionamento
   `303 See Other` após mutação e tratamento de versão de assets (`409 Conflict`).
3. Estruture a página em `resources/js/pages/` seguindo
   [references/pages-layouts.md](references/pages-layouts.md): separe os tipos
   das props, declare `<Head>`, anexe o layout persistente (pelo resolver
   global no `createInertiaApp` ou por propriedade `Page.layout`) e leia
   usuário, equipe ativa e mensagens flash via `usePage<SharedProps>()`.
4. Implemente mutações e filtros seguindo
   [references/forms-partial.md](references/forms-partial.md): use `useForm`
   para formulários com validação campo a campo e estado `processing`, e use
   recarga parcial (`only`, `preserveState`, `preserveScroll`) para busca,
   filtros, ordenação e paginação.
5. No fluxo `mockup-first`, conecte a página ao servidor do mockup seguindo
   [references/mockup-server.md](references/mockup-server.md): declare a rota,
   a chave de dados, as variações (`default`, `empty`, `many`, `error`) e as
   `actions` de formulário em `mockup/routes.json`.
6. Compare a página pronta com os exemplos completos em
   `examples/pages/customers/index.tsx`, `examples/pages/customers/form.tsx`,
   `examples/layouts/app-layout.tsx` e `examples/types/customers.ts` para
   conferir tipagem, estados explícitos e ausência de acoplamento com código
   exclusivo do mockup.
7. Valide navegação XHR, recarga completa (F5), envio de formulário, erros de
   validação, recarga parcial e checagem de tipos antes de encerrar a tarefa.

## Padrões

- As páginas em `resources/js/pages/` são os arquivos definitivos da aplicação:
  nunca importe arquivos de `mockup/` dentro de `resources/js/`. Quando o
  servidor real substituir o mockup, nenhuma página deve ser reescrita.
  (regra da casa)
- Toda mutação HTTP (`POST`, `PUT`, `PATCH`, `DELETE`) devolve redirecionamento
  `303 See Other` (nunca `302` após `PUT`, `PATCH` ou `DELETE`, que faz o
  navegador repetir o método antigo na URL de destino).
- Toda resposta a uma requisição com `X-Inertia: true` inclui o cabeçalho
  `X-Inertia: true`, `Vary: X-Inertia` e o objeto de página JSON com
  `component`, `props`, `url` e `version`.
- Quando `X-Inertia-Version` diverge da versão atual de assets no servidor em
  uma requisição `GET`, o servidor responde `409 Conflict` com
  `X-Inertia-Location` apontando a URL de destino para recarga completa.
- Layouts compartilhados entre páginas devem ser persistentes (atribuídos via
  `Page.layout` ou callback `layout` do `createInertiaApp` na v3), nunca
  embrulhados apenas no retorno JSX quando o estado de barra lateral, rolagem
  ou busca do layout precisar sobreviver entre visitas.
- Formulários usam `useForm` (ou `<Form>` quando o projeto adota Inertia v2.1+/v3
  com esse padrão), desabilitam o envio enquanto `processing` é `true` e
  ligam cada erro de `errors.<campo>` ao input via `aria-invalid` e
  `aria-describedby`.
- Buscas, filtros e recargas de tabela usam `only` em `router.get` ou
  `router.reload` com `preserveState: true` e `preserveScroll: true`, para
  trafegar apenas as props que mudaram sem perder o foco do campo de filtro.
- Props compartilhadas (`auth`, `team`, `flash`, `errors`) mantêm payload
  pequeno e seguro: nunca exponha senhas, tokens ou dados de outro tenant em
  props compartilhadas ou de página.
- Toda página trata explicitamente os estados `default`, `empty` e `error`
  declarados na spec e em `mockup/routes.json`, em vez de assumir lista sempre
  preenchida.

## Antipadrões

- Chamar `fetch` ou `axios` em `useEffect` para carregar os dados principais de
  uma página Inertia: duplica o ciclo de vida, quebra o histórico do navegador
  e ignora o protocolo `X-Inertia` e o mockup.
- Embrulhar `<AppLayout>` dentro do `return` da página quando `resources/js/app.tsx` já aplica `AppLayout` pelo callback global `layout(name)` (padrão do starter kit Laravel com Inertia v3): o layout é renderizado duas vezes e duplica a barra lateral tanto na aplicação quanto no mockup. Quando `app.tsx` já define o layout global, devolva só o conteúdo da página e passe props do layout (como `breadcrumbs`) via `Page.layout = { breadcrumbs: [...] }`.
- Embrulhar o layout dentro do `return` da página em projetos Inertia v2 em vez de usar layout persistente: a cada clique de navegação, o layout inteiro desmonta e perde rolagem, menu aberto e estado de busca.
- Responder `302 Found` a uma requisição `PUT`, `PATCH` ou `DELETE` vinda do
  Inertia: o cliente HTTP segue o redirecionamento mantendo o método original
  e acerta a rota de destino com o verbo errado.
- Importar `mockup/data/*` ou `mockup/shared.ts` diretamente nos componentes de
  `resources/js/pages/`: acopla o código de produção aos dados falsos e quebra
  o contrato do servidor.
- Disparar `router.get` sem `only` ou sem `preserveState` ao digitar em um
  campo de busca: recarrega todas as props da página e limpa o texto digitado
  ou devolve o cursor para o início.
- Usar `<a href="...">` para navegação interna da aplicação em vez de `<Link>`:
  força recarga completa de HTML e JavaScript em toda transição.

## Validação

- Checar tipos TypeScript com `npm run types:check` (ou `npx tsc --noEmit`) sem
  erros nas páginas, layouts e tipos alterados.
- Inspecionar no navegador (DevTools > Network) a primeira visita retornando
  HTML `200` com `data-page` e a navegação interna via `<Link>` enviando
  `X-Inertia: true` e recebendo JSON `200` com `component`, `props`, `url` e
  `version`.
- Confirmar no Network que `POST`, `PUT`, `PATCH` e `DELETE` retornam `303` e
  atualizam a página de destino com a mensagem `flash` esperada.
- Testar recarga parcial verificando os cabeçalhos `X-Inertia-Partial-Component`
  e `X-Inertia-Partial-Data` e checando que o estado do layout persistente não
  reinicia entre visitas.
- No fluxo `mockup-first`, rodar `specsfy mockup check` e conferir no mockup
  servido por `specsfy serve` as variações `default`, `empty`, `many` e `error`
  sem erros no console do navegador.
- Não declarar uma página "integrada ao protocolo" ou "pronta para o back-end"
  sem essas verificações executadas; linguagem absoluta sem evidência é proibida.

## Skills relacionadas

- `specsfy-specialist-mockup-data` gera os dados deterministas com Faker, as
  variações (`default`, `empty`, `many`, `error`) e `mockup/shared.ts` que o
  servidor de mockup injeta como props nestas páginas.
- `specsfy-specialist-storybook` documenta e valida isoladamente os componentes
  reutilizáveis compostos pelas páginas Inertia, com stories por variação e
  aprovação por hash.
- `specsfy-specialist-react` cobre composição interna de componentes, hooks
  locais, acessibilidade básica e estado fora do ciclo de página Inertia.
- `specsfy-specialist-typescript` define tipos estritos e unions discriminadas
  para as props compartilhadas com o mockup e o back-end.
- `specsfy-specialist-laravel`, `specsfy-specialist-laravel-go` e
  `specsfy-specialist-laravel-rust` definem os controllers/handlers,
  Form Requests e testes de servidor que devolvem `Inertia::render` /
  `inertia.Render` para estas mesmas páginas.
- `specsfy-specialist-interface`, `specsfy-specialist-ui-components` e
  `specsfy-specialist-tailwind-css` definem a
  composição visual, o design system e os tokens aplicados nas páginas.
- `specsfy-specialist-testing` escreve o teste de página Inertia que confere o
  componente e o formato das props.
- `specsfy-specialist-rails` para controllers, props, sessão, CSRF e entrega de páginas Inertia em projetos Ruby on Rails com `inertia_rails`.
- `specsfy-specialist-django` para views, sessão, CSRF e entrega de props Inertia em projetos Django com `inertia-django`.

Leia [references/standards.md](references/standards.md) como índice das
referências por assunto, regras comuns e fontes oficiais do protocolo Inertia.
