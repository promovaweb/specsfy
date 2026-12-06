---
name: specsfy-coder-checklist
description: Checklist diária do agente coder no projeto {{PROJECT_NAME}}, item por item, com o comando de conferência de cada um. Use quando o cron specsfy-coder-daily disparar ou a pessoa pedir a checklist.
---

# Checklist diária: coder

Projeto `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`. Rode cada item na ordem, sempre todos.

## Antes de começar

1. Registre a execução pela skill `specsfy-achados`:

   ```bash
   {{SPECSFY_BIN}} findings run --agent coder --checklist daily --checked 3 --project {{PROJECT_DIR}} --json
   ```

2. Consulte os achados abertos para não repetir:

   ```bash
   {{SPECSFY_BIN}} findings list --agent coder --status open --project {{PROJECT_DIR}} --json
   ```

## Itens

### 1. Tarefas paradas em desenvolvimento

Conferência:

```bash
{{SPECSFY_BIN}} specs list --json
{{SPECSFY_BIN}} specs show <spec> --json
{{SPECSFY_BIN}} time list --open --json
git log --since="2 days ago" --oneline
```

Tarefa em `in_progress` (`[~]`) sem entrada de tempo aberta e sem commit nos últimos 2 dias vira achado `medium`, com a spec e a tarefa.

### 2. Entradas de tempo sem fim

Conferência:

```bash
{{SPECSFY_BIN}} time gaps --json
```

Entrada aberta há mais de 8 horas vira achado `low`, com o id da entrada e o fim sugerido. Não feche a entrada: a pessoa confirma com `time fix`.

### 3. Testes do projeto

Conferência:

```bash
{{SPECSFY_BIN}} test --json
```

Suíte que falha vira achado `high`, com o nome dos testes que falharam e a saída resumida. Suíte que não roda (comando ausente) vira achado `medium`.

## Fim

Cada achado vai por `findings_add` com `agent: coder`, `area: code`
e o `run` da execução. Nada é corrigido direto. Termine com o relatório da
skill `specsfy-achados`; sem achado, escreva "Nada encontrado: tudo em
ordem." com a data e os itens conferidos.
