# Testes em NestJS

## Escolha do runner: Vitest ou Jest

| Runner | Quando usar | Requisito técnico no NestJS |
| --- | --- | --- |
| Vitest | Projetos novos ou que já usam Vite na SPA e buscam execução rápida | Exige `unplugin-swc` em `vitest.config.ts` porque o esbuild padrão não emite `emitDecoratorMetadata` |
| Jest | Projetos criados pelo `nest new` padrão ou com suíte Jest já consolidada | Usar `ts-jest` ou `@swc/jest` com `emitDecoratorMetadata: true` no `tsconfig.json` |

Respeite o runner já configurado no `package.json` do projeto.

## Comandos e relatório legível por máquina (JUnit XML)

Com **Vitest**:

```bash
npx vitest run
npx vitest run --reporter=junit --outputFile=test-results/junit.xml
```

Com **Jest** (com `jest-junit` instalado):

```bash
npx jest
npx jest --reporters=default --reporters=jest-junit
```

Configure `JEST_JUNIT_OUTPUT_DIR=test-results` e
`JEST_JUNIT_OUTPUT_NAME=junit.xml` quando usar Jest em CI ou no Specsfy.

## Banco isolado nos testes

- Nunca execute testes contra o banco de desenvolvimento (`DATABASE_URL`
  principal). Exija um banco dedicado (`DATABASE_URL` de teste com sufixo
  `_test` ou schema isolado por worker) ou um container descartável
  (`testcontainers` para PostgreSQL/Redis).
- Aplique as migrations antes da suíte (`prisma migrate deploy` ou
  `drizzle-kit migrate`) e limpe ou envolva cada teste em transação revertida
  para que a ordem de execução não altere resultados.
- Em testes unitários de service puro, substitua o repositório ou o cliente
  externo via `.overrideProvider(TOKEN).useValue(fake)` no
  `Test.createTestingModule`.
- Em testes de integração HTTP, aplique o mesmo `ValidationPipe` e filtros
  globais de `src/main.ts` no `INestApplication` criado no teste; caso
  contrário o teste aprova payloads que falhariam em produção.

## Teste em vermelho antes do código

1. Crie o teste de integração HTTP (usando `supertest` no Express ou
   `app.inject` no Fastify) cobrindo:
   - chamada sem autenticação (`401`);
   - chamada de outro tenant (`403` ou `404`);
   - payload inválido ou campo extra (`400` com mensagem do `ValidationPipe`);
   - caminho feliz (`200`/`201`) conferindo o registro persistido.
2. Rode o teste e confirme que ele falha pelo motivo esperado (rota ausente,
   status incorreto ou validação ausente).
3. Implemente controller, DTO, guard e service até a suíte ficar verde.
4. Execute `npx tsc --noEmit` e a suíte completa com saída JUnit XML.

## Fontes oficiais

- NestJS Testing: https://docs.nestjs.com/fundamentals/testing
- Vitest Reporters (JUnit): https://vitest.dev/guide/reporters.html#junit-reporter
- unplugin-swc para Vitest + NestJS: https://docs.nestjs.com/recipes/swc#vitest
- Jest CLI: https://jestjs.io/docs/cli
