---
name: specsfy-specialist-mysql
description: Modelar, consultar e operar MySQL com schema consistente, índices justificados pelo plano e operação recuperável. Use no modo schema para tipos, chave primária, índices compostos, charset utf8mb4, collation, constraints e DDL online; no modo queries para EXPLAIN, plano real, índice composto, locks InnoDB, isolation level, deadlock e consulta lenta; no modo operation para backup com mysqldump e XtraBackup, point-in-time recovery, replicação com GTID, upgrade do servidor e configuração do servidor. Não use para PostgreSQL (`$specsfy-specialist-postgres`), para decidir entidade e relação (`$specsfy-specialist-modeling`) nem para coordenar release e deploy (`$specsfy-specialist-delivery`).
---

# MySQL

Cobre o schema que sustenta a integridade, a consulta que o otimizador consegue
resolver e a operação que devolve o banco depois de uma falha. O modo schema
decide tipos, charset e índices; o modo queries lê o plano e o lock real; o modo
operation trata backup, replicação, upgrade e configuração.

## Quando usar

| Situação | Modo | Abra |
| --- | --- | --- |
| Criar ou revisar tabela, escolher tipo, chave primária, índice composto, charset `utf8mb4`, collation, constraint ou DDL em tabela grande | schema | [Tipos, charset, índices e DDL](references/schema.md) |
| Consulta lenta, `EXPLAIN`, plano com `ALL`/`filesort`/`temporary`, lock esperando, deadlock, `innodb_lock_wait_timeout` ou escolha de isolation level | queries | [Plano, índices e concorrência InnoDB](references/queries.md) |
| Backup, restore, point-in-time recovery, réplica com GTID, upgrade por caminho suportado, parâmetro de servidor ou papel de privilégio | operation | [Backup, replicação, upgrade e configuração](references/operation.md) |

Não use para:

- PostgreSQL, `EXPLAIN (ANALYZE, BUFFERS)`, `jsonb`, `CREATE INDEX
  CONCURRENTLY` ou RLS. Use `$specsfy-specialist-postgres`.
- Decidir entidade, cardinalidade, invariante de domínio ou ciclo de vida do
  dado antes do schema. Use `$specsfy-specialist-modeling` e materialize a
  decisão aqui.
- Release, versionamento, deploy e rollback coordenados. Use
  `$specsfy-specialist-delivery`; este especialista entrega o schema, o plano e
  o procedimento de banco que a entrega consome.

Em Laravel, confirme a engine da conexão usada pelo fluxo. Encaminhe
schema, índice e plano ao especialista da engine observada. Use
`$specsfy-specialist-laravel` para domínio, Eloquent e migrations do framework.
Para implementar o teste indicado pelo método, use
`$specsfy-specialist-testing` e o runner instalado. Combine com
`$specsfy-specialist-redis` para cache e
`$specsfy-specialist-observability` para latência entre aplicação e banco.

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
   pertinente à fase. Se receber apenas um ID inequívoco, use
   `specsfy specs show <id> --content`.
   Leia também `.specsfy/STACK.md`, `.specsfy/RULES.md` e `.specsfy/DATABASE.md`.
2. Siga o modo indicado, no formato `Especialista: $specsfy-specialist-mysql (schema)`, `(queries)` ou `(operation)`.
   Sem indicação, confirme a engine MySQL e a versão com `SELECT VERSION()`.
3. Retorne conclusões e dúvidas à fase chamadora para registro no destino
   indicado no item 1. Em `prepare`, a implementação no modo `tests`
   conclui o checklist da tarefa. Estado e gates cabem à fase do método.
   Entregue o DDL com algoritmo e lock aplicável, o predicado que justifica
   o índice, os planos comparados e o RPO/RTO. Aponte o arquivo versionado
   para a tarefa `[MIGRATION]`.
   A atualização de `.specsfy/DATABASE.md` cabe a `$specsfy-setup` no modo
   `database`.

## Fluxo

1. Leia [references/standards.md](references/standards.md) e descubra versão
   (`SELECT VERSION()`), engine das tabelas, `sql_mode`, charset e collation do
   servidor, volume por tabela e workload (OLTP, relatório, misto) antes de
   recomendar.
2. Classifique o pedido: schema para estrutura e integridade, queries para
   plano e concorrência, operation para disponibilidade e recuperação.
3. Modele a invariante com constraint (`NOT NULL`, `UNIQUE`, `CHECK`, FK) e
   tipo preciso. Validação só na aplicação aceita inconsistência por qualquer
   segundo caminho de escrita.
4. Meça a consulta com `EXPLAIN` e `EXPLAIN ANALYZE` sobre dados
   representativos. Tabela de desenvolvimento vazia não prova plano.
5. Confirme o custo de escrita e o lock do DDL antes de agendar: `ALGORITHM` e
   `LOCK` observados, tempo estimado pelo tamanho real, janela acordada.
6. Valide com as comprovações da seção Validação e só então entregue o texto
   para a spec, com o trade-off residual declarado.

### Modo schema

1. Escolha o tipo pelo valor real: inteiro sem sinal para contagem e
   identificador, `DECIMAL` para dinheiro, `DATETIME(6)` em UTC para instante,
   `VARBINARY(16)` para UUID quando a chave precisa nascer fora do banco.
2. Defina a chave primária pensando no índice clusterizado do InnoDB: chave
   estreita e crescente evita divisão de página e aumenta a densidade das
   secundárias, que carregam a chave primária.
3. Declare o charset na criação (`utf8mb4`) e a collation explicitamente, para
   que a tabela não herde um default diferente do servidor de produção.
4. Ordene o índice composto pelo uso real: igualdade primeiro, depois o que
   ordena, depois a faixa. Confirme o prefixo mais à esquerda que cada consulta
   usa antes de criar o índice.
5. Escolha o algoritmo de DDL e confirme o suporte na versão instalada. Detalhe
   de `INSTANT`, `INPLACE`, `COPY`, tamanho de chave e conversão de charset em
   [references/schema.md](references/schema.md).

### Modo queries

1. Leia `EXPLAIN` e depois `EXPLAIN ANALYZE` da consulta original, sem remover
   o `WHERE` que a aplicação usa.
2. Compare `type`, `key`, `rows`, `filtered` e as notas `Using index`,
   `Using where`, `Using temporary` e `Using filesort` com a cardinalidade real.
3. Ajuste o índice pelo predicado observado e repita a medição; não crie índice
   por coluna citada no `WHERE`.
4. Investigue lock e deadlock em `performance_schema.data_locks`,
   `data_lock_waits` e `SHOW ENGINE INNODB STATUS`, com a ordem de aquisição de
   lock dos dois caminhos de código.
5. Escolha o isolation level com a consequência declarada: `REPEATABLE READ`
   usa next-key lock e bloqueia inserção em faixa; `READ COMMITTED` remove gap
   lock e exige tratamento de leitura não repetível. Comandos e matriz em
   [references/queries.md](references/queries.md).

### Modo operation

1. Defina RPO e RTO antes de escolher ferramenta: `mysqldump` lógico,
   XtraBackup físico, binlog para point-in-time recovery.
2. Teste o restore em instância descartável com o mesmo volume e confira
   contagem e checksum das tabelas críticas.
3. Configure replicação com GTID, binlog em formato `ROW`, `server_id` único e
   monitoramento de atraso que não dependa só de `Seconds_Behind_Source`.
4. Planeje o upgrade pela trilha suportada, rode o verificador oficial e trate
   o que ele aponta antes de tocar produção. Passo a passo em
   [references/operation.md](references/operation.md).
5. Ajuste parâmetros por cálculo e por medição, não por receita copiada, e
   registre o valor anterior, o novo e o motivo.

## Padrões

- Toda tabela nasce com `utf8mb4` e collation explícita; `utf8`/`utf8mb3` não
  armazena emoji nem caractere de quatro bytes e não entra em schema novo.
- `DECIMAL(p,2)` ou inteiro em centavos para dinheiro. `FLOAT` e `DOUBLE` são
  aproximados e produzem diferença em soma e comparação.
- Instante real usa `DATETIME(6)` gravado em UTC; `TIMESTAMP` converte pelo fuso
  da sessão e tem faixa limitada, então só entra quando essa conversão é o
  comportamento desejado.
- Chave primária é `BIGINT UNSIGNED AUTO_INCREMENT` ou `VARBINARY(16)` para
  UUID. `CHAR(36)` como chave primária infla toda secundária do InnoDB.
- Índice composto segue a ordem de uso: igualdade, ordenação, faixa. Prefixo
  mais à esquerda que nenhuma consulta usa é índice morto que só custa escrita.
- Índice parcial não existe no MySQL: para subconjunto pequeno, use índice em
  coluna gerada com valor nulo no resto e filtre por `IS NOT NULL` quando o
  plano justificar.
- Em DDL de tabela grande, escolha `ALGORITHM` e confirme reconstrução,
  DML concorrente e metadata lock em cópia representativa. Use `LOCK=NONE`
  quando a operação aceitar e a concorrência for requisito. `INSTANT` usa
  o comportamento padrão de `LOCK`.
- Papéis separados: aplicação com `SELECT`/`INSERT`/`UPDATE`/`DELETE`, migration
  com DDL, relatório com leitura. A aplicação nunca conecta com usuário que pode
  `DROP TABLE`.
- Replicação usa GTID, `binlog_format=ROW` e `sync_binlog=1` quando a durabilidade
  importa. `STATEMENT` reproduz contexto de sessão de forma imprevisível.
- Backup é considerado existente só depois de um restore completo cronometrado.
  Contagem de arquivo no diretório não é prova de recuperação.

## Antipadrões

- Tabela em `utf8mb3` recebendo texto com emoji: o `INSERT` falha ou trunca,
  conforme `sql_mode`, e a correção exige conversão de charset na tabela
  inteira.
- `EXPLAIN` em tabela vazia aprovando índice que o otimizador ignora com
  cardinalidade real: o plano de produção é `ALL` e o índice só pesa na
  escrita.
- Índice em cada coluna do `WHERE` sem índice composto: o MySQL usa um índice
  por acesso na maioria dos casos e ainda paga manutenção em todos.
- Transação aberta enquanto espera chamada HTTP ou confirmação do usuário:
  segura lock, impede purge de versão antiga e multiplica deadlock.
- Paginação por `OFFSET` alto em tabela que cresce: o custo cresce com o
  deslocamento; prefira keyset por chave ordenada.
- Dump InnoDB sem snapshot consistente ou com GTIDs globais em uma exportação
  parcial.
- Réplica promovida sem conciliar os GTIDs e isolar o primário antigo.

## Validação

Em Laravel, confirme que `.env.testing` aponta para um banco separado.
Use `RefreshDatabase` ou `migrate:fresh` somente em banco descartável.

- `EXPLAIN` e `EXPLAIN ANALYZE` antes e depois, com a mesma massa de dados e o
  mesmo predicado da aplicação; anexe `rows` e `filtered` comparados.
- Teste de charset com caractere de quatro bytes em `INSERT`, `SELECT`,
  `ORDER BY` e `LIKE`; confira `SHOW CREATE TABLE` e
  `information_schema.COLUMNS` com `utf8mb4`.
- Teste de constraint: cada `NOT NULL`, `UNIQUE`, `CHECK` e FK rejeita o valor
  inválido com o erro esperado.
- Teste de concorrência: dois writers simultâneos não violam a invariante e o
  deadlock reproduzido tem ordem de lock corrigida, não apenas exceção
  capturada.
- DDL medido em cópia com volume equivalente: `ALGORITHM`, `LOCK`, tempo e
  espaço em disco observados antes da janela de produção.
- Restore cronometrado a partir do backup real, com RTO medido e checksum das
  tabelas críticas conferido. Backup sem restore testado não é garantia.
- Não declare schema íntegro, consulta rápida ou operação recuperável sem a
  evidência acima; adjetivo sem medição não vale como prova.

## Skills relacionadas

- `$specsfy-specialist-modeling` decide entidade, relação e ciclo de vida antes
  do schema; este especialista materializa em tabela, tipo e constraint.
- `$specsfy-specialist-postgres` cobre o outro banco relacional; semântica de
  índice, lock e DDL não é transportável entre os dois.
- `$specsfy-specialist-laravel` trata domínio, Eloquent, migrations e
  transações da aplicação. Use MySQL para tipo, índice e plano se essa
  for a engine observada.
- `$specsfy-specialist-laravel-rust` trata handlers, `#[model]`, migrations e
  transações da aplicação Laravel Rust com `database-mysql`.
- `$specsfy-specialist-redis` cuida do cache na frente da consulta; o MySQL
  permanece a fonte de verdade que o cache não substitui.
- `$specsfy-specialist-docker` empacota e opera o servidor MySQL em container,
  incluindo volume e healthcheck; schema e plano continuam aqui.
- `$specsfy-specialist-observability` define métricas, alertas e SLO de banco;
  este especialista entrega o que medir e o limite que importa.
- `$specsfy-specialist-application-security` define ameaça e autorização;
  privilégio, TLS e usuário do banco materializam essa decisão.

Leia [references/standards.md](references/standards.md) para o índice dos modos,
as regras comuns e as fontes oficiais, [references/schema.md](references/schema.md)
para tipos, charset, índices e DDL, [references/queries.md](references/queries.md)
para plano, lock e isolation e [references/operation.md](references/operation.md)
para backup, replicação, upgrade e configuração.
