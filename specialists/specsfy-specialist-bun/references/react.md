# React no Bun

## Duas opções suportadas

### 1. HTML imports nativos no `Bun.serve` (fullstack enxuto)

O `Bun.serve` aceita importar `index.html` diretamente em TypeScript e
empacotar React + Tailwind automaticamente em desenvolvimento (com HMR) e
produção:

```ts
import index from "../web/index.html";

Bun.serve({
  routes: {
    "/api/customers": { GET: listCustomers, POST: createCustomer },
    "/*": index,
  },
  development: process.env.NODE_ENV !== "production",
});
```

- **Quando escolher**: aplicação web pequena ou média, painel interno ou
  ferramenta local distribuída como processo único sem precisar de plugins
  específicos do ecossistema Vite.
- **Onde ficam páginas e componentes**: `web/src/pages/` e
  `web/src/components/`.

### 2. SPA React com Vite em `web/` (padrão quando há Storybook ou plugins Vite)

Quando o projeto usa `@storybook/react-vite` ou plugins Vite no Specsfy:

- **Desenvolvimento**: rode o servidor Bun (ex.: porta `3000`) e o Vite em
  `web/` (porta `5173`) com `server.proxy` encaminhando `/api` para
  `http://127.0.0.1:3000`.
- **Produção**: sirva `web/dist/` pelo próprio `Bun.serve` (com fallback
  para `web/dist/index.html` fora de `/api/*`, retornando `404` JSON para
  `/api/*` inexistentes).
- **Mockup e Storybook**: `web/src/pages/`, `web/src/components/**/*.stories.tsx`,
  `mockup/data/`, `mockup/shared.ts` e `mockup/routes.json`.

## Contrato de tipos, sessão e CORS

- **Tipos compartilhados**: como backend e frontend usam TypeScript no mesmo
  repositório, compartilhe tipos de DTO em `src/shared/types.ts` (somente
  `import type` no cliente para nunca arrastar código de servidor para o
  bundle).
- **Sessão e autenticação**: em mesma origem, use cookies `HttpOnly`,
  `SameSite=Lax`, `Secure` (produção) e validação de `Origin`/`Sec-Fetch-Site`
  ou token CSRF em mutações.
- **CORS**: desnecessário na mesma origem; se houver cliente externo, valide
  a origem contra lista branca da variável de ambiente e responda `OPTIONS`
  explicitamente.
