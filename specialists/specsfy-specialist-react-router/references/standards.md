# Padrões de React Router (modo framework)

Revisado em 2026-12-29 contra a documentação oficial do React Router em modo
framework. Confirme sempre as versões instaladas no `package.json` e lockfile
do projeto.

## Estrutura recomendada de projeto

```text
.
├── react-router.config.ts       # ssr: true | false, prerender
├── vite.config.ts               # reactRouter() + tsconfigPaths() (+ cloudflare())
├── app/
│   ├── root.tsx                 # Layout, Links, Meta, Scripts, ErrorBoundary
│   ├── routes.ts                # mapa explícito de rotas (index, route, layout)
│   ├── routes/
│   │   └── customers.tsx        # loader, action, meta, ErrorBoundary, componente
│   ├── server/
│   │   ├── session.server.ts    # createCookieSessionStorage
│   │   └── customers.server.ts  # regras de negócio e banco
│   └── components/              # blocos reutilizáveis de UI
└── test/
    └── customers.test.tsx
```

## Modos de renderização

- **SSR (`ssr: true`)**: padrão para aplicações autenticadas, painéis e dados
  dinâmicos por requisição. `loader` e `action` executam no servidor.
- **SPA (`ssr: false`)**: gera bundle cliente com `clientLoader` e
  `clientAction`, útil quando o backend vive em outro serviço.
- **Prerender (`prerender: [...]`)**: pré-renderiza rotas estáticas no build
  junto com rotas dinâmicas em SSR.

## Loaders, Actions e Typegen

- Rode `react-router typegen` (também executado em `react-router dev` e
  `react-router build`) e importe `import type { Route } from "./+types/customers";`.
- Em `loader({ request, params, context }: Route.LoaderArgs)`, leia sessão e
  autorize antes de consultar o banco. Como loaders de rotas pai e filha
  executam em paralelo, cada rota protegida precisa garantir sua própria
  autorização (ou usar middleware de servidor quando habilitado na versão do
  projeto).
- Em `action({ request, params, context }: Route.ActionArgs)`, parseie
  `await request.formData()`, valide o payload, devolva
  `data({ fieldErrors }, { status: 422 })` em erro de formulário ou
  `redirect(...)` após sucesso.
- Arquivos `.server.ts` são removidos automaticamente do bundle do cliente
  pelo compilador do React Router.

## Deploy

- **Node.js / Docker**: build com `react-router build` e execução com
  `react-router-serve ./build/server/index.js` ou servidor HTTP próprio.
- **Cloudflare Workers**: combine `reactRouter()` com `@cloudflare/vite-plugin`
  e acesse bindings pelo `context.cloudflare.env` (ou `cloudflare:workers`).

## Comandos principais

- Desenvolvimento: `npx react-router dev`
- Geração de tipos: `npx react-router typegen`
- Typecheck: `npx tsc --noEmit`
- Testes: `npx vitest run`
- Build de produção: `npx react-router build`

## Fontes oficiais

- React Router Framework Mode: https://reactrouter.com/start/framework/routing
- Data Loading (`loader` / `clientLoader`): https://reactrouter.com/start/framework/data-loading
- Actions (`action` / `clientAction`): https://reactrouter.com/start/framework/actions
- Type Safety (`+types`): https://reactrouter.com/explanation/type-safety
- Sessions e Cookies: https://reactrouter.com/explanation/sessions-and-cookies
- Error Boundaries: https://reactrouter.com/how-to/error-boundary
- Testing (`createRoutesStub`): https://reactrouter.com/start/framework/testing
