# Configuração e credenciais

Tudo que o binário persiste fica em `~/.{{bin}}/`:

| Arquivo | Conteúdo | Permissão |
| --- | --- | --- |
| `settings.json` | preferências em texto claro | 0600 |
| `credentials.json` | envelope AES-256-GCM com os segredos | 0600 |
| `master.key` | master key em hexadecimal, criada na primeira gravação | 0600 |

A pasta é criada com 0700. A variável `{{BIN}}_HOME` troca a raiz, útil em
testes e CI.

## settings.json

Keys em notação de ponto. O schema do Specsfy:

| Key | Tipo | Padrão | Função |
| --- | --- | --- | --- |
| `output.format` | `text` ou `json` | `text` | formato padrão da saída do CLI |
| `output.colors` | boolean | `true` | cores ANSI na saída de texto |
| `tui.initialTab` | `overview`, `specs`, `backlog`, `milestones`, `context`, `gates`, `tests`, `skills`, `about`, `time`, `agents`, `servers` ou `home` | `overview` | aba aberta ao iniciar a TUI |
| `tui.theme` | `terminal`, `night` ou `day` | `terminal` | paleta da TUI; `terminal` herda as cores do tema do terminal |
| `tui.watchInterval` | number | `0.75` | segundos entre as checagens de arquivos alterados na TUI e no `progress --watch` |
| `catalog.repository` | string | `https://github.com/promovaweb/specsfy` | repositório Git de onde as skills são instaladas |
| `skills.agents` | string | `claude-code,codex,antigravity-cli,opencode` | agentes passados ao `npx skills add`, separados por vírgula; `universal` entra sempre |
| `update.check` | boolean | `true` | checa uma vez por dia se existe versão nova |
| `gate.timeoutSeconds` | number | `300` | tempo máximo de cada checagem do `verify` |
| `time.timezone` | string | vazio | fuso IANA da folha de ponto; vazio usa o fuso da máquina |
| `time.maxEntryHours` | number | `8` | limite, em horas depois do início, do fim sugerido pelo `time gaps` |
| `time.autoTrack` | boolean | `true` | `tasks status` abre a entrada de tempo em `in_progress` e fecha em `done` ou `error` |
| `comments.author` | string | vazio | nome de quem comenta como pessoa; vazio usa o usuário do sistema; agentes assinam com o próprio nome |
| `release.versionFile` | string | vazio | arquivo de versão gravado pelo `release cut`, relativo ao projeto; vazio detecta `composer.json`, `package.json`, `Cargo.toml` ou `VERSION`, e o `versionFile` do `.specsfy/changelog.json` vence ([releases.md](releases.md)) |
| `release.tagPrefix` | string | `v` | prefixo da tag local criada por `release cut --tag` |
| `serve.host` | string | vazio | endereço de escuta do `serve`; vazio usa o `host` do `.specsfy/servers.json`, depois `0.0.0.0` ([serve.md](serve.md)) |
| `serve.allowedHosts` | string | vazio | nomes de host extras aceitos pelos servidores de desenvolvimento do mockup e do Storybook (`allowedHosts` do Vite), separados por vírgula, como `.ts.net`; o nome da máquina entra sempre e `0.0.0.0` aceita qualquer nome ([serve.md](serve.md)) |
| `mcp.command` | string | vazio | command gravado na entrada do MCP nos quatro agentes; vazio mantém o de cada arquivo, senão usa o nome com que o binário foi chamado ([mcp.md](mcp.md)) |
| `serve.openBrowser` | boolean | `false` | o `serve` abre o painel no navegador depois de subir |
| `telemetry.enabled` | boolean | `false` | reservado; nada é enviado |

Commands:

```bash
{{bin}} config list
{{bin}} config get tui.theme
{{bin}} config set output.format json
{{bin}} config unset telemetry.enabled
{{bin}} config path
{{bin}} config schema
```

### Settings do projeto

`config list`, `get`, `set` e `unset` aceitam `--project <dir>`: a key vai
para `<dir>/.specsfy/settings.json`, com as mesmas keys e a mesma notação
de ponto. Nos commands que rodam nesse projeto, a key do projeto vence a do
usuário. É assim que o fuso da folha de ponto fica no projeto, igual para
toda a equipe. O `install` e o `update` também leem do projeto
`catalog.repository` e `skills.agents`, o que fixa a fonte do framework
de um projeto sem mudar a dos outros:

```bash
{{bin}} config set time.timezone America/Sao_Paulo --project .
{{bin}} config get time.timezone --project .
```

As keys lidas por projeto são `time.timezone`, `time.maxEntryHours`,
`time.autoTrack`, `mcp.command`, `serve.host` e `serve.allowedHosts`. O
arquivo é versionado com o projeto; segredo nunca vai nele.

Keys fora do schema são aceitas como texto. Para que uma key nova ganhe tipo,
padrão e documentação, acrescente-a a `SETTINGS_SCHEMA` em
`src/config/settings.ts`.

## credentials.json

O arquivo guarda um envelope:

```json
{ "version": 1, "algorithm": "aes-256-gcm", "iv": "<base64>", "tag": "<base64>", "data": "<base64>" }
```

`data` é o JSON `{ "name": "value" }` cifrado. Names seguem
`[a-z0-9][a-z0-9_.-]{0,63}`. O Specsfy usa `github.token` para a API do
GitHub (catálogo de especialistas e checagem de versões). Sem ela, o token
vem de `GH_TOKEN`, `GITHUB_TOKEN` ou `gh auth token`, nesta ordem.

A master key tem 32 bytes e vem, nesta ordem:

1. da variável `{{BIN}}_MASTER_KEY` (64 caracteres hexadecimais);
2. do arquivo `master.key`, gerado automaticamente.

Gere uma chave para a variável com `openssl rand -hex 32`. Quando a variável
está definida, `master.key` é ignorado.

Commands:

```bash
{{bin}} credentials set github.token              # digita sem eco
printf '%s' "$TOKEN" | {{bin}} credentials set github.token --stdin
{{bin}} credentials get github.token            # mascarado
{{bin}} credentials get github.token --reveal   # em claro
{{bin}} credentials list
{{bin}} credentials remove github.token
{{bin}} credentials status
{{bin}} credentials clear --yes
```

## O que a cifra protege

A cifra protege o arquivo contra leitura casual, cópia em backup e varredura
do disco por outras ferramentas. Quem tem acesso à mesma conta do sistema
consegue ler `master.key` e decifrar o conteúdo. Para um nível acima, injete a
chave por `{{BIN}}_MASTER_KEY` a partir de um gerenciador de segredos e não
grave `master.key` em disco.

## Usar uma credencial no código

```ts
import { getCredential } from "../config/credentials.ts";

const token = getCredential("github.token"); // lança AppError(4) quando não existe
```

Nunca escreva o valor em log, em erro, em `data` do `--json` nem em
resposta de tool MCP.

## Variáveis de ambiente

| Variável | Efeito |
| --- | --- |
| `{{BIN}}_HOME` | troca `~/.{{bin}}/` por outra pasta |
| `{{BIN}}_MASTER_KEY` | master key em hex; dispensa `master.key` |
| `NO_COLOR` | desliga cores na saída de texto |
| `SPECSFY_AGENT` | nome do agente em execução (`claude-code`, `codex`, `antigravity-cli`, `opencode`), usado nas entradas de tempo, no histórico de fase, nos comentários e no `agents resolve` |
| `SPECSFY_MODEL` | modelo do agente em execução, gravado nas entradas de tempo |
| `SPECSFY_WEB_DEV` | URL do Vite do painel em desenvolvimento; o `serve` faz proxy de tudo fora de `/api/` ([serve.md](serve.md)) |
| `SPECSFY_WEB_DIST` | pasta de um painel compilado, no lugar do painel embutido |
| `SPECSFY_TAILSCALE` | `0` desliga a consulta ao `tailscale status` no `serve` |
| `SPECSFY_BIN` | caminho do binário usado pela barra do mockup para gravar sugestões; o supervisor passa o executável atual ([mockup.md](mockup.md)); também é o command gravado nos perfis Hermes ([hermes.md](hermes.md)) |
| `SPECSFY_HERMES_BIN` | executável do Hermes; padrão `hermes` no PATH ([hermes.md](hermes.md)) |
| `SPECSFY_HC_BIN` | executável do `hc` (herdr-core, Herdr Desktop); padrão `hc` no PATH |
| `SPECSFY_HERDR_BIN` | executável do `herdr` (Herdr TUI); padrão `herdr` no PATH |
| `SPECSFY_AGY_MCP_CONFIG` | arquivo global de MCP do `agy` lido (nunca gravado) pelo aviso do `install`, do `update` e do `doctor --project`; padrão `~/.gemini/config/mcp_config.json` ([mcp.md](mcp.md)) |

O `bun run test` do repositório roda com as três últimas apontando para um
caminho inexistente, e o preload `tests/preload.ts` põe no PATH sentinelas
`hc`, `herdr` e `hermes` que registram a chamada e reprovam a suíte: nenhum
teste chama os executáveis reais da máquina.

## Rotação da master key

| Command ou option | Efeito |
| --- | --- |
| `credentials rotate-key` | Gera chave aleatória, recifra o cofre e grava `master.key` com 0600. |
| `credentials rotate-key --from-env` | Lê a chave atual de `master.key` e usa `{{BIN}}_MASTER_KEY` como chave nova. |

`{{bin}} credentials rotate-key` abre o cofre com a chave atual e preserva
seus valores ao recifrar. A opção `--from-env` exige a chave atual em disco
e uma chave nova de 64 caracteres hexadecimais na variável. A chave nova
também é gravada em `master.key` com 0600. Sem cofre ou chave atual, o command
retorna exit code 4 (`CREDENTIALS`). Em JSON, retorna `{ rotated, source }`,
sem o conteúdo das chaves.

Sem `--from-env`, se a chave anterior veio da variável, remova essa variável
do shell após a rotação: `unset {{BIN}}_MASTER_KEY`. Ela tem prioridade sobre
o arquivo nas próximas execuções. Não execute gravações no cofre durante a
rotação. Os dois arquivos são preparados antes da substituição; falhas de
gravação comuns restauram a chave anterior por substituição atômica. Se essa
restauração também falhar, os arquivos de recuperação ficam na pasta
`.rotate-*` indicada pelo erro; a cópia `previous.key` mantém permissão 0600. Como são dois arquivos, uma
interrupção do processo entre as substituições exige recuperação de backup.
