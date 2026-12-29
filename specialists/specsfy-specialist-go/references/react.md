# React em aplicações Go

## Arquitetura recomendada: SPA React em `web/` embutida com `embed.FS`

Em Go puro, o padrão recomendado é uma SPA React com Vite dentro de `web/`,
servida pelo próprio binário Go em produção via `//go:embed`. Isso elimina
servidores extras em produção, mantém mesma origem (sem problemas de CORS) e
facilita o deploy em um único container ou binário.

- **Onde ficam páginas e componentes**:
  - Páginas da SPA: `web/src/pages/`
  - Componentes reutilizáveis e stories do Storybook: `web/src/components/`
  - Cliente HTTP e tipos de contrato: `web/src/lib/` e `web/src/types/`
  - Build estático embutido pelo Go: `web/dist/` (gerado por `npm --prefix web run build`)
  - Dados falsos do mockup Specsfy: `mockup/data/`, `mockup/shared.ts` e `mockup/routes.json`

### Entrega via `embed.FS` com fallback de SPA

- Monte as rotas da API sob um prefixo explícito (`/api/...`) e registre o
  handler de arquivos estáticos como fallback para o restante.
- Se o caminho começar com `/api/`, nunca devolva `index.html`: retorne `404`
  em JSON.
- Para qualquer outro caminho: tente servir o arquivo exato em `dist/`; se não
  existir e não tiver extensão de asset, devolva `dist/index.html` com
  `Cache-Control: no-cache`, mantendo `Cache-Control: public, max-age=31536000, immutable`
  nos assets com hash em `/assets/`.

### Contrato de tipos entre servidor Go e tela React

- Defina structs de resposta dedicadas com tags `json:"..."` em `camelCase`
  (ou `snake_case` consistente) e use slices inicializados (`make([]Item, 0)`)
  para listas vazias saírem como `[]` em vez de `null`.
- Para manter tipos sincronizados em projetos maiores, documente os endpoints
  em OpenAPI e gere os tipos TypeScript em `web/src/types/api.d.ts` (por
  exemplo com `openapi-typescript`).
- Padronize o envelope de erro JSON (`{ "error": "...", "fields": { ... } }`)
  para o formulário React mapear erros por campo de maneira uniforme.

### Autenticação, sessão, CORS e proxy no desenvolvimento

- **Mesma origem (padrão com `embed.FS`)**: use cookie de sessão `HttpOnly`,
  `Secure` (em produção), `SameSite=Lax` e proteção CSRF (por exemplo token
  em header customizado ou `Sec-Fetch-Site` + `Origin` validado no servidor).
- **Desenvolvimento local**: rode `go run ./cmd/server` (ex.: porta `8080`) e
  `npm --prefix web run dev` (porta `5173`) com `server.proxy` no
  `web/vite.config.ts` encaminhando `/api` para `http://127.0.0.1:8080`. Assim
  cookies e requisições funcionam na mesma origem durante o desenvolvimento sem
  abrir CORS permissivo.
- **CORS explícito**: configure CORS no Go apenas se outro domínio precisar
  consumir a API; sempre use lista explícita de origens de configuração, nunca
  `*` com credenciais.

### Storybook e mockup no Specsfy

- Configure o Storybook em `web/.storybook/` (ou na raiz apontando para
  `web/src/components/**/*.stories.tsx`) usando o mesmo `vite.config.ts` e CSS
  do Tailwind.
- Mantenha as páginas em `web/src/pages/` separando busca de dados da
  apresentação para que o mockup e as stories validem os mesmos estados
  (`default`, `empty`, `loading`, `error`).
