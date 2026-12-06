# 0030 `specsfy serve`: servidor local, API, eventos e portas

Status: draft

## Goal

O binário sobe um servidor HTTP local que entrega o painel web, a API do
projeto e os eventos em tempo real, e controla as portas dos outros
servidores do projeto: mockup, Storybook e aplicação.

## Behavior

- `specsfy serve` sobe o painel em `0.0.0.0`, na porta 4310 ou na próxima
  livre, e imprime os endereços: `localhost`, IP da rede e, quando o
  `tailscale` existe na máquina, o nome da tailnet. Não há autenticação: o
  servidor é para uso local e na tailnet, e o texto de ajuda diz isso.
- `specsfy serve --only panel` sobe só o painel. Sem a option, o `serve`
  sobe também o mockup (spec 0033) e o Storybook (spec 0034) quando o
  projeto tem esses alvos.
- `specsfy serve status` lista cada servidor com porta, PID, estado e
  endereço. `specsfy serve stop [<nome>]` encerra o que o Specsfy abriu.
- Cada servidor tem porta preferida em `.specsfy/servers.json`. Porta
  ocupada: o Specsfy escolhe a próxima livre, grava a porta em uso no
  estado e avisa. Ele nunca mata processo que não abriu.
- O painel recebe eventos em tempo real: mudança em `specs/`, em
  `.specsfy/`, no `MVP.md` e no `PROJECT.md`, troca de status de tarefa,
  entrada de tempo aberta ou fechada, sugestão nova do mockup e mudança de
  estado dos servidores.
- A API grava arquivos só dentro de `specs/`, `.specsfy/`, `docs/` e nos
  Markdown da raiz do projeto (`PROJECT.md`, `MVP.md`, `INTERFACE.md`,
  `VIEWSPEC.md`, `specs.md`). Caminho fora dessa lista, com `..` ou por link
  simbólico que sai do projeto é recusado.
- Gravação de Markdown envia o `etag` lido; arquivo que mudou no disco
  desde a leitura devolve conflito, sem sobrescrever.

## Design

### Arquivos

`.specsfy/servers.json` (versionado, preferências):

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

`.specsfy/run/servers.json` (não versionado; o `serve` acrescenta
`.specsfy/run/` ao `.gitignore` do projeto): porta em uso, PID, início e
estado de cada servidor.

### API (`/api/v1`)

| Método e rota | Função |
| --- | --- |
| `GET /project` | projeto, fase, stack, resumo de progresso, versão |
| `POST /project/phase` | muda a fase (spec 0026) |
| `GET /specs` | specs com estado, gates, totais por status e tempo |
| `GET /specs/:id` | spec com tarefas, status, flags, revisões, tempo e Markdown |
| `POST /specs/:id/tasks/:task/status` | troca o status |
| `POST /specs/:id/tasks/:task/flag` | grava ou limpa a flag |
| `POST /specs/:id/transition` | move a spec de estado |
| `GET /backlog`, `GET /inbox`, `GET /milestones` | listas da v1 |
| `GET /files?path=`, `PUT /files?path=` | lê e grava Markdown, com `etag` |
| `GET /tree` | árvore dos arquivos editáveis |
| `GET /timesheet?from=&to=&group=` | folha de ponto (spec 0028) |
| `GET /time/gaps`, `POST /time/fix`, `POST /time/add` | lacunas e correções |
| `GET /agents`, `PUT /agents` | agentes por papel (spec 0029) |
| `GET /feedback`, `POST /feedback`, `PATCH /feedback/:id` | sugestões (spec 0033) |
| `GET /storybook` , `POST /storybook/approve` | aprovação (spec 0034) |
| `GET /servers`, `POST /servers/:name/start`, `POST /servers/:name/stop` | servidores |
| `GET /events` | Server-Sent Events |

- Respostas no envelope do `--json` do CLI: `{ ok, data }` ou
  `{ ok: false, error: { code, message } }`.
- Evento SSE: `{ type, at, payload }`, com `type` em `files.changed`,
  `spec.changed`, `task.status`, `time.changed`, `feedback.created`,
  `feedback.changed`, `servers.changed`, `project.changed`.
- O contrato tipado fica em `src/server/contract.ts` e é a fonte dos tipos
  do painel.

### Código

- `src/server/`: `index.ts` (Bun.serve), `routes/*.ts`, `events.ts`
  (watcher com debounce, reaproveita `specsFingerprint`), `ports.ts`,
  `processes.ts` (filhos, PID, encerramento), `files.ts` (regra de caminho),
  `static.ts` (painel embutido).
- As rotas chamam as mesmas funções de `src/domain` usadas pelo CLI e pelo
  MCP; nenhuma regra de negócio vive na rota.
- O painel compilado (`web/dist`) é embutido por `scripts/embed-web.ts` em
  `src/server/web.gen.ts`, do mesmo jeito que `skills.gen.ts`. Em
  desenvolvimento, `SPECSFY_WEB_DEV=<url>` faz proxy para o Vite do painel.

## Surface

- Commands `serve`, `serve status`, `serve stop`, com `--host`, `--port`,
  `--only`, `--no-open`, `--project`.
- Tools MCP `servers_status`, `servers_start`, `servers_stop`.
- Settings `serve.host`, `serve.openBrowser` (padrão `false`).
- Exit code novo para porta ou servidor indisponível.

## Tasks

- [x] Servidor, contrato e rotas de leitura.
- [x] Rotas de escrita com a regra de caminho e o `etag`.
- [x] Eventos SSE a partir do watcher.
- [x] Portas, processos filhos, estado e `stop`.
- [x] Embutir o painel no binário e servir o estático.

## Tests

- [x] Cada rota contra um projeto temporário, com `Bun.serve` em porta 0.
- [x] Caminho fora da lista, `..` e link simbólico recusados.
- [x] Conflito de `etag` não sobrescreve.
- [x] Porta ocupada escolhe a próxima e registra.
- [x] Evento chega depois de editar um `spec.md`.

## Notes

- 2026-12-06: o Luiz pediu servidor local na tailnet, sem autenticação,
  com o Specsfy no controle das portas.
