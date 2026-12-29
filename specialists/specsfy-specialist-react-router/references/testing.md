# Testes em React Router (modo framework)

## Runner e relatório legível por máquina

Use Vitest com Testing Library e `createRoutesStub` (de `react-router`) para
testar componentes de rota, formulários e transições, além de testes diretos
dos módulos `.server.ts` e das funções `loader` e `action`.

Para relatórios legíveis por máquina nos gates e CI:

```bash
npx vitest run --reporter=default --reporter=junit --outputFile=test-results/junit.xml
```

## Banco isolado

- Mantenha operações de banco em `app/server/*.server.ts` aceitando a
  instância do banco por parâmetro ou contexto de teste.
- Execute testes de integração contra um banco de teste isolado (SQLite em
  memória, D1 local ou Postgres de teste com transação revertida), nunca no
  banco de desenvolvimento ou produção.

## Ciclo RED antes do código

1. Escreva primeiro o teste falhando (RED):
   - teste de `loader`/`action` verificando status `401`/`403`, `422` em
     payload inválido e persistência no caminho feliz;
   - teste de interface com `createRoutesStub` verificando renderização de
     `loaderData`, submissão de `<Form>` e exibição de `actionData.fieldErrors`.
2. Execute `npx vitest run` e confirme a falha esperada.
3. Implemente a rota, os arquivos `.server.ts` e o componente mínimo.
4. Reexecute `npx react-router typegen`, `npx tsc --noEmit` e
   `npx vitest run --reporter=junit` até tudo ficar verde (GREEN).

## Fontes oficiais

- Testing no React Router: https://reactrouter.com/start/framework/testing
- Vitest: https://vitest.dev/guide/
- Vitest JUnit Reporter: https://vitest.dev/guide/reporters.html#junit-reporter
