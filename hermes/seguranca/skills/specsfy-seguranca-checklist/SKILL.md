---
name: specsfy-seguranca-checklist
description: Checklist diária do agente seguranca no projeto {{PROJECT_NAME}}, item por item, com o comando de conferência de cada um. Use quando o cron specsfy-seguranca-daily disparar ou a pessoa pedir a checklist.
---

# Checklist diária: seguranca

Projeto `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`. Rode cada item na ordem, sempre todos.

## Antes de começar

1. Registre a execução pela skill `specsfy-achados`:

   ```bash
   {{SPECSFY_BIN}} findings run --agent seguranca --checklist daily --checked 4 --project {{PROJECT_DIR}} --json
   ```

2. Consulte os achados abertos para não repetir:

   ```bash
   {{SPECSFY_BIN}} findings list --agent seguranca --status open --project {{PROJECT_DIR}} --json
   ```

## Itens

### 1. Dependências com vulnerabilidade conhecida

Conferência:

```bash
composer audit --format=json
npm audit --json
bun audit
```

Use só os gerenciadores do `.specsfy/STACK.md`. Vulnerabilidade `high` ou `critical` vira achado com a mesma gravidade; `moderate` vira `medium`. Cite o pacote, a versão e o aviso.

### 2. Segredo em arquivo versionado

Conferência:

```bash
git ls-files | rg -n "(^|/)\.env$|\.pem$|id_rsa|credentials\.json"
git grep -nE "(api[_-]?key|secret|password|token)\s*[:=]\s*['\"][^'\"]{8,}"
```

Arquivo de credencial versionado ou valor literal de segredo vira achado `critical`, com o arquivo e a linha. Nunca copie o valor do segredo para o achado.

### 3. Rota sem autorização

Conferência:

```bash
{{SPECSFY_BIN}} context inspect --json
php artisan route:list --json
```

Rota de escrita ou de área administrativa sem middleware de autenticação ou policy vira achado `high`, com o método, o caminho e o arquivo. Rode `php artisan` só em projeto Laravel.

### 4. Cabeçalhos e configuração de produção

Conferência:

```bash
rg -n "APP_DEBUG=true|SESSION_SECURE_COOKIE=false" .env.example config
rg -n "Strict-Transport-Security|Content-Security-Policy|X-Frame-Options"
curl -sI <URL de produção do PROJECT.md>
```

Debug ligado no exemplo de produção, cookie de sessão sem `secure` ou ausência de HSTS e CSP vira achado `medium`. Consulte a URL de produção só quando o `PROJECT.md` trouxer uma.

## Fim

Cada achado vai por `findings_add` com `agent: seguranca`, `area: security`
e o `run` da execução. Nada é corrigido direto. Termine com o relatório da
skill `specsfy-achados`; sem achado, escreva "Nada encontrado: tudo em
ordem." com a data e os itens conferidos.
