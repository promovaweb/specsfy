# CLI `cf` e compatibilidade com `wrangler`

O CLI oficial novo da Cloudflare é o `cf`, usado em projetos novos ou com
`cloudflare.config.ts`. Projetos existentes com `wrangler.jsonc`,
`wrangler.json` ou `wrangler.toml` continuam usando `wrangler` até que a
equipe decida migrar explicitamente com `cf migrate`.

## Regra obrigatória sobre publicação

**Nunca execute `cf deploy`, `wrangler deploy` ou `cf workers deployments create`
sem pedido explícito da pessoa.** Durante desenvolvimento e validação, pare em
`cf build` e `cf deploy --dry-run` (ou `wrangler deploy --dry-run`).

## Autenticação e seleção de conta

- Interativo local: `cf auth login`
- Conferir conta e sessão ativa: `cf auth whoami`
- Automação e CI: variável de ambiente `CLOUDFLARE_API_TOKEN` com escopo mínimo
  para a conta e os recursos necessários.
- Flags globais úteis em `cf`:
  - `--profile <nome>`: escolhe perfil de autenticação.
  - `-m, --mode <modo>`: seleciona o modo para avaliar `cloudflare.config.ts`.
  - `--local`: força simulação local de recursos. Vem desligado (`false`):
    sem ele, todo comando de D1 age no banco publicado. Escreva `--local` em
    toda migration e consulta de desenvolvimento e de teste.
  - `--persist-to <dir>`: pasta de estado local (padrão `.cloudflare/state` ao
    lado de `cloudflare.config.ts`).

## Comandos principais do `cf`

| Tarefa | Comando `cf` | Observação |
| --- | --- | --- |
| Criar projeto novo | `cf init [directory]` | Gera `cloudflare.config.ts` (`defineConfig`, `bindings`); suporta `--package-manager`, `--no-install`, `--from-worker` e `--dry-run` |
| Migrar de Wrangler para `cf` | `cf migrate` | Converte `wrangler.jsonc`/`wrangler.toml` em `cloudflare.config.ts`; aceita `--wrangler-config`, `--dry-run` e `--force` |
| Gerar tipos de `Env` | `cf workers types` | Lê `cloudflare.config.ts` e grava `.cloudflare/types/index.d.ts` |
| Servidor local | `cf dev [implArgs..]` | Encaminha para o dev server do framework; use `--` para separar args extras |
| Build de produção | `cf build` | Gera a saída pronta para Workers sem publicar |
| Validar bundle sem publicar | `cf deploy --dry-run` | Faz build e checagens locais sem upload |
| Publicar (somente a pedido) | `cf deploy [directory]` | Aceita `--prebuilt`, `--tag`, `--message`, `--secrets-file` |
| Listar ou criar versões | `cf workers versions list` / `create` / `get` / `profile` | Upload de versão sem promover tráfego imediatamente |
| Gerenciar deployments e rollback | `cf workers deployments list` / `get` / `create` | Rollback (somente a pedido): `cf workers deployments create --worker <nome> --strategy percentage --versions '[{"version_id":"<uuid>","percentage":100}]'` |
| Gerenciar segredos | `cf workers secrets list` / `update <name>` / `delete <name>` / `bulk-edit` | Aceita `--worker`, `--text`, `--type secret_text\|secret_key` |
| Migrations do D1 | `cf d1 migrations create <message>` / `list <database-id>` / `apply <database-id>` | Exige o **ID do banco D1** (UUID); nome ou binding é recusado. Aceita `--local`, `--dir`, `--pattern` (ex.: `"<dir>/*/migration.sql"` no Drizzle) e `--table` |
| Logs ao vivo | `cf observability tail --worker <nome>` | Saída NDJSON; suporta `--all`, `--zone`, `--filters` (JSON) e `--dry-run` |

## Exemplo de ciclo local seguro com `cf`

```bash
# 1. Conferir autenticação (opcional para fluxo 100% local)
cf auth whoami

# 2. Gerar tipos a partir de cloudflare.config.ts
cf workers types

# 3. Aplicar migrations D1 localmente (use o UUID real do banco D1)
cf d1 migrations apply <database-id> --local

# 4. Rodar desenvolvimento local
cf dev

# 5. Validar build e configuração sem publicar
cf build
cf deploy --dry-run
```

## Rollback de versão (somente com autorização explícita)

```bash
cf workers versions list --worker <nome>
cf workers deployments create \
  --worker <nome> \
  --strategy percentage \
  --versions '[{"version_id":"<version-uuid>","percentage":100}]'
```

## Compatibilidade com projetos `wrangler`

Quando o repositório tiver `wrangler.jsonc`, `wrangler.json` ou `wrangler.toml`
e não tiver `cloudflare.config.ts`, preserve os comandos do `wrangler` local do
projeto (`npm exec --no -- wrangler ...`):

- `wrangler whoami`
- `wrangler types`
- `wrangler dev`
- `wrangler deploy --dry-run`
- `wrangler d1 migrations apply <nome-ou-binding> --local`
- `wrangler secret put <NOME>` / `wrangler secret list`
- `wrangler versions list` / `wrangler deployments list`
- `wrangler tail`

Para migrar um projeto Wrangler para `cf`, simule primeiro com
`cf migrate --dry-run` e só aplique com `cf migrate` quando aprovado.

## Fontes oficiais

- Cloudflare CLI (`cf`): https://developers.cloudflare.com/cf/
- Configuração `cloudflare.config.ts`: https://developers.cloudflare.com/cf/projects/cloudflare-config/
- Migrar do Wrangler para `cf`: https://developers.cloudflare.com/cf/wrangler/
- CI e automação com `cf`: https://developers.cloudflare.com/cf/ci/
- Wrangler (projetos existentes): https://developers.cloudflare.com/workers/wrangler/
- Workers Versions e Deployments: https://developers.cloudflare.com/workers/configuration/versions-and-deployments/
- Workers Secrets: https://developers.cloudflare.com/workers/configuration/secrets/
- D1 Migrations: https://developers.cloudflare.com/d1/reference/migrations/
- Observability Tail: https://developers.cloudflare.com/workers/observability/logs/real-time-logs/
