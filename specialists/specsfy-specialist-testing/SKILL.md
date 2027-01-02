---
name: specsfy-specialist-testing
description: Escrever e executar testes em todas as stacks suportadas com isolamento, determinismo e falha diagnosticável. Cobre os modos pest (PHP/Laravel), playwright (E2E de navegador) e vitest (TypeScript/React com Testing Library), além dos runners nativos de cada stack (go test, cargo test/nextest, bun test, pytest/manage.py test, RSpec/Minitest, dotnet test/xUnit e Maven/Gradle com JUnit 5). Implemente o teste designado pela skill specsfy-06-implement no modo tests, no nível informado e com o runner instalado; não use para revisar acessibilidade (`specsfy-specialist-interface`), para a lógica do framework (`specsfy-specialist-laravel`, `specsfy-specialist-react`) nem para montar o pipeline de entrega (`specsfy-specialist-delivery`).
---

# Testes

Cobre a ferramenta que executa o teste em qualquer stack do Specsfy. Os modos
dedicados atendem Pest/PHPUnit (`pest`), navegador de ponta a ponta
(`playwright`) e TypeScript/React (`vitest`), e o guia de runners abaixo cobre
as demais stacks (`go test`, `cargo test`, `bun test`, `pytest`, RSpec/Minitest,
`dotnet test` e JUnit 5). O que testar, em que nível e com qual evidência de RED
continua sendo decisão do método.

## Quando usar

| Situação | Modo | Abra |
| --- | --- | --- |
| Escrever teste PHP com Pest ou PHPUnit, incluindo testes Laravel com factories, banco de teste e fakes, ou executar suíte em paralelo | pest | [Pest e Laravel](references/pest.md) |
| Escrever E2E automatizado previsto no plano, com Playwright confirmado na stack ou decisão explícita de instalar o runner em stack compatível | playwright | [Playwright e E2E](references/playwright.md) |
| Escrever unit ou teste de componente em TypeScript e React, simular rede, controlar timer, medir cobertura ou organizar projeto com Vitest | vitest | [Vitest e componente React](references/vitest.md) |
| Escrever testes de servidor nas demais stacks (`go test`, `cargo test` / `cargo nextest`, `bun test`, `pytest` / `manage.py test`, RSpec / Minitest, `dotnet test` / xUnit, Maven / Gradle com JUnit 5) | runner nativo da stack | [Runners por stack](#runners-por-stack) e especialista da stack |

## Runners por stack

| Stack | Runner | Marcador `SPECSFY:` | Banco de teste |
| --- | --- | --- | --- |
| Laravel (PHP) | Pest / PHPUnit (`php artisan test`) | `// SPECSFY: ...` | `.env.testing` + SQLite `:memory:` ou transações |
| Rails | RSpec (`bundle exec rspec`) ou Minitest (`bin/rails test`) | `# SPECSFY: ...` | bloco `test` do `config/database.yml` |
| Go / Laravel for Go | `go test -race ./...` (ou `go test ./...`) | `// SPECSFY: ...` | `.env.test` com `DATABASE_URL` de teste ou SQLite `:memory:` |
| Rust / Laravel for Rust | `cargo test` / `cargo nextest` | `// SPECSFY: ...` | `#[sqlx::test]` ou `DATABASE_URL` de teste |
| Bun / Hono | `bun test` | `// SPECSFY: ...` | `bun:sqlite` `:memory:` ou `.env.test` |
| Next.js, TanStack Start, React Router, Vite, NestJS | Vitest (`vitest run`) ou Jest | `// SPECSFY: ...` | `.env.test` com `DATABASE_URL` de teste |
| Cloudflare Workers | Vitest (`@cloudflare/vitest-plugin`) | `// SPECSFY: ...` | D1/KV/R2 locais isolados (nunca `--remote`) |
| FastAPI / Django | `pytest` (`pytest-django`) ou `manage.py test` | `# SPECSFY: ...` | banco `test_` do Django ou `.env.test` |
| ASP.NET Core (.NET) | `dotnet test` (xUnit + `WebApplicationFactory`) | `// SPECSFY: ...` | banco isolado de teste (nunca `EnsureDeleted` em dev) |
| Spring Boot | `./mvnw test` ou `./gradlew test` (JUnit 5 + Testcontainers) | `// SPECSFY: ...` | datasource de teste / Testcontainers (nunca Flyway `clean` em dev) |

Não use para:

- Decidir escopo, nível, critério de aceite ou evidência RED do teste. Use
  `specsfy-06-implement` no modo `tests`, que lê o Gherkin da spec e o
  `test-levels.md`; este especialista escreve e executa o teste na ferramenta
  escolhida.
- Revisar semântica, foco, contraste e leitor de tela ou verificar teclado
  manualmente. Use a skill `specsfy-specialist-interface` no modo `accessibility`.
- Corrigir a lógica de framework, ORM ou domínio (Eloquent, React, Next.js, Go,
  Rust, Rails, FastAPI, Django, .NET ou Spring Boot). Use o especialista da
  stack; o teste apenas revela o comportamento.
- Montar pipeline, promoção e rollback de entrega. Use
  `specsfy-specialist-delivery` e traga só o comando de teste que o pipeline
  executa.

Para um teste de comportamento da aplicação Laravel, combine
`testing/pest + laravel/app`. Use a skill `specsfy-specialist-testing` em `pest` para
o teste e `specsfy-specialist-laravel` em `app` para comportamento, migrations
do framework e domínio. Para schema SQL, índices e plano de execução, use o
especialista da engine observada, como PostgreSQL ou MySQL.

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
   pertinente à fase. Consulte os critérios de aceite (ACs) relevantes. Se receber
   apenas um ID inequívoco, use `specsfy specs show <id> --content`.
   Leia também `.specsfy/STACK.md` e `.specsfy/RULES.md`.
2. Na skill `specsfy-06-implement` no modo `tests`, receba passo, tarefa, AC, nível
   e runner. Em `prepare`, a tarefa `[TEST] [TDD]` indicada ainda está aberta.
   Use o modo registrado como
   `Especialista: specsfy-specialist-testing (pest)`, `(playwright)` ou
   `(vitest)`. Em caso de dúvida, confira configuração, scripts e lockfiles.
   Devolva divergências ao chamador para decisão.
3. Devolva a saída à fase chamadora para registro no destino do item 1.
   No passo `prepare`, o modo `tests` registra o RED, conclui o checklist
   da tarefa e retorna a `specsfy-05-tasks` com o Plan Gate ainda `Pending`.
   Estado e gates permanecem sob responsabilidade do método.
4. Antes de cada comando focal, suíte ou regressão, obtenha `SAFE` para o
   comando exato com `specsfy gate database`, mesmo se o teste parecer
   independente de banco. Siga a [proteção obrigatória](references/standards.md#banco-de-teste).

## Fluxo

1. Leia [references/standards.md](references/standards.md) e a referência do
   modo. Confirme versão, configuração, ambiente e comando do runner instalado.
2. Escreva o teste conforme o AC e no nível recebido. Dê ao caso um nome que
   descreva o comportamento observável e coloque o marcador `SPECSFY:` com os
   IDs da spec junto à definição do teste. Preserve a fronteira que o AC prova.
3. Em `prepare`, devolva ID da tarefa, comando exato, nome, arquivo, marcador
   e saída literal da falha de comportamento que comprova RED. Corrija falhas
   de sintaxe, importação, fixture ou ambiente antes de entregar o retorno.
4. Em `cycle`, devolva os resultados focais e das suítes relacionadas para o
   registro de RED, GREEN e REFACTOR. Em `verify`, devolva os resultados e
   lacunas solicitados para a conferência de rastreabilidade e aceite.

### Modo pest

1. Confirme o runner e a configuração no `composer.lock` e no `phpunit.xml`.
   Use a API de Pest quando instalado ou preserve o estilo da suíte PHPUnit
   existente. Confirme Laravel pelo framework instalado e pelo bootstrap.
2. Implemente o nível recebido. Unidade roda sem carregar a aplicação Laravel.
   Para Feature, use a base do framework e os helpers de HTTP/autenticação.
3. Em Laravel, exija `.env.testing` com `APP_ENV=testing` e banco separado.
   Use `DatabaseTransactions` em schema já migrado, com factories restritas
   ao caso. `RefreshDatabase` e `DatabaseMigrations` são aceitos somente com
   SQLite em memória, confirmado pelo gate de banco. Nos demais bancos, o
   método veda os dois e os equivalentes destrutivos.
4. Use datasets para variar entradas e fakes para efeitos fora da fronteira
   do teste. Com fake HTTP parcial, habilite `Http::preventStrayRequests()`,
   restrinja o padrão e confira a requisição enviada.
5. Execute o teste focal com `--filter` e a suíte correspondente após obter
   `SAFE` para cada comando. Em paralelo, confira a compatibilidade de
   ParaTest e os bancos por processo. Veja [references/pest.md](references/pest.md).

### Modo playwright

1. Confirme o plano de teste automatizado no navegador e o runner compatível.
   Se ele ainda não estiver instalado, a spec precisa registrar essa decisão.
   Confira `playwright.config.ts`, `baseURL`, servidor de teste, projeto de
   navegador e o script no `package.json`.
2. Escreva locator por papel, rótulo ou texto, com `getByRole` como primeira
   escolha. `getByTestId` entra quando o texto é dinâmico ou traduzido.
3. Use asserção de espera do próprio Playwright. Remova `waitForTimeout` e espera
   fixa.
4. Reaproveite `storageState` só em casos que podem executar simultaneamente
   com a mesma conta sem interferência. Separe conta por worker ou dados por
   fixture quando houver mutação de estado. Mantenha o estado fora do Git.
5. Use `retain-on-failure` para preservar o trace da tentativa que falhou,
   inclusive a inicial. Em CI, publique um blob protegido por shard e gere
   um relatório com todos os blobs.
   Detalhe em [references/playwright.md](references/playwright.md).

### Modo vitest

1. Confirme versão do Vitest, configuração de `test`, ambiente (`jsdom` ou
   `happy-dom`) e script de execução.
2. Teste unidade por função pura e componente por comportamento visível ao
   usuário, com Testing Library e consulta por papel.
3. Use `vi.mock`, `vi.fn`, `vi.useFakeTimers` e MSW com escopo mínimo. Mockar o
   próprio módulo sob teste invalida o teste.
4. Meça cobertura do arquivo alterado, não só o total do projeto, e trate
   cobertura como sinal, não como meta.
5. Execute `vitest run` com filtro, depois a suíte, em CI e local com o mesmo
   comando. Detalhe em [references/vitest.md](references/vitest.md).

## Padrões

- Nome do teste descreve a regra e o resultado esperado, no formato
  "rejeita pedido sem cliente" e não "testa validação".
- Um comportamento por teste, com uma asserção principal. Várias asserções são
  aceitáveis quando descrevem o mesmo efeito.
- Teste atravessa a interface pública do módulo. Teste que chama método privado
  trava a implementação.
- Controle relógio, dados e ordem. Preserve a fronteira real que o teste deve
  provar e use uma sandbox declarada ao integrar com um provedor externo.
- Dado de teste nasce do próprio teste ou de factory explícita, com estado
  inicial conhecido. Teste que depende de massa criada por outro teste é
  dependente de ordem.
- Espera é sempre por condição observável, nunca por tempo fixo.
- Teste de banco usa banco separado, com nome que identifica ambiente de teste.
- Falha mostra o valor recebido e o esperado, suficiente para diagnóstico sem
  abrir o código.
- Suíte rápida é requisito de uso: teste de unidade em milissegundos, integração
  em segundos, E2E em minutos e só para jornada crítica.
- Teste instável é corrigido ou removido com justificativa. Retry não transforma
  teste frágil em confiável.
- Seletor de E2E usa papel, rótulo ou texto visível. Classe CSS e estrutura de
  `div` mudam sem mudar comportamento.
- Cobertura é lida por arquivo alterado e por caminho de decisão, não por
  percentual global isolado.
- Comando de teste é o mesmo no terminal e no CI. Script que só existe na máquina
  de quem escreveu não comprova nada.

## Antipadrões

- `sleep` ou `waitForTimeout` como sincronização: deixa a suíte lenta e ainda
  falha de forma intermitente em máquina carregada.
- Snapshot de página ou de componente inteiro: qualquer mudança visual gera
  revisão cega e o teste deixa de proteger comportamento.
- Mock do próprio módulo sob teste, com asserção sobre a chamada interna: prova
  que o mock foi chamado, não que a regra funciona.
- E2E para cada variação de unidade: a suíte fica lenta, instável e cara, sem
  cobrir mais regra.
- Teste que compartilha registro criado por outro teste e depende da ordem de
  execução.
- Teste sem asserção ou com asserção que aceita qualquer valor.
- Banco de teste apontando para o banco de desenvolvimento ou comando destrutivo
  executado sem a proteção do método.
- Retry em teste de unidade para esconder corrida.
- `storageState` de sessão real versionado no Git.
- Cobertura perseguida com teste sem asserção.

## Validação

- Saída do teste focal com o nome do caso e o resultado, anexada à spec.
- Falha esperada observada quando o método pede RED, com a mensagem que aponta o
  comportamento ausente.
- Suíte relacionada verde depois da mudança, sem reduzir cobertura do arquivo
  alterado.
- Teste repetido em execução paralela ou repetida não muda de resultado; quando
  muda, a instabilidade está registrada com dono e prazo.
- Resultado `SAFE` registrado para cada comando focal, suíte e regressão,
  incluindo os bancos por processo quando houver paralelismo.
- E2E com trace da falha original acessível no relatório consolidado de CI,
  sob acesso restrito e retenção definida.
- Mesmo comando executa local e em CI, com a mesma versão de runner.
- Não declare suíte confiável ou cobertura suficiente sem essas evidências;
  execução verde não mede qualidade do teste.

## Skills relacionadas

- `specsfy-specialist-laravel` define aplicação, Eloquent, fila e regra de
  negócio e migrations do framework; aqui se implementa o teste designado.
- `specsfy-specialist-react` define componente, hook e estado; aqui se testa o
  comportamento visível com Testing Library.
- `specsfy-specialist-nextjs` define rota, cache e fronteira server/client; aqui
  se testa a jornada no navegador e a unidade do módulo.
- `specsfy-specialist-typescript` define tipo e configuração do projeto; o teste
  aproveita o mesmo contrato de tipo.
- `specsfy-specialist-interface` define acessibilidade e semântica; o teste E2E
  pode chamar a verificação automatizada, sem substituir a revisão.
- `specsfy-specialist-delivery` monta pipeline e promoção; aqui se entrega o
  comando e o artefato que o pipeline consome.
- `specsfy-specialist-debugging` investiga a causa quando o teste revela falha
  que não é do próprio teste.
- `specsfy-specialist-mcp` define o contrato Streamable HTTP e as primitivas;
  aqui se testa a chamada, a saída estruturada e a recusa de acesso.
- `specsfy-specialist-storybook` cobre a interação e a acessibilidade de cada
  componente nas stories; aqui ficam os testes unitários e E2E.
- `specsfy-specialist-inertia` define a página e as props; aqui se escreve o
  teste de página Inertia que confere componente e props.
- `specsfy-specialist-rails` para testes Minitest e RSpec de controllers, models e integração no servidor Rails.
- `specsfy-specialist-go` para testes de servidor em Go com `go test -race` e `httptest`.
- `specsfy-specialist-termfy` para testes offline com `go test -race ./...`, testes de frame da TUI e `make validate` em binários Termfy Go.
- `specsfy-specialist-go-sdk` para testes 100% offline com `go test -race ./...`, `httptest` e doubles em memória dos módulos do Promovaweb Go SDK.
- `specsfy-specialist-rust` para testes de rotas `axum` com `cargo test`, `cargo nextest` e `#[sqlx::test]`.
- `specsfy-specialist-bun` para testes no runtime Bun com `bun test` e saída JUnit XML.
- `specsfy-specialist-hono` para testes de API em memória com `app.request(...)` e `testClient(app)`.
- `specsfy-specialist-cloudflare-workers` para testes no runtime Workers com `@cloudflare/vitest-pool-workers` e D1 isolado.
- `specsfy-specialist-tanstack-start` para testes de `createServerFn`, loaders e rotas com Vitest.
- `specsfy-specialist-react-router` para testes de rotas, loaders e actions com Vitest e `createRoutesStub`.
- `specsfy-specialist-vite` para Vitest integrado ao `vite.config.ts` e validação de SPAs com `vite preview`.
- `specsfy-specialist-nestjs` para testes de módulos e endpoints com `@nestjs/testing`, Vitest/Jest e JUnit XML.
- `specsfy-specialist-fastapi` para testes ASGI com `pytest`, `httpx.AsyncClient`, `dependency_overrides` e JUnit XML.
- `specsfy-specialist-django` para testes no servidor com `pytest-django` (JUnit XML), `manage.py test` e `assertNumQueries`.
- `specsfy-specialist-dotnet` para testes de integração com xUnit, `WebApplicationFactory<Program>` e logger JUnit XML.
- `specsfy-specialist-spring-boot` para testes JUnit 5, `MockMvc`, Testcontainers (`@ServiceConnection`) e relatórios JUnit XML.

O método que decide o que testar é `specsfy-06-implement` no modo `tests`, com o
Gherkin da spec e a tabela de níveis. Este especialista não substitui essa
decisão e não registra gate.

Leia [references/standards.md](references/standards.md) para o índice dos modos,
as regras comuns e as fontes oficiais, [references/pest.md](references/pest.md)
para Pest e Laravel, [references/playwright.md](references/playwright.md) para
E2E de navegador e [references/vitest.md](references/vitest.md) para Vitest e
componente React.
