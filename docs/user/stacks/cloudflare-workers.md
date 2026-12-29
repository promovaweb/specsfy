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

```bash
npm create cloudflare@latest
```

O assistente oficial (C3) cria o Worker com React e o plugin Vite oficial.
Para começar pela API, `npm create hono@latest` oferece o modelo de Workers.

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

## Banco de teste

Os testes rodam na integração oficial do Vitest com o Workers
(`@cloudflare/vitest-plugin`; projetos antigos usam
`@cloudflare/vitest-pool-workers`), com D1, KV e R2 locais e isolados. O gate
aceita esse arranjo e recusa qualquer comando de D1 com `--remote` e
`d1 delete`.

```bash
specsfy gate database --project .
```

## Testar

```bash
specsfy test --project .
npx wrangler d1 migrations apply <banco> --local
npx wrangler d1 migrations list <banco> --local
```

Os dois comandos de D1 registram a aplicação e a consulta de uma tarefa
`[MIGRATION]`. `--local` é o padrão do Wrangler e o único aceito pelo gate.

## Entregar

O deploy usa o `cf` (ou o `wrangler` do projeto) pelo Specsfy, com
confirmação explícita antes de publicar. O passo a passo está em
[Deploy no Cloudflare Workers](../deploy-cloudflare.md). Sem Inertia, o
`compare` é pulado com motivo e a revisão visual confere a tela.
