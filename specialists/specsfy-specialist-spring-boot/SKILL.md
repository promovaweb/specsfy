---
name: specsfy-specialist-spring-boot
description: "Implementar, revisar e testar backends Spring Boot em Java ou Kotlin com Spring MVC, Spring Security (SecurityFilterChain), Spring Data JPA sem Open Session in View, migrations Flyway, Testcontainers com @ServiceConnection, JUnit 5 e entrega de SPA React com Vite em produção. Use quando pom.xml ou build.gradle(.kts) depender de spring-boot-starter-web e a tarefa tocar controllers, services, repositórios JPA, migrations Flyway, segurança ou integração com React. Para componentes React no cliente, use specsfy-specialist-react; para bancos e índices SQL, combine com specsfy-specialist-postgres."
---

# Spring Boot (Java / Kotlin)

Oriente a aplicação pela versão real do Spring Boot e do JDK em `pom.xml` ou
`build.gradle(.kts)`, pela linguagem do projeto (Java com `record` ou Kotlin
com `data class`), pelo `SecurityFilterChain` configurado e pelo esquema de
migrations Flyway em `src/main/resources/db/migration/`.

## Quando usar

| Situação | Abra |
| --- | --- |
| Spring MVC, Spring Security, Spring Data JPA, Flyway, Bean Validation, `ProblemDetail`, Actuator ou build Maven/Gradle | [Padrões Spring Boot](references/standards.md) |
| SPA React com Vite servida em produção pelo Spring Boot, OpenAPI (`springdoc-openapi`) para tipos TypeScript, sessão/CSRF e proxy | [Spring Boot com React](references/react.md) |
| JUnit 5, `MockMvc`, Testcontainers com `@ServiceConnection`, relatórios JUnit XML (Surefire/Gradle) e ciclo vermelho/verde | [Testes em Spring Boot](references/testing.md) |

Não use para:

- Componentes, hooks e estado da SPA React em `web/`. Use
  `specsfy-specialist-react` e `specsfy-specialist-vite`.
- Modelagem profunda de tabelas, índices ou `EXPLAIN` no PostgreSQL. Combine
  com `specsfy-specialist-postgres`.
- Auditoria dedicada de autenticação, OAuth2/JWT, CSRF ou upload. Combine com
  `specsfy-specialist-application-security`.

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
2. Use o formato `Especialista: specsfy-specialist-spring-boot` na spec e na
   tarefa. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre controllers
   Spring MVC, regras do `SecurityFilterChain`, entidades JPA, scripts Flyway
   e endpoints de contrato em `Arquitetura e módulos` na seção 8, e o contrato
   OpenAPI (`springdoc-openapi`) em `### 10. Interfaces e contratos`.

## Fluxo

1. Ler `pom.xml` ou `build.gradle(.kts)` e `application.yml`/`application.properties`
   para confirmar a versão do Spring Boot, JDK, linguagem (Java ou Kotlin),
   ferramenta de build (`./mvnw` ou `./gradlew`), Spring Security e Flyway,
   consultando [references/standards.md](references/standards.md).
2. Organizar o recurso por pacote de domínio (`com.app.customers`) com
   controller fino, service transacional (`@Transactional`), repositório
   Spring Data JPA e DTOs imutáveis (`record` em Java ou `data class` em
   Kotlin).
3. Validar entrada com Jakarta Bean Validation (`@Valid`) e mapear erros de
   domínio e validação para `ProblemDetail` (RFC 9457) num
   `@RestControllerAdvice` central.
4. Configurar autenticação e autorização no `SecurityFilterChain` (lambda DSL)
   e filtrar toda busca persistida pelo `tenantId` autenticado, respondendo
   `404` quando o recurso pertencer a outro tenant.
5. Escrever primeiro o teste em vermelho com JUnit 5, `MockMvc` (ou
   `TestRestTemplate`) e Testcontainers (`@ServiceConnection`), seguindo
   [references/testing.md](references/testing.md).
6. Criar a migration SQL versionada em `src/main/resources/db/migration/V<N>__<descricao>.sql`
   (Flyway), implementar a menor fatia até os testes passarem e conferir a
   entrega da SPA React em produção conforme
   [references/react.md](references/react.md).
7. Rodar `./mvnw test` (ou `./gradlew test`), conferir os relatórios JUnit
   XML gerados e verificar o empacotamento (`./mvnw package -DskipTests` ou
   `./gradlew bootJar`).

## Padrões

- Usar **injeção por construtor** em beans Spring (nunca `@Autowired` em
  campo privado), mantendo dependências imutáveis (`final` em Java / `val` em
  Kotlin) e fáceis de testar sem contexto completo.
- Desativar Open Session in View (`spring.jpa.open-in-view=false`) e definir
  `spring.jpa.hibernate.ddl-auto=validate` em produção: toda alteração de
  schema nasce em migration Flyway versionada, nunca gerada pelo Hibernate.
- Nunca retornar entidades `@Entity` JPA diretamente em `@RestController`:
  projetar para DTO (`record` / `data class`) dentro da transação de serviço
  para evitar `LazyInitializationException`, N+1 e vazamento de colunas.
- Carregar associações necessárias com `JOIN FETCH`, `@EntityGraph` ou
  projeções de interface/DTO no repositório; manter `@ManyToOne` e
  `@OneToOne` como `FetchType.LAZY` por padrão.
- Usar `@Transactional(readOnly = true)` em leituras e `@Transactional` em
  escritas na camada de serviço (nunca no controller).
- Configurar Spring Security com `SecurityFilterChain` em lambda DSL, negando
  acesso por padrão (`anyRequest().authenticated()`) e liberando explicitamente
  rotas públicas (`/actuator/health`, assets estáticos da SPA).
- Tratar scripts Flyway já aplicados (`V<N>__*.sql`) como imutáveis; qualquer
  ajuste exige nova versão `V<N+1>__*.sql` para preservar o checksum.
- Habilitar `spring.mvc.problemdetails.enabled=true` e `@RestControllerAdvice`
  para padronizar respostas de erro RFC 9457 sem expor stack traces.
- Em Java 21+, avaliar `spring.threads.virtual.enabled=true` quando a carga
  for intensiva em I/O bloqueante, verificando compatibilidade dos drivers
  contra pinning.

## Antipadrões

- Deixar `spring.jpa.open-in-view=true` (padrão do Spring Boot): dispara
  queries SQL silenciosas durante a serialização JSON fora da transação e
  prende conexões do HikariCP.
- Usar `spring.jpa.hibernate.ddl-auto=update` em produção: cria alterações
  imprevisíveis de schema sem controle nem revisão.
- Anotar `@Transactional` em método privado ou chamá-lo via `this.metodo()`
  na mesma classe: o proxy do Spring ignora a anotação e executa sem
  transação.
- Testar repositórios JPA apenas contra H2 em memória quando produção usa
  PostgreSQL: mascara tipos SQL, índices parciais e migrations Flyway reais.
- Desabilitar CSRF em aplicações com autenticação por cookie de sessão sem
  justificativa e sem token stateless.
- Editar uma migration Flyway já aplicada em staging ou produção: quebra a
  validação de checksum no boot da aplicação.

## Validação

- `./mvnw test` (Surefire em `target/surefire-reports/TEST-*.xml`) ou
  `./gradlew test` (em `build/test-results/test/TEST-*.xml`) verde após
  observar o teste novo falhar antes da implementação.
- Para cada endpoint novo ou alterado: teste sem autenticação (`401`), outro
  tenant (`404` ou `403`), payload inválido (`400` com `ProblemDetail`) e
  caminho feliz (`200`/`201`) rodando contra PostgreSQL real em Testcontainers
  com as migrations Flyway aplicadas.
- Build do artefato executável (`./mvnw package -DskipTests` ou
  `./gradlew bootJar`) sem erros e tipos TypeScript da SPA alinhados ao
  OpenAPI (`springdoc-openapi`).
- Não declarar um endpoint seguro, livre de N+1 ou com migrations válidas sem
  essa comprovação; afirmação sem prova é proibida.

## Skills relacionadas

- `specsfy-specialist-react` e `specsfy-specialist-vite` para a SPA React em
  `web/` servida em produção pelo Spring Boot.
- `specsfy-specialist-typescript` para o cliente tipado gerado a partir do
  OpenAPI (`springdoc-openapi`).
- `specsfy-specialist-postgres` para modelagem física, índices e planos SQL
  sob o Hibernate/JPA e Flyway.
- `specsfy-specialist-application-security` para hardening de Spring Security,
  OAuth2/JWT, cookies, CSRF e CORS.
- `specsfy-specialist-modeling` para definir entidades e invariantes antes de
  escrever migrations Flyway e entidades JPA.
- `specsfy-specialist-testing` para estratégia geral de testes e jornada E2E
  com Playwright sobre a SPA React.
- `specsfy-specialist-delivery` e `specsfy-specialist-observability` para
  container multi-stage (JVM/CDS), Actuator, Micrometer e OpenTelemetry.
- `specsfy-specialist-nestjs`, `specsfy-specialist-fastapi`,
  `specsfy-specialist-django` e `specsfy-specialist-dotnet` são alternativas
  de servidor em TypeScript, Python e .NET.

Leia [references/standards.md](references/standards.md) para Spring MVC,
Security, Data JPA, Flyway, Actuator e fontes oficiais.
Leia [references/react.md](references/react.md) para entrega da SPA React com
Vite em produção, OpenAPI e proxy de desenvolvimento.
Leia [references/testing.md](references/testing.md) para JUnit 5,
Testcontainers (`@ServiceConnection`) e relatórios JUnit XML.
