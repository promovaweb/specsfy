# NestJS com React

## Arquitetura recomendada: API NestJS + SPA React (Vite)

O NestJS não possui adaptador Inertia oficial mantido pelo ecossistema core;
o padrão recomendado e sustentável é uma **SPA React com Vite** em `web/`
consumindo a API REST do NestJS sob o prefixo `/api`.

- Em desenvolvimento: Vite roda em `http://localhost:5173` com `server.proxy`
  encaminhando `/api` para o NestJS (por exemplo `http://localhost:3000`).
- Em produção: o build da SPA (`web/dist/`) é servido por Nginx, Cloudflare
  Pages/Assets ou pelo próprio NestJS via `@nestjs/serve-static` com fallback
  para `index.html` apenas fora de `/api/*`.

## Onde ficam páginas e componentes (Specsfy e Storybook)

```text
web/
  src/
    pages/              # Páginas React mapeadas no roteador (campo v2.pages)
    components/         # Componentes reutilizáveis e stories do Storybook
    lib/
      api/
        schema.d.ts     # Tipos gerados do OpenAPI do NestJS
        client.ts       # Cliente HTTP tipado (openapi-fetch)
  vite.config.ts
```

No fluxo `mockup-first`, os componentes e páginas aprovados em `web/src/pages/`
e no Storybook permanecem intactos; o backend NestJS implementa os endpoints
`/api/*` cujo payload corresponde ao contrato de tipos aprovado no mockup.

## Contrato de tipos entre servidor e tela

1. Anote DTOs e controllers no NestJS com `@nestjs/swagger` (`@ApiOkResponse`,
   `@ApiCreatedResponse`, `@ApiProperty`).
2. Exporte o schema OpenAPI num script Node sem subir porta de rede:

```ts
// scripts/export-openapi.ts
const app = await NestFactory.create(AppModule, { logger: false });
const document = SwaggerModule.createDocument(app, config);
writeFileSync('openapi.json', JSON.stringify(document, null, 2));
await app.close();
```

3. Gere os tipos TypeScript em `web/src/lib/api/schema.d.ts` com
   `openapi-typescript openapi.json -o web/src/lib/api/schema.d.ts` e consuma
   com `openapi-fetch`. Assim, qualquer mudança no DTO do NestJS quebra o
   `tsc --noEmit` do frontend imediatamente.

## Autenticação e sessão com a SPA

- **Preferência para aplicação web no mesmo domínio**: cookie `HttpOnly`,
  `Secure`, `SameSite=Lax` (ou `Strict`) contendo sessão assinada ou token,
  com proteção CSRF (header customizado ou token double-submit) nas rotas de
  escrita. Evite gravar JWT em `localStorage`.
- **Quando a SPA e a API estiverem em subdomínios distintos**: configure
  `app.enableCors({ origin: allowedOrigins, credentials: true })` com lista
  fechada de origens e `credentials: 'include'` no `fetch`. Nunca combine
  `origin: '*'` com `credentials: true`.

## Proxy no desenvolvimento (`web/vite.config.ts`)

```ts
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
  },
});
```

Com o proxy ativo no Vite, o navegador enxerga API e SPA na mesma origem em
desenvolvimento, mantendo cookies `SameSite=Lax` funcionando sem CORS frouxo.

## Fontes oficiais

- NestJS OpenAPI: https://docs.nestjs.com/openapi/introduction
- NestJS CORS: https://docs.nestjs.com/security/cors
- NestJS Serve Static: https://docs.nestjs.com/recipes/serve-static
- Vite Server Proxy: https://vite.dev/config/server-options.html#server-proxy
- openapi-typescript: https://openapi-ts.dev/introduction
