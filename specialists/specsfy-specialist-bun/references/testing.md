# Testes no Bun

## Comando principal e relatório JUnit XML

- Comando padrão: `bun test`
- Relatório legível por máquina (`junit-xml` no catálogo do Specsfy):
  ```bash
  bun test --reporter=junit --reporter-outfile=tmp/junit.xml
  ```
- Para rodar apenas um arquivo ou teste durante o ciclo vermelho-verde:
  ```bash
  bun test tests/customers.test.ts -t "rejects unauthenticated"
  ```

## Fluxo vermelho-verde

1. Escreva o teste usando `describe`, `test` e `expect` de `bun:test`.
2. Suba o servidor com `Bun.serve({ port: 0, ... })` dentro de `beforeAll` /
   `afterAll` (chamando `server.stop(true)` no `afterAll`) ou chame o handler
   diretamente com `new Request(...)`.
3. Rode o teste focado e observe a falha em vermelho pelo motivo esperado.
4. Implemente a menor fatia até passar e execute `bun test` completo +
   `bun x tsc --noEmit`.

## Banco isolado em testes

- **SQLite (`bun:sqlite`)**: abra `new Database(":memory:")` por teste ou por
  suíte, aplique as migrations no setup e feche em `afterEach`/`afterAll`.
  Rápido, determinístico e nunca toca arquivo de desenvolvimento.
- **PostgreSQL (`Bun.sql`)**: use `TEST_DATABASE_URL` dedicada, execute
  migrations antes da suíte e isole cada teste em transação revertida ou
  limpeza explícita de tabelas de teste.
- Nunca deixe `bun test` apontar para `DATABASE_URL` de desenvolvimento ou
  produção.

## Cobertura mínima por recurso

- Requisição sem autenticação (`401`) e tentativa de acesso a outro tenant
  (`404`).
- JSON inválido (`400`) e violação de regra de entrada (`422` com mapa de
  erros por campo).
- Caminho feliz verificando status HTTP, `Content-Type`, JSON e registro no
  banco.
- Erro de unicidade (`409 Conflict`) exercitado contra o índice real do banco.
