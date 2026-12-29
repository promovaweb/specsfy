# Padrões de Cloudflare Workers

Revisado em 2026-12-29 contra a documentação oficial em
`developers.cloudflare.com` (Workers, `@cloudflare/vite-plugin`, CLI `cf`,
bindings D1, KV, R2, Queues, Durable Objects, Workflows e Vitest pool).
Confirme sempre as versões exatas no `package.json` e no lockfile do projeto.

## Estrutura recomendada de projeto

Aplicação full-stack com Worker + React via `@cloudflare/vite-plugin`:

```text
.
├── cloudflare.config.ts     # formato cf (camelCase); ou wrangler.jsonc em projetos legados
├── vite.config.ts           # plugins: react() e cloudflare()
├── migrations/              # migrations SQL do D1
├── src/
│   ├── worker/
│   │   ├── index.ts         # entrypoint fetch/queue/scheduled
│   │   └── routes/          # handlers HTTP por recurso
│   └── client/
│       ├── main.tsx         # montagem React
│       ├── pages/           # telas da aplicação
│       └── components/      # blocos reutilizáveis
└── test/
    └── customers.test.ts    # testes com @cloudflare/vitest-plugin
```

- Mantenha código de servidor (`src/worker/`) separado de código de navegador
  (`src/client/`) para impedir que bindings ou segredos entrem no bundle do
  cliente.
- Compartilhe apenas tipos puros e schemas de validação (por exemplo, em
  `src/shared/`) entre Worker e React.

## Configuração: `cloudflare.config.ts` (cf) vs `wrangler.jsonc` (Wrangler)

Não misture as chaves dos dois formatos: `cloudflare.config.ts` usa
**camelCase** com builders de `cf/config`, enquanto `wrangler.jsonc` e
`wrangler.toml` usam **snake_case**.

### Formato `cloudflare.config.ts` (CLI `cf`)

```ts
import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "app-worker",
    compatibilityDate: "2026-12-17",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint,
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    observability: {
      enabled: true,
    },
    env: {
      APP_ENV: bindings.text("production"),
      API_KEY: bindings.secret(),
      DB: bindings.d1({ name: "app-db" }),
      CACHE: bindings.kv({ id: "<kv-namespace-id>" }),
      UPLOADS: bindings.r2({ name: "app-uploads" }),
      JOBS: bindings.queue({ name: "app-jobs" }),
    },
  },
});
```

- `cf workers types` lê `cloudflare.config.ts` e gera os tipos do runtime e de
  `Env` em `.cloudflare/types/index.d.ts`.
- Para múltiplos ambientes ou modos, passe função `defineConfig(({ mode }) => ...)`
  e selecione com `-m, --mode <modo>`.

### Formato `wrangler.jsonc` (CLI `wrangler`)

```jsonc
{
  "name": "app-worker",
  "main": "src/worker/index.ts",
  "compatibility_date": "2026-12-17",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "not_found_handling": "single-page-application",
    "run_worker_first": ["/api/*"]
  },
  "observability": {
    "enabled": true
  },
  "vars": {
    "APP_ENV": "production"
  },
  "d1_databases": [
    { "binding": "DB", "database_name": "app-db", "database_id": "<d1-database-id>" }
  ],
  "kv_namespaces": [
    { "binding": "CACHE", "id": "<kv-namespace-id>" }
  ],
  "r2_buckets": [
    { "binding": "UPLOADS", "bucket_name": "app-uploads" }
  ],
  "queues": {
    "producers": [{ "binding": "JOBS", "queue": "app-jobs" }]
  }
}
```

- Fixe `compatibilityDate` (ou `compatibility_date`) na data testada pelo
  projeto. Alterar a data muda comportamento de APIs Web e Node do runtime;
  sempre rode a suíte completa após atualizá-la.
- Habilite `nodejs_compat` em `compatibilityFlags` (ou `compatibility_flags`)
  apenas quando alguma dependência precisar de APIs suportadas do Node.js
  (como `node:crypto` ou `node:buffer`).
- Para SPA React servida pelo mesmo Worker, configure
  `notFoundHandling: "single-page-application"` e `runWorkerFirst: ["/api/*"]`
  no `cloudflare.config.ts` (ou `not_found_handling` e `run_worker_first` no
  `wrangler.jsonc`) para que rotas de API passem sempre pelo Worker e devolvam
  status HTTP corretos (`401`, `404`, `422`) em vez de cair no fallback HTML.

## Escolha de bindings

| Binding | Quando escolher | Cuidados e limites |
| --- | --- | --- |
| D1 | Dados relacionais em SQL (SQLite gerenciado) | Migrations versionadas; escrita serializada por banco; use `EXPLAIN QUERY PLAN` |
| KV | Leituras muito frequentes de cache, feature flags ou configuração | Consistência eventual (propagação global leva segundos); não serve para fila ou contador transacional |
| R2 | Arquivos, uploads, mídia e exportações | Sem cobrança de egress; faça streaming (`object.body`) em vez de carregar o arquivo inteiro em RAM |
| Queues | Trabalho assíncrono em lote, webhooks de saída, reprocessamento | Desacopla produtor e consumidor; configure retry e dead-letter queue |
| Durable Objects | Coordenação forte por chave (sala em tempo real, rate limit exato, lock, estado por tenant) | Um objeto ativo por ID serializa escritas; suporta armazenamento SQLite embutido |
| Workflows | Processos longos multi-etapa com espera, retentativa e durabilidade | Cada passo (`step.do`, `step.sleep`) sobrevive a falhas e reinícios sem ocupar CPU ociosa |
| Service Bindings | Chamada interna de Worker para Worker | Zero salto de internet pública; contrato RPC ou HTTP tipado |
| Hyperdrive | Conexão a PostgreSQL ou MySQL externo com pool na borda | Reduz latência de handshake TLS e reusa conexões |

## Limites de CPU, memória e subrequisições

- **Memória por isolate**: 128 MB. Evite ler corpos grandes com
  `arrayBuffer()` ou `text()` completos; prefira `ReadableStream` e
  `TransformStream`.
- **Tempo de CPU**: depende do plano e do tipo de invocação (HTTP, cron,
  queue). Trabalho longo ou cálculo pesado deve sair para Queues, Workflows ou
  Containers.
- **Erros clássicos em produção**:
  - `1101`: exceção JavaScript não tratada ou limite de memória excedido.
  - `1102`: limite de tempo de CPU excedido.
- **Subrequisições**: laços sem limite de `fetch()` por requisição esgotam o
  teto da invocação; use paralelismo limitado ou despache para Queues.

## Segredos e ambientes

- Valores públicos de configuração entram em `bindings.text()` /
  `bindings.json()` no `cloudflare.config.ts` (ou em `vars` no `wrangler.*`).
- Credenciais, chaves de API, segredos de assinatura de cookie e tokens entram
  exclusivamente como segredos do Worker (`bindings.secret()` +
  `cf workers secrets update` ou `--secrets-file` fora do Git; ou
  `wrangler secret put` em projetos `wrangler.*`).
- Em desenvolvimento local, guarde segredos em `.dev.vars` (listado no
  `.gitignore`).
- Cada ambiente (local, staging, produção) aponta para seus próprios IDs de
  D1, KV, R2 e Queues. Nunca misture binding de produção em testes ou preview.

## D1 com migrations

- Toda alteração de tabela ou índice vira arquivo SQL versionado em
  `migrations/` (ou no layout aninhado do Drizzle, informado com `--pattern`).
- Migrations D1 são somente de avanço em produção: mantenha compatibilidade
  com a versão anterior do Worker durante o rollout, porque rollback de código
  não desfaz DDL aplicada.
- Em `cf`, `cf d1 migrations list <database-id>` e
  `cf d1 migrations apply <database-id> --local` exigem o **ID do banco D1**
  (UUID); passar o nome do banco ou o nome do binding falha com erro
  `"Expected a D1 database ID"`. Por depender do ID real do projeto, o comando
  não entra fixo na configuração padrão do Specsfy e deve ser parametrizado por
  projeto. Em `wrangler`, `wrangler d1 migrations apply <nome-ou-binding> --local`
  aceita nome ou binding.

## Observabilidade

- Habilite `observability: { enabled: true }` na configuração para emitir logs
  estruturados em JSON com `console.log`/`console.error`.
- Nunca registre segredos, tokens `Authorization`, cookies de sessão ou dados
  pessoais sensíveis nos logs.
- Use `cf observability tail` com `--worker` e `--filters` para depuração ao
  vivo; para retenção e alertas, integre com o fluxo de observabilidade do
  projeto.

## Fontes oficiais

- Cloudflare CLI (`cf`): https://developers.cloudflare.com/cf/
- Configuração `cloudflare.config.ts`: https://developers.cloudflare.com/cf/projects/cloudflare-config/
- Cloudflare Workers: https://developers.cloudflare.com/workers/
- `@cloudflare/vite-plugin`: https://developers.cloudflare.com/workers/vite-plugin/
- Static Assets e SPA: https://developers.cloudflare.com/workers/static-assets/
- Bindings: https://developers.cloudflare.com/workers/runtime-apis/bindings/
- Compatibility dates e flags: https://developers.cloudflare.com/workers/configuration/compatibility-dates/
- Limites de Workers: https://developers.cloudflare.com/workers/platform/limits/
- D1: https://developers.cloudflare.com/d1/
- KV: https://developers.cloudflare.com/kv/
- R2: https://developers.cloudflare.com/r2/
- Queues: https://developers.cloudflare.com/queues/
- Durable Objects: https://developers.cloudflare.com/durable-objects/
- Workflows: https://developers.cloudflare.com/workflows/
- Observability e Logs: https://developers.cloudflare.com/workers/observability/logs/
- Vitest Integration para Workers: https://developers.cloudflare.com/workers/testing/vitest-integration/
