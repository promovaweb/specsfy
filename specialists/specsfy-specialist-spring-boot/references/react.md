# Spring Boot com React

## Arquitetura recomendada: SPA React (Vite) servida pelo Spring Boot

O padrão mais direto para manter um único artefato executável (`.jar`) em
produção é desenvolver a SPA React com Vite em `web/` e servir o build
estático (`web/dist/`) a partir de `src/main/resources/static/` no Spring
Boot.

- **Em desenvolvimento**: Vite (`http://localhost:5173`) faz proxy de `/api`
  para o Spring Boot (`http://127.0.0.1:8080`), mantendo mesma origem.
- **Em produção**: o pipeline de build (ou plugin Maven/Gradle como
  `frontend-maven-plugin` / task Gradle) executa `npm run build` em `web/` e
  copia `web/dist/` para `src/main/resources/static/`. Um controller de
  fallback encaminha rotas sem extensão e fora de `/api/**` e `/actuator/**`
  para `forward:/index.html`.

```java
@Controller
public class SpaForwardController {
    @RequestMapping(value = "/{path:[^\\.]*}")
    public String forward() {
        return "forward:/index.html";
    }
}
```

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
são preservadas; o Spring Boot implementa `/api/**` respeitando o contrato de
tipos aprovado.

## Contrato de tipos via OpenAPI (`springdoc-openapi`)

1. Adicione `springdoc-openapi-starter-webmvc-ui` e anote os controllers e
   DTOs quando necessário.
2. Exporte `/v3/api-docs` (em teste de contrato ou plugin
   `springdoc-openapi-maven-plugin` / `springdoc-openapi-gradle-plugin`) para
   `openapi.json`.
3. Gere os tipos em `web/src/lib/api/schema.d.ts` com
   `npx openapi-typescript openapi.json -o web/src/lib/api/schema.d.ts` e
   valide com `tsc --noEmit` em `web/`.

## Autenticação, sessão, CSRF e CORS

- **Mesmo domínio (SPA servida em `static/` ou atrás do mesmo proxy)**: use
  sessão Spring Security com cookie `HttpOnly`, `Secure` e `SameSite=Lax` +
  `CookieCsrfTokenRepository.withHttpOnlyFalse()` e
  `SpaCsrfTokenRequestHandler` enviando o header `X-XSRF-TOKEN`.
- **Origens distintas**: configure `CorsConfigurationSource` no
  `SecurityFilterChain` com `setAllowedOrigins(List.of(...))` e
  `setAllowCredentials(true)` sem wildcard `*`.

## Proxy no desenvolvimento (`web/vite.config.ts`)

```ts
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
    },
  },
});
```

## Fontes oficiais

- Spring Security SPA CSRF: https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html#csrf-integration-javascript-spa
- Spring Boot Static Content: https://docs.spring.io/spring-boot/reference/web/servlet.html#web.servlet.spring-mvc.static-content
- springdoc-openapi: https://springdoc.org/
- Vite Server Proxy: https://vite.dev/config/server-options.html#server-proxy
