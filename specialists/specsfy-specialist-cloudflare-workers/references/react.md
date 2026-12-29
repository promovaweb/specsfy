# React em Cloudflare Workers

## Como a stack entrega React

Existem dois caminhos principais para servir React em Cloudflare Workers:

1. **SPA com Vite e `@cloudflare/vite-plugin` (padrão para Worker + API)**:
   o Vite compila o bundle React em assets estáticos e sobe o runtime real do
   Worker (`workerd`) no mesmo servidor de desenvolvimento (`vite dev` /
   `cf dev`). Configure `assets: { notFoundHandling: "single-page-application", runWorkerFirst: ["/api/*"] }`
   em `cloudflare.config.ts` (ou `not_found_handling` e `run_worker_first` em
   `wrangler.jsonc`).
2. **SSR com framework React sobre Workers**: TanStack Start, React Router
   (modo framework) ou Next.js (`vinext` em beta, caminho padrão recomendado
   pela Cloudflare, ou `@opennextjs/cloudflare` para quem já usa OpenNext).
   Nestes casos, o especialista do framework governa rotas e rendering, e este
   especialista governa bindings, limites e deploy.

## Contrato de tipos entre servidor e tela

- Compartilhe tipos de domínio e payloads de API em `src/shared/` (por
  exemplo, `src/shared/customers.ts`), sem importar bindings do Worker
  (`D1Database`, `KVNamespace`) nem hooks React nesse módulo.
- Valide toda entrada no servidor antes de gravar no D1 ou KV (por exemplo,
  com Zod ou Valibot) e devolva erros estruturados em JSON
  (`{ error: string, fieldErrors?: Record<string, string> }`) com status HTTP
  semântico (`400`, `401`, `403`, `404`, `422`).
- Quando usar Hono RPC ou frameworks com loaders/server functions, derive os
  tipos da resposta diretamente da assinatura do servidor para impedir deriva
  entre Worker e cliente.

## Autenticação e sessão

- Prefira cookies `HttpOnly`, `Secure` e `SameSite=Lax` (ou `Strict` quando
  não houver fluxo OAuth cross-site) assinados com segredo do Worker ou
  armazenados em D1/KV/Durable Object.
- Evite guardar tokens de sessão em `localStorage` para reduzir exposição a
  XSS.
- Proteja mutações via cookie verificando origem (`Origin`/`Sec-Fetch-Site`)
  ou token CSRF conforme `specsfy-specialist-application-security`.

## CORS e proxy no desenvolvimento

- Com `@cloudflare/vite-plugin`, o frontend React e o Worker rodam na **mesma
  origem** em `cf dev` / `vite dev`: não há necessidade de proxy manual nem de
  abrir `Access-Control-Allow-Origin: *`.
- Só habilite CORS explícito quando outro domínio legítimo consumir a API do
  Worker; nesse caso, declare lista explícita de origens permitidas por
  ambiente e trate `OPTIONS` com cabeçalhos exatos.

## Páginas e componentes para mockup e Storybook do Specsfy

- Organize telas em `src/client/pages/` (ou `app/routes/` / `src/routes/`
  quando houver framework SSR) e componentes reutilizáveis em
  `src/client/components/`.
- Mantenha componentes de apresentação desacoplados de `fetch()` direto:
  receba dados e callbacks por props para que o Storybook e os dados de
  `mockup/` exercitem os estados `default`, `empty`, `loading` e `error` sem
  precisar de bindings Cloudflare ativos.
- Ao integrar o servidor real na fase de backend, a camada de página busca os
  dados do Worker (`/api/...`) respeitando exatamente o contrato de tipos
  aprovado no mockup.

## Fontes oficiais

- Cloudflare Vite Plugin: https://developers.cloudflare.com/workers/vite-plugin/
- Static Assets Routing: https://developers.cloudflare.com/workers/static-assets/routing/
- React: https://react.dev/
