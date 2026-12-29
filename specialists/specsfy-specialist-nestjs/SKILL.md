---
name: specsfy-specialist-nestjs
description: "Implementar, revisar e testar backends NestJS com módulos, injeção de dependência, DTOs e ValidationPipe, guards de autenticação e autorização, Prisma ou Drizzle, filas com BullMQ, OpenAPI com @nestjs/swagger, adaptadores Express ou Fastify e testes com Vitest ou Jest. Use quando package.json depender de @nestjs/core ou existir nest-cli.json e a tarefa tocar módulos, controllers, services, DTOs, guards, filas ou contrato OpenAPI para SPA React. Para hooks e componentes React no cliente, use specsfy-specialist-react; para schemas e migrations Drizzle, combine com specsfy-specialist-drizzle; para bancos e índices SQL, combine com specsfy-specialist-postgres."
---

# NestJS

Oriente a aplicação pela versão real de `@nestjs/core` e pelo adaptador HTTP
declarado no `package.json` (`@nestjs/platform-express` ou
`@nestjs/platform-fastify`), pela configuração de `nest-cli.json` e pelo
runner de testes adotado no repositório (Vitest ou Jest).

## Quando usar

| Situação | Abra |
| --- | --- |
| Módulo, controller, provider, DTO, `ValidationPipe`, guard, filtro de exceção, Prisma ou Drizzle, fila BullMQ, adaptador Express/Fastify ou OpenAPI | [Padrões NestJS](references/standards.md) |
| Integração com SPA React (Vite), contrato OpenAPI tipado, autenticação por cookie ou token, CORS, proxy de desenvolvimento e estrutura de páginas | [NestJS com React](references/react.md) |
| Testes unitários e de integração com `@nestjs/testing`, banco isolado, JUnit XML e ciclo vermelho/verde com Vitest ou Jest | [Testes em NestJS](references/testing.md) |

Não use para:

- Componentes, hooks e estado da SPA React em `web/`. Use
  `specsfy-specialist-react` e `specsfy-specialist-vite`.
- Modelagem profunda de schemas SQL, índices ou `EXPLAIN` no PostgreSQL.
  Combine com `specsfy-specialist-postgres` e, quando usar Drizzle, com
  `specsfy-specialist-drizzle`.
- Autenticação, upload ou dado sensível como assunto principal de auditoria.
  Combine com `specsfy-specialist-application-security`.
- APIs enxutas sem arquitetura modular ou que rodam na borda em Workers.
  Considere `specsfy-specialist-hono` ou `specsfy-specialist-cloudflare-workers`.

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
2. Use o formato `Especialista: specsfy-specialist-nestjs` na spec e na
   tarefa. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre os módulos
   NestJS, o adaptador HTTP (Express ou Fastify), o ORM (Prisma ou Drizzle),
   os guards e as filas BullMQ em `Arquitetura e módulos` na seção 8, e o
   contrato OpenAPI gerado em `### 10. Interfaces e contratos`.

## Fluxo

1. Ler `package.json`, lockfile, `nest-cli.json` e `src/main.ts` para
   confirmar a versão de `@nestjs/core`, o adaptador HTTP (Express ou
   Fastify), o ORM (Prisma ou Drizzle), o gerenciador de filas (`@nestjs/bullmq`)
   e o runner de testes (Vitest ou Jest), consultando
   [references/standards.md](references/standards.md).
2. Definir a fronteira do módulo de domínio em `src/<dominio>/` com
   `<dominio>.module.ts`, controller fino, service de domínio, DTOs de entrada
   e resposta e, quando houver fila, o processor dedicado.
3. Declarar DTOs com `class-validator` e `class-transformer` (ou schema Zod
   via pipe dedicado) e anotar o contrato HTTP com `@nestjs/swagger` para
   alimentar o cliente TypeScript da SPA React conforme
   [references/react.md](references/react.md).
4. Definir guards de autenticação e autorização por recurso e tenant antes de
   escrever a lógica do service; confirmar `ValidationPipe` global em
   `main.ts` com `whitelist: true` e `forbidNonWhitelisted: true`.
5. Escrever primeiro o teste em vermelho com `Test.createTestingModule` (e
   `supertest` ou `app.inject` no Fastify) usando banco isolado, seguindo
   [references/testing.md](references/testing.md).
6. Implementar a menor fatia de controller, service, persistência e fila que
   faz o teste passar, com desligamento gracioso (`app.enableShutdownHooks()`).
7. Executar a suíte com relatório JUnit XML, checagem de tipos (`tsc --noEmit`)
   e build (`npm run build`), registrando migrations pendentes, filas e
   variáveis novas na entrega.

## Padrões

- Organizar o código por módulo de domínio (`src/customers/`, `src/orders/`),
  exportando apenas os providers que outros módulos precisam consumir.
- Ativar `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`
  globalmente em `src/main.ts` para rejeitar propriedades extras e evitar
  atribuição em massa.
- Manter controllers enxutos: ler DTO validado, usuário autenticado e
  parâmetros, delegar a regra ao service e retornar DTO de resposta sem expor
  entidades cruas com campos internos (`passwordHash`, tokens).
- Separar autenticação (quem é o chamador) de autorização por recurso e
  tenant em guards (`CanActivate`) e verificações no service; nunca confiar em
  `tenantId` enviado no corpo sem confrontar a sessão ou token.
- Escolher o adaptador Express (`@nestjs/platform-express`) por padrão pela
  compatibilidade de middlewares e bibliotecas; trocar para Fastify
  (`@nestjs/platform-fastify`) apenas quando throughput ou latência de
  serialização justificarem, ajustando `app.listen(port, '0.0.0.0')` e plugins
  nativos (`@fastify/cookie`, `@fastify/helmet`).
- Usar Prisma quando a equipe priorizar migrations declarativas e schema
  centralizado, ou Drizzle quando quiser SQL explícito e bundle enxuto;
  injetar o cliente via módulo de banco com `OnModuleDestroy` e
  `app.enableShutdownHooks()`.
- Processar trabalho assíncrono em filas `@nestjs/bullmq` (Redis) com jobs
  idempotentes contendo apenas IDs e payload mínimo, política explícita de
  `attempts` e `backoff`, e worker separável em produção.
- Gerar o documento OpenAPI via `@nestjs/swagger` a partir dos DTOs e
  controllers e derivar dele os tipos da SPA React em `web/` (nunca duplicar
  interfaces à mão entre servidor e cliente).
- Ler configuração e segredos com `@nestjs/config` validados no boot (schema
  de ambiente), nunca com `process.env` espalhado em services.
- Proibir dependência circular entre módulos: extrair o contrato compartilhado
  para um módulo comum em vez de espalhar `forwardRef()`.

## Antipadrões

- Injetar `Request` ou usar `Scope.REQUEST` em providers de uso geral:
  recria a cadeia inteira de dependências a cada requisição e derruba o
  throughput.
- Retornar diretamente o registro do Prisma ou Drizzle no controller: vaza
  colunas internas e acopla o contrato HTTP ao esquema físico da tabela.
- Usar `@Res()` do Express ou `@Res()` do Fastify para responder manualmente
  sem `passthrough: true`: desliga interceptors, serialização e filtros
  globais do NestJS.
- Esquecer `enableShutdownHooks()` em produção: conexões de banco e workers
  BullMQ encerram no meio de transações durante rollouts.
- Usar `ValidationPipe` sem `whitelist: true`: propriedades arbitrárias do
  payload chegam ao service e ao ORM.
- Rodar `vitest` sem suporte a `emitDecoratorMetadata` (SWC): a injeção de
  dependência falha com `undefined` nos construtores em tempo de teste.

## Validação

- Suíte de testes executada no runner do projeto (`npx vitest run` ou
  `npx jest`) com relatório JUnit XML gerado após observar o teste novo
  falhar antes da implementação.
- Para cada endpoint alterado: casos de 401 (sem autenticação), 403 ou 404
  (outro tenant), 400 (payload inválido ou campo extra rejeitado pelo
  `ValidationPipe`) e 200/201 com conferência no banco isolado.
- Checagem de tipos (`npx tsc --noEmit`) e build (`npm run build`) sem erros.
- Conferência do documento OpenAPI gerado (`@nestjs/swagger`) e da
  regeneração de tipos da SPA React sem quebra de compilação em `web/`.
- Não declarar um endpoint autorizado, validado ou pronto para produção sem
  comprovar esses comandos e testes; afirmação sem prova é proibida.

## Skills relacionadas

- `specsfy-specialist-typescript` para configuração estrita de `tsconfig.json`,
  decorators e tipos compartilhados.
- `specsfy-specialist-react` e `specsfy-specialist-vite` para a SPA React em
  `web/` que consome a API NestJS.
- `specsfy-specialist-drizzle` para schemas SQL, queries tipadas e migrations
  quando o projeto usa Drizzle ORM no NestJS.
- `specsfy-specialist-postgres` para modelagem física, índices e planos de
  execução SQL por trás do Prisma ou Drizzle.
- `specsfy-specialist-redis` para configuração de memória, persistência e
  eviction do Redis usado por filas BullMQ e cache.
- `specsfy-specialist-application-security` para hardening de autenticação,
  cookies, CORS, rate limiting e proteção contra vulnerabilidades de API.
- `specsfy-specialist-modeling` para definir entidades, invariantes e limites
  de módulo antes de criar DTOs e migrations.
- `specsfy-specialist-testing` para estratégia geral de testes e jornada E2E
  com Playwright sobre a SPA React.
- `specsfy-specialist-delivery` e `specsfy-specialist-observability` para
  container multi-stage, processos de API e worker e telemetria em produção.
- `specsfy-specialist-fastapi`, `specsfy-specialist-django`,
  `specsfy-specialist-dotnet` e `specsfy-specialist-spring-boot` são
  alternativas de servidor para stacks Python, .NET e Java/Kotlin.

Leia [references/standards.md](references/standards.md) para arquitetura de
módulos, adaptadores, ORM, filas, OpenAPI e fontes oficiais.
Leia [references/react.md](references/react.md) para integração com SPA React
e geração de cliente tipado.
Leia [references/testing.md](references/testing.md) para configuração de
Vitest/Jest, banco isolado e relatório JUnit XML.
