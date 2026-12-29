---
name: specsfy-specialist-tanstack-start
description: "Implementar, revisar e testar aplicações full-stack React com TanStack Start e TanStack Router: rotas tipadas por arquivo, loaders, beforeLoad, createServerFn, middlewares de servidor, SSR, streaming, autorização no servidor e deploy em Node ou Cloudflare Workers. Use quando o projeto depende de @tanstack/react-start ou @tanstack/start. Não use para estado e hooks React independentes do framework: use specsfy-specialist-react. Para bindings e CLI da Cloudflare, use specsfy-specialist-cloudflare-workers."
---

# TanStack Start

## Quando usar

| Situação | Abra |
| --- | --- |
| Rotas em `src/routes/`, `createFileRoute`, `loader`, `beforeLoad`, `createServerFn`, middleware de servidor, SSR, streaming e deploy | [Padrões de TanStack Start](references/standards.md) |
| Entrega de React, contrato de tipos entre servidor e tela, sessão, dev/proxy, páginas e componentes para mockup e Storybook | [React em TanStack Start](references/react.md) |
| Testes unitários e de integração com Vitest, relatório JUnit XML, banco isolado e ciclo RED/GREEN | [Testes em TanStack Start](references/testing.md) |

Não use para:

- Hooks, composição e estado local React que não dependem do roteador nem de
  Server Functions. Use `specsfy-specialist-react`.
- Aplicações Next.js ou React Router em modo framework. Use
  `specsfy-specialist-nextjs` ou `specsfy-specialist-react-router`.
- Configuração pura de SPA Vite sem TanStack Start. Use
  `specsfy-specialist-vite`.
- Bindings Cloudflare (D1, KV, R2, Queues) e CLI `cf`. Use
  `specsfy-specialist-cloudflare-workers`.
- Schema SQL e migrations com Drizzle. Use `specsfy-specialist-drizzle`.

Combine com `specsfy-specialist-typescript` para tipagem de search params e
contratos de servidor, e com `specsfy-specialist-application-security` quando a
tarefa envolver autenticação, autorização por objeto ou upload.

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
   `Especialista: specsfy-specialist-tanstack-start`. O especialista tem um
   modo único.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre na seção 8 as
   rotas em `src/routes/`, as Server Functions (`createServerFn`), os
   middlewares de autorização, o adaptador de deploy (Node, Cloudflare
   Workers ou outro) e a estratégia de invalidação de dados.

## Fluxo

1. Leia [references/standards.md](references/standards.md) e confira
   `package.json`, lockfile, `vite.config.ts` e `src/routes/__root.tsx` para
   identificar a versão instalada de `@tanstack/react-start`, o plugin Vite e
   o destino de deploy.
2. Mapeie a rota em `src/routes/`: parâmetros de caminho, `validateSearch`
   para query string, `beforeLoad` para guarda de acesso, `loader` para dados
   iniciais e estados `pendingComponent`, `errorComponent` e
   `notFoundComponent`.
3. Modele cada operação de servidor com `createServerFn` (`GET` para leitura,
   `POST` para escrita), declarando `.validator(...)` (ou `.inputValidator(...)`
   conforme a versão instalada) e middleware de
   autenticação/autorização no servidor.
4. Escreva o teste em vermelho seguindo [references/testing.md](references/testing.md),
   cobrindo a Server Function (validação, autorização e efeito no banco) e a
   renderização da rota.
5. Implemente a rota e os componentes React conforme
   [references/react.md](references/react.md), mantendo segredos e clientes
   de banco restritos a arquivos de servidor e handlers de `createServerFn`.
6. Invalide dados após mutações (`router.invalidate()` ou invalidação da
   query no TanStack Query quando integrado).
7. Execute typecheck (`tsc --noEmit`), testes com relatório JUnit XML e build
   de produção (`vite build`).

## Padrões

- Tratar toda `createServerFn` como endpoint HTTP público: validar entrada
  com `.validator(...)` e checar autenticação e autorização por objeto dentro
  do middleware ou handler de servidor, nunca confiar só em `beforeLoad` da
  UI.
- Validar `searchParams` na rota com `validateSearch` (por exemplo, schema
  Zod ou Valibot) para garantir URLs tipadas e previsíveis.
- Manter módulos exclusivos de servidor (banco, segredos, SDKs privados) fora
  do código importado pelo bundle do cliente; usar `createServerOnlyFn` ou
  handlers de `createServerFn` para isolar a execução no servidor.
- Declarar `errorComponent`, `notFoundComponent` e `pendingComponent` (ou
  fallback de `Suspense`) nas rotas que buscam dados assíncronos.
- Usar `router.invalidate()` (ou `queryClient.invalidateQueries()` quando
  combinado com TanStack Query) após toda mutação bem-sucedida para manter a
  tela sincronizada com o servidor.
- Evitar editar manualmente `src/routeTree.gen.ts`: o arquivo é gerado pelo
  plugin do TanStack Router no dev e no build.
- Ler variáveis de ambiente sensíveis apenas no servidor (`process.env` ou
  `env` do runtime Workers); só expor no cliente valores com prefixo `VITE_`.

## Antipadrões

- Colocar checagem de permissão apenas em `beforeLoad` sem repetir a
  autorização na `createServerFn`: a função de servidor continua invocável
  diretamente por HTTP.
- Importar cliente Drizzle ou driver Postgres diretamente no corpo de um
  componente de rota fora de `createServerFn` ou `createServerOnlyFn`: vaza
  código de servidor ou quebra o bundle do cliente.
- Editar `routeTree.gen.ts` à mão: a próxima execução de `vite dev` ou
  `vite build` sobrescreve a alteração.
- Usar `useEffect` + `fetch` para dados iniciais da página em vez de
  `loader`: introduz waterfall após hidratação e desperdiça o SSR.
- Ignorar `validateSearch` e ler `window.location.search` manualmente: quebra
  SSR e perde tipagem fim a fim.

## Validação

- `tsc --noEmit` sem erros após geração do `routeTree.gen.ts`.
- `npx vitest run --reporter=junit` verde, cobrindo `createServerFn` (caminho
  feliz, payload inválido e recusa sem autorização) e a rota React.
- `npm run build` (`vite build`) concluído sem erros de bundle server/client
  nem vazamento de módulo de servidor no cliente.
- Navegação direta por URL e recarga completa testadas nas rotas alteradas,
  confirmando SSR sem aviso de hydration.
- Não declarar a rota pronta ou protegida sem essas comprovações executadas.

## Skills relacionadas

- `specsfy-specialist-react` para composição, hooks, estado e acessibilidade
  dentro das páginas e componentes.
- `specsfy-specialist-vite` para configuração de plugins, ambientes e build
  do Vite.
- `specsfy-specialist-cloudflare-workers` quando o deploy alvo for Cloudflare
  Workers com `@cloudflare/vite-plugin` e bindings.
- `specsfy-specialist-drizzle` para schema SQL, queries e migrations chamadas
  pelas Server Functions.
- `specsfy-specialist-typescript` para tipagem avançada de rotas, search
  params e contratos de servidor.
- `specsfy-specialist-application-security` para sessão, CSRF, autorização
  por objeto e proteção de segredos.
- `specsfy-specialist-testing` para estratégia geral de testes e jornadas E2E
  com Playwright.

Leia [references/standards.md](references/standards.md) para rotas, Server
Functions, middlewares e deploy, [references/react.md](references/react.md)
para integração com React, mockup e Storybook e
[references/testing.md](references/testing.md) para testes com Vitest e banco
isolado. Veja o exemplo em `examples/`.
