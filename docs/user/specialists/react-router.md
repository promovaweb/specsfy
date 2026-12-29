# React Router (modo framework)

O especialista React Router orienta aplicações full-stack React em modo
framework, com `react-router.config.ts`, `app/routes.ts`, `loader`, `action`,
typegen em `+types`, `ErrorBoundary`, sessões em cookies e deploy em Node ou
Cloudflare Workers.

## Quando usar

- O projeto depende de `@react-router/dev` ou possui `react-router.config.ts`.
- A tarefa cria ou altera rotas, `loader`, `action`, `clientLoader`,
  `clientAction`, `ErrorBoundary`, sessões ou configuração de SSR/prerender.
- Você precisa integrar formulários com `<Form>` ou `useFetcher` e manter
  tipos gerados sincronizados com `react-router typegen`.

Hooks e estado local React ficam com [React](react.md). SPAs simples sem
modo framework ficam com [Vite](vite.md).

## Como ele trabalha

1. Confirma versões instaladas, `react-router.config.ts` (`ssr`, `prerender`),
   `app/routes.ts` e adaptador de deploy.
2. Gera e usa os tipos de `react-router typegen` (`+types/<rota>`).
3. Isola lógica de banco e segredos em arquivos `.server.ts` e valida entrada
   e autorização dentro de cada `loader` e `action`.
4. Escreve o teste em vermelho com Vitest (`loader`/`action` e
   `createRoutesStub`) antes da implementação.
5. Implementa a rota com `<Form>` ou `useFetcher` e `ErrorBoundary`.
6. Valida com `react-router typegen`, `tsc --noEmit`, `vitest run` (com JUnit
   XML) e `react-router build`.

## Padrões aplicados

- Tipos de rota sempre vindos de `./+types/<rota>` (`Route.LoaderArgs`,
  `Route.ActionArgs`, `Route.ComponentProps`).
- Módulos de servidor com sufixo `.server.ts`.
- Autorização verificada em cada `loader` e `action` protegidos, sem presumir
  bloqueio pelo layout pai.
- Erros de validação devolvidos com `data({ fieldErrors }, { status: 422 })`.
- Sessões em cookie `HttpOnly`, `SameSite=Lax` e `Secure` em produção.

## Erros que ele evita

- Confiar só no `loader` do layout pai para proteger rotas filhas que rodam em
  paralelo.
- Buscar dados iniciais em `useEffect` em vez de `loader`.
- Importar cliente de banco sem `.server.ts` em código compartilhado.
- Devolver status 200 em erro de validação ou recurso ausente.

## Como conferir o resultado

- `npx react-router typegen && npx tsc --noEmit` passa sem erros.
- `npx vitest run --reporter=junit` passa para `loader`, `action` e UI.
- `npx react-router build` conclui sem vazar módulos de servidor no cliente.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-react-router --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [React](react.md) cuida de componentes, hooks e estado.
- [Vite](vite.md) configura plugins, ambientes e build.
- [Cloudflare Workers](cloudflare-workers.md) cuida de bindings e deploy na
  Cloudflare.
- [Drizzle](drizzle.md) modela schemas SQL e migrations.

## Referência técnica

As instruções completas ficam em
[SKILL.md](../../../specialists/specsfy-specialist-react-router/SKILL.md),
com [standards.md](../../../specialists/specsfy-specialist-react-router/references/standards.md),
[react.md](../../../specialists/specsfy-specialist-react-router/references/react.md),
[testing.md](../../../specialists/specsfy-specialist-react-router/references/testing.md)
e o exemplo em `examples/`.
