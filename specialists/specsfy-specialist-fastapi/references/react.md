# FastAPI com React

## Arquitetura recomendada: API FastAPI + SPA React (Vite)

O FastAPI gera OpenAPI 3.1 nativamente a partir das anotações de tipo Python
e Pydantic. O padrão recomendado é uma **SPA React com Vite** em `web/`
consumindo a API FastAPI sob `/api` com cliente TypeScript gerado diretamente
do schema OpenAPI.

- Em desenvolvimento: Vite (`http://localhost:5173`) faz proxy de `/api` para
  o FastAPI (`http://127.0.0.1:8000`).
- Em produção: `web/dist/` é servido por proxy reverso/CDN ou montado no
  próprio FastAPI (`StaticFiles` + rota catch-all servindo `index.html` apenas
  fora de `/api/*`).

## Onde ficam páginas e componentes (Specsfy e Storybook)

```text
web/
  src/
    pages/              # Páginas React mapeadas no roteador (campo v2.pages)
    components/         # Componentes reutilizáveis e stories do Storybook
    lib/
      api/
        schema.d.ts     # Tipos gerados de openapi.json
        client.ts       # Cliente tipado (openapi-fetch ou @hey-api/openapi-ts)
  vite.config.ts
```

No fluxo `mockup-first`, os componentes e páginas aprovados em `web/src/pages/`
e no Storybook permanecem intactos; o backend FastAPI entrega os endpoints
`/api/*` com o mesmo contrato de dados.

## Cliente TypeScript gerado do OpenAPI

1. Defina `response_model`, `status_code` e `operation_id` (ou
   `generate_unique_id_function`) nos routers FastAPI para gerar nomes limpos
   de operações e evitar colisões.
2. Exporte o OpenAPI sem precisar subir servidor:

```bash
uv run python -c "import json; from app.main import app; print(json.dumps(app.openapi(), indent=2))" > openapi.json
```

3. Gere o cliente TypeScript em `web/`:

```bash
npx openapi-typescript openapi.json -o web/src/lib/api/schema.d.ts
```

Alternativamente, use `@hey-api/openapi-ts` quando quiser gerar funções de
SDK e hooks além dos tipos. Sempre valide `tsc --noEmit` em `web/` após
regenerar o contrato.

## Autenticação, sessão e CORS

- **Sessão em navegador (mesmo domínio)**: prefira cookie `HttpOnly`, `Secure`
  e `SameSite=Lax` com validação CSRF nas rotas que alteram estado (`POST`,
  `PUT`, `PATCH`, `DELETE`), em vez de guardar JWT em `localStorage`.
- **Origens distintas**: configure `CORSMiddleware` com lista explícita de
  origens (`allow_origins=settings.cors_origins`), `allow_credentials=True` e
  `credentials: "include"` no `fetch` do cliente.

## Proxy no desenvolvimento (`web/vite.config.ts`)

```ts
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});
```

## Fontes oficiais

- FastAPI Generating SDKs / OpenAPI: https://fastapi.tiangolo.com/advanced/generate-clients/
- FastAPI CORS: https://fastapi.tiangolo.com/tutorial/cors/
- Vite Server Proxy: https://vite.dev/config/server-options.html#server-proxy
- openapi-typescript: https://openapi-ts.dev/introduction
