---
name: specsfy-specialist-hono
description: "Implementar e revisar APIs e backends web com o framework Hono sobre Bun, Node.js ou Cloudflare Workers: rotas encadeadas para inferência de tipos, validação com Zod/Valibot, middlewares tipados, cliente RPC (hono/client hc) para React, testes com app.request e documentação OpenAPI. Use quando o package.json depende de hono e a tarefa toca rotas, middlewares, validadores, contratos RPC ou OpenAPI. Hono é o framework web; para questões do runtime Bun (bun:sqlite, Bun.sql, bun build --compile) use specsfy-specialist-bun; para bindings e wrangler da Cloudflare use specsfy-specialist-cloudflare; para componentes React use specsfy-specialist-react."
---

# Hono

Oriente a aplicação pela versão instalada de `hono` em `package.json` e pelo
runtime alvo (Bun, Node.js com `@hono/node-server` ou Cloudflare Workers).
**Hono é o framework web baseado em Web Standards (`Request`/`Response`).**
Ele não substitui o especialista do runtime: para APIs nativas do Bun use
`specsfy-specialist-bun` e para bindings/wrangler da Cloudflare use
`specsfy-specialist-cloudflare`.

## Quando usar

| Situação | Abra |
| --- | --- |
| Rotas encadeadas, validação (`@hono/zod-validator`), middlewares tipados, `onError`, adaptadores Bun/Node/Workers e OpenAPI | [references/standards.md](references/standards.md) |
| Cliente RPC tipado (`hono/client` `hc<AppType>`) para SPA React, sessão/cookies, CORS, proxy Vite e Storybook | [references/react.md](references/react.md) |
| Testes com `app.request(...)` em Bun test ou Vitest, JUnit XML, banco isolado e fluxo vermelho-verde | [references/testing.md](references/testing.md) |

Não use para:

- APIs específicas do runtime Bun (`bun:sqlite`, `Bun.sql`, `bunfig.toml`,
  `bun build --compile`). Use `specsfy-specialist-bun`.
- Bindings da Cloudflare (D1, KV, R2, Queues, `wrangler.toml`). Use
  `specsfy-specialist-cloudflare`.
- Composição de componentes, hooks e estado React. Use
  `specsfy-specialist-react`; a fronteira de contrato RPC `hc<AppType>` fica
  aqui.
- Modelagem avançada de tipos TypeScript fora do contrato Hono. Use
  `specsfy-specialist-typescript`.

Combine com `specsfy-specialist-bun` ou `specsfy-specialist-cloudflare`
conforme o runtime de execução, e com `specsfy-specialist-react` para o
consumo do cliente RPC nas telas.

## No Specsfy

1. **Fonte de entrada por fase**
   - Em `specsfy-02-backlog`, leia o item em `specs/backlog/` e registre ali
     as decisões e sinais do especialista, além das dúvidas abertas.
   - Em `specsfy-03-specify` e `specsfy-04-validate`, use a
     spec aberta e devolva a conclusão à seção trabalhada pela fase.
   - Em `specsfy-05-tasks`, ajude a sugerir e sincronizar especialistas e modos
     entre o cabeçalho, a seção 8 e as tarefas. Só essa fase escreve a seção 14.
   - Em `specsfy-06-implement`, limite-se à tarefa indicada e ao passo carregado.

   Nas fases com spec, leia a spec aberta indicada pela skill chamadora ou
   localizada por `specsfy status`. Consulte a linha `| Especialistas |`,
   a subseção `#### Especialistas` em `### 8. Plano técnico` e a seção
   pertinente à fase.
   Leia também `.specsfy/STACK.md` e
   `.specsfy/RULES.md` e, quando a tarefa tocar banco ou tela,
   `.specsfy/DATABASE.md` e `INTERFACE.md`.
2. Siga o modo indicado na spec ou na tarefa, no formato
   `Especialista: specsfy-specialist-hono`. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre o runtime alvo
   (Bun, Node ou Workers), os módulos de rotas encadeadas, middlewares,
   validadores e o contrato `AppType` / OpenAPI em `### 8. Plano técnico`, e
   os schemas de entrada/saída em `### 10. Interfaces e contratos`.

## Fluxo

1. Ler [references/standards.md](references/standards.md) e `package.json`
   para confirmar a versão do `hono`, o runtime de destino (Bun, Node ou
   Workers), o validador adotado (`zod` + `@hono/zod-validator`, `valibot` ou
   `@hono/zod-openapi`) e o runner de testes (`bun test` ou `vitest`).
2. Declarar o tipo de ambiente (`type AppEnv = { Bindings: ...; Variables: ... }`)
   e os middlewares de borda (`secureHeaders`, `logger`, `cors` restrito,
   autenticação com `createMiddleware<AppEnv>`) e tratamento central de erros
   (`app.onError` e `app.notFound`).
3. Escrever as rotas em cadeia (`const routes = new Hono<AppEnv>().get(...).post(...)`)
   com validador na assinatura da rota e `export type AppType = typeof routes`,
   preservando a inferência completa para o cliente RPC `hc<AppType>`.
4. Escrever primeiro o teste usando `app.request(...)` seguindo
   [references/testing.md](references/testing.md), observar a falha em
   vermelho e implementar a menor fatia até passar.
5. Integrar o cliente RPC `hc<AppType>` no frontend React conforme
   [references/react.md](references/react.md) (usando `import type` para
   nunca empacotar código de servidor no navegador) e, quando houver clientes
   externos, publicar o documento OpenAPI via `@hono/zod-openapi`.
6. Rodar a suíte de testes (`bun test` ou `vitest run`) e o typecheck
   (`tsc --noEmit`) nos pacotes de servidor e frontend.
7. Registrar impactos operacionais: bindings ou variáveis de ambiente exigidas
   pelo runtime alvo, headers de segurança e rotas de healthcheck (`/healthz`).

## Padrões

- Encadear rotas diretamente no `new Hono()` (ou `.route('/customers', customersRoute)`
  capturando o retorno da cadeia) para que `typeof routes` preserve todos os
  métodos, parâmetros e respostas no cliente RPC `hc<AppType>`.
- Tipar `Bindings` e `Variables` em `new Hono<AppEnv>()` e usar
  `createMiddleware<AppEnv>` para injetar `accountId` / `user` em `c.set(...)`,
  lendo com `c.get(...)` sem casts `as any`.
- Validar corpo, query e parâmetros de rota com `@hono/zod-validator` (ou
  `@hono/valibot-validator`) usando hook de erro padronizado que devolve `422`
  com `{ error, fields }`; nunca ler `await c.req.json()` sem validação.
- Centralizar erros em `app.onError((err, c) => ...)` usando `HTTPException`
  para erros esperados e logando falhas inesperadas sem vazar stack trace ou
  detalhe de banco ao cliente.
- Manter a fábrica `createApp(deps)` independente do entrypoint de rede
  (Bun `export default`, Node `serve({ fetch: app.fetch })`, Workers
  `export default app`), permitindo testar tudo com `app.request(...)` sem
  subir servidor TCP.
- Usar `hc<AppType>` em projetos monorepo TypeScript com SPA React para
  eliminar duplicação de tipos entre backend e frontend; adotar
  `@hono/zod-openapi` quando a API também tiver consumidores externos ou
  documentação pública.
- Não usar `cors({ origin: '*' })` em conjunto com `credentials: true`;
  sempre validar contra origens explícitas da configuração e aplicar
  `secureHeaders()`.

## Antipadrões

- Registrar rotas em instruções separadas (`app.get(...); app.post(...);`) e
  depois tentar inferir `type AppType = typeof app`: o TypeScript perde os
  tipos das rotas e o cliente `hc<AppType>` quebra.
- Importar valores (em vez de `import type { AppType }`) do servidor no
  bundle React: puxa dependências server-only (drivers de banco, segredos)
  para o build do navegador.
- Usar APIs exclusivas de Node (`fs`, `process.env` direto) dentro de rotas
  que precisam rodar em Cloudflare Workers: leia variáveis via `c.env` ou
  adaptador de ambiente (`hono/adapter`).
- Declarar handlers em funções soltas fora de `createFactory()` perdendo o
  tipo dos parâmetros validados (`c.req.valid('json')`).
- Deixar `app.onError` ausente ou devolver `err.message` bruto em erros 500.

## Validação

- `bun test` ou `vitest run` com saída zero após observar o teste novo
  em vermelho, exercitando `app.request(...)` com status, headers e JSON.
- `tsc --noEmit` passando tanto no servidor quanto no cliente React que
  consome `hc<AppType>`.
- Para cada rota alterada: cobrir requisição sem autenticação (`401`),
  acesso a outro tenant (`404`), payload inválido (`422` com `fields`) e
  caminho feliz.
- Quando houver OpenAPI (`@hono/zod-openapi`), validar que `/doc` gera JSON
  OpenAPI 3.1 válido e consistente com os endpoints.
- Não declarar o cliente RPC sincronizado ou a API validada sem `tsc --noEmit`
  e os testes de `app.request` passando.

## Skills relacionadas

- `specsfy-specialist-bun` para o runtime Bun (`bun:sqlite`, `Bun.sql`,
  `bun test`, `bun build --compile`) quando Hono rodar sobre Bun.
- `specsfy-specialist-cloudflare` para Workers, bindings (D1, KV, R2) e
  `wrangler` quando Hono rodar na Cloudflare.
- `specsfy-specialist-react` para componentes, hooks e estado da SPA React
  que consome o cliente `hc<AppType>`.
- `specsfy-specialist-typescript` para modelagem de tipos estritos e
  configuração `tsconfig` em monorepos.
- `specsfy-specialist-application-security` para autenticação, cookies,
  limites de taxa e cabeçalhos HTTP.
- `specsfy-specialist-architecture` no modo `web-api` para contratos HTTP,
  idempotência e paginação.
- `specsfy-specialist-testing` para E2E no navegador com Playwright e testes
  Vitest no frontend.

Consulte [references/standards.md](references/standards.md) para rotas
encadeadas, validação, middlewares, adaptadores de runtime, OpenAPI e fontes
oficiais; [references/react.md](references/react.md) para cliente RPC
`hc<AppType>` no React; e [references/testing.md](references/testing.md) para
`app.request`, JUnit e banco isolado.
