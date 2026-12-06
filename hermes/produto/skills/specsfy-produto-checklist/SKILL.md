---
name: specsfy-produto-checklist
description: Checklist semanal do agente produto no projeto {{PROJECT_NAME}}, item por item, com o comando de conferência de cada um. Use quando o cron specsfy-produto-weekly disparar ou a pessoa pedir a checklist.
---

# Checklist semanal: produto

Projeto `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`. Rode cada item na ordem, sempre todos.

## Antes de começar

1. Registre a execução pela skill `specsfy-achados`:

   ```bash
   {{SPECSFY_BIN}} findings run --agent produto --checklist weekly --checked 3 --project {{PROJECT_DIR}} --json
   ```

2. Consulte os achados abertos para não repetir:

   ```bash
   {{SPECSFY_BIN}} findings list --agent produto --status open --project {{PROJECT_DIR}} --json
   ```

## Itens

### 1. Itens do MVP sem spec

Conferência:

```bash
{{SPECSFY_BIN}} trace map --json
```

Item `MVP-NNN` sem backlog nem spec vira achado `medium`, com o id e o título do item.

### 2. Milestone atrasada em relação ao alvo

Conferência:

```bash
{{SPECSFY_BIN}} timeline --json
```

Milestone com data alvo vencida e specs ainda abertas vira achado `high`, com a milestone, o alvo e as specs.

### 3. Linha do tempo

Conferência:

```bash
{{SPECSFY_BIN}} timeline --json
```

Relate o resumo "você está aqui". Trecho `now` vazio por mais de 7 dias vira achado `low`.

## Fim

Cada achado vai por `findings_add` com `agent: produto`, `area: product`
e o `run` da execução. Nada é corrigido direto. Termine com o relatório da
skill `specsfy-achados`; sem achado, escreva "Nada encontrado: tudo em
ordem." com a data e os itens conferidos.
