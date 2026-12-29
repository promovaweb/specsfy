# Testes em Spring Boot

## Comando e relatório JUnit XML

Tanto Maven (Surefire) quanto Gradle emitem JUnit XML nativamente em cada
execução de testes:

- **Maven**:

```bash
./mvnw test
```

Relatórios JUnit XML gerados em `target/surefire-reports/TEST-*.xml`.

- **Gradle**:

```bash
./gradlew test
```

Relatórios JUnit XML gerados em `build/test-results/test/TEST-*.xml`.

## Banco isolado com Testcontainers e `@ServiceConnection`

- Use **Testcontainers** (`org.springframework.boot:spring-boot-testcontainers`
  + `org.testcontainers:postgresql`) com `@ServiceConnection` num container
  estático compartilhado por suíte para rodar testes contra o mesmo PostgreSQL
  e as mesmas migrations Flyway de produção:

```java
@SpringBootTest
@Testcontainers
class CustomerIntegrationTest {
    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres =
        new PostgreSQLContainer<>("postgres:17-alpine");
}
```

- Nunca aponte testes para o banco de desenvolvimento nem confie apenas em H2
  em memória para validar queries nativas, constraints ou scripts Flyway.
- Use slices rápidos (`@WebMvcTest` para controller + validação + segurança
  com `MockMvc`, `@DataJpaTest` para queries de repositório) combinados com
  testes de integração `@SpringBootTest` com Testcontainers para fluxos
  críticos.

## Teste em vermelho antes do código

1. Escreva primeiro o teste JUnit 5 (`MockMvc` ou `TestRestTemplate`)
   cobrindo:
   - chamada sem autenticação (`401`);
   - acesso a registro de outro tenant (`404`);
   - payload inválido (`400` com `ProblemDetail` e campos esperados);
   - caminho feliz (`200`/`201`) conferindo o estado persistido no banco real
     do Testcontainers.
2. Execute `./mvnw test` (ou `./gradlew test`) e observe a falha esperada.
3. Implemente controller, DTO, service, repositório e migration Flyway até o
   teste passar.
4. Confira os arquivos XML em `target/surefire-reports/` ou
   `build/test-results/test/` e valide o empacotamento final.

## Fontes oficiais

- Spring Boot Testing: https://docs.spring.io/spring-boot/reference/testing/spring-boot-applications.html
- Spring Boot Testcontainers (`@ServiceConnection`): https://docs.spring.io/spring-boot/reference/testing/testcontainers.html
- JUnit 5 User Guide: https://junit.org/junit5/docs/current/user-guide/
- Maven Surefire Report: https://maven.apache.org/surefire/maven-surefire-plugin/
