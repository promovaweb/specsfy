# Padrões Spring Boot (Java / Kotlin)

## Índice das referências

- [standards.md](standards.md): estrutura de pacotes, Java vs Kotlin, Spring
  MVC, Spring Security, Spring Data JPA, Flyway, Actuator e fontes oficiais.
- [react.md](react.md): SPA React com Vite servida em produção pelo Spring
  Boot, OpenAPI (`springdoc-openapi`), sessão/CSRF e proxy.
- [testing.md](testing.md): JUnit 5, `MockMvc`, Testcontainers com
  `@ServiceConnection` e relatórios JUnit XML.

## Estrutura de projeto recomendada

```text
src/
  main/
    java/com/app/              # ou kotlin/com/app/
      Application.java
      config/
        SecurityConfig.java    # SecurityFilterChain, CORS, CSRF
        SpaForwardController.java
      common/
        ApiExceptionHandler.java  # @RestControllerAdvice -> ProblemDetail
      customers/
        Customer.java          # @Entity JPA
        CustomerDtos.java      # Records CreateCustomerRequest, CustomerResponse
        CustomerRepository.java
        CustomerService.java   # @Transactional
        CustomerController.java
    resources/
      application.yml
      db/migration/
        V1__create_customers.sql  # Migrations Flyway
      static/                  # Build de web/dist/ copiado no empacotamento
  test/
    java/com/app/
      customers/
        CustomerControllerTest.java
web/                           # SPA React com Vite
pom.xml                        # ou build.gradle.kts
```

## Java ou Kotlin no Spring Boot

- Respeite a linguagem já escolhida no projeto (`src/main/java` ou
  `src/main/kotlin`).
- Em **Java**, use `record` para DTOs e injeção por construtor com campos
  `private final`.
- Em **Kotlin**, ative o plugin `kotlin-spring` (all-open) e `kotlin-jpa`
  (no-arg para `@Entity`), evitando `data class` em entidades JPA (porque
  `equals`/`hashCode`/`toString` gerados acessam campos lazy). Use `data class`
  para DTOs.

## Spring MVC e validação

- Use `@RestController`, `@RequestMapping("/api/...")`, `@Valid` nos DTOs de
  entrada com anotações Jakarta Validation (`@NotBlank`, `@Email`, `@Size`).
- Habilite `spring.mvc.problemdetails.enabled=true` e centralize exceções de
  domínio (`NotFoundException`, `ConflictException`) num `@RestControllerAdvice`
  retornando `ProblemDetail` (RFC 9457).

## Spring Security

- Configure `SecurityFilterChain` com lambda DSL:
  - Negue por padrão: `.anyRequest().authenticated()`.
  - Libere apenas rotas públicas conhecidas (`/actuator/health`, `/`,
    `/index.html`, `/assets/**`).
- Em SPA no mesmo domínio com cookie de sessão, mantenha CSRF habilitado com
  `CookieCsrfTokenRepository.withHttpOnlyFalse()` e `SpaCsrfTokenRequestHandler`
  (padrão documentado pelo Spring Security).
- Em APIs stateless com OAuth2 Resource Server (JWT), configure
  `SessionCreationPolicy.STATELESS` e valide `issuer-uri` / `jwk-set-uri`.
- Além de `@PreAuthorize`, filtre sempre pelo `tenantId` do principal
  autenticado no repositório/serviço e responda `404` em acessos cruzados.

## Spring Data JPA e Flyway

- Configurações obrigatórias em `application.yml`:

```yaml
spring:
  jpa:
    open-in-view: false
    hibernate:
      ddl-auto: validate
  flyway:
    enabled: true
```

- Marque `@ManyToOne(fetch = FetchType.LAZY)` e carregue associações
  necessárias com `@EntityGraph` ou `JOIN FETCH` em queries JPQL explícitas.
- Escreva migrations SQL versionadas em `src/main/resources/db/migration/`
  (`V1__create_customers.sql`, `V2__add_status.sql`). Nunca altere um script
  já aplicado em ambiente compartilhado.

## Desempenho e operação

- Exponha `/actuator/health` (com probes `liveness` e `readiness` separadas)
  sem expor `/actuator/env` ou `/actuator/beans` publicamente.
- Ative desligamento gracioso (`server.shutdown=graceful`) para drenar
  requisições em andamento antes de fechar o HikariCP.
- Use logs estruturados (SLF4J + Logback JSON em produção) com MDC para
  `requestId`/`traceId`.

## Comandos principais

```bash
./mvnw spring-boot:run          # ou ./gradlew bootRun
./mvnw test                     # ou ./gradlew test
./mvnw package -DskipTests      # ou ./gradlew bootJar
./mvnw flyway:info              # ou ./gradlew flywayInfo (quando plugin configurado)
```

## Fontes oficiais

- Documentação Spring Boot: https://docs.spring.io/spring-boot/
- Spring Security (SPA e CSRF): https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html#csrf-integration-javascript-spa
- Spring Data JPA: https://docs.spring.io/spring-data/jpa/reference/
- Flyway no Spring Boot: https://docs.spring.io/spring-boot/how-to/data-initialization.html#howto.data-initialization.migration-tool.flyway
- Error Handling (`ProblemDetail`): https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-rest-exceptions.html
- Spring Boot Actuator: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html
