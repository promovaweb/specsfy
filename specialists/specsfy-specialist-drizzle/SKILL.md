---
name: specsfy-specialist-drizzle
description: "Modelar schemas, escrever queries tipadas e gerenciar migrations SQL com Drizzle ORM e Drizzle Kit para PostgreSQL, SQLite e Cloudflare D1. Use quando o projeto depende de drizzle-orm ou drizzle-kit ou possui drizzle.config.ts. Não use para tuning profundo de planos SQL, índices avançados ou administração de servidor PostgreSQL: use specsfy-specialist-postgres. Para bindings e CLI da Cloudflare D1, combine com specsfy-specialist-cloudflare-workers."
---

# Drizzle

## Quando usar

| Situação | Abra |
| --- | --- |
| Schema TypeScript (`pgTable`, `sqliteTable`), `drizzle.config.ts`, `drizzle-kit generate` e `migrate`, queries tipadas, relações, transações, PostgreSQL, SQLite e Cloudflare D1 | [Padrões de Drizzle](references/standards.md) |

Não use para:

- Tuning de planos `EXPLAIN (ANALYZE, BUFFERS)`, autovacuum, particionamento
  ou administração de servidor PostgreSQL. Use `specsfy-specialist-postgres`
  e traga a definição de índice ou constraint para o schema Drizzle aqui.
- Bindings, limites de runtime e comandos de deploy/D1 na Cloudflare. Use
  `specsfy-specialist-cloudflare-workers` em conjunto.
- Modelagem conceitual de domínio antes de decidir tabelas e ciclos de vida.
  Use `specsfy-specialist-modeling`.
- Projetos Laravel em PHP, Go ou Rust com seus próprios ORMs e migrations.

Combine com `specsfy-specialist-postgres` quando o dialeto for PostgreSQL em
produção com consultas críticas, com `specsfy-specialist-cloudflare-workers`
quando o alvo for D1, e com `specsfy-specialist-typescript` para exportar e
reutilizar tipos inferidos (`$inferSelect`, `$inferInsert`).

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
   Leia também `.specsfy/STACK.md`, `.specsfy/RULES.md` e `.specsfy/DATABASE.md`.
2. Siga o modo indicado na spec ou na tarefa, no formato
   `Especialista: specsfy-specialist-drizzle`. O especialista tem um modo
   único.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre na seção 8 o
   dialeto (`postgresql`, `sqlite` ou `d1`), os arquivos de schema, a
   estratégia de migrations versionadas (`drizzle-kit generate` + executor
   do ambiente) e as tarefas `[MIGRATION]` necessárias.

## Fluxo

1. Leia [references/standards.md](references/standards.md) e inspecione
   `package.json`, lockfile, `drizzle.config.ts` e a pasta de schemas e
   migrations para confirmar dialeto (`postgresql`, `sqlite`, D1), driver
   instalado e versão de `drizzle-orm` e `drizzle-kit`.
2. Modele tabelas, chaves primárias, chaves estrangeiras, `notNull()`,
   defaults e índices no módulo de schema correspondente ao dialeto
   (`pgTable` para Postgres; `sqliteTable` para SQLite e D1).
3. Gere a migration SQL versionada com `npx drizzle-kit generate` e revise o
   arquivo SQL gerado antes de aplicá-lo, garantindo segurança de dados e
   compatibilidade durante rollouts.
4. Exporte tipos inferidos com `typeof tabela.$inferSelect` e
   `typeof tabela.$inferInsert`, evitando duplicar interfaces manuais que
   divergem do schema.
5. Escreva o teste em vermelho contra banco de teste isolado (Postgres de
   teste, SQLite em memória ou D1 local via Miniflare) com as migrations
   aplicadas, cobrindo constraints (`UNIQUE`, FK), transações e consultas.
6. Implemente as queries tipadas usando parâmetros vinculados (`eq`, `and`,
   `sql` template literal), joins explícitos ou Relational Queries sem N+1, e
   transações (`db.transaction`) onde houver invariante multi-tabela.
7. Valide com `tsc --noEmit`, `drizzle-kit check` (quando disponível na
   versão), aplicação limpa das migrations em banco de teste e suíte verde.

## Padrões

- Usar migrations SQL versionadas (`drizzle-kit generate` + `migrate` ou
  `cf d1 migrations apply`) em todo projeto que vai para produção; reservar
  `drizzle-kit push` apenas para prototipagem descartável local, nunca em
  staging ou produção.
- Revisar todo SQL gerado pelo `drizzle-kit generate` antes de comitar:
  renomeações de coluna podem ser geradas como `DROP` + `ADD` destrutivos se
  não forem ajustadas.
- Separar schema por dialeto e nunca misturar helpers de `drizzle-orm/pg-core`
  com `drizzle-orm/sqlite-core`.
- Em Cloudflare D1, usar `drizzle-orm/d1` sobre `sqliteTable` e alinhar o
  padrão de arquivos de migration com `cf d1 migrations apply <database>
  --pattern` (quando o Drizzle gerar layout aninhado `<dir>/*/migration.sql`)
  ou gerar SQL plano na pasta `migrations/`.
- Usar `sql.raw` somente com identificadores validados em lista fechada;
  toda entrada de usuário entra via operadores tipados (`eq`, `inArray`) ou
  interpolação parametrizada do template `sql\`...\``.
- Declarar índices e constraints (`uniqueIndex`, `index`, foreign keys com
  `onDelete`) no próprio schema TypeScript para que `drizzle-kit generate` os
  versione.
- Em operações multi-escrita que exigem atomicidade, usar `db.transaction`
  (Postgres/SQLite) ou `db.batch` (em D1, onde transações interativas longas
  não são suportadas como em Postgres).
- Projetar apenas as colunas necessárias em `select({ ... })` para evitar
  trafegar colunas pesadas ou sensíveis (como hashes de senha).

## Antipadrões

- Rodar `drizzle-kit push` contra banco de staging ou produção: aplica DDL
  sem histórico versionado, sem revisão prévia e pode apagar dados.
- Interpolar entrada do usuário em `sql.raw(...)`: abre SQL injection direta
  mesmo usando ORM tipado.
- Usar `db.transaction` com passos interativos complexos no D1 esperando
  semântica idêntica ao PostgreSQL: no D1, prefira `db.batch([...])` para
  lotes atômicos.
- Esquecer de declarar índices nas chaves estrangeiras e colunas de filtro
  frequentes no schema: degrada consultas conforme a tabela cresce.
- Editar uma migration já aplicada em ambiente compartilhado em vez de criar
  uma nova migration de correção.
- Fazer `select()` de uma lista e disparar uma query por item dentro de um
  `for`/`Promise.all`: gera N+1 em vez de usar `join` ou consulta relacional.

## Validação

- `npx tsc --noEmit` sem erros nos arquivos de schema e repositórios.
- Migration gerada por `drizzle-kit generate` revisada manualmente e aplicada
  do zero em banco de teste limpo sem erros.
- Suíte de testes automatizados verde contra banco isolado (Postgres de
  teste, SQLite em memória ou D1 local), comprovando unicidade, integridade
  referencial, transações/batch e ordenação determinística.
- Em D1, `cf d1 migrations apply <database> --local` validado com o caminho e
  padrão de arquivos configurado no `drizzle.config.ts`.
- Não declarar schema seguro, migration pronta ou ausência de N+1 sem essas
  comprovações executadas.

## Skills relacionadas

- `specsfy-specialist-postgres` para tuning SQL, `EXPLAIN (ANALYZE, BUFFERS)`,
  tipos avançados e operação de PostgreSQL.
- `specsfy-specialist-cloudflare-workers` para binding D1, `cf d1 migrations`
  e testes locais com `@cloudflare/vitest-pool-workers`.
- `specsfy-specialist-nextjs`, `specsfy-specialist-tanstack-start` e
  `specsfy-specialist-react-router` para os servidores TypeScript que consomem
  as queries Drizzle.
- `specsfy-specialist-modeling` para modelagem de entidades, relações e
  invariantes antes de gerar tabelas.
- `specsfy-specialist-typescript` para tipos derivados (`$inferSelect`,
  `$inferInsert`) e contratos estritos.
- `specsfy-specialist-application-security` para controle de acesso por
  tenant, proteção contra SQL injection e isolamento de colunas sensíveis.
- `specsfy-specialist-nestjs` para injeção do cliente Drizzle por token, ciclo de vida `OnModuleDestroy` e modules no NestJS.

Leia [references/standards.md](references/standards.md) para configuração de
`drizzle.config.ts`, dialetos Postgres/SQLite/D1, migrations, transações e
fontes oficiais. Veja o exemplo em `examples/`.
