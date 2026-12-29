# Specsfy com React e Hono no Cloudflare Workers

Esta página completa o [primeiro projeto](../getting-started.md) numa
aplicação leve e global: React na interface e Hono no Worker, com D1, KV, R2
e Queues quando o produto pedir. O especialista Cloudflare Workers aprofunda
bindings, limites e segredos.

## Sumário

- [Criar o projeto](#criar-o-projeto)
- [Declarar a stack](#declarar-a-stack)
- [Mockup](#mockup)
- [Banco de teste](#banco-de-teste)
- [Testar](#testar)
- [Entregar](#entregar)

## Criar o projeto

O caminho abaixo foi conferido do zero com o `cf` 1.4.0 e o Vite 8, até o
`cf build` local passar. Nenhum passo usa a conta da Cloudflare.

```bash
npm create vite@latest meu-app -- --template react-ts
cd meu-app
npm install
npm install -D cf @cloudflare/vite-plugin
specsfy deploy cloudflare init --project .
npx cf build
```

O `init` do Specsfy grava `cloudflare.config.ts` com o `entrypoint`,
cria `worker/index.ts` (responde `/api/health`; o resto é o React), põe o
plugin no `vite.config.ts`, acrescenta `.cloudflare/` ao `.gitignore` e
avisa só os pacotes que faltam. O `cf build` monta tudo em
`.cloudflare/output/`.

Para começar de uma pasta vazia, `npx cf init meu-app` cria um Worker de
exemplo com Vite e testes. Num projeto que já existe, `cf init .` pode
deixar o `cloudflare.config.ts` só com `assets`; nesse caso o
`specsfy deploy cloudflare init` acrescenta o `entrypoint` sem apagar o
resto. Para começar pela API, `npm create hono@latest` oferece o modelo de
Workers.

Next.js no Workers segue o vinext ou o OpenNext, nunca o Worker de SPA: o
`init` reconhece o Next.js, não cria arquivos e mostra o comando do vinext.
App que usa SQLite em arquivo, `node:sqlite` ou `better-sqlite3` recebe
um aviso: no Workers o banco é o D1.

## Declarar a stack

`wrangler.json`, `wrangler.jsonc`, `wrangler.toml` ou `cloudflare.config.ts`
bastam para a detecção quando não há outro framework. Next.js, TanStack Start
e React Router no Workers continuam com o próprio id: o Workers vira destino de
deploy.

```bash
specsfy install --project .
specsfy project init --mvp skipped --backend cloudflare-workers --frontend react --project .
specsfy project show --project .
```

## Mockup

As páginas ficam em `src/pages/` e os componentes em `src/components/`, ou
nas pastas declaradas em `stack.paths`. Sem Inertia, cada página recebe os
dados falsos como props:

```bash
specsfy mockup init --project .
npm install
```

Quando criar ou alterar componente em `src/components/`, gere e aprove a story
(`specsfy storybook scaffold` e `specsfy storybook approve`) antes de
`specsfy mockup approve`.

## Banco de teste

Os testes rodam na integração oficial do Vitest com o Workers, o pacote
`@cloudflare/vitest-plugin` com o plugin `cloudflareTest` no
`vitest.config.ts` (projetos antigos usam `@cloudflare/vitest-pool-workers`),
com D1, KV e R2 locais e isolados:

```ts
import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({ plugins: [cloudflareTest({ config: true })] });
```

No `cf`, `--local` vem desligado: sem ele, o comando de D1 vai para o banco
publicado. Por isso o gate recusa todo comando de D1 que escreve sem
`--local` explícito, em qualquer forma de chamada (`npx`, `bunx`, caminho
do binário, `sh -c`, script do `package.json`, comandos encadeados), e
recusa sempre `--remote`, `--no-local`, `d1 create`, `d1 delete` e
`time-travel`. No Wrangler a regra é a mesma: `--local` escrito.

```bash
specsfy gate database --project .
```

## Testar

```bash
specsfy test --project .
npx cf d1 migrations apply <id-do-banco> --local
npx cf d1 migrations list <id-do-banco> --local
```

O `cf` identifica o banco pelo `id` do binding `d1` no
`cloudflare.config.ts`. No Wrangler, use o nome do banco:
`npx wrangler d1 migrations apply <banco> --local`. Os dois comandos
registram a aplicação e a consulta de uma tarefa `[MIGRATION]`, e o
Evidence Contract só os aceita com `--local`. Migration em SQL puro com um
runner próprio vale pelos scripts `db:migrate` e `db:status` do
`package.json` (`npm run db:migrate`).

## Entregar

O deploy usa o `cf` (ou o `wrangler` do projeto) pelo Specsfy, com
confirmação explícita antes de publicar. O passo a passo está em
[Deploy no Cloudflare Workers](../deploy-cloudflare.md). Sem Inertia, o
`compare` é pulado com motivo e a revisão visual confere a tela.
