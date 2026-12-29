# Next.js

O especialista Next.js orienta aplicações Next.js com App Router, Server
Components por padrão, Server Actions, Cache Components (`"use cache"`,
`cacheLife`, `cacheTag`), `proxy.ts`, autorização no servidor e deploy
próprio (Node/Docker), na Vercel ou em Cloudflare Workers.

## Quando usar

- O projeto depende de `next` ou tem `next.config.*`.
- A tarefa altera uma rota, um layout ou um Server ou Client Component.
- A tarefa cria ou altera uma Server Action, um route handler, o cache, o
  `proxy.ts` ou o deploy (Node/Docker, Vercel ou Cloudflare Workers).
- Você precisa investigar requisições em cascata, hydration mismatch ou um
  cache que mostra conteúdo antigo ou de outro usuário.

Hooks, estado e composição que não dependem do framework ficam com o
especialista [React](react.md). Bindings e CLI da Cloudflare ficam com
[Cloudflare Workers](cloudflare-workers.md).

## Como ele trabalha

1. Confirma a versão instalada no manifesto, o router (App Router), o
   runtime, o destino de deploy (Node standalone/Docker, Vercel ou Workers) e
   as flags em `next.config.*`.
2. Descreve a rota alterada com `loading`, `error` e `not-found` e define a
   fronteira entre servidor e cliente. `params`, `searchParams`, `cookies()`
   e `headers()` são assíncronos e usam `await`.
3. Mantém componentes no servidor e marca `"use client"` apenas no componente
   folha que usa hooks, eventos ou APIs do navegador.
4. Declara cache, revalidação e tags de cada fonte de dado com `"use cache"`,
   `cacheLife` e `cacheTag`.
5. Valida entrada e confere autenticação e autorização por objeto dentro de
   cada Server Action e route handler, invalidando cache com `updateTag` ou
   `revalidateTag(tag, "max")`.
6. Planeja metadata, streaming com `loading.js` e `Suspense`, imagens, fontes
   e recuperação de erros.
7. Executa typecheck, lint separado (ESLint ou Biome), testes e `next build`
   e confere no runtime real do host alvo.

## Padrões aplicados

- Interatividade isolada no componente folha, sem arrastar a árvore inteira
  para `"use client"`.
- Segredos, clientes de banco e módulos `server-only` nunca entram em Client
  Components.
- Cada fonte de dado tem contrato explícito de cache (`"use cache"`,
  `cacheLife`, `cacheTag`) ou execução dinâmica.
- Toda mutation invalida o cache afetado com `updateTag` ou
  `revalidateTag(tag, "max")`.
- Toda Server Action autentica, autoriza por objeto e valida payload no
  servidor.
- `proxy.ts` guarda apenas lógica curta de rede (redirect, header, cookie).
- Deploy próprio usa `output: "standalone"` e cache handler compartilhado em
  múltiplas réplicas; deploy em Workers usa `vinext` (padrão recomendado pela
  Cloudflare, em beta; validar com `npx vinext check`) ou
  `@opennextjs/cloudflare` para quem já usa OpenNext.

## Erros que ele evita

- `"use client"` no topo de `layout.tsx` ou `page.tsx`.
- Cascata de requisições aninhadas sem paralelismo.
- Mutation sem revalidação ou `revalidateTag("tag")` com um único argumento.
- `middleware.ts` novo quando a versão instalada usa `proxy.ts`.
- Segredo em `NEXT_PUBLIC_*` ou variável sem prefixo usada no cliente.
- Server Action sem autorização no servidor.

## Como conferir o resultado

- `next build`, lint separado e `tsc --noEmit` passam, com o relatório de
  rotas (`○`, `●`, `ƒ`, `◐`) alinhado ao cache declarado.
- `loading`, `error`, `not-found`, redirects e autorização foram testados por
  acesso direto e chamada direta à Server Action.
- Cache hit, cache miss e invalidação foram comprovados sem vazamento entre
  usuários.
- Bundle do cliente e Web Vitals (LCP, INP, CLS) foram medidos em rotas
  sensíveis.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-nextjs --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [React](react.md) cuida de hooks, estado e composição.
- [Cloudflare Workers](cloudflare-workers.md) cuida do deploy em Workers via
  `vinext` (padrão recomendado, em beta) ou `@opennextjs/cloudflare` e dos
  bindings.
- [Cloudflare](cloudflare.md) cuida de DNS, cache de zona, WAF e Tunnel.
- [Drizzle](drizzle.md) modela schemas SQL e migrations.
- [Componentes de UI](ui-components.md) e [Interface](interface.md) cuidam da
  biblioteca visual e da composição das páginas.
- [Segurança de Aplicações](application-security.md) revisa Server Actions e
  route handlers.
- [Observabilidade](observability.md) investiga Web Vitals e TTFB.
- [TypeScript](typescript.md) e [Tailwind CSS](tailwind-css.md) completam
  tipagem e estilo.

## Referência técnica

As instruções completas ficam em
[SKILL.md](../../../specialists/specsfy-specialist-nextjs/SKILL.md) e
[standards.md](../../../specialists/specsfy-specialist-nextjs/references/standards.md).
