# Testes em Go

## Comando principal e relatório legível por máquina

- Comando padrão: `go test -race ./...`
- Relatório legível por máquina (formato `go-test-json` no catálogo do Specsfy):
  ```bash
  go test -race -json ./...
  ```
  Cada linha da saída é um objeto JSON com `Action` (`run`, `pass`, `fail`,
  `output`), `Package`, `Test` e `Elapsed`.
- Para rodar apenas um pacote ou teste específico durante o ciclo
  vermelho-verde:
  ```bash
  go test -race -v ./internal/customers -run TestCreateCustomer
  ```

## Fluxo vermelho-verde

1. Escreva o teste de handler ou serviço usando `net/http/httptest`
   (`httptest.NewRequest` + `httptest.NewRecorder` ou `httptest.NewServer`).
2. Rode o teste focado e confirme a falha pelo motivo esperado (status HTTP,
   payload ou estado no banco).
3. Implemente o código mínimo até o teste ficar verde.
4. Execute `go test -race ./...` e `go vet ./...` antes de encerrar.

## Banco isolado em testes

- Nunca execute testes de integração contra o banco de desenvolvimento ou
  produção.
- Use uma das duas estratégias conforme o banco do projeto:
  - **PostgreSQL**: variável `TEST_DATABASE_URL` apontando para banco de teste
    dedicado ou criação de schema/banco efêmero por pacote (ou `testcontainers-go`
    quando Docker estiver disponível), rodando as migrations `goose` antes da
    suíte e limpando via `t.Cleanup(...)` ou transação revertida.
  - **SQLite**: banco em memória ou arquivo temporário em `t.TempDir()`, com
    migrations aplicadas no setup do teste.
- Mantenha testes unitários de handler rápidos usando um repositório em memória
  ou stub, e complemente com testes de integração SQL reais para queries `sqlc`
  e constraints de unicidade.

## Cobertura mínima por recurso

- Requisição sem autenticação (`401`) e acesso a recurso de outro tenant (`404`).
- Corpo JSON malformado (`400`) e campos inválidos (`422` com mapa de erros).
- Caminho feliz conferindo status, cabeçalho `Content-Type`, JSON retornado e
  persistência.
- Concorrência sob `-race` quando houver cache, contador ou estado compartilhado
  em memória.
