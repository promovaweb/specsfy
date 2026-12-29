# React em TanStack Start

## Como a stack entrega React

TanStack Start entrega React com **SSR e hidratação completa** sobre Vite e
TanStack Router. A mesma árvore de componentes em `src/routes/` renderiza o
HTML inicial no servidor e assume a navegação client-side após a hidratação.

## Contrato de tipos entre servidor e tela

- O retorno de `createServerFn` é inferido automaticamente pelo TypeScript e
  consumido em `loader` e `Route.useLoaderData()`, sem duplicar interfaces
  manuais entre servidor e tela.
- Erros de validação e de domínio retornados por `createServerFn` devem usar
  um formato serializável previsível (por exemplo, união discriminada
  `{ ok: true, data } | { ok: false, fieldErrors }`).

## Autenticação e sessão

- Gerencie sessão no servidor usando cookies `HttpOnly`, `Secure` e
  `SameSite=Lax` lidos nos helpers de requisição do TanStack Start.
- Passe o resumo seguro do usuário (sem hashes ou segredos) pelo contexto do
  `beforeLoad` raiz para que layouts e rotas saibam o estado de autenticação
  já no SSR.

## CORS e proxy no desenvolvimento

- Como rotas de página e Server Functions rodam no mesmo servidor Vite em
  `vite dev`, a comunicação cliente-servidor é de mesma origem e dispensa
  CORS permissivo.
- Se a aplicação precisar chamar uma API externa separada no desenvolvimento,
  configure `server.proxy` no `vite.config.ts` ou faça o proxy pelo servidor
  em uma `createServerFn` para manter credenciais fora do navegador.

## Páginas e componentes para mockup e Storybook do Specsfy

- Rotas ficam em `src/routes/` e atuam como camada fina de integração
  (`useLoaderData`, ações e navegação).
- Componentes visuais e blocos reutilizáveis ficam em `src/components/` e
  recebem dados e callbacks por props, permitindo que stories do Storybook e
  dados falsos de `mockup/` validem todos os estados (`default`, `empty`,
  `loading`, `error`) de forma independente do servidor.

## Fontes oficiais

- TanStack Start Overview: https://tanstack.com/start/latest/docs/framework/react/overview
- Data Loading no TanStack Router: https://tanstack.com/router/latest/docs/framework/react/guide/data-loading
- React: https://react.dev/
