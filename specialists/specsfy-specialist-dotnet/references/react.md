# ASP.NET Core com React

## Arquitetura recomendada: Template React com Vite + API ASP.NET Core

O padrão oficial da Microsoft (`dotnet new react` / template SPA com Vite)
mantém a SPA React em `web/` (ou `client/`) com Vite e a API ASP.NET Core
servindo `/api/*`.

- Em desenvolvimento: Vite (`http://localhost:5173`) faz proxy de `/api` para
  o Kestrel (`http://localhost:5000` ou `https://localhost:5001`), ou o
  ASP.NET Core inicia o Vite via `Microsoft.AspNetCore.SpaProxy`.
- Em produção: o build de `web/dist/` é copiado para `wwwroot/` no
  `dotnet publish` e servido por `app.UseDefaultFiles()`, `app.UseStaticFiles()`
  e `app.MapFallbackToFile("index.html")` (que não intercepta rotas `/api/*`
  quando mapeadas antes).

## Onde ficam páginas e componentes (Specsfy e Storybook)

```text
web/
  src/
    pages/              # Páginas React mapeadas no roteador (campo v2.pages)
    components/         # Componentes reutilizáveis e stories do Storybook
    lib/
      api/
        schema.d.ts     # Tipos TypeScript gerados do OpenAPI
        client.ts       # Cliente tipado (openapi-fetch)
  vite.config.ts
```

No fluxo `mockup-first`, as páginas e stories aprovadas em `web/src/pages/`
não são reescritas: o ASP.NET Core entrega os endpoints `/api/*` compatíveis
com o contrato de dados aprovado.

## Contrato de tipos entre servidor e tela

1. Anote endpoints Minimal API com `TypedResults` (ou `ProducesResponseType`
   em controllers) e habilite `AddOpenApi()` + `MapOpenApi("/openapi/v1.json")`.
2. Exporte o documento OpenAPI no build (via `Microsoft.Extensions.ApiDescription.Server`
   no `.csproj` ou baixando `/openapi/v1.json` em CI) e gere os tipos em `web/`:

```bash
npx openapi-typescript openapi.json -o web/src/lib/api/schema.d.ts
```

3. Consuma os endpoints na SPA com `openapi-fetch` e rode `tsc --noEmit` em
   `web/` para detectar quebras de contrato imediatamente.

## Autenticação, sessão e CORS

- **Mesmo domínio (proxy Vite em dev + `wwwroot` ou proxy reverso em prod)**:
  use cookies `HttpOnly`, `Secure`, `SameSite=Lax` (ASP.NET Core Identity ou
  Cookie Auth) com validação antiforgery (`X-XSRF-TOKEN`) nas rotas de escrita.
- **Origens distintas**: configure `AddCors` com política nomeada
  (`WithOrigins(allowedOrigins).AllowCredentials().AllowAnyHeader().AllowAnyMethod()`)
  e aplique `app.UseCors("SpaPolicy")` antes de `UseAuthorization()`. Nunca
  combine `AllowAnyOrigin()` com `AllowCredentials()`.

## Proxy no desenvolvimento (`web/vite.config.ts`)

```ts
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
    },
  },
});
```

## Fontes oficiais

- ASP.NET Core com React e Vite: https://learn.microsoft.com/en-us/visualstudio/javascript/tutorial-asp-net-core-with-react
- OpenAPI em tempo de build: https://learn.microsoft.com/en-us/aspnet/core/fundamentals/openapi/aspnetcore-openapi
- CORS no ASP.NET Core: https://learn.microsoft.com/en-us/aspnet/core/security/cors
- Vite Server Proxy: https://vite.dev/config/server-options.html#server-proxy
