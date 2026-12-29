# Padrões e referências Next.js

Revisado em 2026-12-29 contra a documentação oficial do Next.js App Router
(Cache Components, `"use cache"`, `cacheLife`, `cacheTag`, `updateTag`,
`revalidateTag`, `proxy.ts`, Server Actions e opções de deploy). Confirme
sempre a versão instalada no `package.json` e lockfile do projeto.

## Fronteiras Server/Client

- Toda página e layout no App Router é Server Component por padrão: pode ler
  banco, arquivo e segredos sem enviar JavaScript ao navegador.
- `"use client"` marca a raiz de uma subárvore Client; coloque-o no
  componente folha mais específico possível (botão interativo, formulário),
  nunca em `layout.tsx` ou `page.tsx` inteiros.
- Um Server Component pode importar e renderizar um Client Component
  passando props serializáveis; o inverso não é permitido diretamente (passe
  o Server Component como `children`).
- Nenhum módulo que toque segredo, driver de banco ou SDK `server-only` pode
  ser importado, direta ou transitivamente, por um arquivo `"use client"`.
- `params`, `searchParams`, `cookies()`, `headers()` e `draftMode()` são
  assíncronos no App Router atual: use `await` e envolva acessos dinâmicos em
  `<Suspense>` quando não devem bloquear o shell estático.

## Data fetching e cache (Cache Components)

- No modelo Cache Components (`cacheComponents: true`), código e UI estáticos
  entram no HTML pré-renderizado sem `"use cache"`. Dados dinâmicos sem cache
  e APIs de requisição executam por pedido.
- Para cache explícito, declare `"use cache"` na função assíncrona ou
  componente, configure a duração com `cacheLife("hours"|"days"|"max")` e a
  tag com `cacheTag("posts")`.
- Argumentos e variáveis capturadas do escopo entram na chave de cache; para
  dados por usuário ou tenant, inclua o identificador como argumento. Quando
  a função lê `cookies`, `headers` ou `searchParams`, use `"use cache:
  private"`; para cache compartilhado entre instâncias, `"use cache: remote"`.
- Após qualquer mutation que afete dado cacheado, invalide antes de retornar:
  - `updateTag(tag)` em Server Action para read-your-writes imediato;
  - `revalidateTag(tag, "max")` para stale-while-revalidate;
  - `refresh()` para atualizar apenas dado não cacheado;
  - `revalidatePath(path)` para invalidar um caminho específico.
  Evite `revalidateTag(tag)` com um único argumento (formato depreciado).
- Busque dados próximos do componente consumidor em paralelo (`Promise.all`
  ou boundaries `<Suspense>` independentes) para evitar waterfalls.

## Server Actions, Route Handlers e Autorização

- Trate toda Server Action (`"use server"`) e Route Handler como endpoint
  HTTP público: qualquer cliente pode invocá-los diretamente.
- Autentique, verifique autorização por objeto e tenant (nunca só "usuário
  logado") e valide o payload (por exemplo, com Zod/Valibot) no servidor
  antes de qualquer consulta ou escrita.
- Retorne erros estruturados e serializáveis sem vazar stack trace ou SQL.

## Streaming e recuperação de erro

- Use `loading.js` e `<Suspense>` para segmentos lentos entregando o shell
  estático primeiro (Partial Prerendering / streaming SSR).
- Use `error.js` para erro de segmento, `not-found.js` com `notFound()` para
  recurso ausente e `catchError` (`next/error`) quando precisar de boundary
  no nível de componente.

## `proxy.ts` e runtime

- `proxy.ts` (função `proxy`, runtime Node.js) substitui `middleware.ts` para
  redirect, rewrite, header, cookie e feature flag curtos.
- `proxy.ts` não substitui autenticação/autorização no servidor nem aplica
  `"use cache"` ou `"use server"`. Lógica de domínio pertence a Server
  Components, Server Actions e Route Handlers.

## Destinos de deploy

| Destino | Como configurar | Pontos de atenção |
| --- | --- | --- |
| Deploy próprio (Node / Docker) | `output: "standalone"` no `next.config.*`, imagem multi-stage enxuta | Em múltiplas réplicas, configure `cacheHandler` compartilhado (ex.: Redis) e mantenha `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` consistente entre instâncias |
| Vercel | Build e runtime gerenciados diretamente pela plataforma | Confirme limites de duração de função, regiões e variáveis por ambiente (Preview vs Production) |
| Cloudflare Workers | `vinext` (caminho padrão recomendado pela Cloudflare, em beta; valide com `npx vinext check`) ou `@opennextjs/cloudflare` (mantido para quem já usa OpenNext) | Respeite limites de CPU/memória de Workers e bindings (R2/KV/D1 para cache e dados); combine com `specsfy-specialist-cloudflare-workers` |

## Checklist de produção

- Rodar `next build` e conferir o relatório de rotas (`○`, `●`, `ƒ`, `◐`)
  contra o contrato de cache definido.
- Rodar lint fora do build (ESLint ou Biome), `next typegen` e `tsc --noEmit`.
- Conferir variáveis de ambiente exigidas em runtime, otimização de imagens e
  fontes, e cabeçalhos de segurança (CSP, HSTS) no host ou borda.
- Testar no destino real de deploy (streaming, cache handler, Server Actions
  e limites de tempo).

## Fontes oficiais

- App Router: https://nextjs.org/docs/app
- Server e Client Components: https://nextjs.org/docs/app/getting-started/server-and-client-components
- Data fetching: https://nextjs.org/docs/app/getting-started/fetching-data
- Caching e Cache Components: https://nextjs.org/docs/app/getting-started/caching
- `cacheComponents`: https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents
- `use cache`: https://nextjs.org/docs/app/api-reference/directives/use-cache
- Revalidating: https://nextjs.org/docs/app/getting-started/revalidating
- `revalidateTag`: https://nextjs.org/docs/app/api-reference/functions/revalidateTag
- `updateTag`: https://nextjs.org/docs/app/api-reference/functions/updateTag
- Server Functions (`"use server"`): https://nextjs.org/docs/app/api-reference/directives/use-server
- Error handling: https://nextjs.org/docs/app/getting-started/error-handling
- `catchError`: https://nextjs.org/docs/app/api-reference/functions/catchError
- Metadata API: https://nextjs.org/docs/app/api-reference/functions/generate-metadata
- Proxy: https://nextjs.org/docs/app/getting-started/proxy
- Self-Hosting: https://nextjs.org/docs/app/guides/self-hosting
- Authentication: https://nextjs.org/docs/app/guides/authentication
- Production checklist: https://nextjs.org/docs/app/guides/production-checklist
