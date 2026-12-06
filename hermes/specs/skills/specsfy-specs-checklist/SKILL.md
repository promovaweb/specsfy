---
name: specsfy-specs-checklist
description: Checklist diária do agente specs no projeto {{PROJECT_NAME}}, item por item, com o comando de conferência de cada um. Use quando o cron specsfy-specs-daily disparar ou a pessoa pedir a checklist.
---

# Checklist diária: specs

Projeto `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`. Rode cada item na ordem, sempre todos.

## Antes de começar

1. Registre a execução pela skill `specsfy-achados`:

   ```bash
   {{SPECSFY_BIN}} findings run --agent specs --checklist daily --checked 4 --project {{PROJECT_DIR}} --json
   ```

2. Consulte os achados abertos para não repetir:

   ```bash
   {{SPECSFY_BIN}} findings list --agent specs --status open --project {{PROJECT_DIR}} --json
   ```

## Itens

### 1. Comentários e revisões abertos

Conferência:

```bash
{{SPECSFY_BIN}} comments list --status open --json
{{SPECSFY_BIN}} feedback list --status open --json
{{SPECSFY_BIN}} specs review list <spec> --json
```

Comentário ou sugestão aberto há mais de 3 dias sem resposta vira achado `medium`, com o id e a spec.

### 2. Elos soltos do trace map

Conferência:

```bash
{{SPECSFY_BIN}} trace map --json
```

Cada elo solto (item do MVP sem backlog, backlog sem spec, tarefa sem versão) vira achado `low`, com o par que falta ligar.

### 3. Specs sem gate

Conferência:

```bash
{{SPECSFY_BIN}} specs list --json
```

Spec em `planned` ou `in-progress` com Definition Gate ou Plan Gate pendente vira achado `high`, com a spec e o gate.

### 4. Divergência entre spec e código

Conferência:

```bash
{{SPECSFY_BIN}} verify --json
{{SPECSFY_BIN}} specs change <spec> --json
```

Mudança no código que altera um comportamento descrito sem a spec atualizada vira achado `medium`, com os IDs da spec afetados e os arquivos.

## Fim

Cada achado vai por `findings_add` com `agent: specs`, `area: specification`
e o `run` da execução. Nada é corrigido direto. Termine com o relatório da
skill `specsfy-achados`; sem achado, escreva "Nada encontrado: tudo em
ordem." com a data e os itens conferidos.
