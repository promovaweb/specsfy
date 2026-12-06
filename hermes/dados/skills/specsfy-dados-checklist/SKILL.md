---
name: specsfy-dados-checklist
description: Checklist semanal do agente dados no projeto {{PROJECT_NAME}}, item por item, com o comando de conferência de cada um. Use quando o cron specsfy-dados-weekly disparar ou a pessoa pedir a checklist.
---

# Checklist semanal: dados

Projeto `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`. Rode cada item na ordem, sempre todos.

## Antes de começar

1. Registre a execução pela skill `specsfy-achados`:

   ```bash
   {{SPECSFY_BIN}} findings run --agent dados --checklist weekly --checked 3 --project {{PROJECT_DIR}} --json
   ```

2. Consulte os achados abertos para não repetir:

   ```bash
   {{SPECSFY_BIN}} findings list --agent dados --status open --project {{PROJECT_DIR}} --json
   ```

## Itens

### 1. Migration sem rollback declarado

Conferência:

```bash
rg -L "function down|def down|exports.down|down\(" database/migrations
{{SPECSFY_BIN}} context inspect --json
```

Migration sem rollback (`down`) vira achado `medium`, com o arquivo. Migration irreversível de propósito precisa dizer isso num comentário; sem o comentário, vira achado.

### 2. Tabela sem índice em chave de busca

Conferência:

```bash
rg -n "foreignId|_id'|->index\(|unique\(|index\(" database/migrations
```

Coluna `*_id` ou coluna usada em filtro sem índice vira achado `medium`, com a tabela, a coluna e a migration. Para conferir os filtros no código, use a skill `specsfy-herdr` em modo leitura.

### 3. Divergência entre DATABASE.md e as migrations

Conferência:

```bash
{{SPECSFY_BIN}} context monitor --paths database/migrations --json
{{SPECSFY_BIN}} gate database <spec> --json
```

Tabela ou coluna nas migrations ausente do `.specsfy/DATABASE.md`, ou o contrário, vira achado `low`, com o nome e o arquivo.

## Fim

Cada achado vai por `findings_add` com `agent: dados`, `area: database`
e o `run` da execução. Nada é corrigido direto. Termine com o relatório da
skill `specsfy-achados`; sem achado, escreva "Nada encontrado: tudo em
ordem." com a data e os itens conferidos.
