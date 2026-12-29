# NestJS

O especialista NestJS orienta backends TypeScript com arquitetura modular,
injeção de dependência, DTOs validados com `ValidationPipe`, guards de
autenticação e autorização, persistência com Prisma ou Drizzle, filas BullMQ,
OpenAPI via `@nestjs/swagger` e integração com SPA React (Vite).

## Quando usar

- O projeto depende de `@nestjs/core` ou possui `nest-cli.json`.
- A tarefa cria ou altera módulos, controllers, services, DTOs, guards,
  filtros de exceção, filas BullMQ, adaptadores Express/Fastify ou endpoints
  consumidos pela SPA React.
- Você precisa gerar contrato OpenAPI para tipar o cliente TypeScript do
  frontend ou configurar testes com `@nestjs/testing` em Vitest ou Jest.

Componentes e estado da SPA React ficam com o especialista [React](react.md) e
[Vite](vite.md). Schemas Drizzle ficam com [Drizzle](drizzle.md) e modelagem
SQL com [PostgreSQL](postgres.md).

## Como ele trabalha

1. Confirma a versão de `@nestjs/core`, o adaptador HTTP (Express ou Fastify),
   o ORM (Prisma ou Drizzle), filas (`@nestjs/bullmq`) e o runner de testes
   (Vitest ou Jest) no `package.json` e `src/main.ts`.
2. Desenha o módulo de domínio em `src/<dominio>/` com controller fino,
   service de negócio e DTOs de entrada e resposta separados das entidades.
3. Configura validação com `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`
   e anota o contrato OpenAPI com `@nestjs/swagger`.
4. Aplica `AuthGuard` global com liberação explícita (`@Public()`) e confere
   autorização por recurso e tenant antes de qualquer efeito colateral.
5. Escreve primeiro o teste em vermelho com `Test.createTestingModule`, cobrindo
   401, 403/404 entre tenants, 400 de validação e caminho feliz em banco
   isolado.
6. Implementa o recurso, ativa `app.enableShutdownHooks()` e gera o contrato
   OpenAPI para atualizar os tipos da SPA React.
7. Executa testes com saída JUnit XML, `tsc --noEmit` e `npm run build`.

## Padrões aplicados

- Módulos organizados por domínio, exportando apenas providers públicos.
- `ValidationPipe` global com `whitelist` e `forbidNonWhitelisted` ativos.
- Controllers enxutos que nunca retornam entidades cruas do ORM.
- Express como adaptador padrão; Fastify quando o throughput exigir, com
  `listen(port, '0.0.0.0')` e plugins nativos.
- Prisma ou Drizzle injetado com encerramento limpo (`OnModuleDestroy`).
- Filas BullMQ idempotentes com IDs no payload e `backoff` configurado.
- Contrato OpenAPI gerado de `@nestjs/swagger` como fonte dos tipos em `web/`.
- Variáveis de ambiente validadas no boot via `@nestjs/config`.

## Erros que ele evita

- `Scope.REQUEST` em providers genéricos degradando o throughput.
- Uso de `@Res()` sem `passthrough: true`, desligando interceptors e filtros.
- `ValidationPipe` sem `whitelist`, permitindo atribuição em massa.
- Retorno direto de registros do Prisma/Drizzle vazando campos internos.
- Ausência de `enableShutdownHooks()` derrubando transações em deploy.
- Vitest sem SWC (`emitDecoratorMetadata`) quebrando injeção de dependência.

## Como conferir o resultado

- Suíte Vitest ou Jest passa com relatório JUnit XML após observar o teste em
  vermelho.
- Endpoints testados para 401, 403/404 entre tenants, 400 e caminho feliz em
  banco isolado.
- `npx tsc --noEmit` e `npm run build` passam sem erros.
- Schema OpenAPI e tipos gerados da SPA React compilam alinhados.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-nestjs --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [TypeScript](typescript.md) cuida de tipagem estrita e `tsconfig.json`.
- [React](react.md) e [Vite](vite.md) cuidam da SPA em `web/`.
- [Drizzle](drizzle.md) e [PostgreSQL](postgres.md) cuidam de schemas,
  migrations e índices SQL.
- [Redis](redis.md) cuida do Redis usado por filas BullMQ e cache.
- [Segurança de Aplicações](application-security.md) revisa autenticação,
  cookies, CORS e rate limiting.
- [Modelagem](modeling.md) define entidades e invariantes antes dos módulos.
- [Testes](testing.md) cobre jornada E2E com Playwright sobre a SPA.
- [Entrega](delivery.md) e [Observabilidade](observability.md) cobrem
  empacotamento, workers e telemetria.

## Referência técnica

As instruções completas ficam em
[SKILL.md](../../../specialists/specsfy-specialist-nestjs/SKILL.md),
[standards.md](../../../specialists/specsfy-specialist-nestjs/references/standards.md),
[react.md](../../../specialists/specsfy-specialist-nestjs/references/react.md) e
[testing.md](../../../specialists/specsfy-specialist-nestjs/references/testing.md).
