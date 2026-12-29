# Frameworks em Cloudflare Workers

Escolha o runtime e o adaptador conforme a stack do projeto e a necessidade de
SSR, API ou processo nativo em container. Consulte sempre as versões no
manifesto do repositório antes de recomendar pacotes.

## Matriz de escolha

| Stack / Framework | Como roda em Workers | Quando escolher | Cuidados |
| --- | --- | --- | --- |
| React SPA + API | `@cloudflare/vite-plugin` + Worker | Full-stack leve com controle total do Worker e dos bindings | Configure `notFoundHandling: "single-page-application"` e `runWorkerFirst` no `cloudflare.config.ts` (`not_found_handling` e `run_worker_first` no `wrangler.*`) |
| TanStack Start | `@cloudflare/vite-plugin` | App React full-stack tipada com Server Functions e SSR nativos no Vite | Confirme `compatibilityFlags: ["nodejs_compat"]` (`compatibility_flags` no `wrangler.*`) e bindings via `cloudflare:workers` |
| React Router (modo framework) | `@cloudflare/vite-plugin` | App React full-stack com `loader`, `action` e streaming SSR | Passe `env` e `ctx` no contexto do servidor para loaders e actions |
| Hono | Worker nativo (com ou sem Vite) | APIs REST/JSON, BFF ou microserviços rápidos sobre Web Standards | Tipar `new Hono<{ Bindings: Env }>()` e validar entrada em toda rota |
| Next.js | `vinext` (padrão recomendado, em beta) ou `@opennextjs/cloudflare` | Projeto Next.js existente ou novo rodando na rede Cloudflare | `vinext` é o caminho padrão recomendado pela documentação oficial, mas está em **beta**: rode `npx vinext check` antes de produção; OpenNext segue mantido para quem já usa |
| Rust | `workers-rs` (`worker` crate) compilado para WebAssembly | Lógica crítica de CPU/latência ou reutilização de crates Rust compatíveis com `wasm32` | Tamanho do binário Wasm e dependências sem suporte a `wasm32` |
| Python | Python Workers (Pyodide no runtime Workers) | Serviços leves em Python com bibliotecas suportadas pelo runtime | Tempo de cold start com pacotes pesados; confira compatibilidade de extensões C |
| Go, Rails, Django, outros binários | Cloudflare Containers | Runtime completo, processo persistente ou bibliotecas que exigem Linux/SO completo | Custo e ciclo de vida do container gerenciados por Durable Object controlador |

## Next.js em Workers: `vinext` (padrão, beta) e OpenNext

- **`vinext` (caminho padrão recomendado pela Cloudflare, em beta)**: plugin
  Vite que reimplementa a superfície da API do Next.js mantendo `app/`,
  `pages/`, `next.config.*` e `public/`. Permite iniciar novo projeto com
  `create-vinext-app` ou adicionar de forma não destrutiva a um app existente
  com `vinext init`. Por estar em **beta**, rode `npx vinext check` e confira
  o painel de compatibilidade antes de adotar em produção.
- **`@opennextjs/cloudflare` (OpenNext)**: adaptador mantido para projetos
  que já usam OpenNext ou precisam traduzir diretamente o build padrão do
  Next.js (App Router, Server Components, Server Actions e cache via
  R2/KV/DO) sem depender do estado beta do `vinext`.

## Rust, Python e Containers

- **Rust (`workers-rs`)**: usa `worker::event(fetch)` e acessa `env.d1()`,
  `env.kv()`, `env.bucket()` diretamente via Wasm. Ideal quando o pacote cabe
  nos limites de tamanho de script e não depende de syscalls de sistema.
- **Python Workers**: indicado para scripts e endpoints que usam bibliotecas
  puras Python ou suportadas pelo runtime da Cloudflare.
- **Cloudflare Containers**: quando a aplicação é Go, Rails, Java, .NET ou
  depende de binários nativos (FFmpeg, ImageMagick, drivers C), empacote em
  container e exponha o tráfego através de um Worker roteador.

## Fontes oficiais

- Frameworks em Workers: https://developers.cloudflare.com/workers/framework-guides/
- Next.js em Workers: https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/
- TanStack Start em Workers: https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/
- React Router em Workers: https://developers.cloudflare.com/workers/framework-guides/web-apps/react-router/
- Hono em Workers: https://developers.cloudflare.com/workers/framework-guides/web-apps/more-web-frameworks/hono/
- Rust em Workers (`workers-rs`): https://developers.cloudflare.com/workers/languages/rust/
- Python Workers: https://developers.cloudflare.com/workers/languages/python/
- Cloudflare Containers: https://developers.cloudflare.com/containers/
