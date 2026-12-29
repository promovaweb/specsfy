# Padrões e referências Hono

Confirme sempre a versão de `hono` e dos pacotes `@hono/*` em `package.json`,
além do runtime alvo (Bun, Node.js ou Cloudflare Workers). O Hono usa Web
Standards (`Request`, `Response`, `Headers`) para manter o mesmo código de
rotas portável entre runtimes.

## Estrutura do projeto

| Caminho | Responsabilidade |
| --- | --- |
| `src/app.ts` | Fábrica `createApp(deps)` com middlewares, `onError`, rotas encadeadas e `export type AppType` |
| `src/index.ts` | Adaptador do runtime alvo (Bun `export default`, Node `@hono/node-server` ou Workers `export default`) |
| `src/middleware/` | Middlewares tipados com `createMiddleware<AppEnv>` (auth, logger, tenant) |
| `src/routes/<dominio>.ts` | Sub-apps Hono com rotas encadeadas e schemas de validação |
| `src/schemas/` | Schemas Zod/Valibot compartilháveis entre validação e OpenAPI |
| `web/` | SPA React com Vite consumindo `hc<AppType>` |
| `tests/` | Testes via `app.request(...)` |

## Decisões recomendadas e quando trocar

| Área | Escolha recomendada | Quando trocar |
| --- | --- | --- |
| Validação de entrada | `zod` + `@hono/zod-validator` | Use `valibot` + `@hono/valibot-validator` quando o tamanho mínimo de bundle em Workers for prioridade. |
| Contrato com frontend React | Cliente RPC tipado `hc<AppType>` (`hono/client`) | Use `@hono/zod-openapi` + `openapi-typescript` quando a API tiver clientes externos em outras linguagens ou repositórios separados. |
| Runtime | Bun (`export default { port, fetch: app.fetch }`) ou Cloudflare Workers (`export default app`) | Use `@hono/node-server` quando a infraestrutura exigir Node.js LTS. |

## Regras por superfície

### Rotas encadeadas e RPC

- Construa cada grupo de rotas encadeado para preservar o tipo:
  ```ts
  const customers = new Hono<AppEnv>()
    .get("/", listHandler)
    .post("/", zValidator("json", createSchema, validationHook), createHandler);

  const routes = app.route("/api/customers", customers);
  export type AppType = typeof routes;
  ```
- Evite quebrar a cadeia com chamadas soltas `app.get(...)` quando o projeto
  exportar `AppType` para o `hc`.

### Middlewares e ambiente tipado

- Declare `type AppEnv = { Bindings: EnvBindings; Variables: { accountId: number } }`.
- Use `secureHeaders()` de `hono/secure-headers` e `logger()` de `hono/logger`
  (ou logger estruturado próprio em JSON).
- Use `env(c)` de `hono/adapter` quando o mesmo código precisar ler variáveis
  em Bun, Node e Cloudflare Workers.

### Tratamento de erros

- Registre `app.onError((err, c) => ...)` tratando `HTTPException` (`err.getResponse()`)
  e erros de domínio antes de cair em `500` genérico.
- Registre `app.notFound((c) => c.json({ error: "not found" }, 404))` para
  garantir JSON consistente em rotas `/api/*` inexistentes.

### OpenAPI

- Quando a API precisar de especificação OpenAPI 3.1, use `OpenAPIHono` e
  `createRoute` de `@hono/zod-openapi`, expondo `/doc` com `app.doc("/doc", ...)`
  (protegido ou desabilitado em produção se a API for estritamente interna).

## Comandos

| Finalidade | Comando |
| --- | --- |
| Desenvolvimento (Bun) | `bun --hot src/index.ts` |
| Desenvolvimento (Workers) | `wrangler dev` |
| Testes (Bun) | `bun test` |
| Testes (Node / Vitest) | `npx vitest run` |
| Checagem de tipos | `bun x tsc --noEmit` (ou `npx tsc --noEmit`) |

## Fontes oficiais

- [Documentação do Hono](https://hono.dev/docs/)
- [Hono RPC (`hono/client`)](https://hono.dev/docs/guides/rpc)
- [Validação no Hono](https://hono.dev/docs/guides/validation)
- [Testes com `app.request`](https://hono.dev/docs/guides/testing)
- [Middlewares integrados](https://hono.dev/docs/middleware/builtin/cors)
- [Zod OpenAPI (`@hono/zod-openapi`)](https://hono.dev/examples/zod-openapi)
- [Adaptador Node.js (`@hono/node-server`)](https://hono.dev/docs/getting-started/nodejs)
- [Hono no Bun](https://hono.dev/docs/getting-started/bun)
- [Hono em Cloudflare Workers](https://hono.dev/docs/getting-started/cloudflare-workers)
