# Padrões de Drizzle ORM e Drizzle Kit

Revisado em 2026-12-29 contra a documentação oficial do Drizzle ORM e Drizzle
Kit. Confirme sempre as versões de `drizzle-orm` e `drizzle-kit` no
`package.json` e lockfile do projeto.

## Estrutura recomendada

```text
.
├── drizzle.config.ts
├── drizzle/                    # migrations SQL geradas e meta/
└── src/
    └── db/
        ├── index.ts            # criação da instância db pelo driver
        ├── schema/
        │   ├── index.ts        # reexporta tabelas e relações
        │   └── customers.ts    # definição de tabela e tipos inferidos
        └── queries/
            └── customers.ts    # consultas e mutações tipadas
```

## Dialetos e drivers suportados

| Alvo | Core do schema | Driver comum | Transação / Atomicidade |
| --- | --- | --- | --- |
| PostgreSQL | `drizzle-orm/pg-core` (`pgTable`) | `postgres` (`postgres-js`), `pg` (`node-postgres`) | `db.transaction(async (tx) => ...)` |
| SQLite (local/Node/Bun) | `drizzle-orm/sqlite-core` (`sqliteTable`) | `better-sqlite3`, `bun:sqlite`, `@libsql/client` | `db.transaction(...)` |
| Cloudflare D1 | `drizzle-orm/sqlite-core` (`sqliteTable`) | `drizzle-orm/d1` (`drizzle(env.DB, { schema })`) | `db.batch([stmt1, stmt2])` |

- Em PostgreSQL, prefira `timestamp('created_at', { withTimezone: true })` e
  `numeric` para valores monetários (nunca `real`/`doublePrecision`).
- Em SQLite e D1, armazene timestamps de forma consistente (epoch integer ou
  ISO-8601 UTC) e valores monetários em centavos inteiros (`integer`).

## Fluxo de migrations

1. Altere o schema TypeScript em `src/db/schema/`.
2. Gere a migration SQL:
   ```bash
   npx drizzle-kit generate --name add_customers_table
   ```
3. Leia o arquivo `.sql` gerado para confirmar que não há `DROP` acidental e
   que colunas `NOT NULL` em tabelas populadas possuem `DEFAULT` ou migração
   em duas etapas (expandir, preencher, contrair).
4. Aplique no banco de destino:
   - PostgreSQL / SQLite: `npx drizzle-kit migrate` ou `migrate(db, { migrationsFolder })`.
   - Cloudflare D1: `cf d1 migrations apply <database-id> --local` (exige o ID
     UUID do banco D1, não nome nem binding; use `--pattern` quando o layout de
     migrations for aninhado, como `<dir>/*/migration.sql`).
5. Nunca use `drizzle-kit push` em staging ou produção.

## Segurança, consultas e tipos

- Derive tipos diretamente das tabelas:
  ```ts
  export type Customer = typeof customers.$inferSelect;
  export type NewCustomer = typeof customers.$inferInsert;
  ```
- Selecione apenas colunas necessárias em `db.select({ id: customers.id, name: customers.name })`
  quando a tabela tiver campos internos ou sensíveis.
- Para consultas com filtro dinâmico, componha `and(...conditions)` com
  operadores do Drizzle (`eq`, `ilike`, `gte`, `inArray`) em vez de concatenar
  strings SQL.
- Em bancos multi-tenant, exija `tenantId` em todo `where(...)` de leitura,
  atualização e exclusão.

## Comandos principais

- Gerar migration: `npx drizzle-kit generate`
- Conferir consistência das migrations: `npx drizzle-kit check`
- Aplicar migrations: `npx drizzle-kit migrate`
- Inspecionar localmente (opcional): `npx drizzle-kit studio`

## Fontes oficiais

- Drizzle ORM Docs: https://orm.drizzle.team/docs/overview
- Drizzle com PostgreSQL: https://orm.drizzle.team/docs/get-started/postgresql-new
- Drizzle com SQLite: https://orm.drizzle.team/docs/get-started/sqlite-new
- Drizzle com Cloudflare D1: https://orm.drizzle.team/docs/connect-cloudflare-d1
- Drizzle Kit Migrations: https://orm.drizzle.team/docs/migrations
- `drizzle.config.ts`: https://orm.drizzle.team/docs/drizzle-config-file
