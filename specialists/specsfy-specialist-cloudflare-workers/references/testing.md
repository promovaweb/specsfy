# Testes em Cloudflare Workers

## Runner oficial e isolamento real

Use Vitest com `@cloudflare/vitest-plugin` (`cloudflareTest({ config: true })`),
que é a integração recomendada pela Cloudflare e funciona direto com
`cloudflare.config.ts` ou `wrangler.jsonc`. Projetos legados que ainda usam
`@cloudflare/vitest-pool-workers` podem manter o pool até migrar. Ambos
executam os testes dentro do runtime `workerd` (via Miniflare), com bindings
isolados de D1, KV, R2, Queues e Durable Objects, sem tocar recursos remotos
da conta Cloudflare.

## Comandos e relatório legível por máquina

- Execução padrão: `npx vitest run`
- Relatório JUnit XML para gates e CI:

```bash
npx vitest run --reporter=default --reporter=junit --outputFile=test-results/junit.xml
```

Configure `vitest.config.ts` com `cloudflareTest({ config: true })` (ou
`cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" } })` em projetos
Wrangler) e defina `remoteBindings: false` no CI offline.

## Banco D1 isolado

- Aplique as migrations SQL no setup ou `beforeAll` usando helpers de
  `cloudflare:test` (`applyD1Migrations` com `env.DB`).
- Com armazenamento isolado por arquivo de teste, cada teste executa sobre D1,
  KV e R2 locais sem afetar outros testes.
- Nunca aponte testes automatizados para `--remote` nem para um banco D1 de
  staging ou produção.

## Ciclo RED antes do código

1. Escreva o teste de integração chamando o Worker com
   `exports.default.fetch(...)` (via `import { exports } from "cloudflare:workers"`
   no `@cloudflare/vitest-plugin`) ou `SELF.fetch(...)` (no pool legado) para
   o comportamento novo (status, JSON, persistência no D1, recusa de acesso
   sem autenticação e erro de validação).
2. Execute `npx vitest run` e observe a falha real pelo motivo esperado (RED).
3. Implemente a menor fatia de código no Worker para satisfazer o contrato.
4. Reexecute `npx vitest run` com relatório JUnit XML e confirme tudo verde
   (GREEN), seguido de `cf build` e `cf deploy --dry-run`.

## Fontes oficiais

- Vitest Integration para Workers: https://developers.cloudflare.com/workers/testing/vitest-integration/
- Configuração de testes e D1 migrations: https://developers.cloudflare.com/workers/testing/vitest-integration/configuration/
- Vitest JUnit Reporter: https://vitest.dev/guide/reporters.html#junit-reporter
