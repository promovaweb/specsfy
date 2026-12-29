# Padrões NestJS

## Índice das referências

- [standards.md](standards.md): estrutura de módulos, injeção de dependência,
  adaptadores Express e Fastify, validação, guards, ORM, filas, OpenAPI e
  fontes oficiais.
- [react.md](react.md): entrega da SPA React com Vite, cliente TypeScript
  gerado do OpenAPI, autenticação, CORS e proxy de desenvolvimento.
- [testing.md](testing.md): `@nestjs/testing`, Vitest com SWC vs Jest, banco
  isolado e saída JUnit XML.

## Estrutura de projeto recomendada

```text
src/
  main.ts                     # Bootstrap, ValidationPipe, Swagger, shutdown hooks
  app.module.ts               # Raiz: ConfigModule, DatabaseModule, módulos de domínio
  common/
    filters/                  # ExceptionFilters globais
    guards/                   # AuthGuard, RolesGuard
    decorators/               # @CurrentUser(), @Public()
  database/
    database.module.ts        # Provider global do Prisma ou Drizzle
    prisma.service.ts         # ou drizzle.provider.ts
  customers/
    customers.module.ts
    customers.controller.ts
    customers.service.ts
    customers.service.spec.ts
    dto/
      create-customer.dto.ts
      customer-response.dto.ts
test/
  customers.e2e-spec.ts       # Testes HTTP de integração
web/                          # SPA React com Vite (opcional no mesmo repositório)
```

## Módulos e injeção de dependência

- Cada domínio é um módulo encapsulado (`@Module`). Exporte apenas os
  services que fazem parte do contrato público do módulo; mantenha
  repositórios e helpers internos privados.
- Prefira injeção por construtor com `readonly` e escopo padrão singleton
  (`Scope.DEFAULT`). Evite `Scope.REQUEST` em services comuns porque força
  alocação por requisição em toda a árvore dependente.
- Para dependências sem classe (como cliente Drizzle ou pool de conexões),
  declare um token `Symbol` ou constante (`export const DRIZZLE = Symbol('DRIZZLE')`)
  e registre com `useFactory`.
- Em caso de dependência circular entre dois módulos, extraia a regra
  compartilhada para um terceiro módulo ou use eventos (`@nestjs/event-emitter`)
  em vez de recorrer a `forwardRef()`.

## Adaptadores HTTP: Express vs Fastify

| Escolha | Quando adotar | Atenção operacional |
| --- | --- | --- |
| `@nestjs/platform-express` (padrão) | Maioria dos projetos; ampla compatibilidade com middlewares Passport, Helmet, Multer e exemplos oficiais | Configurar `helmet()`, limite de corpo e `app.enableCors()` com origens explícitas |
| `@nestjs/platform-fastify` | Serviços com alto throughput de JSON ou necessidade de validação/serialização nativa do Fastify | Chamar `await app.listen(port, '0.0.0.0')` (Fastify escuta só `127.0.0.1` por padrão), usar `@fastify/cookie`, `@fastify/helmet` e `@fastify/multipart` |

Trocar de adaptador exige revisar middlewares que acessam `req`/`res`
diretamente; código isolado em guards, pipes e interceptors do NestJS migra
sem retrabalho.

## DTOs, validação e serialização

- Configure `ValidationPipe` global em `src/main.ts`:

```ts
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

- Declare um DTO por operação (`CreateCustomerDto`, `UpdateCustomerDto` com
  `PartialType` de `@nestjs/swagger`, `CustomerResponseDto`).
- Não reutilize a classe do ORM como DTO de entrada ou saída. Isso evita
  atribuição em massa e vazamento de colunas internas.

## Autenticação, autorização e segurança

- Registre um `AuthGuard` global via `APP_GUARD` e libere rotas abertas com um
  decorator explícito `@Public()`. Negar por padrão impede que uma rota nova
  nasça exposta por esquecimento.
- Autorização baseada em papel (`@Roles(...)`) não substitui autorização por
  objeto: confira `record.tenantId === user.tenantId` na query ou no service e
  devolva `404` quando o recurso pertencer a outro tenant.
- Proteja endpoints sensíveis com `@nestjs/throttler` (rate limiting) e
  cabeçalhos de segurança (`helmet` ou `@fastify/helmet`).
- Valide variáveis de ambiente no `ConfigModule.forRoot({ validate })` para
  falhar rápido no boot se faltar segredo ou `DATABASE_URL`.

## Banco de dados: Prisma vs Drizzle

- **Prisma** (`@prisma/client`): recomendado quando a equipe quer schema
  declarativo central (`prisma/schema.prisma`), cliente gerado e migrations
  integradas (`npx prisma migrate dev` em desenvolvimento,
  `npx prisma migrate deploy` em produção). Implemente `OnModuleInit` e
  `OnModuleDestroy` no `PrismaService`.
- **Drizzle** (`drizzle-orm` + `drizzle-kit`): recomendado quando a equipe
  prefere SQL próximo do Postgres/SQLite, queries compostas em TypeScript e
  cold start menor. Injete a instância `db` via token no `DatabaseModule` e
  encerre o pool `pg` em `onModuleDestroy`.
- Nunca rode `prisma db push` ou `drizzle-kit push` em produção; use sempre
  migrations versionadas.

## Filas com BullMQ

- Use `@nestjs/bullmq` conectado ao Redis dedicado (veja
  `specsfy-specialist-redis` para política `noeviction`).
- Enfileire apenas identificadores e metadados mínimos; recarregue o estado
  atual do banco dentro do `@Processor` (`WorkerHost`) para evitar processar
  dado obsoleto.
- Configure `attempts`, `backoff` exponencial e `removeOnComplete`/`removeOnFail`
  limitados para não esgotar a memória do Redis.
- Em produção, separe o processo HTTP do processo worker quando os jobs forem
  pesados, usando um bootstrap dedicado (`NestFactory.createApplicationContext`).

## OpenAPI com `@nestjs/swagger`

- Ative `@nestjs/swagger` e configure o plugin CLI em `nest-cli.json`
  (`@nestjs/swagger/plugin`) para reduzir repetição de `@ApiProperty()`.
- Exponha `/api/docs` apenas em desenvolvimento ou atrás de autenticação em
  staging; em produção, gere o arquivo `openapi.json` no build ou script de
  contrato para alimentar o cliente da SPA React.

## Desempenho e ciclo de vida

- Chame `app.enableShutdownHooks()` em `src/main.ts` para que `SIGTERM`
  drene requisições e feche pools de banco e conexões Redis.
- Exponha `/healthz` leve (por exemplo com `@nestjs/terminus`) verificando
  conectividade de banco apenas em readiness, não em liveness.
- Use logger estruturado JSON (como `nestjs-pino`) com correlação por
  `requestId` em vez de `console.log`.

## Comandos principais

```bash
npm run start:dev                # Servidor de desenvolvimento com watch
npm run build                    # Compilação TypeScript / SWC
npx tsc --noEmit                 # Checagem estrita de tipos
npx prisma migrate deploy        # Migrations Prisma em produção
npx prisma migrate status        # Estado das migrations Prisma
npx drizzle-kit migrate          # Migrations Drizzle
```

## Fontes oficiais

- Documentação NestJS: https://docs.nestjs.com/
- Validação e `ValidationPipe`: https://docs.nestjs.com/techniques/validation
- Guards e autorização: https://docs.nestjs.com/guards
- OpenAPI (`@nestjs/swagger`): https://docs.nestjs.com/openapi/introduction
- Filas (`@nestjs/bullmq`): https://docs.nestjs.com/techniques/queues
- Adaptador Fastify: https://docs.nestjs.com/techniques/performance
- Lifecycle e shutdown hooks: https://docs.nestjs.com/fundamentals/lifecycle-events
- Testes (`@nestjs/testing`): https://docs.nestjs.com/fundamentals/testing
