# Bun

O especialista Bun orienta aplicações executadas sobre o **runtime Bun**,
cobrindo gerenciamento de pacotes (`bun.lock`), `Bun.serve` com rotas nativas
e entrega de React, `bun:sqlite`, `Bun.sql`, testes com `bun test`, limites de
compatibilidade com Node.js e geração de executável único com
`bun build --compile`.

## Quando usar

- O projeto usa Bun como runtime (`bun.lock`, `bun.lockb` ou `bunfig.toml`).
- A tarefa configura `Bun.serve`, `bun:sqlite`, `Bun.sql`, `bunfig.toml`,
  `bun test` ou compilação de executável único (`bun build --compile`).
- Você precisa avaliar compatibilidade de uma dependência Node.js no Bun ou
  empacotar backend + frontend React no mesmo processo.

Bun é o **runtime**. Quando a API usar o framework web Hono (middlewares,
validação, OpenAPI e cliente RPC tipado), use também o especialista
[Hono](hono.md). Componentes React ficam com o especialista React.

## Como ele trabalha

1. Confirma a versão instalada do Bun, `bunfig.toml`, `package.json`, o banco
   usado (`bun:sqlite`, `Bun.sql` ou driver externo) e se há Hono por cima.
2. Separa a criação do servidor/rotas (`createServer`) da abertura de porta
   TCP (`import.meta.main`) para facilitar testes e isolamento.
3. Configura queries parametrizadas (`bun:sqlite` com WAL e `foreign_keys` ou
   `Bun.sql` com tagged templates) e migrations versionadas.
4. Escreve primeiro o teste em `bun:test`, observa a falha em vermelho e
   implementa a menor fatia até passar.
5. Integra o frontend React (HTML imports do `Bun.serve` ou SPA Vite em
   `web/`), cookies de sessão e encerramento limpo (`server.stop()`).
6. Confere compatibilidade real de pacotes Node.js no runtime Bun.
7. Executa `bun test` (com JUnit XML quando necessário), `bun x tsc --noEmit`
   e valida o binário gerado por `bun build --compile` quando aplicável.

## Padrões aplicados

- `Bun.serve` com tabela declarativa `routes` para serviços enxutos; Hono
  quando a camada HTTP exigir middlewares compostos e RPC tipado.
- `bun:sqlite` em modo `strict: true`, com `WAL`, `foreign_keys = ON` e
  `busy_timeout = 5000` em disco, e `:memory:` em testes.
- `Bun.sql` sempre com tagged template literals parametrizados.
- `bun install --frozen-lockfile` usando `bun.lock` textual.
- Shutdown limpo tratando `SIGINT` e `SIGTERM` com `server.stop()` e
  fechamento do banco.

## Erros que ele evita

- Confundir o runtime Bun com um framework web e recriar middlewares e RPC à
  mão em vez de adotar Hono.
- Interpolar valores diretamente em strings SQL.
- Usar `bun:sqlite` em disco sem `WAL` e `busy_timeout`, causando `SQLITE_BUSY`.
- Assumir compatibilidade automática com addons nativos do Node.js sem testar
  no Bun real.
- Compilar com `bun build --compile` esquecendo assets ou migrations externos.

## Como conferir o resultado

- `bun test` passa após observar o teste novo em vermelho (com suporte a
  `--reporter=junit --reporter-outfile=tmp/junit.xml`).
- `bun x tsc --noEmit` sai sem erros.
- Endpoints cobrem `401`, `404` entre tenants, `400`/`422`, `409` e caminho
  feliz.
- Quando compilado como executável único, o binário sobe fora da pasta do
  repositório e responde `200 OK` em `/healthz`.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-bun --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [Hono](hono.md) cuida do framework web (rotas, middlewares, validação,
  OpenAPI e cliente RPC) rodando sobre Bun, Node ou Workers.
- [React](react.md) cuida dos componentes, hooks e estado das telas.
- [TypeScript](typescript.md) cuida da tipagem estrita e `tsconfig`.
- [PostgreSQL](postgres.md) cuida de índices e planos de consulta com `Bun.sql`.
- [Segurança de Aplicações](application-security.md) aprofunda autenticação,
  cookies e cabeçalhos HTTP.
- [Modelagem](modeling.md) define entidades e invariantes de domínio.
- [Entrega](delivery.md) cuida da imagem Docker e deploy em Docker Swarm.
- [Testes](testing.md) cobre E2E no navegador com Playwright.

## Referência técnica

As instruções completas que o agente segue estão no
[SKILL.md do especialista](../../../specialists/specsfy-specialist-bun/SKILL.md),
com detalhes de padrões, integração React e testes na pasta `references/`.
