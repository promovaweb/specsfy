---
name: specsfy-specialist-dotnet
description: "Implementar, revisar e testar backends ASP.NET Core em C# com Minimal APIs ou controllers, Entity Framework Core com migrations, autenticação e políticas de autorização, OpenAPI nativo, testes com xUnit e WebApplicationFactory e integração com SPA React e Vite. Use quando existir arquivo .csproj ou .sln com Microsoft.NET.Sdk.Web e a tarefa tocar endpoints, DbContext, migrations EF Core, autenticação, OpenAPI ou entrega da SPA React. Para componentes e hooks React no cliente, use specsfy-specialist-react; para bancos e índices SQL, combine com specsfy-specialist-postgres."
---

# ASP.NET Core (.NET)

Oriente a aplicação pela versão do SDK em `global.json` e do
`TargetFramework` nos arquivos `.csproj`, pelo estilo de roteamento já
adotado no projeto (Minimal APIs com `MapGroup` ou MVC Controllers), pelo
provedor do EF Core e pelo setup de testes com `xUnit` e
`WebApplicationFactory`.

## Quando usar

| Situação | Abra |
| --- | --- |
| Minimal APIs, controllers, injeção de dependência, EF Core, migrations, autenticação, políticas de autorização, OpenAPI ou `Program.cs` | [Padrões ASP.NET Core](references/standards.md) |
| Template React com Vite, `SpaProxy` ou `server.proxy`, geração de cliente TypeScript do OpenAPI, cookies e CORS | [ASP.NET Core com React](references/react.md) |
| xUnit, `WebApplicationFactory<Program>`, banco isolado, relatório JUnit XML e ciclo vermelho/verde | [Testes em ASP.NET Core](references/testing.md) |

Não use para:

- Componentes, hooks e estado da SPA React em `web/` (ou `client/`). Use
  `specsfy-specialist-react` e `specsfy-specialist-vite`.
- Modelagem avançada de tabelas, índices ou `EXPLAIN` no PostgreSQL. Combine
  com `specsfy-specialist-postgres`.
- Auditoria profunda de autenticação, proteção de dados, CORS ou upload.
  Combine com `specsfy-specialist-application-security`.

## No Specsfy

1. **Fonte de entrada por fase**
   - Em `specsfy-02-backlog`, leia o item em `specs/backlog/` e registre ali
     as decisões e sinais do especialista, além das dúvidas abertas.
   - Em `specsfy-03-specify` e `specsfy-04-validate`, use a
     spec aberta e devolva a conclusão à seção trabalhada pela fase.
   - Em `specsfy-05-tasks`, ajude a sugerir e sincronizar especialistas e modos
     entre o cabeçalho, a seção 8 e as tarefas. Só essa fase escreve a seção 14.
   - Em `specsfy-06-implement`, limite-se à tarefa indicada e ao passo carregado.

   Nas fases com spec, leia a spec aberta indicada pela skill chamadora ou
   localizada por `specsfy status`. Consulte a linha `| Especialistas |`,
   a subseção `#### Especialistas` em `### 8. Plano técnico` e a seção
   pertinente à fase. Leia também `.specsfy/STACK.md` e `.specsfy/RULES.md` e,
   quando a tarefa tocar persistência ou telas, `.specsfy/DATABASE.md` e
   `INTERFACE.md`.
2. Use o formato `Especialista: specsfy-specialist-dotnet` na spec e na
   tarefa. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre grupos de
   endpoints (Minimal APIs ou Controllers), entidades e `DbContext` do EF
   Core, migrations, políticas de autorização e OpenAPI em `Arquitetura e
   módulos` na seção 8, e o contrato OpenAPI em
   `### 10. Interfaces e contratos`.

## Fluxo

1. Ler `*.sln`, `*.csproj`, `global.json` e `Program.cs` para confirmar
   `TargetFramework`, uso de Minimal APIs ou Controllers, provedor EF Core
   (Npgsql, SQL Server, SQLite), autenticação e OpenAPI, consultando
   [references/standards.md](references/standards.md).
2. Organizar o recurso por fatia de domínio (`Features/Customers/` ou
   `Controllers/` + `Services/`), com `record` imutáveis para DTOs de entrada
   e resposta separados das entidades EF Core.
3. Definir endpoints com `TypedResults` (em Minimal APIs) ou `ActionResult<T>`
   (em Controllers), validação explícita (`ProblemDetails` / RFC 9457) e
   políticas de autorização (`RequireAuthorization` + checagem de tenant/dono).
4. Escrever primeiro o teste em vermelho com `xUnit` e
   `WebApplicationFactory<Program>` contra banco isolado, seguindo
   [references/testing.md](references/testing.md).
5. Implementar o recurso, gerar e revisar a migration do EF Core
   (`dotnet ef migrations add ...`), e expor o documento OpenAPI atualizado
   para regenerar os tipos da SPA React conforme
   [references/react.md](references/react.md).
6. Executar `dotnet build --no-restore`, `dotnet test` com logger JUnit XML e
   validar a compilação da SPA React em `web/`.

## Padrões

- Escolher **Minimal APIs** (`app.MapGroup("/api/customers")` + `TypedResults`)
  como padrão em projetos novos pela leveza, menos boilerplate e compatibilidade
  com AOT; manter **Controllers** (`[ApiController]`) quando o projeto já os
  adotar ou precisar de filtros MVC extensos.
- Usar `record` DTOs separados das entidades EF Core (`CreateCustomerRequest`,
  `CustomerResponse`) para impedir over-posting e vazamento de colunas
  internas.
- Aplicar `AsNoTracking()` em consultas EF Core somente leitura e projetar
  direto com `.Select(c => new CustomerResponse(...))` em vez de carregar a
  entidade inteira na memória.
- Passar `CancellationToken` da requisição HTTP até todas as chamadas
  assíncronas do EF Core (`ToListAsync(ct)`, `SaveChangesAsync(ct)`) e
  `HttpClient`.
- Nunca usar `DbContext` com tempo de vida `Singleton`; manter `Scoped`
  (`AddDbContext`) ou `IDbContextFactory<T>` em tarefas em segundo plano
  (`BackgroundService`).
- Aplicar migrations EF Core de forma explícita no deploy (`dotnet ef database
  update` ou migration bundle executável `dotnet ef migrations bundle`), nunca
  via `Database.EnsureCreated()` em produção.
- Usar `IProblemDetailsService` (`AddProblemDetails()` + `UseExceptionHandler()`)
  para padronizar respostas de erro RFC 9457 sem expor stack traces fora de
  `Development`.
- Proteger rotas por padrão (`FallbackPolicy` ou `.RequireAuthorization()` no
  grupo `/api`) e conferir `entity.TenantId == currentTenantId` no servidor,
  respondendo `404` quando o registro pertencer a outro tenant.
- Gerar OpenAPI com `Microsoft.AspNetCore.OpenApi` (`AddOpenApi()` /
  `MapOpenApi()`) ou o gerador já configurado no projeto (Swashbuckle/NSwag)
  como fonte única para os tipos TypeScript em `web/`.

## Antipadrões

- Chamar `.Result` ou `.Wait()` em `Task` dentro de endpoints ou serviços:
  causa thread pool starvation e deadlocks sob carga.
- Registrar ou capturar `DbContext` dentro de um serviço `Singleton` ou
  `BackgroundService` sem criar `IServiceScope`: corrompe estado e falha em
  concorrência.
- Retornar entidades EF Core diretamente no endpoint: dispara ciclos de
  serialização JSON e expõe propriedades internas.
- Usar `UseInMemoryDatabase` do EF Core como único teste de persistência:
  ele ignora chaves estrangeiras, constraints únicas, transações e SQL real.
- Rodar `Database.Migrate()` automaticamente no `Program.cs` em aplicações
  com múltiplas réplicas simultâneas: provoca condição de corrida na tabela
  `__EFMigrationsHistory`.
- Expor `UseDeveloperExceptionPage()` ou detalhes internos de exceção em
  produção.

## Validação

- `dotnet test --logger "junit;LogFilePath=test-results/junit.xml"` passando
  após observar o teste novo falhar antes da implementação.
- Para cada endpoint novo ou alterado: teste sem autenticação (`401`), outro
  tenant (`404` ou `403`), entrada inválida (`400` com `ValidationProblemDetails`)
  e caminho feliz (`200`/`201`) conferindo o banco isolado via
  `WebApplicationFactory<Program>`.
- `dotnet build` sem erros nem avisos críticos de nulabilidade (`Nullable`
  habilitado).
- Conferência de `dotnet ef migrations list` sem pendências não versionadas e
  tipos TypeScript regenerados do OpenAPI compilando sem erro em `web/`.
- Não declarar um endpoint autorizado, livre de N+1 ou com migrations prontas
  sem comprovar esses resultados; linguagem absoluta sem prova é proibida.

## Skills relacionadas

- `specsfy-specialist-react` e `specsfy-specialist-vite` para a SPA React
  integrada via Vite.
- `specsfy-specialist-typescript` para o cliente tipado gerado a partir do
  OpenAPI do ASP.NET Core.
- `specsfy-specialist-postgres` para modelagem física, índices e planos SQL
  com Npgsql / EF Core.
- `specsfy-specialist-application-security` para hardening de Identity,
  cookies, JWT, CORS, Data Protection e políticas de autorização.
- `specsfy-specialist-modeling` para definir entidades e invariantes antes de
  gerar entidades e migrations EF Core.
- `specsfy-specialist-testing` para estratégia de testes e jornada E2E com
  Playwright sobre a SPA React.
- `specsfy-specialist-delivery` e `specsfy-specialist-observability` para
  imagem multi-stage .NET, migration bundle e OpenTelemetry.
- `specsfy-specialist-nestjs`, `specsfy-specialist-fastapi`,
  `specsfy-specialist-django` e `specsfy-specialist-spring-boot` são
  alternativas de servidor em TypeScript, Python e Java/Kotlin.

Leia [references/standards.md](references/standards.md) para Minimal APIs vs
Controllers, EF Core, migrations, autorização, OpenAPI e fontes oficiais.
Leia [references/react.md](references/react.md) para template React com Vite,
proxy, sessão e geração de cliente TypeScript.
Leia [references/testing.md](references/testing.md) para xUnit,
`WebApplicationFactory`, banco isolado e relatório JUnit XML.
