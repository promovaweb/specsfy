# Testes em TanStack Start

## Runner e relatório legível por máquina

Use Vitest como runner padrão (compartilhando resolução e plugins com o Vite).
Para integração com gates e CI, gere relatório JUnit XML:

```bash
npx vitest run --reporter=default --reporter=junit --outputFile=test-results/junit.xml
```

## Banco isolado

- Separe a lógica de negócio e acesso ao banco em funções puras/serviços em
  `src/server/` que recebem a instância do banco (Postgres de teste, SQLite
  em memória ou D1 local) e são chamadas pelas `createServerFn`.
- Rode testes de integração contra banco de teste dedicado com transação
  revertida ou schema limpo por teste; nunca rode a suíte contra o banco de
  desenvolvimento ou produção.

## Ciclo RED antes do código

1. Escreva o teste da função de servidor ou do componente de rota (com
   Testing Library para renderização e estados) descrevendo a regra nova e os
   casos de erro (payload inválido, acesso não autorizado).
2. Execute `npx vitest run` e confirme a falha pelo motivo esperado (RED).
3. Implemente a `createServerFn`, o `loader` e a interface mínima necessária.
4. Rode `npx vitest run --reporter=junit` e `tsc --noEmit` até ficarem
   verdes (GREEN).

## Fontes oficiais

- Vitest: https://vitest.dev/guide/
- Vitest JUnit Reporter: https://vitest.dev/guide/reporters.html#junit-reporter
- Testing Library React: https://testing-library.com/docs/react-testing-library/intro/
