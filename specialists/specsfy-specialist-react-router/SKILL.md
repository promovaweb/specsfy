---
name: specsfy-specialist-react-router
description: "Implementar, revisar e testar aplicações full-stack React com React Router em modo framework: react-router.config.ts, app/routes.ts, loader, action, clientLoader, clientAction, typegen (+types), ErrorBoundary, sessões com cookies, SSR ou pré-renderização e deploy em Node ou Cloudflare Workers. Use quando o projeto usa @react-router/dev ou react-router.config.*. Não use para estado e hooks React independentes do framework: use specsfy-specialist-react. Para SPA simples sem modo framework, use specsfy-specialist-vite."
---

# React Router (modo framework)

## Quando usar

| Situação | Abra |
| --- | --- |
| `react-router.config.ts`, `app/routes.ts`, `loader`, `action`, `clientLoader`, `clientAction`, typegen `+types`, `ErrorBoundary`, sessões, SSR/prerender e deploy | [Padrões de React Router](references/standards.md) |
| Entrega de React, contrato tipado `+types`, autenticação por cookie/sessão, dev/proxy, páginas e componentes para mockup e Storybook | [React em React Router](references/react.md) |
| Testes com Vitest, `createRoutesStub`, relatório JUnit XML, banco isolado e ciclo RED/GREEN | [Testes em React Router](references/testing.md) |

Não use para:

- Hooks, composição e estado local React que não dependem do roteador. Use
  `specsfy-specialist-react`.
- SPA React pura com Vite (incluindo React Router apenas em modo declarativo
  no cliente sem `@react-router/dev`). Use `specsfy-specialist-vite`.
- Aplicações Next.js ou TanStack Start. Use `specsfy-specialist-nextjs` ou
  `specsfy-specialist-tanstack-start`.
- Bindings Cloudflare (D1, KV, R2, Queues) e CLI `cf`. Use
  `specsfy-specialist-cloudflare-workers`.
- Modelagem SQL e migrations com Drizzle. Use `specsfy-specialist-drizzle`.

Combine com `specsfy-specialist-typescript` para tipagem com `react-router
typegen` e com `specsfy-specialist-application-security` para sessões, CSRF e
autorização em `loader` e `action`.

## No Specsfy

1. **Fonte de entrada por fase**
   - Em `specsfy-02-backlog`, leia o item em `specs/backlog/` e registre ali
     as decisões e sinais do especialista, além das dúvidas abertas.
   - Em `specsfy-03-specify` e `specsfy-04-validate`, use a
     spec aberta e devolva a conclusão à seção trabalhada pela fase.
   - Em `specsfy-05-tasks`, ajude a sugerir e sincronizar especialistas e modos
     entre o cabeçalho, a seção 8 e as tarefas. Só essa fase escreve a seção 14.
   - Em `specsfy-06-implement`, limite-se à tarefa indicada e ao passo carregado.

   Nas fases com spec, leia a spec aberta indicada pela skill chamadora ou
   localizada por `specsfy status`. Consulte a linha `| Especialistas |`,
   a subseção `#### Especialistas` em `### 8. Plano técnico` e a seção
   pertinente à fase.
   Leia também `.specsfy/STACK.md` e `.specsfy/RULES.md` e, quando a tarefa
   tocar banco ou telas, `.specsfy/DATABASE.md` e `INTERFACE.md`.
2. Siga o modo indicado na spec ou na tarefa, no formato
   `Especialista: specsfy-specialist-react-router`. O especialista tem um modo
   único.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre na seção 8 o
   modo de renderização em `react-router.config.ts` (`ssr: true`, `ssr: false`
   ou `prerender`), as rotas em `app/routes.ts`, os `loader` e `action`, os
   tipos gerados (`+types`) e o adaptador de deploy.

## Fluxo

1. Leia [references/standards.md](references/standards.md) e inspecione
   `package.json`, lockfile, `react-router.config.ts`, `vite.config.ts` e
   `app/routes.ts` para confirmar a versão instalada, o modo de renderização
   (`ssr`, `prerender`) e o adaptador de servidor (Node ou Cloudflare Workers).
2. Declare a rota em `app/routes.ts` (ou confirme a convenção de rotas por
   arquivo quando `@react-router/fs-routes` estiver ativo) e rode
   `react-router typegen` para gerar os tipos em `+types/<rota>`.
3. Separe dados de leitura em `loader` e mutações em `action`, validando
   entrada e verificando autenticação e autorização no servidor antes de
   qualquer acesso ao banco.
4. Escreva o teste em vermelho seguindo [references/testing.md](references/testing.md),
   exercitando `loader`, `action` e a interface com `createRoutesStub`.
5. Implemente a rota e os componentes React conforme
   [references/react.md](references/react.md), usando `<Form>` ou
   `useFetcher` para mutações e `ErrorBoundary` para recuperação de erros.
6. Garanta que arquivos exclusivos de servidor usem o sufixo `.server.ts`
   para o bundler bloquear qualquer import acidental no cliente.
7. Valide com `react-router typegen`, `tsc --noEmit`, `vitest run` (com
   relatório JUnit XML) e `react-router build`.

## Padrões

- Usar `Route.LoaderArgs`, `Route.ActionArgs` e `Route.ComponentProps`
  gerados por `react-router typegen` em vez de tipar `useLoaderData()` com
  casts manuais.
- Nomear módulos exclusivos de servidor com `.server.ts` (banco, sessões,
  segredos, SDKs privados) para impedir que o bundler os inclua no cliente.
- Autenticar e autorizar por objeto dentro de todo `loader` e `action`
  protegidos; nunca confiar em checagem apenas no layout pai, porque loaders
  rodam em paralelo.
- Usar `<Form method="post">` para mutações que navegam ou redirecionam
  (padrão PRG com `redirect`) e `useFetcher()` para mutações inline sem
  mudar a URL; o React Router revalida automaticamente os loaders após a
  `action`.
- Devolver erros de validação estruturados com `data({ fieldErrors }, { status: 422 })`
  e exibir feedback por campo sem perder o preenchimento do formulário.
- Declarar `ErrorBoundary` no `app/root.tsx` e nos segmentos críticos,
  diferenciando `isRouteErrorResponse(error)` (404, 403) de exceções
  inesperadas.
- Configurar sessões em servidor com `createCookieSessionStorage` usando
  `httpOnly: true`, `sameSite: "lax"`, `secure: true` em produção e segredo
  vindo do ambiente de servidor.

## Antipadrões

- Checar permissão apenas no `loader` do layout pai esperando bloquear o
  `loader` da rota filha: no React Router, loaders aninhados executam em
  paralelo no servidor.
- Usar `useEffect` + `fetch` para buscar dados que poderiam vir do `loader`:
  atrasa a renderização, cria waterfall e desperdiça o SSR e a revalidação
  automática.
- Importar módulo de banco ou segredo sem sufixo `.server.ts` em arquivo
  compartilhado com o componente da rota: quebra o build do cliente ou expõe
  código interno.
- Retornar status `200` com `{ error: "..." }` em vez de usar `data(..., { status: 422 })`
  ou `throw data(..., { status: 404 })`: impede tratamento HTTP correto e
  ignora `ErrorBoundary`.
- Duplicar o estado do `loaderData` dentro de `useState` para tentar atualizar
  a tela manualmente após mutação, em vez de deixar o React Router revalidar.

## Validação

- `npx react-router typegen && npx tsc --noEmit` sem erros.
- `npx vitest run --reporter=junit` verde, cobrindo `loader`, `action`
  (caminho feliz, status 422 em entrada inválida, recusa 401/403) e a UI com
  `createRoutesStub`.
- `npx react-router build` concluído sem erro de import de servidor no bundle
  do cliente.
- Acesso direto por URL e recarga completa verificados nas rotas alteradas,
  incluindo comportamento de `ErrorBoundary` e 404.
- Não declarar a rota pronta ou autorizada sem essas comprovações executadas.

## Skills relacionadas

- `specsfy-specialist-react` para composição, hooks, estado e acessibilidade
  dentro das páginas e componentes.
- `specsfy-specialist-vite` para plugins, ambientes e build do Vite sob o
  React Router.
- `specsfy-specialist-cloudflare-workers` quando o deploy alvo for Cloudflare
  Workers com `@cloudflare/vite-plugin`.
- `specsfy-specialist-drizzle` para schema SQL, queries e migrations chamadas
  nos arquivos `.server.ts`.
- `specsfy-specialist-typescript` para tipagem estrita e integração com
  `+types`.
- `specsfy-specialist-application-security` para sessões, cookies, CSRF e
  autorização por objeto.
- `specsfy-specialist-testing` para estratégia geral de testes e jornadas E2E
  com Playwright.

Leia [references/standards.md](references/standards.md) para rotas, loaders,
actions, sessões e deploy, [references/react.md](references/react.md) para
integração com React, mockup e Storybook e
[references/testing.md](references/testing.md) para testes com Vitest e
`createRoutesStub`. Veja o exemplo em `examples/`.
