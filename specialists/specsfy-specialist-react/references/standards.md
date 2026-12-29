# Padrões e referências React

Revisado em 2026-12-29 contra a documentação oficial do React 19 (Actions,
`<Activity>`, `useEffectEvent`, `<ViewTransition>`, Fragment refs) e React
Compiler. Confirme sempre a versão exata no `package.json` e lockfile do
projeto antes de usar APIs recentes.

## Como o React se liga a cada servidor

Os componentes reutilizáveis ficam desacoplados do transporte (recebem dados
e callbacks por props). Apenas a camada de página/rota conhece o servidor:

| Modelo de servidor | Como a tela recebe dados | Como envia mutações | Especialista parceiro |
| --- | --- | --- | --- |
| SPA com Vite + API (Go, Rust, FastAPI, Workers, Node) | `fetch` tipado ou TanStack Query com cache e invalidação | `fetch` / `useMutation` / `useActionState` com validação | `specsfy-specialist-vite` + especialista da API |
| Inertia (Laravel PHP/Go/Rust, Rails, Django) | Props enviadas pelo servidor via `usePage()` / props da página | `useForm()` ou `<Form>` do Inertia com redirect e flash | `specsfy-specialist-inertia` + especialista do backend |
| Next.js App Router | Server Components (async) passando props serializáveis a Client Components folha | Server Actions (`"use server"`) com `useActionState` e `updateTag` | `specsfy-specialist-nextjs` |
| TanStack Start | `loader` + `Route.useLoaderData()` com `createServerFn` | `createServerFn({ method: 'POST' })` + `router.invalidate()` | `specsfy-specialist-tanstack-start` |
| React Router (modo framework) | `loader` + `loaderData` tipado por `+types` | `<Form method="post">` ou `useFetcher()` + `action` com revalidação automática | `specsfy-specialist-react-router` |
| Cloudflare Workers + React | `@cloudflare/vite-plugin` servindo SPA + `/api/*` na mesma origem (ou SSR via framework) | `fetch('/api/...')` ou mutação do framework | `specsfy-specialist-cloudflare-workers` |

## Onde o estado deve morar

| Situação | Onde colocar |
| --- | --- |
| Só um componente lê e escreve | `useState` local nesse componente |
| Dois componentes irmãos precisam do mesmo valor | Elevar ao ancestral comum mais próximo, não ao topo da árvore |
| Muitos componentes distantes leem, poucos escrevem | `useReducer` + `Context` isolado por responsabilidade |
| Dado pertence ao servidor (lista, registro, sessão) | Loader do framework, Inertia ou biblioteca de data fetching (não duplicar em `useState`) |
| Transição com múltiplos eventos relacionados | `useReducer` como máquina de estados explícita |

## Actions e formulários (React 19)

- `useActionState(action, initialState)` gerencia estado retornado, erros por
  campo e booleano `isPending` para ações assíncronas ligadas a `<form action={...}>`.
- `useFormStatus()` (de `react-dom`) lê o estado `pending` do formulário pai
  a partir de um componente filho de botão, sem precisar repassar props.
- `useOptimistic(state, updateFn)` mostra o estado otimista imediato durante
  uma Transition/Action e reverte automaticamente se a ação falhar.
- `use(promise | context)` lê promessas em conjunto com `<Suspense>` e
  permite ler Context condicionalmente.

## Effects e Effect Events

`useEffect` sincroniza um componente com um sistema **fora** do React (DOM,
subscription, WebSocket, `localStorage`, timers). Não use para:

- Computar valor a partir de props/state já disponíveis: calcule no render.
- Resetar estado quando uma prop muda: troque a `key` do componente.
- Encadear `setState` que dispara outro effect: mova para o handler ou Action.
- Buscar dados sem cancelamento: todo fetch em effect precisa de
  `AbortController` para evitar race condition; prefira loader do framework
  ou biblioteca de data fetching.

`useEffectEvent` cria uma função que lê os valores mais recentes de props e
state sem entrar no array de dependências do effect. Use apenas para lógica
que não deve reconectar a subscription; nunca para omitir dependência real.

## Listas, Context e Concorrência

- `key` vem do dado (id estável), nunca do índice do array quando itens podem
  ser inseridos, removidos ou reordenados, e nunca gerada no render
  (`Math.random()`, `crypto.randomUUID()`).
- Um `Context.Provider` cobre a menor árvore necessária e separa valores de
  alta frequência (texto digitado) de valores estáveis (tema).
- `useTransition`/`startTransition` e `useDeferredValue` mantêm digitação e
  cliques responsivos durante atualizações pesadas.
- `<Activity mode="hidden">` preserva estado e DOM enquanto destrói effects
  de abas e painéis ocultos (garanta cleanup em `<video>`, `<audio>`,
  `<iframe>`).
- `<ViewTransition>` anima entrada, saída e transição dentro de uma
  Transition (`startTransition`, `useDeferredValue` ou revelação de
  `Suspense`).

## React Compiler e Memoização

- Com React Compiler habilitado no build (plugin Babel/Vite ou opção nativa
  do framework), o compilador memoiza automaticamente componentes e valores
  que seguem as Rules of React.
- Não adicione `React.memo`, `useMemo` ou `useCallback` por hábito: mantenha
  memoização manual apenas com medição de profiler ou em código fora do
  escopo do compilador.
- Mantenha componentes puros durante o render (sem mutar props, objetos
  recebidos ou variáveis externas) para que o React Compiler otimize sem
  bailout.

## Testes

- Teste pela experiência observável: texto visível, papel ARIA, valor de
  input, foco e transições, nunca por detalhes internos de hooks.
- Cubra todos os estados modelados (nominal, loading, empty, error, stale,
  optimistic) e a recuperação de erro.
- Trate warnings do React no console (keys, ordem de hooks, hydration) como
  falha de teste.

## Fontes oficiais

- React: https://react.dev/
- React 19: https://react.dev/blog/2024/12/05/react-19
- React 19.2 (Activity e useEffectEvent): https://react.dev/blog/2025/10/01/react-19-2
- React 19.3 (ViewTransition e Fragment refs): https://react.dev/blog/2026/09/09/react-19-3
- React Compiler: https://react.dev/learn/react-compiler
- Managing State: https://react.dev/learn/managing-state
- You Might Not Need an Effect: https://react.dev/learn/you-might-not-need-an-effect
- useActionState: https://react.dev/reference/react/useActionState
- useFormStatus: https://react.dev/reference/react-dom/hooks/useFormStatus
- useOptimistic: https://react.dev/reference/react/useOptimistic
- useEffectEvent: https://react.dev/reference/react/useEffectEvent
- Activity: https://react.dev/reference/react/Activity
- ViewTransition: https://react.dev/reference/react/ViewTransition
- Testing Library guiding principles: https://testing-library.com/docs/guiding-principles/
- WAI-ARIA APG: https://www.w3.org/WAI/ARIA/apg/
