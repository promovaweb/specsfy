---
name: specsfy-specialist-nextjs
description: "Implementar e revisar aplicações Next.js com App Router, Server e Client Components, Server Actions, Cache Components (use cache, cacheLife, cacheTag), proxy.ts, autorização no servidor, metadata e deploy próprio (Node/Docker), Vercel ou Cloudflare Workers. Use quando houver dependência next ou next.config.* e a tarefa tocar rota, layout, Server Action, cache, proxy ou runtime. Para hooks, estado e composição React independentes de framework, use specsfy-specialist-react. Confirme sempre o router e a versão no manifesto do projeto."
---

# Next.js

## Quando usar

- Acionar quando o projeto depende de `next`/`next.config.*` e a tarefa envolve
  rota, layout, Server/Client Component, Server Action, route handler, Cache
  Components, `proxy.ts`, metadata ou deploy (próprio em Node/Docker, Vercel
  ou Cloudflare Workers).
- Acionar também para diagnosticar waterfalls de dados, hydration mismatch
  ou cache servindo dado obsoleto ou entre usuários.
- Não acionar para hooks, estado ou composição de componentes que não dependem
  do framework; usar `specsfy-specialist-react` nesse caso e voltar aqui só
  para a fronteira server/client.
- Combinar com `specsfy-specialist-application-security` quando a rota expõe
  mutation, upload ou dado sensível, com `specsfy-specialist-cloudflare-workers`
  quando o destino de deploy for Workers (`vinext` ou OpenNext), com
  `specsfy-specialist-drizzle` para acesso a banco tipado e com
  `specsfy-specialist-observability` quando o sintoma for Web Vitals ou TTFB
  fora do SLO.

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
   `.specsfy/RULES.md` e, quando a rota renderizar tela, `INTERFACE.md`.
2. Siga o modo indicado na spec ou na tarefa, no formato
   `Especialista: specsfy-specialist-nextjs`. Sem indicação, confirme pelo
   "Quando usar" acima se o projeto depende de `next` antes de propor rota.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre router,
   fronteira server/client, cache, revalidação da rota e destino de deploy
   (Node/Docker, Vercel ou Cloudflare Workers) em `Arquitetura e módulos` na
   seção 8. Quando a fase tratar mudança de contrato de dados, use
   `### 10. Interfaces e contratos`.

## Fluxo

1. Confirmar a versão instalada do Next.js no `package.json`/lockfile, o
   router (App Router recomendado; Pages Router apenas em manutenção), o
   runtime (Node vs Edge), o destino de deploy (próprio com `output:
   "standalone"`, Vercel ou Cloudflare Workers) e as flags em `next.config.*`.
2. Mapear a rota alterada: layout, `loading`, `error`, `not-found` e a
   fronteira entre dado (server) e interação (client). No App Router atual,
   `params`, `searchParams`, `cookies()`, `headers()` e `draftMode()` são
   assíncronos e exigem `await`.
3. Manter componentes Server por padrão; marcar `"use client"` apenas no
   componente folha que precisa de hook, evento ou API do navegador, nunca
   no layout ou na página inteira por conveniência.
4. Definir explicitamente cache, revalidação e tags de cada fonte de dado.
   Com Cache Components (`cacheComponents`), código e UI estáticos entram no
   HTML pré-renderizado sem `"use cache"`, enquanto dados dinâmicos e APIs da
   requisição rodam por pedido. Para cache explícito, usar `"use cache"` na
   função ou componente com `cacheLife` e `cacheTag`.
5. Validar entrada e verificar autenticação e autorização por objeto dentro
   de cada Server Action e route handler, como endpoint HTTP público.
6. Projetar metadata, streaming (`loading.js`/`Suspense`), imagens, fontes e
   recuperação de erro (`error.js`, `not-found.js`, `catchError`).
7. Executar typecheck, lint separado (ESLint ou Biome), testes e `next build`,
   e validar no runtime real do host alvo (Node standalone/Docker, Vercel ou
   Workers), não apenas no `next dev`.

## Padrões

- Não mover a árvore inteira para `"use client"` para contornar erro de hook;
  isolar a interatividade no componente folha certo.
- Nunca importar segredo, cliente de banco ou módulo `server-only` em um
  Client Component: o bundler pode incluí-lo no JavaScript enviado ao
  navegador.
- Colocar o fetching próximo de quem consome o dado; medir e eliminar
  waterfalls sequenciais evitáveis com `Promise.all` ou `<Suspense>`
  paralelos.
- Tratar cache como contrato explícito por rota: declarar se cada fonte de
  dado é estática, cacheada com `"use cache"` + `cacheLife` + `cacheTag`, ou
  dinâmica em tempo de requisição.
- Revalidar imediatamente após qualquer mutation que afete dado cacheado:
  `revalidateTag(tag, "max")` para stale-while-revalidate, `updateTag(tag)` em
  Server Action para read-your-writes e `refresh()` para dado não cacheado.
- Proteger toda Server Action e route handler no servidor: autenticar,
  autorizar por objeto (e por tenant) e validar payload antes de qualquer
  efeito colateral, porque o endpoint pode ser chamado fora da UI.
- Usar `proxy.ts` (runtime Node.js) apenas para lógica curta de rede
  (redirect, rewrite, header, cookie e feature flag), nunca como substituto
  de autorização no servidor nem para lógica pesada de banco.
- Documentar o destino de deploy e suas exigências: `output: "standalone"` e
  cache handler compartilhado em deploy próprio (Node/Docker), configuração
  nativa na Vercel, ou `vinext` (caminho padrão recomendado pela Cloudflare,
  em beta; validar com `npx vinext check` antes de produção) e
  `@opennextjs/cloudflare` (mantido para quem já usa OpenNext) em Cloudflare
  Workers.

## Antipadrões

- `"use client"` no topo de `layout.tsx` ou `page.tsx` só porque um filho
  precisa de interatividade: arrasta a subárvore inteira para o cliente.
- Buscar o mesmo dado em múltiplos componentes aninhados em cascata sem
  deduplicação ou paralelismo.
- Mutar dado via Server Action sem revalidar a tag correspondente, ou usar
  `revalidateTag("posts")` com um único argumento (formato depreciado).
- Criar `middleware.ts` novo quando a versão instalada usa `proxy.ts` com
  função `proxy`.
- Assumir cache implícito para dados dinâmicos de `fetch` sob Cache
  Components sem declarar `"use cache"`.
- Referenciar variável de ambiente sem prefixo `NEXT_PUBLIC_` em Client
  Component, ou colocar segredo em `NEXT_PUBLIC_*`.
- Tratar uma Server Action como privada por estar ligada a um botão na UI e
  pular autenticação/autorização no servidor.
- Ignorar diferenças entre deploy próprio (múltiplas réplicas precisando de
  cache compartilhado), Vercel e Workers (limites de runtime e bindings).

## Validação

- `next build` completo com leitura do relatório de rotas (`○` estático, `●`
  SSG, `ƒ` dinâmico, `◐` Partial Prerender e colunas `Revalidate`/`Expire`)
  conferindo com a intenção declarada no passo 4 do Fluxo.
- Lint executado separadamente (ESLint ou Biome), pois `next build` não roda
  lint, além de `next typegen` e `tsc --noEmit`.
- `loading`, `error`, `not-found`, redirects e autorização exercitados com
  acesso direto por URL e chamadas diretas a Server Actions sem sessão ou de
  outro tenant.
- Cache hit, cache miss e invalidação comprovados, sem vazamento entre
  usuários ou sessões por chave de cache mal escopada.
- Bundle do cliente e Web Vitals (LCP, INP, CLS) medidos quando a rota for
  sensível a performance.
- Não declarar uma rota server-first, autorizada ou com cache correto sem
  essa comprovação; linguagem absoluta sem prova é proibida.

## Skills relacionadas

- `specsfy-specialist-interface` aprofunda WCAG, foco e tecnologia
  assistiva nas rotas e Client Components.
- `specsfy-specialist-react` para hooks, estado, efeitos e composição
  independentes do framework: use em conjunto para qualquer Client Component
  não trivial.
- `specsfy-specialist-ui-components` e `specsfy-specialist-interface`
  para a biblioteca visual e a composição de página, antes de decidir a
  fronteira server/client aqui.
- `specsfy-specialist-application-security` para autorização, upload e dado
  sensível em Server Actions e route handlers.
- `specsfy-specialist-observability` para investigar Web Vitals,
  TTFB ou regressão de performance com metodologia própria.
- `specsfy-specialist-typescript` para tipar params de rota, payload de
  Server Action e retorno de data fetching de forma segura.
- `specsfy-specialist-drizzle` para schema SQL, queries tipadas e migrations
  chamadas nos Server Components e Server Actions.
- `specsfy-specialist-mcp` quando a rota servir um servidor MCP: contrato
  Streamable HTTP, OAuth e primitivas ficam lá; rota e runtime do framework
  continuam aqui.
- `specsfy-specialist-tailwind-css` e `specsfy-specialist-ui-components` para a
  camada de estilo e os componentes visuais renderizados dentro de cada
  Server/Client Component.
- `specsfy-specialist-cloudflare-workers` para publicar Next.js em Workers
  (`vinext` beta como padrão recomendado ou `@opennextjs/cloudflare`),
  bindings e CLI `cf`.
- `specsfy-specialist-cloudflare` para DNS, proxy, cache de zona, WAF, Access
  e Tunnel na borda da aplicação.
- `specsfy-specialist-testing` executa a jornada no navegador e a unidade do
  módulo que comprovam o comportamento da rota.

Leia [references/standards.md](references/standards.md) para fronteiras
server/client, cache, Server Actions, streaming, autorização, alvos de deploy
e checklist de produção, com fontes oficiais.
