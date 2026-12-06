---
name: specsfy-arquitetura-checklist
description: Checklist semanal do agente arquitetura no projeto {{PROJECT_NAME}}, item por item, com o comando de conferência de cada um. Use quando o cron specsfy-arquitetura-weekly disparar ou a pessoa pedir a checklist.
---

# Checklist semanal: arquitetura

Projeto `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`. Rode cada item na ordem, sempre todos.

## Antes de começar

1. Registre a execução pela skill `specsfy-achados`:

   ```bash
   {{SPECSFY_BIN}} findings run --agent arquitetura --checklist weekly --checked 3 --project {{PROJECT_DIR}} --json
   ```

2. Consulte os achados abertos para não repetir:

   ```bash
   {{SPECSFY_BIN}} findings list --agent arquitetura --status open --project {{PROJECT_DIR}} --json
   ```

## Itens

### 1. Dependência desatualizada

Conferência:

```bash
composer outdated --direct --format=json
npm outdated --json
bun outdated
```

Use só os gerenciadores do `.specsfy/STACK.md`. Dependência direta com versão major atrás vira achado `low`; com a versão sem suporte, `medium`.

### 2. Rota sem teste

Conferência:

```bash
{{SPECSFY_BIN}} context inspect --json
rg -n "<caminho da rota>" tests
```

Rota sem nenhum teste que a cite vira achado `medium`, com o método, o caminho e o arquivo de rotas.

### 3. Regra do RULES.md descumprida

Conferência:

```bash
cat .specsfy/RULES.md
rg -n "<padrão da regra>"
```

Para cada regra verificável por busca, confira o código. Regra descumprida vira achado `medium`, com a regra e o local. Regra que pede leitura a fundo vai pela skill `specsfy-herdr`, com um agente de revisão só em leitura.

## Fim

Cada achado vai por `findings_add` com `agent: arquitetura`, `area: architecture`
e o `run` da execução. Nada é corrigido direto. Termine com o relatório da
skill `specsfy-achados`; sem achado, escreva "Nada encontrado: tudo em
ordem." com a data e os itens conferidos.
