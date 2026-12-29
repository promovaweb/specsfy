# React em React Router (modo framework)

## Como a stack entrega React

O React Router em modo framework renderiza componentes React em **SSR com
hidratação** (ou SPA quando `ssr: false`), integrando navegação, formulários
HTML progressivos (`<Form>`) e mutações em segundo plano (`useFetcher`) sobre
Vite.

## Contrato de tipos entre servidor e tela

- O tipo `Route.ComponentProps` em `./+types/<rota>` conecta automaticamente o
  retorno serializado de `loader` (`loaderData`) e de `action` (`actionData`)
  às props do componente da rota, sem duplicar tipos manuais.
- Componentes filhos recebem tipos de domínio puros por props, mantendo a
  camada de apresentação independente do roteador.

## Autenticação e sessão

- Use `createCookieSessionStorage` em `app/server/session.server.ts` com
  `httpOnly: true`, `sameSite: "lax"`, `secure: process.env.NODE_ENV === "production"`
  e segredo de assinatura lido do ambiente de servidor.
- Exponha no `loader` raiz apenas dados públicos da sessão (como `id` e
  `name`), nunca tokens, hashes ou segredos.

## CORS e proxy no desenvolvimento

- Em `react-router dev` com `ssr: true`, loaders, actions e páginas rodam na
  mesma origem, sem exigir configuração de CORS.
- Quando a aplicação consome uma API externa em desenvolvimento, prefira
  chamá-la de dentro dos arquivos `.server.ts` (evitando expor tokens no
  navegador) ou configure `server.proxy` no `vite.config.ts` para chamadas
  client-side em `ssr: false`.

## Páginas e componentes para mockup e Storybook do Specsfy

- Rotas em `app/routes/` fazem a ponte entre `loaderData`/`actionData` e os
  componentes visuais.
- Componentes em `app/components/` permanecem puros (recebendo dados e
  callbacks por props) para que o Storybook e os dados de `mockup/` validem
  os estados `default`, `empty`, `loading` e `error` sem depender de `loader`
  real.

## Fontes oficiais

- Route Module API: https://reactrouter.com/start/framework/route-module
- Forms e Fetchers: https://reactrouter.com/start/framework/actions
- React: https://react.dev/
