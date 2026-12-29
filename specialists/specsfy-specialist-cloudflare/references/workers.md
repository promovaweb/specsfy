# Aplicações em Cloudflare Workers

O desenvolvimento e a operação de aplicações em Cloudflare Workers agora têm
especialista dedicado: **`specsfy-specialist-cloudflare-workers`**.

Use `specsfy-specialist-cloudflare-workers` para:

- Aplicações full-stack com React e `@cloudflare/vite-plugin`
- Bindings da aplicação: D1, KV, R2 no código, Queues, Durable Objects,
  Workflows, Service Bindings e Hyperdrive
- `compatibilityDate` (`cloudflare.config.ts`) ou `compatibility_date`
  (`wrangler.*`), flags de compatibilidade, assets estáticos e fallback SPA
- Limites de CPU e 128 MB de memória por isolate, streams e erros 1101/1102
- CLI `cf` (`cloudflare.config.ts`) e compatibilidade com `wrangler`
  (`wrangler.jsonc`/`wrangler.toml`)
- Frameworks sobre Workers (Next.js com `vinext` beta como padrão ou OpenNext,
  TanStack Start, React Router, Hono, Rust, Python e Containers)
- Testes com `@cloudflare/vitest-plugin` (ou `@cloudflare/vitest-pool-workers`
  em legados) e observabilidade com `cf observability tail`

Permaneça em `specsfy-specialist-cloudflare` para DNS, proxy laranja, SSL/TLS,
cache de zona, configuração pública de R2, WAF, rate limiting, Zero Trust,
Access e Cloudflare Tunnel.

## Fontes oficiais

- Cloudflare Workers: https://developers.cloudflare.com/workers/
- `@cloudflare/vite-plugin`: https://developers.cloudflare.com/workers/vite-plugin/
