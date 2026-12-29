# Padrões ASP.NET Core (.NET)

## Índice das referências

- [standards.md](standards.md): estrutura da solução, Minimal APIs vs
  Controllers, EF Core com migrations, autenticação e autorização, OpenAPI,
  desempenho e fontes oficiais.
- [react.md](react.md): template React com Vite, proxy de desenvolvimento,
  contrato OpenAPI para TypeScript, cookies e CORS.
- [testing.md](testing.md): xUnit, `WebApplicationFactory<Program>`, banco
  isolado e relatório JUnit XML.

## Estrutura de solução recomendada

```text
App.sln
src/
  App.Api/
    App.Api.csproj
    Program.cs                  # DI, middleware, OpenAPI, health checks, grupos de rotas
    Data/
      AppDbContext.cs           # DbContext, configurações Fluent API
      Migrations/               # Migrations EF Core versionadas
    Features/
      Customers/
        Customer.cs             # Entidade persistida
        CustomerDtos.cs         # Records de entrada e saída
        CustomerEndpoints.cs    # MapGroup("/api/customers") com TypedResults
    Infrastructure/
      Auth/                     # Policies, IAuthorizationHandler, tenant accessor
tests/
  App.Api.Tests/
    App.Api.Tests.csproj
    CustomWebApplicationFactory.cs
    CustomerEndpointsTests.cs
web/                            # SPA React com Vite (ou src/App.Client)
```

## Minimal APIs vs Controllers

| Escolha | Quando adotar | Padrão de retorno e validação |
| --- | --- | --- |
| Minimal APIs (`MapGroup`) | Padrão para projetos novos; sintaxe direta, excelente desempenho e compatível com Native AOT | `TypedResults.Ok(...)`, `TypedResults.Created(...)`, `TypedResults.ValidationProblem(...)` e endpoint filters |
| MVC Controllers (`[ApiController]`) | Projetos existentes baseados em controllers ou que dependem de filtros MVC e convenções legadas | `ActionResult<T>`, `[ApiController]` com resposta automática `ValidationProblemDetails` |

Evite misturar os dois estilos para o mesmo recurso; siga o padrão já
estabelecido na solução.

## Entity Framework Core e migrations

- Configure relacionamentos, tamanhos máximos e índices via `IEntityTypeConfiguration<T>`
  (Fluent API) em vez de espalhar tudo em atributos soltos.
- Use `.AsNoTracking()` em leituras e projeções `.Select(...)` para transferir
  só as colunas necessárias.
- Sempre propague `CancellationToken` em operações assíncronas (`FirstOrDefaultAsync(ct)`,
  `ToListAsync(ct)`, `SaveChangesAsync(ct)`).
- Gere migrations com `dotnet ef migrations add <Nome>` e inspecione o código
  gerado antes de versionar.
- Em produção, aplique migrations como etapa dedicada de deploy usando
  `dotnet ef migrations bundle` (executável idempotente) ou `dotnet ef database update`,
  nunca via `EnsureCreated()` nem no boot concorrente de múltiplas réplicas.

## Autenticação, autorização e segurança

- Configure `AddAuthentication()` e `AddAuthorizationBuilder()` com política
  padrão exigindo usuário autenticado; libere rotas abertas com
  `.AllowAnonymous()` (por exemplo `/healthz`).
- Para aplicações web no mesmo domínio com SPA React, cookies de sessão
  (`CookieAuthenticationDefaults` / ASP.NET Core Identity) com `HttpOnly`,
  `SecurePolicy = CookieSecurePolicy.Always` e `SameSiteMode.Lax` + proteção
  antiforgery (`IAntiforgery`) evitam tokens no `localStorage`.
- Para APIs consumidas por terceiros ou aplicativos nativos, use JWT Bearer
  com validação explícita de `Issuer`, `Audience` e assinatura.
- Confira o tenant/dono em toda consulta (`Where(c => c.TenantId == tenantId)`)
  ou via `IAuthorizationService`, respondendo `404` quando o recurso pertencer
  a outro tenant.
- Ative `AddProblemDetails()` e `UseExceptionHandler()` para respostas de erro
  padronizadas (RFC 9457) sem vazar detalhes internos fora de `Development`.

## OpenAPI nativo e contratos

- Em versões modernas do ASP.NET Core, use `Microsoft.AspNetCore.OpenApi`
  (`builder.Services.AddOpenApi()` e `app.MapOpenApi()`), mantendo compatível
  com Swashbuckle ou NSwag quando o projeto já os utilizar.
- Use `TypedResults` ou `[ProducesResponseType]` para que códigos de status
  (`200`, `201`, `400`, `404`) e schemas entrem corretamente no OpenAPI.
- Exponha `/healthz` com `builder.Services.AddHealthChecks()` e
  `app.MapHealthChecks("/healthz").AllowAnonymous()`.

## Comandos principais

```bash
dotnet restore
dotnet build
dotnet run --project src/App.Api
dotnet ef migrations add CreateCustomers --project src/App.Api
dotnet ef database update --project src/App.Api
dotnet ef migrations list --project src/App.Api
dotnet publish src/App.Api -c Release -o out
```

## Fontes oficiais

- Documentação ASP.NET Core: https://learn.microsoft.com/en-us/aspnet/core/
- Minimal APIs: https://learn.microsoft.com/en-us/aspnet/core/fundamentals/minimal-apis
- Entity Framework Core: https://learn.microsoft.com/en-us/ef/core/
- EF Core Migrations: https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/
- Autenticação e autorização: https://learn.microsoft.com/en-us/aspnet/core/security/authorization/introduction
- OpenAPI no ASP.NET Core: https://learn.microsoft.com/en-us/aspnet/core/fundamentals/openapi/overview
- ProblemDetails (RFC 9457): https://learn.microsoft.com/en-us/aspnet/core/fundamentals/error-handling
