# Cloudflare Workers

O especialista Cloudflare Workers orienta aplicações full-stack e APIs no
runtime Workers, combinando React com `@cloudflare/vite-plugin`, bindings
nativos (D1, KV, R2, Queues, Durable Objects e Workflows), assets estáticos,
segredos por ambiente, observabilidade e testes com o pool oficial do Vitest.
Projetos novos ou com `cloudflare.config.ts` usam o CLI `cf`; projetos com
`wrangler.*` seguem com `wrangler`.

## Quando usar

- O projeto tem `cloudflare.config.ts`, `wrangler.jsonc`/`wrangler.toml` ou
  depende de `cf`, `@cloudflare/vite-plugin` ou `wrangler`.
- A tarefa envolve rotas do Worker, assets e SPA, bindings (D1, KV, R2,
  Queues, Durable Objects, Workflows), `compatibilityDate` (ou
  `compatibility_date`), segredos, migrations D1, logs ou testes com
  `@cloudflare/vitest-plugin` (ou `@cloudflare/vitest-pool-workers` em legados).
- Você precisa escolher como publicar Next.js (`vinext` em beta, caminho
  padrão recomendado pela Cloudflare, ou OpenNext para quem já usa), TanStack
  Start, React Router, Hono, Rust (`workers-rs`), Python ou Containers (Go,
  Rails e outros) na Cloudflare.

DNS, cache de zona, R2 fora da aplicação, WAF, Access e Tunnel ficam com o
especialista [Cloudflare](cloudflare.md).

## Como ele trabalha

1. Inspeciona manifesto, lockfile, `cloudflare.config.ts` ou `wrangler.*`,
   data de compatibilidade e bindings reais do projeto.
2. Seleciona o CLI certo (`cf` para projeto novo ou com `cloudflare.config.ts`;
   `wrangler` para projeto com `wrangler.*`, usando `cf migrate` só quando a
   migração for aprovada) e confirma a estratégia de framework e React.
3. Modela os bindings pelo padrão de acesso (D1, KV, R2, Queues, Durable
   Objects, Workflows) e separa variáveis públicas de segredos.
4. Escreve o teste em vermelho com `@cloudflare/vitest-plugin` (ou
   `@cloudflare/vitest-pool-workers` em legados) usando armazenamento isolado
   do Miniflare antes do código de produção.
5. Implementa o Worker, as migrations D1 e o contrato tipado com React,
   respeitando os limites de CPU e 128 MB de memória por isolate.
6. Valida localmente com `vitest run` (incluindo JUnit XML), `cf build` e
   `cf deploy --dry-run`. Nunca publica sem pedido explícito da pessoa.

## Padrões aplicados

- `cf` com `cloudflare.config.ts` (camelCase, `defineConfig` e `bindings` de
  `cf/config`) para projetos novos; `wrangler` com `wrangler.jsonc`/`wrangler.toml`
  (snake_case) preservado em projetos existentes.
- `compatibilityDate` (`compatibility_date` no `wrangler.*`) fixa e atualizada
  apenas com testes verdes.
- Segredos em `cf workers secrets` ou `.dev.vars` fora do Git, nunca em
  `bindings.text()`, `vars` nem em `VITE_*`.
- SPA React configurada com `notFoundHandling: "single-page-application"` e
  `runWorkerFirst: ["/api/*"]` no `cloudflare.config.ts` (`not_found_handling`
  e `run_worker_first` no `wrangler.*`).
- Migrations D1 versionadas e aplicadas localmente com
  `cf d1 migrations apply <database-id> --local` (usando o ID do banco D1, não
  nome nem binding).
- Streams (`ReadableStream`) para arquivos grandes no R2, evitando estouro de
  128 MB de memória.
- Publicação sempre autorizada pela pessoa; validação automatizada para em
  `cf deploy --dry-run`.

## Erros que ele evita

- Executar `cf deploy` ou `wrangler deploy` sem autorização explícita.
- Misturar chaves snake_case do `wrangler.jsonc` dentro de
  `cloudflare.config.ts` ou passar nome/binding em `cf d1 migrations`.
- Guardar segredo em `bindings.text()`, `vars` ou variável pública `VITE_*`.
- Usar KV como banco transacional ou fila concorrente.
- Omitir `runWorkerFirst` (`run_worker_first` no `wrangler.*`) e devolver
  `index.html` com status 200 em erro de API.
- Carregar arquivo grande do R2 inteiro em memória e provocar erro 1101.

## Como conferir o resultado

- `npx vitest run --reporter=junit` passa com D1 e bindings isolados.
- `cf build` e `cf deploy --dry-run` passam sem publicar nada na conta.
- `cf workers types && tsc --noEmit` (ou `wrangler types && tsc --noEmit`)
  passa para Worker e cliente React.
- Nenhum segredo foi gravado em arquivos versionados.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-cloudflare-workers --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [Cloudflare](cloudflare.md) cuida de DNS, cache de zona, R2 fora da
  aplicação, WAF, Access e Tunnel.
- [Vite](vite.md) configura bundler, ambientes e proxy de SPAs React.
- [React](react.md) governa componentes, hooks e estado da interface.
- [Drizzle](drizzle.md) modela schemas SQL e migrations sobre D1.
- [Next.js](nextjs.md), [TanStack Start](tanstack-start.md) e
  [React Router](react-router.md) governam cada framework web publicado em
  Workers.

## Referência técnica

As instruções completas ficam em
[SKILL.md](../../../specialists/specsfy-specialist-cloudflare-workers/SKILL.md),
com [standards.md](../../../specialists/specsfy-specialist-cloudflare-workers/references/standards.md),
[cf-cli.md](../../../specialists/specsfy-specialist-cloudflare-workers/references/cf-cli.md),
[frameworks.md](../../../specialists/specsfy-specialist-cloudflare-workers/references/frameworks.md),
[react.md](../../../specialists/specsfy-specialist-cloudflare-workers/references/react.md),
[testing.md](../../../specialists/specsfy-specialist-cloudflare-workers/references/testing.md)
e o exemplo em `examples/`.
