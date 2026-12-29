# Specsfy com Bun

Esta página completa o [primeiro projeto](../getting-started.md) num projeto
que usa o Bun como runtime, gerenciador de pacotes e runner de testes, com
React na interface. Para a API, o Hono roda no Bun sem mudança.

## Sumário

- [Criar o projeto](#criar-o-projeto)
- [Declarar a stack](#declarar-a-stack)
- [Mockup](#mockup)
- [Banco de teste](#banco-de-teste)
- [Testar](#testar)
- [Entregar](#entregar)

## Criar o projeto

```bash
bun init
```

## Declarar a stack

O `bun.lock` (ou `@types/bun`) indica Bun quando não há outro framework, como
Next.js ou NestJS:

```bash
specsfy install --project .
specsfy project init --mvp skipped --backend bun --frontend react --project .
specsfy project show --project .
```

## Mockup

As páginas ficam em `src/pages/` e os componentes em `src/components/`, ou
nas pastas de `stack.paths`. Cada página recebe os dados falsos como props:

```bash
specsfy mockup init --project .
bun install
```

Quando criar ou alterar componente em `src/components/`, gere e aprove a story
(`specsfy storybook scaffold` e `specsfy storybook approve`) antes de
`specsfy mockup approve`.

## Banco de teste

Com `bun:sqlite`, use `:memory:` nos testes. Com PostgreSQL ou outro banco,
declare em `.env.test` um `DATABASE_URL` cujo banco tenha a palavra `test` separada (`loja_test`) e seja
diferente do `.env`.

```bash
specsfy gate database --project .
```

## Testar

O runner é `bun test`. Marque cada caso com
`// SPECSFY: US-001 FR-001 AC-001`.

```bash
specsfy test --project .
```

## Entregar

Suba o servidor com `bun run` no script do projeto e confira a tela contra o
mockup aprovado. Sem Inertia, o `compare` é pulado com motivo. O deploy em
Docker Swarm usa o runtime `bun`.
