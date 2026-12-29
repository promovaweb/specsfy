# TanStack Start

O especialista TanStack Start orienta aplicações full-stack React baseadas em
TanStack Router e Vite, com rotas tipadas por arquivo, `loader`, `beforeLoad`,
`createServerFn`, middlewares de servidor, SSR com streaming e deploy em Node
ou Cloudflare Workers.

## Quando usar

- O projeto depende de `@tanstack/react-start` ou `@tanstack/start`.
- A tarefa cria ou altera rotas em `src/routes/`, validação de `searchParams`,
  `beforeLoad`, `loader`, `createServerFn` ou middlewares de servidor.
- Você precisa configurar SSR, invalidação de dados após mutação ou deploy em
  Node ou Cloudflare Workers.

Hooks e estado local React ficam com o especialista [React](react.md).
Bindings e CLI da Cloudflare ficam com
[Cloudflare Workers](cloudflare-workers.md).

## Como ele trabalha

1. Confirma versões instaladas, `vite.config.ts`, `src/routes/__root.tsx` e o
   adaptador de deploy.
2. Mapeia a rota com `validateSearch`, `beforeLoad`, `loader` e os componentes
   de `pending`, `error` e `notFound`.
3. Define `createServerFn` com `.validator(...)` e middleware de autenticação e
   autorização no servidor.
4. Escreve o teste em vermelho com Vitest antes da implementação.
5. Implementa a rota e os componentes React mantendo módulos de banco e
   segredos isolados no servidor.
6. Valida com `tsc --noEmit`, `vitest run` (com JUnit XML) e `vite build`.

## Padrões aplicados

- Toda `createServerFn` valida entrada e autoriza no servidor como endpoint
  HTTP público.
- `validateSearch` tipa e valida query strings na rota.
- Segredos e clientes de banco ficam restritos a `src/server/` e handlers de
  servidor; apenas variáveis `VITE_*` vão ao cliente.
- `router.invalidate()` atualiza dados após mutações.
- `routeTree.gen.ts` nunca é editado à mão.

## Erros que ele evita

- Proteger rota só em `beforeLoad` e deixar `createServerFn` sem autorização.
- Importar cliente de banco fora de função de servidor e quebrar o bundle do
  cliente.
- Buscar dados iniciais da página em `useEffect` em vez de `loader`.
- Editar `src/routeTree.gen.ts` manualmente.

## Como conferir o resultado

- `tsc --noEmit` passa sem erros.
- `npx vitest run --reporter=junit` passa cobrindo caminho feliz, payload
  inválido e recusa de acesso.
- `vite build` conclui sem vazamento de código de servidor para o cliente.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-tanstack-start --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [React](react.md) cuida de componentes, hooks e estado.
- [Vite](vite.md) configura plugins, ambientes e build.
- [Cloudflare Workers](cloudflare-workers.md) cuida de bindings e deploy na
  Cloudflare.
- [Drizzle](drizzle.md) modela schemas SQL e migrations.

## Referência técnica

As instruções completas ficam em
[SKILL.md](../../../specialists/specsfy-specialist-tanstack-start/SKILL.md),
com [standards.md](../../../specialists/specsfy-specialist-tanstack-start/references/standards.md),
[react.md](../../../specialists/specsfy-specialist-tanstack-start/references/react.md),
[testing.md](../../../specialists/specsfy-specialist-tanstack-start/references/testing.md)
e o exemplo em `examples/`.
