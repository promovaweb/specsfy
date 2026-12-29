# React com Hono (RPC tipado)

## Arquitetura recomendada: SPA React em `web/` + `hc<AppType>`

A principal vantagem de combinar Hono com React em TypeScript é o cliente
RPC **`hc<AppType>`** (`hono/client`), que infere rotas, parâmetros, corpos e
tipos de resposta direto do código do servidor sem etapa de geração de código:

```ts
import { hc } from "hono/client";
import type { AppType } from "../../src/app";

export const api = hc<AppType>("/");
```

- **Regra crítica de build**: importe sempre com `import type { AppType }` no
  frontend para garantir que zero código de servidor entre no bundle Vite.
- **Onde ficam páginas e componentes**:
  - Páginas da SPA: `web/src/pages/`
  - Componentes reutilizáveis e stories do Storybook: `web/src/components/`
  - Cliente RPC tipado: `web/src/lib/api.ts`
  - Mockup Specsfy: `mockup/data/`, `mockup/shared.ts` e `mockup/routes.json`

## Produção, sessão, CORS e proxy no desenvolvimento

- **Desenvolvimento local**: rode o servidor Hono (ex.: porta `3000`) e o
  Vite em `web/` (porta `5173`) com `server.proxy` encaminhando `/api` para
  `http://127.0.0.1:3000`. O cliente `hc<AppType>("/")` usa caminhos
  relativos na mesma origem.
- **Produção**:
  - Em **Bun** ou **Node.js**: sirva `web/dist/` com `serveStatic` do adaptador
    do runtime (`hono/bun` ou `@hono/node-server/serve-static`) e fallback para
    `web/dist/index.html` apenas fora de `/api/*`.
  - Em **Cloudflare Workers**: use Static Assets do Workers (`assets` no
    `wrangler.toml`) com `not_found_handling = "single-page-application"` e
    `run_worker_first = ["/api/*"]`.
- **Autenticação e sessão**: na mesma origem, use `getCookie`/`setCookie` de
  `hono/cookie` com `httpOnly: true`, `sameSite: "Lax"`, `secure: true` em
  produção e proteção CSRF (`hono/csrf`) em mutações.
- **CORS**: configure `cors` de `hono/cors` apenas quando outro domínio
  precisar chamar a API, sempre com origens explícitas de configuração.

## Storybook e mockup no Specsfy

- Configure o Storybook em `web/.storybook/` apontando para
  `web/src/components/**/*.stories.tsx` com o mesmo `vite.config.ts` e CSS do
  Tailwind.
- Mantenha as chamadas `api.api.customers.$get()` em hooks/camada de dados,
  separadas dos componentes visuais que recebem props para o mockup e as
  stories.
