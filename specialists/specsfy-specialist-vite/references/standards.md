# Padrões de Vite (SPA React)

Revisado em 2026-12-29 contra a documentação oficial do Vite. Confirme sempre
a versão instalada no `package.json` e lockfile do projeto (opções de bundler
interno e plugins variam entre gerações do Vite).

## Estrutura recomendada de projeto SPA React

```text
.
├── index.html
├── vite.config.ts
├── tsconfig.json
├── .env.example
├── public/                 # arquivos de URL fixa (favicon, robots.txt)
└── src/
    ├── vite-env.d.ts       # tipos ImportMetaEnv
    ├── main.tsx            # ponto de entrada React
    ├── lib/
    │   └── env.ts          # leitura validada de import.meta.env
    ├── pages/              # telas carregadas por rota
    └── components/         # componentes reutilizáveis
```

## Ambientes e variáveis `VITE_*`

- Arquivos lidos pelo Vite em ordem crescente de prioridade: `.env`,
  `.env.local`, `.env.[mode]`, `.env.[mode].local`.
- Somente variáveis com prefixo `VITE_` são expostas em `import.meta.env` no
  código do cliente. Nunca altere `envPrefix` para expor segredos.
- No `vite.config.ts`, use `loadEnv(mode, process.cwd(), '')` quando precisar
  ler variáveis de ambiente de servidor (como `API_PROXY_TARGET`) apenas em
  tempo de configuração, sem enviá-las ao bundle.

## Proxy de desenvolvimento (`server.proxy`)

- Encaminhe chamadas `/api` para o backend local no `vite.config.ts`:
  - evita CORS artificial em desenvolvimento;
  - mantém cookies de sessão na mesma origem;
  - permite trocar o destino via `API_PROXY_TARGET` no `.env.local` sem
    alterar código da aplicação.

## Build, code-splitting e preview

- Prefira divisão natural por rota com `React.lazy(() => import('./pages/...'))`
  e `<Suspense>` para manter o bundle inicial leve.
- Assets importados via ES module (`import logo from './logo.svg'`) recebem
  hash de conteúdo e cache imutável em produção; reserve `public/` para
  arquivos que precisam manter caminho fixo.
- Sempre valide o artefato final com `vite build` e `vite preview`. Em
  produção (Nginx, Cloudflare Workers Assets, Caddy), configure fallback para
  `index.html` nas rotas de navegação da SPA, preservando respostas de erro
  em `/api/*`.

## Comandos principais

- Desenvolvimento: `npx vite`
- Typecheck: `npx tsc --noEmit`
- Testes: `npx vitest run`
- Build: `npx vite build`
- Preview local do build: `npx vite preview`

## Fontes oficiais

- Vite Guide: https://vite.dev/guide/
- Env Variables and Modes: https://vite.dev/guide/env-and-mode
- Server Options (`server.proxy`): https://vite.dev/config/server-options.html#server-proxy
- Building for Production: https://vite.dev/guide/build
- Static Asset Handling: https://vite.dev/guide/assets
- Plugin React (`@vitejs/plugin-react`): https://github.com/vitejs/vite-plugin-react
