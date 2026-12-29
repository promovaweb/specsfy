# ASP.NET Core (.NET)

O especialista ASP.NET Core orienta backends C#/.NET com Minimal APIs ou
controllers, Entity Framework Core com migrations, autenticação e políticas
de autorização, OpenAPI nativo, testes com xUnit e `WebApplicationFactory` e
integração com SPA React (Vite).

## Quando usar

- O projeto possui arquivos `.csproj` ou `.sln` com `Microsoft.NET.Sdk.Web`.
- A tarefa cria ou altera endpoints Minimal API ou controllers, `DbContext`,
  migrations EF Core, políticas de autorização, OpenAPI ou entrega da SPA
  React.
- Você precisa estruturar testes de integração com `WebApplicationFactory` e
  banco isolado ou gerar tipos TypeScript a partir do OpenAPI do ASP.NET Core.

Componentes e estado da SPA React ficam com [React](react.md) e [Vite](vite.md).
Modelagem física e índices SQL ficam com [PostgreSQL](postgres.md).

## Como ele trabalha

1. Confirma `TargetFramework`, uso de Minimal APIs ou Controllers, provedor
   EF Core, esquema de autenticação e OpenAPI nos arquivos `.csproj` e
   `Program.cs`.
2. Organiza o recurso por fatia de domínio com DTOs `record` separados das
   entidades EF Core.
3. Implementa endpoints com `TypedResults` (ou `ActionResult<T>`),
   `ProblemDetails` (RFC 9457) e checagem de autorização e tenant no servidor.
4. Escreve primeiro o teste em vermelho com `xUnit` e
   `WebApplicationFactory<Program>` contra banco isolado.
5. Gera e revisa migrations EF Core, expõe o schema OpenAPI atualizado e
   regenera os tipos TypeScript em `web/`.
6. Roda `dotnet build` e `dotnet test --logger "junit;LogFilePath=test-results/junit.xml"`.

## Padrões aplicados

- Minimal APIs (`MapGroup` + `TypedResults`) como padrão em projetos novos;
  Controllers quando o projeto já os adota.
- DTOs `record` separados das entidades EF Core.
- `AsNoTracking()`, projeção com `.Select(...)` e propagação de
  `CancellationToken` em todas as queries assíncronas.
- `DbContext` sempre `Scoped` (ou `IDbContextFactory<T>` em workers).
- Migrations aplicadas via `dotnet ef migrations bundle` ou etapa dedicada de
  deploy, nunca `EnsureCreated()`.
- Erros padronizados com `AddProblemDetails()` e `UseExceptionHandler()`.
- OpenAPI nativo (`AddOpenApi()`/`MapOpenApi()`) alimentando o cliente
  TypeScript da SPA React.

## Erros que ele evita

- Bloquear threads com `.Result` ou `.Wait()` em operações assíncronas.
- Capturar `DbContext` em serviços `Singleton` ou `BackgroundService` sem
  escopo.
- Retornar entidades EF Core cruas nos endpoints.
- Confiar em `UseInMemoryDatabase` como único teste de persistência.
- Rodar `Database.Migrate()` no boot concorrente de múltiplas réplicas.
- Expor stack traces fora de `Development`.

## Como conferir o resultado

- `dotnet test --logger "junit;LogFilePath=test-results/junit.xml"` passa
  após observar o teste em vermelho.
- Endpoints validados para 401, 404 entre tenants, 400 (`ProblemDetails`) e
  caminho feliz via `WebApplicationFactory<Program>`.
- `dotnet build` passa sem erros de nulabilidade e os tipos TypeScript
  gerados compilam em `web/`.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-dotnet --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [React](react.md) e [Vite](vite.md) cuidam da SPA integrada ao projeto.
- [TypeScript](typescript.md) cuida do cliente tipado gerado do OpenAPI.
- [PostgreSQL](postgres.md) cuida de índices, constraints e planos SQL.
- [Segurança de Aplicações](application-security.md) revisa Identity,
  cookies, JWT, CORS e Data Protection.
- [Modelagem](modeling.md) define entidades e invariantes antes do EF Core.
- [Testes](testing.md) cobre jornada E2E com Playwright.
- [Entrega](delivery.md) e [Observabilidade](observability.md) cobrem imagem
  multi-stage .NET, migration bundle e OpenTelemetry.

## Referência técnica

As instruções completas ficam em
[SKILL.md](../../../specialists/specsfy-specialist-dotnet/SKILL.md),
[standards.md](../../../specialists/specsfy-specialist-dotnet/references/standards.md),
[react.md](../../../specialists/specsfy-specialist-dotnet/references/react.md) e
[testing.md](../../../specialists/specsfy-specialist-dotnet/references/testing.md).
