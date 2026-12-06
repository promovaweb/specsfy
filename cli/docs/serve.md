# Servidor local, API e portas (`specsfy serve`)

O `specsfy serve` sobe um servidor HTTP local para o projeto: o painel web,
a API `/api/v1` e o canal de eventos em tempo real. Ele também controla as
portas dos outros servidores do projeto (mockup, Storybook e aplicação),
sem nunca encerrar um processo que não abriu. A regra vem da spec 0030.

O servidor escuta em `0.0.0.0` e **não tem autenticação**. Use-o na sua
máquina, na rede local ou na tailnet. Ao subir, ele imprime o endereço em
`localhost`, o IP da rede e, quando o `tailscale` existe na máquina, o nome
da tailnet.

## Commands

| Command | Função |
| --- | --- |
| `specsfy serve` | Sobe o painel, a API e os eventos em primeiro plano; sobe também o mockup (quando existe `mockup/routes.json`) e o Storybook (quando existe `.storybook/`), ou os que têm `command` no `servers.json`. Ctrl+C encerra o painel e o que ele abriu. |
| `specsfy serve status` | Lista cada servidor com porta, PID, estado e endereço (mesma definição de `servers list`). |
| `specsfy serve stop [<name>]` | Encerra um servidor aberto pelo Specsfy, ou todos sem nome (mesma definição de `servers stop`). |
| `specsfy servers list` | Lista os servidores `panel`, `mockup`, `storybook` e `app`. |
| `specsfy servers start <name>` | Sobe um servidor em segundo plano na porta preferida ou na próxima livre. |
| `specsfy servers stop [<name>]` | Encerra o que o Specsfy abriu; processo alheio na porta fica intocado. |
| `specsfy servers restart <name>` | Encerra e sobe de novo um servidor gerenciado. |
| `specsfy servers logs <name>` | Mostra as últimas linhas de `.specsfy/run/logs/<name>.log`. |

### Options de `serve`

| Option | Função |
| --- | --- |
| `--host <host>` | Endereço de escuta. Padrão: setting `serve.host`, depois `host` do `servers.json`, depois `0.0.0.0`. |
| `--port <port>` | Porta tentada primeiro, no lugar de `servers.panel.port`. |
| `--only <what>` | `panel` sobe só o painel; `all` (padrão) sobe também mockup e Storybook. |
| `--open` | Abre o painel no navegador. Padrão: setting `serve.openBrowser`. |
| `--no-open` | Não abre o navegador, mesmo com `serve.openBrowser` ligado. |
| `--project <dir>` | Raiz do projeto. |

### Options dos commands `servers`

| Command | Option | Função |
| --- | --- | --- |
| `servers start` | `--port <port>` | Porta tentada primeiro, no lugar da preferida. |
| `servers logs` | `--lines <n>` | Quantidade de linhas (padrão 50). |

Exemplos:

```bash
specsfy serve
specsfy serve --only panel --port 4400
specsfy serve status --json
specsfy servers start storybook
specsfy servers logs storybook --lines 100
specsfy serve stop
```

## Tools MCP

| Tool | Função | Efeito |
| --- | --- | --- |
| `servers_status` | Servidores com porta, PID, estado e endereços. | leitura |
| `servers_start` | Sobe um servidor pelo nome (`panel` sobe o painel em segundo plano). | execução |
| `servers_stop` | Encerra um servidor aberto pelo Specsfy, ou todos. | execução |

O `serve` em primeiro plano não é tool: um agente sobe o painel com
`servers_start` e o nome `panel`.

## Settings

| Key | Tipo | Padrão | Função |
| --- | --- | --- | --- |
| `serve.host` | string | `""` | Endereço de escuta; vazio usa o `host` do `servers.json`, depois `0.0.0.0`. A key do projeto (`config set --project`) vence a do usuário. |
| `serve.allowedHosts` | string | `""` | Nomes de host extras aceitos pelo Vite do mockup e do Storybook, separados por vírgula (`.ts.net`). O nome da máquina entra sempre; com host `0.0.0.0` ou `::`, qualquer nome é aceito. |
| `serve.openBrowser` | boolean | `false` | O `serve` abre o painel no navegador depois de subir. |

## Exit codes

| Código | Nome | Quando |
| --- | --- | --- |
| 11 | `SERVER_UNAVAILABLE` | Nenhuma porta livre na faixa tentada (preferida mais 49), servidor sem `command` ou processo que morre antes de abrir a porta. |

## Arquivos

`.specsfy/servers.json` guarda as preferências e entra no Git:

```json
{
  "schema": "specsfy.servers/1",
  "host": "0.0.0.0",
  "servers": {
    "panel": { "port": 4310 },
    "mockup": { "port": 4311 },
    "storybook": { "port": 4312, "command": null },
    "app": { "port": 8000, "url": null, "command": null }
  }
}
```

- `command` é um comando de shell. `{port}` e `{host}` são trocados pelos
  valores em uso, e o processo recebe `PORT`, `HOST`, `SPECSFY_SERVER` e
  `SPECSFY_BIN` (o caminho do binário compilado, para a barra do mockup
  gravar sugestões pelo mesmo executável).
- Sem `command`, cada servidor usa o comando padrão quando está ativo:
  o mockup roda `npx vite --config .specsfy/run/mockup/vite.config.ts --host {host} --port {port} --strictPort`
  quando existe `mockup/routes.json`, e o kit de `.specsfy/run/mockup/` é
  regravado antes de cada partida, para acompanhar a versão do binário; o
  Storybook roda `npx storybook dev -p {port} --host {host} --no-open --ci` quando existe
  `.storybook/`; os dois recebem `SPECSFY_ALLOWED_HOSTS` (nome da máquina
  mais `serve.allowedHosts`) e, com host `0.0.0.0`, aceitam qualquer nome,
  então o endereço da tailnet não recebe 403 (o `.storybook/main.ts` gerado
  antes desta versão não tem esse trecho: rode `storybook init` de novo ou
  copie o `allowedHosts` do kit); o `app` usa `php artisan serve --host={host} --port={port}`
  quando o projeto tem `artisan`. Sem comando e sem os arquivos, mockup e
  Storybook não sobem.
- `app.url` aponta uma aplicação servida fora do Specsfy; ela aparece com o
  estado `external`.

`.specsfy/run/servers.json` (`specsfy.servers-run/1`) guarda o estado em uso:
porta, PID, início, estado, comando, `managed` e caminho do log de cada
servidor. Ele não entra no Git: o primeiro registro acrescenta
`.specsfy/run/` ao `.gitignore` do projeto. Os logs ficam em
`.specsfy/run/logs/<name>.log`.

## Portas

Cada servidor tem uma porta preferida: painel 4310, mockup 4311, Storybook
4312 e aplicação 8000. Porta ocupada leva à próxima livre; o estado grava a
porta em uso e a saída avisa. O Specsfy só encerra um PID que ele mesmo
registrou como `managed` e que ainda está vivo. Uma porta usada por outro
processo aparece com o estado `external` e nunca é liberada à força.

Estados: `running` e `starting` (aberto pelo Specsfy), `stopped`, `error`
(o processo aberto morreu) e `external`.

## API `/api/v1`

Toda resposta usa o envelope do `--json` do CLI: `{ "ok": true, "data": … }`
ou `{ "ok": false, "error": { "code", "message", "details" } }`. Os códigos de
erro são `not_found` (404), `invalid_input` (400), `conflict` (409),
`forbidden_path` (403), `precondition_failed` (412, condição de fase não
atendida), `server_unavailable` (503) e `internal` (500). Os tipos ficam em
`src/server/contract.ts`, cópia fiel de `web/src/api/contract.ts`.

| Método e rota | Função |
| --- | --- |
| `GET /project` | Projeto (`name` do `project.json` ou o nome da pasta), fluxo, fase, requisitos da próxima fase, progresso, tarefas ativas, tempo do dia e da semana, contadores de comentários e sugestões. |
| `POST /project/phase` | Muda a fase (`phase`, `force`, `reason`), com a regra de `project phase`. |
| `GET /specs` | Specs com estado, gates, totais por status, tempo e comentários abertos. |
| `GET /specs/:id` | Spec com Markdown, `etag`, tarefas, tarefas de revisão, etapas, revisões e próximos estados. |
| `POST /specs/:id/tasks/:task/status` | Troca o status (`status`, `flag`, `agent`, `noTime`), com o tempo automático. |
| `POST /specs/:id/tasks/:task/flag` | Grava (`text`) ou limpa (`text: null`) a flag. |
| `POST /specs/:id/transition` | Move a spec de estado (`to`). |
| `GET /backlog`, `GET /inbox`, `GET /milestones` | Listas da v1, só leitura (`/milestones` não reescreve os arquivos). |
| `POST /inbox` | Captura rápida (`title`, `text`), pelo mesmo script de `inbox capture`. |
| `GET /files?path=` | Lê um Markdown ou JSON editável, com `etag`. |
| `PUT /files?path=` | Grava com o `etag` lido; arquivo novo usa `etag` vazio. |
| `GET /tree` | Árvore dos arquivos editáveis. |
| `GET /timesheet?from=&to=&group=` | Folha de ponto (spec 0028). As chaves cruas (`0001/stage:specify`, `scope:mockup`) são traduzidas no painel: `0001 <título curto> · Etapa: especificar` e `Projeto: mockup` (etapas especificar, validar, tarefas, implementar, revisão, entrega; projeto MVP, setup, mockup, geral). |
| `GET /time/gaps`, `POST /time/fix`, `POST /time/add` | Lacunas, correção e entrada retroativa. |
| `GET /agents`, `PUT /agents` | Agentes por papel e exceções (spec 0029). |
| `GET /comments?spec=&file=&status=` | Comentários; `status=detached` filtra os soltos (spec 0039). |
| `POST /comments`, `POST /comments/:id/replies`, `PATCH /comments/:id` | Cria, responde e muda estado, texto ou resolução. |
| `GET /servers`, `POST /servers/:name/start`, `POST /servers/:name/stop` | Servidores; o painel não se encerra pela própria API. |
| `GET /changelog` | `.specsfy/changelog.json` (spec 0040); vazio quando o arquivo não existe. |
| `GET /releases` | Versões, a última lançada, a versão sugerida e se o `CHANGELOG.md` está em sincronia. |
| `GET /releases/:version` | Uma versão, ou `unreleased`, com itens por tipo, specs e tempo. |
| `POST /releases/cut` | Fecha a versão (`version`, `summary`, `date`, `tag`), com a regra de `release cut`; nunca faz push. |
| `GET /timeline?zone=&milestone=&release=&spec=&type=` | Linha do tempo com o bloco "você está aqui", os eventos de Feito, Agora e Pela frente e as faixas por milestone e versão (spec 0041). |
| `GET /trace` | Cadeia MVP → backlog → spec → tarefas → versão e os elos soltos. |
| `GET /feedback?status=&route=&spec=` | Sugestões do mockup (spec 0033). |
| `POST /feedback`, `PATCH /feedback/:id` | Cria a sugestão (com a tarefa `R`) e muda estado, tarefa ou resolução. |
| `GET /mockup/routes` | Rotas de `mockup/routes.json`; vazio quando o mockup não existe. |
| `GET /storybook` | Componentes, stories, estado da aprovação e totais (spec 0034). |
| `POST /storybook/approve` | Aprova um componente (`file`, `by`); com `revoke: true`, remove a aprovação. |
| `GET /backend/contract?spec=` | Contrato de servidor das rotas (spec 0035): props deduzidas e ações de escrita, o mesmo `data` do `backend contract`. |
| `GET /compare` | Último resultado do `compare` de cada rota (`.specsfy/compare.json`), com as contagens. |
| `POST /compare` | Roda a comparação (`route`, `spec`, `url` opcionais) e devolve rotas e contagens; sem endereço da aplicação responde `503` com `server_unavailable`. |
| `GET /migration` | Plano do `migrate v2 --check` (spec 0043): `needed`, `v1` (só projeto sem `project.json` e com spec sem `spec.json`; o painel só fala em "versão 1" com ele), `command`, `totals`, arquivos, specs, skills ausentes e avisos. O painel mostra o aviso na Visão geral e nunca aplica a migração. |
| `GET /events` | Server-Sent Events. |

As rotas de `/findings` e `/hermes` (spec 0042) estão em
[hermes.md](hermes.md#api-e-eventos).

Textos para pessoas não saem da API: os requisitos de fase vão com o código
estável em `id` (e a contagem em `count`), as lacunas de tempo com
`suggestion.source` e `suggestion.capped`, e os grupos da folha de ponto só
com `key`. O painel traduz esses códigos para o português; `label` dos
requisitos é a mensagem do binário em inglês, usada só para um código que o
painel ainda não conhece.

### Regra de caminho e `etag`

A API grava só dentro de `specs/`, `.specsfy/` e `docs/` e nos Markdown da
raiz `PROJECT.md`, `MVP.md`, `INTERFACE.md`, `VIEWSPEC.md` e `specs.md`.
Caminho absoluto, com `..`, fora da lista, em `.specsfy/run/` ou que sai do
projeto por link simbólico recebe `forbidden_path`. O `etag` é o SHA-256 do
conteúdo; gravação com `etag` diferente do disco devolve `conflict` com o
conteúdo atual em `details` e não sobrescreve nada.

### Eventos

`GET /events` é um fluxo `text/event-stream`. Cada mensagem tem
`event: <type>` e `data: { "type", "at", "payload" }`, com comentário de
`ping` a cada 15 segundos. O vigia acompanha `specs/`, `.specsfy/`, `docs/` e
os Markdown da raiz, espera 150 ms de calmaria e compara uma fotografia do
projeto com a anterior. Por isso a mudança feita pela API, pelo CLI, pelo
MCP ou num editor gera o mesmo evento.

| Evento | Quando |
| --- | --- |
| `files.changed` | Qualquer arquivo acompanhado mudou (`paths`). |
| `spec.changed` | Markdown, `spec.json` ou estado de uma spec mudou. |
| `task.status` | Status ou flag de uma tarefa mudou. |
| `time.changed` | Entrada de tempo aberta ou fechada. |
| `project.changed` | Fase do projeto mudou. |
| `comment.created`, `comment.changed` | Comentário novo, troca de estado ou resposta. |
| `feedback.created`, `feedback.changed` | Sugestão nova do mockup ou troca de estado (`feedback.json`). |
| `servers.changed` | Estado ou porta de um servidor mudou em `.specsfy/run/servers.json`. |
| `release.changed` | O bloco aberto ou uma versão de `.specsfy/changelog.json` mudou (item novo, corte, alvo). |

Sem `fs.watch` disponível, o vigia compara a fotografia a cada segundo e
emite os eventos tipados, sem `files.changed`.

## Painel estático

O painel compilado vem, nesta ordem, de `SPECSFY_WEB_DEV=<url>` (proxy para o
Vite do painel), de `web/dist/` do checkout ou da pasta em
`SPECSFY_WEB_DIST`, e do módulo embutido `src/server/web.gen.ts`. Sem nenhum
deles, a raiz responde uma página simples dizendo que o painel não foi
compilado, e a API segue disponível.

O `web.gen.ts` é gerado por `bun run embed:web` (`scripts/embed-web.ts`),
que roda `bun install` e `bun run build` em `web/` e grava cada arquivo de
`web/dist` em base64. O módulo é versionado no Git, como o
`src/engine/skills.gen.ts`: o CLI compila e testa sem precisar compilar o
painel, e o `bun build --compile` o embute porque o `static.ts` o importa de
forma estática. O módulo guarda em `WEB_SOURCE_DIGEST` o digest das fontes
do painel (`index.html`, `public/`, `src/` sem os testes, `package.json`,
`bun.lock` e as configurações do Vite e do TypeScript); o
`bun run embed:web:check`, parte do `validate`, recalcula esse digest sem
compilar e falha quando o painel mudou e o módulo não foi regerado. Ele
exporta:

```ts
export const WEB_SOURCE_DIGEST = "…";
export const WEB_FILES: Readonly<Record<string, { type: string; base64: string }>> = {
  "index.html": { type: "text/html; charset=utf-8", base64: "..." },
};
```

As chaves são caminhos relativos a `web/dist/`. Caminho sem extensão cai no
`index.html` (rotas do cliente).

## Variáveis de ambiente

| Variável | Função |
| --- | --- |
| `SPECSFY_WEB_DEV` | URL do Vite do painel; o `serve` faz proxy de tudo fora de `/api/`. |
| `SPECSFY_WEB_DIST` | Pasta do painel compilado, no lugar de `web/dist/`. |
| `SPECSFY_TAILSCALE` | `0` desliga a consulta ao `tailscale status`. |
