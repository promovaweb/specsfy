---
name: specsfy-specialist-bun
description: "Implementar, revisar e operar aplicações no runtime Bun: gerenciamento de pacotes (bun.lock), Bun.serve com rotas nativas e React, bun:sqlite e Bun.sql, bun test com JUnit, limites de compatibilidade com Node.js e compilação de executável único (bun build --compile). Use quando o projeto tem bun.lock, bun.lockb ou bunfig.toml e a tarefa toca o runtime, servidor Bun.serve, banco nativo, bundler, testes ou empacotamento. Bun é o runtime; para framework web com middleware, validação e RPC tipado sobre Bun, Node ou Workers, use specsfy-specialist-hono. Para componentes React use specsfy-specialist-react; para tipagem TypeScript use specsfy-specialist-typescript."
---

# Bun

Oriente a aplicação pela versão instalada do Bun (`bun --version`), pelo
`bunfig.toml` e pelo `package.json` do projeto. **Bun é o runtime, gerenciador
de pacotes, bundler e runner de testes.** Quando a aplicação usar o framework
web Hono por cima do Bun para middleware, validação e cliente RPC tipado,
combine com `specsfy-specialist-hono` sem misturar os papéis.

## Quando usar

| Situação | Abra |
| --- | --- |
| `Bun.serve` com `routes`, `bun:sqlite`, `Bun.sql`, `bunfig.toml`, compatibilidade com Node.js e `bun build --compile` | [references/standards.md](references/standards.md) |
| Entrega de React no Bun (HTML imports em `Bun.serve` ou SPA Vite em `web/`), sessão, CORS e Storybook | [references/react.md](references/react.md) |
| `bun test`, relatório JUnit XML, banco isolado em `:memory:` ou teste dedicado e fluxo vermelho-verde | [references/testing.md](references/testing.md) |

Não use para:

- Roteamento, middlewares, OpenAPI e cliente RPC de um projeto Hono. Use
  `specsfy-specialist-hono`; volte aqui para questões do runtime Bun,
  `bun:sqlite`, `Bun.sql`, `bun test` ou `bun build --compile`.
- Composição de componentes, hooks e estado React. Use
  `specsfy-specialist-react`.
- Modelagem avançada de tipos TypeScript. Use `specsfy-specialist-typescript`.
- Índices, tuning e `EXPLAIN` de PostgreSQL. Use `specsfy-specialist-postgres`.

Combine com `specsfy-specialist-hono` quando a API rodar em Hono sobre o
runtime Bun, e com `specsfy-specialist-react` quando o servidor entregar telas
React.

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
   pertinente à fase.
   Leia também `.specsfy/STACK.md` e
   `.specsfy/RULES.md` e, quando a tarefa tocar banco ou tela,
   `.specsfy/DATABASE.md` e `INTERFACE.md`.
2. Siga o modo indicado na spec ou na tarefa, no formato
   `Especialista: specsfy-specialist-bun`. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre o runtime Bun,
   as rotas em `Bun.serve` (ou o framework montado sobre ele), o driver de
   banco (`bun:sqlite` ou `Bun.sql`), o modo de entrega React e o formato de
   build (bundle ou executável único `--compile`) em `### 8. Plano técnico`,
   e os contratos HTTP/JSON em `### 10. Interfaces e contratos`.

## Fluxo

1. Ler [references/standards.md](references/standards.md), `package.json`,
   `bunfig.toml` e `bun --version` para confirmar a versão do Bun, se o
   servidor usa `Bun.serve` direto ou Hono, qual banco está configurado
   (`bun:sqlite`, `Bun.sql` ou driver externo) e se há requisitos de
   compatibilidade com pacotes Node.js.
2. Definir o ponto de entrada do servidor (`src/server.ts` ou `src/index.ts`)
   separando a fábrica do servidor/rotas (`createServer`) da chamada que abre
   porta TCP, permitindo testes rápidos e isolamento de dependências.
3. Configurar o acesso ao banco com queries parametrizadas (`bun:sqlite` com
   WAL ativado em disco ou `Bun.sql` com tagged templates seguros contra SQL
   injection) e migrations versionadas.
4. Escrever primeiro o teste em `bun:test` seguindo
   [references/testing.md](references/testing.md), observar a falha em
   vermelho e implementar a menor fatia até passar.
5. Validar entrega do frontend React conforme
   [references/react.md](references/react.md) (HTML imports nativos do
   `Bun.serve` ou SPA Vite em `web/`), cookies de sessão e CORS.
6. Verificar compatibilidade real de qualquer pacote Node.js ou addon nativo
   no runtime Bun, além de encerramento limpo (`server.stop()`) ao receber
   `SIGINT`/`SIGTERM`.
7. Rodar `bun test`, typecheck (`bun x tsc --noEmit`) e, quando aplicável,
   `bun build --compile` validando o executável gerado em ambiente limpo.

## Padrões

- Usar `Bun.serve({ routes: { ... }, fetch(req) { ... } })` com tabela
  declarativa de rotas (`"/api/customers/:id": { GET, PATCH, DELETE }`) para
  serviços enxutos sem framework; adotar `specsfy-specialist-hono` quando a
  API crescer em middlewares compostos, validação tipada e cliente RPC.
- Usar `bun:sqlite` com `PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;` para SQLite em arquivo, e `:memory:` para
  testes rápidos.
- Usar `Bun.sql` com tagged template literals (`sql\`SELECT ... WHERE id = ${id}\``)
  ou statements preparados no `bun:sqlite`, nunca interpolação de string SQL.
- Separar `createApp` / `createServer` da inicialização de rede (`import.meta.main`),
  permitindo testar contra porta efêmera (`port: 0`) ou diretamente via
  handler sem conflito de portas.
- Tratar `SIGINT` e `SIGTERM` chamando `server.stop()` (aguardando requisições
  em voo) e fechando conexões de banco (`db.close()`).
- Fixar versões no `bun.lock` (lockfile textual do Bun) e usar
  `bun install --frozen-lockfile` no CI e no Dockerfile.
- Conferir compatibilidade com Node.js antes de adotar pacotes com addons
  nativos (`node-gyp`, N-API complexos) ou APIs `node:*` parciais; validar no
  runtime Bun real antes de fechar a escolha técnica.
- Ao gerar executável único com `bun build --compile`, embutir assets
  necessários explicitamente, conferir resolução de caminhos relativos ao
  binário (não ao `cwd`) e testar o binário fora da pasta do repositório.

## Antipadrões

- Confundir Bun (runtime) com framework HTTP completo e reimplementar à mão
  validação, OpenAPI e cadeia complexa de middlewares que o Hono já resolve.
- Interpolar entrada do usuário em `db.query(\`SELECT ... '${email}'\`)`:
  abre SQL injection direta.
- Usar `bun:sqlite` em arquivo sem `WAL` e `busy_timeout` sob concorrência
  HTTP: gera erros `SQLITE_BUSY` sob escritas simultâneas.
- Assumir 100% de paridade com Node.js para pacotes com binários nativos ou
  testes que dependem de flags específicas do V8 sem rodar no Bun real.
- Rodar `bun build --compile` e assumir que arquivos em `public/` ou
  `migrations/` foram empacotados automaticamente sem importá-los ou
  entregá-los junto.

## Validação

- `bun test` com saída zero após observar o teste novo falhar em vermelho;
  para relatório legível por máquina:
  `bun test --reporter=junit --reporter-outfile=tmp/junit.xml`.
- `bun x tsc --noEmit` sem erros de tipo.
- Para cada endpoint alterado: cobrir acesso não autenticado (`401`), outro
  tenant (`404`), payload inválido (`400`/`422`) e caminho feliz conferindo
  status, JSON e persistência.
- Quando usar executável único: rodar `bun build --compile` e exercitar
  `GET /healthz` no binário gerado fora do diretório de código-fonte.
- Não declarar o serviço pronto ou compatível com pacotes Node.js sem rodar
  os testes reais no runtime Bun.

## Skills relacionadas

- `specsfy-specialist-hono` para o framework web Hono (middlewares, validação,
  OpenAPI e cliente RPC) rodando sobre Bun, Node ou Cloudflare Workers.
- `specsfy-specialist-react` para componentes, hooks e estado React servidos
  pelo Bun.
- `specsfy-specialist-typescript` para modelagem estrita de tipos e `tsconfig`.
- `specsfy-specialist-postgres` para schema, índices e `EXPLAIN` quando usar
  `Bun.sql` com PostgreSQL.
- `specsfy-specialist-application-security` para autenticação, cookies,
  limites de payload e cabeçalhos HTTP.
- `specsfy-specialist-modeling` para entidades e invariantes de domínio.
- `specsfy-specialist-delivery` para imagem Docker (`oven/bun` ou binário
  compilado) e deploy em Docker Swarm.
- `specsfy-specialist-testing` para E2E no navegador com Playwright.

Consulte [references/standards.md](references/standards.md) para `Bun.serve`,
`bun:sqlite`, `Bun.sql`, compatibilidade Node.js, executável único e fontes
oficiais; [references/react.md](references/react.md) para entrega de React; e
[references/testing.md](references/testing.md) para `bun test`, JUnit e banco
isolado.
