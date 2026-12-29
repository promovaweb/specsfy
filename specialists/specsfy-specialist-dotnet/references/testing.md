# Testes em ASP.NET Core

## Comando e relatório JUnit XML

Use `xUnit` com `Microsoft.AspNetCore.Mvc.Testing` (`WebApplicationFactory<Program>`)
e o pacote `JunitXml.TestLogger` no projeto de testes para emitir JUnit XML:

```bash
dotnet test
dotnet test --logger "junit;LogFilePath=test-results/junit.xml"
```

Exponha a classe `Program` ao projeto de testes adicionando
`public partial class Program;` no final de `Program.cs` (ou via
`InternalsVisibleTo` no `.csproj`).

## Banco isolado e `WebApplicationFactory`

- Nunca aponte testes de integração para o banco de desenvolvimento.
- Crie uma `CustomWebApplicationFactory : WebApplicationFactory<Program>` que
  sobrescreve o `DbContextOptions<AppDbContext>` apontando para um banco
  isolado:
  - **PostgreSQL real** com `Testcontainers.PostgreSql` (recomendado quando a
    aplicação usa Postgres em produção, índices ou constraints específicas);
  - **SQLite em memória com conexão aberta** apenas para testes rápidos sem
    SQL específico de Postgres;
  - Evite `UseInMemoryDatabase` do EF Core como substituto de testes de
    integração, porque não valida SQL, chaves estrangeiras nem transações.
- Aplique as migrations (`await db.Database.MigrateAsync()`) na inicialização
  da fixture e limpe tabelas (por exemplo com `Respawn`) ou use banco por
  classe de teste (`IClassFixture`).

## Teste em vermelho antes do código

1. Escreva primeiro o teste com `WebApplicationFactory<Program>` cobrindo:
   - chamada sem autenticação (`HttpStatusCode.Unauthorized`);
   - leitura de recurso de outro tenant (`HttpStatusCode.NotFound`);
   - payload inválido (`HttpStatusCode.BadRequest` com `ProblemDetails`);
   - caminho feliz (`HttpStatusCode.Created` / `HttpStatusCode.OK`)
     conferindo o estado salvo no banco isolado.
2. Rode `dotnet test` e confirme a falha esperada antes de criar o endpoint ou
   serviço.
3. Implemente a menor fatia até o teste ficar verde.
4. Execute `dotnet build` e
   `dotnet test --logger "junit;LogFilePath=test-results/junit.xml"`.

## Fontes oficiais

- Testes de integração com `WebApplicationFactory`: https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests
- xUnit: https://xunit.net/
- `dotnet test` CLI: https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-test
- Testcontainers para .NET: https://dotnet.testcontainers.org/
