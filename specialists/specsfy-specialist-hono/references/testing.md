# Testes no Hono

## Testes sem abrir porta TCP (`app.request`)

O Hono implementa Web Standards nativamente, permitindo testar toda a pilha
(roteamento, middlewares, validação, `onError` e resposta JSON) chamando
`app.request(...)` diretamente em memória:

```ts
const res = await app.request("/api/customers", {
  method: "POST",
  headers: { "content-type": "application/json", "x-account-id": "10" },
  body: JSON.stringify({ name: "Ada", email: "ada@example.com" }),
});
```

Quando o app usa `Bindings` do Cloudflare Workers, passe o objeto `env` no
terceiro argumento: `app.request("/api/customers", init, testEnv)`.

## Comandos e relatório legível por máquina (JUnit XML)

- **Em Bun (`bun test`)**:
  ```bash
  bun test --reporter=junit --reporter-outfile=tmp/junit.xml
  ```
- **Em Node.js / Workers (`vitest`)**:
  ```bash
  npx vitest run --reporter=default --reporter=junit --outputFile=tmp/junit.xml
  ```
- Formato no catálogo do Specsfy: `junit-xml`.

## Fluxo vermelho-verde

1. Escreva o teste chamando `app.request(...)` (ou `testClient(app)` de
   `hono/testing` para testar também o contrato RPC tipado).
2. Execute o arquivo de teste focado e observe a falha em vermelho pelo
   motivo esperado.
3. Implemente a rota, middleware ou validador mínimo até ficar verde.
4. Execute a suíte completa e `tsc --noEmit` no servidor e no cliente React.

## Banco isolado em testes

- Injete o repositório ou conexão do banco na fábrica `createApp(deps)` para
  usar banco isolado nos testes:
  - SQLite em memória (`:memory:`) em testes rápidos;
  - PostgreSQL em `TEST_DATABASE_URL` dedicada com transação revertida ou
    limpeza entre testes;
  - Em Cloudflare Workers com D1, use `@cloudflare/vitest-pool-workers` com
    migrations aplicadas em ambiente isolado do Miniflare.
- Nunca aponte testes para o banco de desenvolvimento ou produção.

## Cobertura mínima por recurso

- Requisição sem autenticação (`401`) e acesso a recurso de outro tenant (`404`).
- Payload inválido (`422` com mapa `fields`) e JSON malformado (`400`).
- Caminho feliz verificando status, `content-type`, JSON e persistência.
- Rota inexistente sob `/api/*` devolvendo `404` JSON pelo `app.notFound`.
