# Padrões e referências Bun

Confirme sempre a versão instalada (`bun --version`), `bunfig.toml` e
`package.json`. APIs como `Bun.serve` com `routes`, HTML imports e `Bun.sql`
evoluíram nas versões 1.2+ do Bun.

## Estrutura do projeto

| Caminho | Responsabilidade |
| --- | --- |
| `src/index.ts` | Ponto de entrada (`import.meta.main`), leitura de env, `Bun.serve` e shutdown |
| `src/server.ts` | Fábrica de rotas/servidor reutilizável nos testes |
| `src/db/` | Conexão `bun:sqlite` ou `Bun.sql`, migrations e repositórios |
| `src/routes/` | Handlers por recurso com validação de entrada e resposta JSON |
| `web/` (ou `src/frontend/`) | Frontend React (HTML imports do `Bun.serve` ou SPA Vite) |
| `tests/` | Testes em `bun:test` |
| `bunfig.toml` | Configuração do runtime, install e test runner |
| `bun.lock` | Lockfile textual versionado |

## Decisões recomendadas e quando trocar

| Área | Escolha recomendada | Quando trocar |
| --- | --- | --- |
| Camada HTTP | `Bun.serve` com `routes` para APIs pequenas e diretas | Adote `specsfy-specialist-hono` quando precisar de middleware encadeado, validação declarativa, OpenAPI e cliente RPC tipado. |
| Banco local / single-node | `bun:sqlite` (embutido, zero dependência, WAL) | Troque para PostgreSQL com `Bun.sql` (ou `pg`) quando houver múltiplas réplicas ou carga concorrente de escrita. |
| PostgreSQL / SQL remoto | `Bun.sql` com tagged templates parametrizados | Use `postgres` (`postgres.js`) ou `pg` se precisar de recursos específicos do driver ainda não expostos no `Bun.sql`. |
| Empacotamento | `bun build --compile` para CLIs e serviços self-contained | Use container `oven/bun` com código transpilado quando precisar de assets dinâmicos externos ou debugging com source maps separados. |

## Regras por superfície

### `Bun.serve`

- Use `routes` declarativas com métodos explícitos (`GET`, `POST`, `PATCH`,
  `DELETE`) e parâmetros `req.params.id`.
- Defina `error(err)` no `Bun.serve` para registrar falhas inesperadas sem
  vazar stack traces ao cliente.
- Aplique `maxRequestBodySize` para limitar payloads abusivos.
- Exponha `GET /healthz` respondendo `200 OK`.

### `bun:sqlite` e `Bun.sql`

- Em `bun:sqlite`, use `new Database(path, { create: true, strict: true })`
  (modo `strict: true` exige parâmetros nomeados exatos) e ative `WAL`,
  `foreign_keys = ON` e `busy_timeout = 5000`.
- Reutilize statements preparados (`db.query(...)`) e envolva múltiplas
  escritas em `db.transaction(...)`.
- Em `Bun.sql`, passe valores sempre via template literal parametrizado
  (`await sql\`SELECT * FROM customers WHERE account_id = ${accountId}\``).

### Limites de compatibilidade com Node.js

- A maioria das APIs `node:*` funciona nativamente, mas valide antes de
  depender de:
  - módulos com addons nativos C/C++ compilados para ABI específica do V8;
  - APIs pouco comuns de `node:inspector`, `node:cluster` ou `node:vm`;
  - bibliotecas que assumem flags de CLI exclusivas do Node.js.
- Quando uma dependência falhar no Bun, registre a incompatibilidade e avalie
  alternativa pura em JS/TS ou Web API padrão (`fetch`, `WebCrypto`, `Streams`).

### Executável único (`bun build --compile`)

- Compile com `bun build --compile --minify src/index.ts --outfile dist/server`.
- Assets necessários no binário (como SQL de migrations ou arquivos estáticos)
  devem ser importados explicitamente (`import ... with { type: "file" }` ou
  texto) ou entregues ao lado do executável por caminho configurável.
- Sempre teste o binário resultante a partir de outro diretório de trabalho
  para garantir que não depende de `node_modules/` nem de caminhos relativos ao
  repositório.

## Comandos

| Finalidade | Comando |
| --- | --- |
| Instalar travado | `bun install --frozen-lockfile` |
| Desenvolvimento com reload | `bun --hot src/index.ts` |
| Testes | `bun test` |
| Testes com JUnit XML | `bun test --reporter=junit --reporter-outfile=tmp/junit.xml` |
| Checagem de tipos | `bun x tsc --noEmit` |
| Executável único | `bun build --compile src/index.ts --outfile dist/server` |

## Fontes oficiais

- [Documentação do Bun](https://bun.sh/docs)
- [Bun.serve (HTTP e rotas)](https://bun.sh/docs/api/http)
- [Fullstack Dev Server e HTML imports](https://bun.sh/docs/bundler/fullstack)
- [bun:sqlite](https://bun.sh/docs/api/sqlite)
- [Bun.sql](https://bun.sh/docs/api/sql)
- [bun test](https://bun.sh/docs/cli/test)
- [Executável único (`bun build --compile`)](https://bun.sh/docs/bundler/executables)
- [Compatibilidade com Node.js](https://bun.sh/docs/runtime/nodejs-apis)
