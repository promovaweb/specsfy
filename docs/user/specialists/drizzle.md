# Drizzle

O especialista Drizzle orienta a modelagem de schemas TypeScript, queries
tipadas e migrations SQL com Drizzle ORM e Drizzle Kit em PostgreSQL, SQLite e
Cloudflare D1.

## Quando usar

- O projeto depende de `drizzle-orm` ou `drizzle-kit` ou possui
  `drizzle.config.ts`.
- A tarefa cria ou altera tabelas, índices, chaves estrangeiras, relações,
  migrations SQL ou consultas tipadas em PostgreSQL, SQLite ou Cloudflare D1.

Tuning avançado de planos SQL e administração de PostgreSQL ficam com
[PostgreSQL](postgres.md). Bindings e CLI D1 ficam com
[Cloudflare Workers](cloudflare-workers.md).

## Como ele trabalha

1. Confirma dialeto (`postgresql`, `sqlite` ou D1), driver, `drizzle.config.ts`
   e versões instaladas.
2. Modela tabelas, constraints e índices no módulo de schema correspondente ao
   dialeto (`pgTable` ou `sqliteTable`).
3. Gera migrations SQL versionadas com `drizzle-kit generate` e revisa o SQL
   antes de aplicá-lo.
4. Exporta tipos inferidos (`$inferSelect`, `$inferInsert`) diretamente das
   tabelas.
5. Escreve testes contra banco isolado com migrations aplicadas e implementa
   queries parametrizadas sem N+1.
6. Valida com `tsc --noEmit`, `drizzle-kit check` e aplicação limpa das
   migrations em teste.

## Padrões aplicados

- Migrations versionadas via `drizzle-kit generate` + `migrate` (ou
  `cf d1 migrations apply` em D1); `drizzle-kit push` fica restrito a
  prototipagem descartável local.
- Revisão manual de todo SQL gerado para evitar `DROP` acidental.
- Entradas de usuário sempre parametrizadas por operadores tipados (`eq`,
  `and`, `inArray`) ou template `sql\`...\``.
- `db.transaction` em PostgreSQL/SQLite e `db.batch` para atomicidade em D1.
- Projeção explícita de colunas em `select({ ... })` e filtro por `tenantId`
  em sistemas multi-tenant.

## Erros que ele evita

- Executar `drizzle-kit push` em staging ou produção.
- Interpolar entrada do usuário em `sql.raw(...)`.
- Editar migration já aplicada em ambiente compartilhado.
- Gerar N+1 com queries dentro de laços em vez de joins ou consultas
  relacionais.

## Como conferir o resultado

- `npx tsc --noEmit` passa sem erros.
- Migrations aplicam do zero em banco de teste limpo sem erro.
- Testes automatizados validam constraints, unicidade, transações/batch e
  isolamento por tenant.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-drizzle --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [PostgreSQL](postgres.md) cuida de planos SQL, índices avançados e operação.
- [Cloudflare Workers](cloudflare-workers.md) cuida do binding D1 e de
  `cf d1 migrations`.
- [Next.js](nextjs.md), [TanStack Start](tanstack-start.md) e
  [React Router](react-router.md) consomem as queries no servidor.

## Referência técnica

As instruções completas ficam em
[SKILL.md](../../../specialists/specsfy-specialist-drizzle/SKILL.md), com
[standards.md](../../../specialists/specsfy-specialist-drizzle/references/standards.md)
e o exemplo em `examples/`.
