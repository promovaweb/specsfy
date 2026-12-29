# React no Ruby on Rails

## Padrão recomendado: Inertia (`inertia_rails` + `vite_rails`)

No Rails 8, o caminho padrão para entregar interfaces React sem duplicar
roteamento nem camada de API é **Inertia** com as gems `inertia_rails` e
`vite_rails`.

- **Onde ficam páginas e componentes**:
  - Páginas Inertia: `app/frontend/pages/` (ex.: `app/frontend/pages/customers/Index.tsx`).
  - Componentes reutilizáveis e stories do Storybook: `app/frontend/components/`.
  - Tipos compartilhados de props: `app/frontend/types/`.
  - Entrada do cliente Vite: `app/frontend/entrypoints/inertia.tsx`.
  - Dados falsos e rotas do mockup do Specsfy: `mockup/data/`, `mockup/shared.ts` e `mockup/routes.json`.
- **Entrega no controller**:
  - O controller chama `render inertia: "customers/Index", props: { customers: ..., filters: ... }`.
  - Props compartilhadas (usuário autenticado, flash de sucesso/erro) são
    declaradas em `ApplicationController` com `inertia_share`.
  - Nunca exponha `password_digest`, tokens de sessão ou colunas internas nas
    props: serialize explicitamente os campos permitidos (por exemplo com
    `as_json(only: [...])` ou método/presenter dedicado).
  - Em erros de validação no `create`/`update`, redirecione de volta passando
    `inertia: { errors: record.errors.to_hash }` (ou responda `422` conforme a
    convenção do projeto) para o `useForm` exibir o erro no campo certo.

### Contrato de tipos entre servidor e tela

- Mantenha os tipos TypeScript em `app/frontend/types/` espelhando exatamente
  as chaves enviadas pelo controller (em `camelCase` ou `snake_case`, seguindo
  uma única convenção no projeto inteiro).
- Em `mockup-first`, rode `specsfy backend contract <spec>` para confirmar o
  nome da página, as chaves e os formatos esperados antes de escrever o
  controller.
- Listas vazias devem sair como `[]` (nunca `nil`) e erros ausentes como `{}`
  ou `nil` conforme o contrato do mockup.

### Sessão, CSRF e desenvolvimento local

- Com Inertia, o Rails mantém a sessão por cookie `httponly` e a proteção CSRF
  padrão (`X-CSRF-Token` via meta tag ou cookie `XSRF-TOKEN`).
- No desenvolvimento, `bin/dev` (via `Procfile.dev`) sobe `bin/rails server` e
  `bin/vite dev` juntos. O `vite_rails` serve HMR na mesma origem lógica sem
  precisar liberar CORS aberto.

## Alternativa: Rails `--api` + SPA React em Vite

Escolha API JSON + SPA React separada quando:

- o mesmo backend atende aplicativo mobile nativo, integrações externas ou
  múltiplos frontends independentes; ou
- o frontend será hospedado em domínio/CDN separado do servidor Rails.

Nesse modo:

- **Estrutura**: backend em `app/controllers/api/v1/` e SPA React em `web/`
  (ou repositório irmão) com `web/src/pages/` e `web/src/components/`.
- **Contrato de tipos**: publique OpenAPI (ex.: via `rswag` ou schema
  versionado) e gere tipos TypeScript para o cliente `fetch`.
- **Autenticação**: para SPA no mesmo site (subdomínios), prefira cookie de
  sessão `httponly` + `SameSite=Lax` + CSRF; para clientes de terceiros ou
  mobile, use token Bearer com expiração curta e rotação.
- **CORS e proxy**: configure `rack-cors` apenas com origens explícitas da
  variável de ambiente (`CORS_ORIGINS`), nunca `*` com `credentials: true`. No
  desenvolvimento local, use `server.proxy` do Vite apontando `/api` para o
  servidor Rails (`http://127.0.0.1:3000`).

## Storybook e mockup no Specsfy

- Aponte o Storybook (`@storybook/react-vite`) para `app/frontend/components/**/*.stories.tsx`
  no modo Inertia (ou `web/src/components/**/*.stories.tsx` no modo API + SPA),
  reutilizando o mesmo `vite.config.ts` e CSS do Tailwind.
- As páginas em `app/frontend/pages/` recebem dados exclusivamente por props,
  permitindo validar o mockup antes da implementação dos controllers e
  comparar com `specsfy compare`.
