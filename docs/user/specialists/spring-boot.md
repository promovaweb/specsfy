# Spring Boot (Java / Kotlin)

O especialista Spring Boot orienta backends Java ou Kotlin com Spring MVC,
Spring Security (`SecurityFilterChain`), Spring Data JPA com
`open-in-view=false`, migrations Flyway, Testcontainers com
`@ServiceConnection`, JUnit 5 e entrega da SPA React com Vite em produção.

## Quando usar

- O projeto possui `pom.xml` ou `build.gradle(.kts)` com
  `spring-boot-starter-web`.
- A tarefa cria ou altera controllers Spring MVC, regras do
  `SecurityFilterChain`, serviços `@Transactional`, entidades/repositórios
  JPA, scripts Flyway ou a entrega da SPA React em `static/`.
- Você precisa eliminar N+1 ou `LazyInitializationException`, configurar
  Testcontainers com PostgreSQL real ou gerar tipos TypeScript via
  `springdoc-openapi`.

Componentes e estado da SPA React ficam com [React](react.md) e [Vite](vite.md).
Modelagem física e índices SQL ficam com [PostgreSQL](postgres.md).

## Como ele trabalha

1. Confirma versão do Spring Boot, JDK, linguagem (Java ou Kotlin), Maven ou
   Gradle, Spring Security e Flyway em `pom.xml`/`build.gradle(.kts)` e
   `application.yml`.
2. Organiza o recurso por pacote de domínio com controller fino, service
   `@Transactional`, repositório JPA e DTOs imutáveis (`record` / `data class`).
3. Configura validação com `@Valid`, erros `ProblemDetail` (RFC 9457) e
   autorização por tenant no `SecurityFilterChain` e no serviço.
4. Escreve primeiro o teste em vermelho com JUnit 5, `MockMvc` e
   Testcontainers (`@ServiceConnection`) aplicando as migrations Flyway.
5. Cria a migration versionada em `src/main/resources/db/migration/`,
   implementa o recurso e alinha o contrato OpenAPI (`springdoc-openapi`) com
   a SPA React.
6. Executa `./mvnw test` (ou `./gradlew test`), confere os relatórios JUnit
   XML e valida o build do `.jar`.

## Padrões aplicados

- Injeção por construtor com campos imutáveis (sem `@Autowired` em campo).
- `spring.jpa.open-in-view=false` e `ddl-auto=validate` em produção.
- DTOs (`record` / `data class`) separados das entidades `@Entity`.
- `FetchType.LAZY` por padrão e carregamento explícito com `@EntityGraph` ou
  `JOIN FETCH`.
- Migrations Flyway versionadas e imutáveis após aplicação.
- `SecurityFilterChain` em lambda DSL negando acesso por padrão.
- `ProblemDetail` (RFC 9457) via `@RestControllerAdvice`.
- SPA React compilada para `src/main/resources/static/` com fallback para
  `index.html` fora de `/api/**`.

## Erros que ele evita

- `spring.jpa.open-in-view=true` executando SQL durante a serialização JSON.
- `ddl-auto=update` alterando banco de produção sem migration revisada.
- `@Transactional` em método privado ou auto-invocado na mesma classe.
- Testar apenas em H2 em memória ignorando SQL e Flyway reais do PostgreSQL.
- Alterar migration Flyway já aplicada quebrando o checksum no boot.
- Desabilitar CSRF em aplicações autenticadas por cookie de sessão.

## Como conferir o resultado

- `./mvnw test` ou `./gradlew test` passa com relatórios JUnit XML após
  observar o teste em vermelho.
- Endpoints testados para 401, 404 entre tenants, 400 (`ProblemDetail`) e
  caminho feliz contra PostgreSQL real em Testcontainers.
- `./mvnw package -DskipTests` ou `./gradlew bootJar` conclui sem erros e os
  tipos gerados do OpenAPI compilam em `web/`.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-spring-boot --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [React](react.md) e [Vite](vite.md) cuidam da SPA servida pelo Spring Boot.
- [TypeScript](typescript.md) cuida do cliente tipado gerado do OpenAPI.
- [PostgreSQL](postgres.md) cuida de índices, constraints e planos SQL.
- [Segurança de Aplicações](application-security.md) revisa Spring Security,
  OAuth2/JWT, CSRF e CORS.
- [Modelagem](modeling.md) define entidades e invariantes antes de JPA e
  Flyway.
- [Testes](testing.md) cobre jornada E2E com Playwright sobre a SPA.
- [Entrega](delivery.md) e [Observabilidade](observability.md) cobrem imagem
  JVM multi-stage, Actuator, Micrometer e OpenTelemetry.

## Referência técnica

As instruções completas ficam em
[SKILL.md](../../../specialists/specsfy-specialist-spring-boot/SKILL.md),
[standards.md](../../../specialists/specsfy-specialist-spring-boot/references/standards.md),
[react.md](../../../specialists/specsfy-specialist-spring-boot/references/react.md) e
[testing.md](../../../specialists/specsfy-specialist-spring-boot/references/testing.md).
