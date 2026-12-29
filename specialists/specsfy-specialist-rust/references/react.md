# React em aplicações Rust

## Arquitetura recomendada: SPA React em `web/` servida pelo `axum`

Em Rust puro, o padrão recomendado é uma SPA React com Vite em `web/`. Em
produção, o próprio binário `axum` serve os arquivos gerados em `web/dist/`
(via `tower_http::services::ServeDir` ou embutidos com `rust-embed`), mantendo
a aplicação e a API na mesma origem.

- **Onde ficam páginas e componentes**:
  - Páginas da SPA: `web/src/pages/`
  - Componentes reutilizáveis e stories do Storybook: `web/src/components/`
  - Cliente HTTP e tipos: `web/src/lib/` e `web/src/types/`
  - Build estático servido em produção: `web/dist/`
  - Mockup Specsfy: `mockup/data/`, `mockup/shared.ts` e `mockup/routes.json`

### Entrega estática e fallback de SPA

- Monte todas as rotas da API sob `/api` com `.nest("/api", api_router)` e
  defina um fallback explícito para `/api/*` que retorne `404` JSON.
- Fora de `/api`, use:
  ```rust
  ServeDir::new("web/dist")
      .not_found_service(ServeFile::new("web/dist/index.html"))
  ```
- Aplique `Cache-Control: public, max-age=31536000, immutable` aos assets com
  hash (`/assets/*`) e `no-cache` ao `index.html`.
- Se o requisito for distribuir um único arquivo executável sem pasta
  `web/dist/` ao lado, embuta `web/dist/` com `rust-embed`.

### Contrato de tipos entre servidor Rust e tela React

- Use `#[serde(rename_all = "camelCase")]` nas structs de resposta quando o
  frontend adotar `camelCase`, mantendo a mesma convenção em toda a API.
- Para contratos maiores, gere tipos TypeScript a partir das structs Rust (com
  `ts-rs`) ou a partir de um schema OpenAPI (`utoipa` + `openapi-typescript`).
- Padronize erros JSON (`{ "error": "...", "fields": { ... } }`) no
  `IntoResponse` do `AppError`.

### Autenticação, sessão, CORS e proxy no desenvolvimento

- **Mesma origem**: prefira cookie de sessão `HttpOnly`, `Secure` (produção),
  `SameSite=Lax` com validação de `Origin`/`Sec-Fetch-Site` ou token CSRF em
  mutações.
- **Desenvolvimento local**: rode `cargo run` (ex.: porta `3000`) e
  `npm --prefix web run dev` (porta `5173`) configurando `server.proxy` no
  `web/vite.config.ts` para encaminhar `/api` ao servidor `axum`.
- **CORS explícito**: use `tower_http::cors::CorsLayer` apenas com origens
  permitidas vindas da configuração quando houver cliente em outro domínio;
  nunca combine `Any` com `allow_credentials(true)`.

### Storybook e mockup no Specsfy

- Configure o Storybook apontando para `web/src/components/**/*.stories.tsx`
  reutilizando o `vite.config.ts` e o CSS do Tailwind.
- Separe busca de dados (`fetch`) dos componentes de página em `web/src/pages/`
  para validar todos os estados (`default`, `empty`, `loading`, `error`) no
  mockup antes da integração com o `axum`.
