---
name: specsfy-interface-checklist
description: Checklist semanal do agente interface no projeto {{PROJECT_NAME}}, item por item, com o comando de conferência de cada um. Use quando o cron specsfy-interface-weekly disparar ou a pessoa pedir a checklist.
---

# Checklist semanal: interface

Projeto `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`. Rode cada item na ordem, sempre todos.

## Antes de começar

1. Registre a execução pela skill `specsfy-achados`:

   ```bash
   {{SPECSFY_BIN}} findings run --agent interface --checklist weekly --checked 3 --project {{PROJECT_DIR}} --json
   ```

2. Consulte os achados abertos para não repetir:

   ```bash
   {{SPECSFY_BIN}} findings list --agent interface --status open --project {{PROJECT_DIR}} --json
   ```

## Itens

### 1. Componente sem story aprovada

Conferência:

```bash
{{SPECSFY_BIN}} storybook scan --json
```

Componente sem story, sem as stories mínimas ou com aprovação vencida (hash mudou) vira achado `medium`, com o arquivo.

### 2. Tela sem variação vazia ou de erro

Conferência:

```bash
{{SPECSFY_BIN}} mockup routes --json
{{SPECSFY_BIN}} mockup check --json
```

Rota do mockup sem as variantes `empty` ou `error` vira achado `medium`, com a rota e a spec.

### 3. Sugestão do mockup sem resposta

Conferência:

```bash
{{SPECSFY_BIN}} feedback list --status open --json
```

Sugestão aberta há mais de 3 dias vira achado `low`, com o id, a rota e a spec.

## Fim

Cada achado vai por `findings_add` com `agent: interface`, `area: interface`
e o `run` da execução. Nada é corrigido direto. Termine com o relatório da
skill `specsfy-achados`; sem achado, escreva "Nada encontrado: tudo em
ordem." com a data e os itens conferidos.
