# Hono

O especialista Hono orienta APIs e backends web construídos com o **framework
Hono** sobre Bun, Node.js ou Cloudflare Workers. Ele cobre rotas encadeadas
para inferência de tipos, validação com Zod/Valibot, middlewares tipados,
cliente RPC (`hc<AppType>`) para o React, testes em memória com `app.request`
e documentação OpenAPI.

## Quando usar

- O projeto tem `hono` em `package.json`.
- A tarefa cria ou altera rotas, middlewares (`createMiddleware`), validadores
  (`@hono/zod-validator`), `app.onError`, cliente RPC `hc<AppType>` ou
  documentação OpenAPI (`@hono/zod-openapi`).
- Você precisa compartilhar contratos de API com segurança de tipos entre o
  servidor Hono e a SPA React.

Hono é o **framework web**. Para recursos nativos do runtime Bun (`bun:sqlite`,
`Bun.sql`, `bun build --compile`) use [Bun](bun.md); para bindings e `wrangler`
na Cloudflare use [Cloudflare](cloudflare.md); para componentes React use
[React](react.md).

## Como ele trabalha

1. Confirma em `package.json` a versão do `hono`, o runtime de destino (Bun,
   Node ou Workers), o validador adotado e o runner de testes (`bun test` ou
   `vitest`).
2. Define `AppEnv` (`Bindings` e `Variables`), middlewares tipados
   (`secureHeaders`, `logger`, autenticação) e tratamento central de erros
   (`app.onError` e `app.notFound`).
3. Encadeia as rotas em `createApp(deps)` e exporta `export type AppType = typeof routes`
   para habilitar o cliente RPC tipado.
4. Escreve primeiro o teste com `app.request(...)` (ou `testClient(app)`),
   observa a falha em vermelho e implementa a menor fatia até passar.
5. Integra o cliente `hc<AppType>` na SPA React em `web/` usando
   `import type`, mantendo o bundle do cliente livre de código de servidor.
6. Publica OpenAPI via `@hono/zod-openapi` quando houver consumidores externos.
7. Executa a suíte de testes e `tsc --noEmit` no servidor e no frontend.

## Padrões aplicados

- Rotas sempre encadeadas para preservar a inferência de tipos em `AppType`.
- `createApp(deps)` desacoplado do entrypoint do runtime, testado direto com
  `app.request(...)` sem abrir porta TCP.
- Validação declarativa com `@hono/zod-validator` (ou Valibot) retornando `422`
  padronizado com `{ error, fields }`.
- `app.onError` e `app.notFound` centralizados, sem vazar stack trace nem
  detalhes de banco.
- `hc<AppType>` importado com `import type` na SPA React.
- Cookies `HttpOnly` + `SameSite=Lax` + `hono/csrf` na mesma origem, e CORS
  restrito a origens explícitas quando necessário.

## Erros que ele evita

- Registrar rotas em linhas separadas (`app.get(...); app.post(...);`),
  quebrando a inferência de tipos do cliente RPC `hc<AppType>`.
- Importar o arquivo do servidor sem `import type` no frontend React.
- Usar APIs exclusivas de Node.js em rotas destinadas a Cloudflare Workers.
- Ler `await c.req.json()` sem validador de schema.
- Combinar `cors({ origin: '*' })` com `credentials: true`.

## Como conferir o resultado

- `bun test` ou `vitest run` (com saída JUnit XML quando configurado) passa
  após observar o teste novo em vermelho.
- `tsc --noEmit` passa no servidor e na SPA React que consome `hc<AppType>`.
- Testes de `app.request` cobrem `401`, `404` entre tenants, `422`, `409` e
  caminho feliz.
- Quando OpenAPI estiver ativo, `/doc` gera schema OpenAPI 3.1 válido.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-hono --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [Bun](bun.md) cuida do runtime Bun (`bun:sqlite`, `Bun.sql`, `bun test`,
  `bun build --compile`).
- [Cloudflare](cloudflare.md) cuida de Workers, bindings (D1, KV, R2) e
  `wrangler`.
- [React](react.md) cuida dos componentes, hooks e estado da SPA em `web/`.
- [TypeScript](typescript.md) cuida da tipagem estrita e `tsconfig`.
- [Segurança de Aplicações](application-security.md) aprofunda autenticação,
  cookies, rate limit e cabeçalhos HTTP.
- [Arquitetura](architecture.md) no modo `web-api` define contratos HTTP,
  idempotência e paginação.
- [Testes](testing.md) cobre Playwright E2E e Vitest no frontend.

## Referência técnica

As instruções completas que o agente segue estão no
[SKILL.md do especialista](../../../specialists/specsfy-specialist-hono/SKILL.md),
com detalhes de padrões, cliente RPC no React e testes na pasta `references/`.
