# Padrões de TanStack Start

Revisado em 2026-12-29 contra a documentação oficial do TanStack Start e
TanStack Router. Confirme sempre as versões e exports exatos no `package.json`
e lockfile do projeto.

## Estrutura recomendada de projeto

```text
.
├── vite.config.ts               # tanstackStart() + react() (+ adaptador de deploy)
├── src/
│   ├── router.tsx               # criação do router e contexto
│   ├── routeTree.gen.ts         # gerado automaticamente pelo plugin
│   ├── routes/
│   │   ├── __root.tsx           # layout raiz, head, scripts e Outlet
│   │   ├── index.tsx
│   │   └── customers/
│   │       └── index.tsx        # rota com loader e componente
│   ├── server/
│   │   ├── middleware/          # middlewares de autenticação e contexto
│   │   └── customers.ts         # createServerFn e acesso a dados
│   └── components/              # componentes reutilizáveis de UI
└── test/
    └── customers.test.ts
```

## Roteamento, `beforeLoad` e `loader`

- `createFileRoute('/customers/')` registra a rota e gera tipos exatos para
  `<Link to="...">`, `params` e `search`.
- Use `validateSearch` para validar e tipar query params na borda da rota.
- Use `beforeLoad` para verificar sessão e redirecionar com `throw redirect({ to: '/login' })`
  antes de executar loaders filhos.
- `loader` roda no servidor na primeira visita (SSR) e no cliente durante
  navegação subsequente, chamando `createServerFn` para buscar dados com
  segurança.
- Declare `pendingComponent`, `errorComponent` e `notFoundComponent` para que
  cada segmento trate carregamento, falha e recurso ausente.

## Server Functions (`createServerFn`) e Middlewares

- `createServerFn({ method: 'GET' | 'POST' })` cria um endpoint RPC tipado
  que o bundler extrai para o servidor.
- Sempre encadeie `.validator(...)` (ou `.inputValidator(...)`, conforme a
  versão instalada no projeto) antes de `.handler(...)` quando a
  função aceitar argumentos.
- Componha `createMiddleware({ type: 'function' })` para injetar usuário
  autenticado, verificar permissões e registrar telemetria sem repetir código
  em cada handler.
- Módulos exclusivos de servidor (driver de banco, segredos, SDKs privados)
  devem ficar isolados em `src/server/` e ser invocados somente de dentro de
  `createServerFn`, `createServerOnlyFn` ou server routes.

## Deploy e adaptadores

- **Node.js / Docker**: build padrão via Vite + servidor Node/Nitro; exponha
  porta configurável e healthcheck.
- **Cloudflare Workers**: combine `tanstackStart()` com
  `@cloudflare/vite-plugin` e `compatibilityFlags: ["nodejs_compat"]` no
  `cloudflare.config.ts` (`compatibility_flags` no `wrangler.*`); acesse
  bindings via `cloudflare:workers` (`import { env } from 'cloudflare:workers'`).

## Segurança e desempenho

- Nunca confie apenas em `beforeLoad` para proteger mutações: toda
  `createServerFn` é um endpoint HTTP acessível diretamente.
- Use `router.invalidate()` após mutações para atualizar loaders ativos.
- Para cache compartilhado entre rotas ou atualizações otimistas complexas,
  integre `@tanstack/react-query` com `routerWithQueryClient` em vez de
  reimplementar cache em `useEffect`.

## Comandos principais

- Desenvolvimento: `npm run dev` (`vite dev`)
- Typecheck: `npx tsc --noEmit`
- Testes: `npx vitest run`
- Build de produção: `npm run build` (`vite build`)

## Fontes oficiais

- TanStack Start: https://tanstack.com/start/latest/docs/framework/react/overview
- Server Functions: https://tanstack.com/start/latest/docs/framework/react/guide/server-functions
- Middleware: https://tanstack.com/start/latest/docs/framework/react/guide/middleware
- TanStack Router: https://tanstack.com/router/latest/docs/framework/react/overview
- Hosting e Deploy (Node e Cloudflare): https://tanstack.com/start/latest/docs/framework/react/guide/hosting
