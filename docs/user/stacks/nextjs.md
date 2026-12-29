# Specsfy com Next.js, TanStack Start e React Router

Esta página completa o [primeiro projeto](../getting-started.md) nos
frameworks React que têm servidor próprio. Os três seguem o mesmo roteiro; os
especialistas [Next.js](../specialists/nextjs.md), TanStack Start e React
Router aprofundam cada um. O guia [Usar Specsfy com Next.js](../nextjs.md)
mostra o especialista em ação.

## Sumário

- [Criar o projeto](#criar-o-projeto)
- [Declarar a stack](#declarar-a-stack)
- [Mockup](#mockup)
- [Banco de teste](#banco-de-teste)
- [Testar](#testar)
- [Entregar](#entregar)

## Criar o projeto

| Framework | Comando oficial | Id |
| --- | --- | --- |
| Next.js | `npx create-next-app@latest` | `nextjs` |
| TanStack Start | `npx @tanstack/cli@latest create` | `tanstack-start` |
| React Router (modo framework) | `npx create-react-router@latest` | `react-router` |

## Declarar a stack

A dependência `next`, `@tanstack/react-start` ou `@react-router/dev` no
`package.json` basta para a detecção. Para declarar, use o mesmo id no backend
e no frontend:

```bash
specsfy install --project .
specsfy project init --mvp skipped --backend nextjs --frontend nextjs --project .
specsfy project show --project .
```

## Mockup

As páginas seguem a rota por arquivo de cada framework: `app/` no Next.js,
`src/routes/` no TanStack Start e `app/routes/` no React Router. Os
componentes ficam em `components/`, `src/components/` ou `app/components/`.
Pastas diferentes vão em `stack.paths`.

```bash
specsfy mockup init --project .
npm install
```

Sem Inertia, a página recebe os dados falsos como props e o kit não instala
`@inertiajs/react`. Quando o servidor chegar, o Server Component (Next.js) ou
o loader (TanStack Start e React Router) entrega as mesmas props. Quando criar
ou alterar componente na pasta de componentes, gere e aprove a story
(`specsfy storybook scaffold` e `specsfy storybook approve`) antes de
`specsfy mockup approve`.

## Banco de teste

Com Prisma, Drizzle ou outro ORM, declare um `DATABASE_URL` de teste em
`.env.test`: o nome do banco contém `test` (`postgres://localhost:5432/loja_test`)
ou é SQLite em memória. Ele precisa ser diferente do `.env`. O runner de
testes precisa carregar esse arquivo.

```bash
specsfy gate database --project .
```

`prisma migrate reset`, `prisma db push --accept-data-loss` e `drizzle-kit
drop` são sempre recusados. `prisma migrate dev` pede para recriar o banco
quando encontra divergência; use `prisma migrate deploy` no banco de teste.

## Testar

O `specsfy test` usa o `scripts.test` do `package.json` (Vitest, Jest ou
Playwright). No ESLint do `create-next-app` (`eslint.config.mjs`), inclua as
pastas das skills e do runtime do mockup em `globalIgnores` para que
`npm run lint` não tente validar arquivos do framework:

```js
globalIgnores([
  ".next/**",
  ".agents/skills/**",
  ".claude/skills/**",
  ".codex/skills/**",
  ".opencode/skills/**",
  ".specsfy/run/**",
])
```

Uma tarefa `[MIGRATION]` registra aplicação e consulta:

```bash
npx prisma migrate deploy
npx prisma migrate status
```

Com Drizzle, `drizzle-kit migrate` aplica; declare em
`.specsfy/migrations.json` o comando que o projeto usa para conferir o estado.

## Entregar

Suba a aplicação (`npm run dev`, ou `next build` e `next start` no Next.js) e
rode `specsfy compare --route /boas-vindas --url <endereço> --project .`. Sem
Inertia, o `compare` é pulado com motivo e a conferência segue pela revisão
visual da tela. O deploy vai para Docker Swarm ou para o
[Cloudflare Workers](../deploy-cloudflare.md).
