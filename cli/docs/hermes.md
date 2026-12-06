# Agentes Hermes, achados e abas do Herdr

Esta página cobre a spec 0042: a equipe opcional de agentes
[Hermes](https://hermes-agent.nousresearch.com) do projeto, os achados que
eles registram e o padrão de abas do projeto no Herdr. Tudo é opcional:
projeto sem `.specsfy/hermes.json`, `.specsfy/findings.json` e
`.specsfy/herdr.json` se comporta como antes.

## Os agentes

O monorepo traz a pasta [`hermes/`](../../hermes/README.md) com sete
agentes. Cada um vira um perfil do Hermes chamado `<projeto>-<agente>`, com a
pasta do projeto como diretório de trabalho, memória própria, uma checklist
no cron do perfil e o MCP `specsfy mcp`.

| Agente | Para quê | Checklist | Altera arquivos |
| --- | --- | --- | --- |
| `coder` | pega a próxima tarefa, aciona o agente de código pelo Herdr, revisa e registra status e tempo | diária: tarefas paradas, tempo sem fim, testes | sim, pelo método |
| `specs` | spec a partir de conversa, comentários, sugestões do mockup, backlog, milestones e changelog | diária: comentários abertos, elos soltos do `trace map`, specs sem gate, spec e código divergentes | sim, pelo método |
| `produto` | MVP, público, prioridade e próxima versão | semanal: MVP sem spec, milestone atrasada, linha do tempo | não |
| `dados` | banco e modelagem | semanal: migration sem rollback, coluna de busca sem índice, `DATABASE.md` divergente | não |
| `interface` | front-end e design | semanal: componente sem story aprovada, rota sem variante vazia ou de erro, sugestão sem resposta | não |
| `arquitetura` | servidor, rotas, filas, desempenho e dependências | semanal: dependência desatualizada, rota sem teste, regra do `RULES.md` descumprida | não |
| `seguranca` | rotinas de segurança | diária: dependência vulnerável, segredo versionado, rota sem autorização, cabeçalhos e configuração de produção | não |

Toda checklist roda sempre e sempre relata, inclusive quando não acha nada.
O que um agente encontra vira achado, nunca mudança direta. Para ler ou
escrever código, os agentes abrem o Claude Code, o Codex, o Antigravity CLI
ou o OpenCode numa aba do Herdr, conforme o `agents.json` do projeto, pelo
comando completo com as flags de permissão da skill `herdrfy`.

### Modelos e marcadores

Os arquivos de `hermes/` usam os marcadores `{{PROJECT_NAME}}`,
`{{PROJECT_DIR}}`, `{{SPECSFY_BIN}}` e `{{SPECSFY_VERSION}}`. A árvore entra
no binário por `bun run embed:hermes`, que grava `src/engine/hermes.gen.ts`
(versionado, como o `skills.gen.ts`); `bun run embed:hermes:check` acusa
módulo desatualizado. As skills de `hermes/_shared/skills/` (`specsfy-achados`
e `specsfy-herdr`) entram em todos os perfis.

O nome do projeto vem da linha `Nome` ou do primeiro título do `PROJECT.md`,
ou da pasta, em minúsculas, só com letras, números e hífen.
`{{SPECSFY_BIN}}` é `SPECSFY_BIN` quando definida, senão o executável do
binário compilado (ou `specsfy` quando roda pelo Bun).

### Instalação

`specsfy hermes install` monta o plano (perfis, cron de cada um e pasta de
trabalho), mostra no stderr, pede confirmação e, para cada agente:

1. troca os marcadores e grava a distribuição numa pasta temporária;
2. roda `hermes profile install <pasta> --name <projeto>-<agente> --yes`
   (com `--force` quando o perfil já existe);
3. apaga a pasta temporária e grava o agente em `.specsfy/hermes.json`.

Sem o Hermes na máquina, mostra o comando oficial
(`curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash`) e sai
com zero sem alterar nada. Os jobs de cron chegam pausados, como em toda
distribuição do Hermes: `hermes -p <perfil> cron resume <id>` liga cada um.

`hermes update` reinstala com `--force`, que preserva memória, sessões,
`.env` e o estado de pausa do cron. `hermes remove` chama
`hermes profile delete <perfil> --yes`. Os perfis não trazem credencial nem
modelo; seguem o padrão do Hermes da máquina.

`.specsfy/hermes.json` (versionado):

```json
{
  "schema": "specsfy.hermes/1",
  "project": "agenda-clara",
  "agents": {
    "seguranca": { "profile": "agenda-clara-seguranca", "version": "0.42.2", "installedAt": "2026-12-06T12:00:00Z", "checklists": ["daily"] }
  }
}
```

## Achados

`.specsfy/findings.json` (versionado) guarda as execuções (`runs`) e os
achados (`items`). Uma execução sem achado grava a linha com `findings: 0`.

```json
{
  "schema": "specsfy.findings/1",
  "runs": [
    { "id": "r-20261206-1200-seguranca", "agent": "seguranca", "checklist": "daily", "at": "2026-12-06T12:00:00Z", "checked": 4, "findings": 1, "summary": null }
  ],
  "items": [
    { "id": "a-20261206-01", "run": "r-20261206-1200-seguranca", "agent": "seguranca", "area": "security", "severity": "high", "title": "Rota /admin/exports sem policy", "detail": "…", "evidence": ["routes/web.php:88"], "status": "open", "spec": null, "resolution": null, "createdAt": "2026-12-06T12:01:00Z", "outcome": null }
  ]
}
```

| Campo | Significado |
| --- | --- |
| `status` | `open`, `approved` (virou captura ou comentário), `dismissed` (com o motivo em `resolution`) ou `resolved`. |
| `severity` | `low`, `medium`, `high` ou `critical`. |
| `spec` | Spec ligada; na aprovação o achado vira comentário nela. Sem spec, vira captura em `specs/inbox/`. |
| `outcome` | `{ kind: "inbox", ref: "specs/inbox/..." }` ou `{ kind: "comment", ref: "<id do comentário>", spec }`. Aprovar de novo mantém o primeiro. |

O comentário nasce assinado por `hermes:<agente>` e cria a tarefa de revisão
`R<n>` da spec, como qualquer comentário. A captura guarda o texto do achado
e cita `.specsfy/findings.json#<id>` nas fontes.

## Abas do Herdr

`.specsfy/herdr.json` (versionado) guarda o padrão de abas; sem o arquivo,
vale o padrão `orquestrador`, `codigo`, `interface`, `specs`, `servidores` e
`hermes`. `.specsfy/run/herdr.json` (estado local) guarda quem está em cada
aba, com que agente, se a aba está ocupada e as abas extras do espaço.

A superfície vem do ambiente: `HC_TERMINAL_ID` é o herdr-core (Herdr
Desktop, comando `hc`) e `HERDR_ENV=1` é o Herdr TUI (`herdr`). Fora do Herdr,
`sync` explica isso, sai com zero e não grava nada. `layout --apply` fora do
Herdr, ou quando `hc`/`herdr` não responde, grava `.specsfy/herdr.json` mesmo
assim (para a próxima execução no Herdr usar), avisa em stderr e sai com 11
(`SERVER_UNAVAILABLE`), com `unavailable: true` no JSON. `herdr show` antes do
primeiro `sync` diz que não há estado gravado e não mostra hora de
sincronização (`state.syncedAt` é `null`).

`herdr layout --apply` abre só as abas que faltam no espaço atual: no
Desktop, `hc run --bg --name <espaço>-<aba> --cwd <projeto>` com
`herdr.space` do terminal atual e um `herdr.tab` novo; no TUI,
`herdr tab create --cwd <projeto> --label <aba> --no-focus`. Nada é fechado,
movido nem renomeado. `herdr sync` lê `hc ls --json` (abas pelo rótulo
`where`, `espaço / aba`) ou `herdr tab list` e grava o estado.

## Commands

| Command | O que faz |
| --- | --- |
| `hermes list` | Lista os agentes da pasta `hermes/` com descrição, checklist e skills. |
| `hermes status` | Perfis do projeto com versão instalada, se está atrás do framework, última execução de cada checklist e achados abertos. |
| `hermes install [--agents <lista>] [--yes]` | Mostra o plano, confirma e instala os perfis. Sem o Hermes, informa o comando oficial e sai com zero. |
| `hermes update [--agents <lista>] [--yes]` | Reinstala os perfis instalados na versão do framework, preservando memória e dados. |
| `hermes remove [--agents <lista>] [--yes]` | Remove os perfis com confirmação; `.specsfy/findings.json` fica. |
| `findings list [--status] [--agent] [--severity]` | Achados, do mais novo ao mais antigo, e as últimas execuções. |
| `findings show <id>` | Um achado com detalhe, locais, execução, resultado e resolução. |
| `findings add --agent --title [--run] [--area] [--severity] [--detail] [--evidence] [--spec]` | Grava um achado aberto; com `--run`, soma na execução. |
| `findings run --agent --checklist [--checked] [--summary]` | Grava uma execução de checklist, inclusive sem achado. |
| `findings approve <id> [--spec] [--resolution]` | Aprova: vira captura no inbox ou comentário na spec. |
| `findings dismiss <id> --resolution <motivo>` | Descarta com o motivo. |
| `findings resolve <id> [--resolution]` | Marca como resolvido. |
| `herdr layout [--apply]` | Mostra o padrão de abas; `--apply` abre as que faltam. |
| `herdr sync` | Lê as abas no Herdr e grava `.specsfy/run/herdr.json`. |
| `herdr show` | Mostra o estado gravado, sem chamar o Herdr. |

`install`, `update` e `remove` só existem no CLI: mudam perfis fora do
projeto e pedem confirmação. Sem terminal interativo, passe `--yes`; sem ele
a operação é cancelada com exit code 130.

## Tools MCP

| Tool | Command equivalente | Efeito |
| --- | --- | --- |
| `findings_add` | `findings add` | escrita |
| `findings_run` | `findings run` | escrita |
| `findings_list` | `findings list` | leitura |
| `findings_set` | `findings approve|dismiss|resolve` (campo `status`, também `open`) | escrita |
| `herdr_layout` | `herdr layout` (sem `--apply`) | leitura |
| `herdr_state` | `herdr sync` | escrita em `.specsfy/run/` |
| `hermes_status` | `hermes status` | leitura |

## API e eventos

| Rota | Resposta |
| --- | --- |
| `GET /findings?status=&agent=&severity=` | `FindingsView`: `items`, `runs` e `open`. |
| `PATCH /findings/:id` | `{ status, resolution?, spec? }`; devolve o `Finding`. `dismissed` sem `resolution` responde 400. |
| `GET /hermes` | `HermesView`: projeto, versão do framework, Hermes da máquina e os sete agentes com a última execução de cada checklist. |

O evento `finding.created` (`{ id, agent, severity, title, spec }`) sai
quando o vigia vê um achado novo em `.specsfy/findings.json` e invalida as
queries `findings` e `hermes` do painel. As rotas saíram de
`src/server/routes/pending.ts` para `src/server/routes/findings.ts`.

## Variáveis de ambiente

| Variável | Uso |
| --- | --- |
| `SPECSFY_HERMES_BIN` | Executável do Hermes; padrão `hermes` no PATH. |
| `SPECSFY_BIN` | Comando gravado nos perfis para chamar o Specsfy. |
| `SPECSFY_HC_BIN` | Executável do `hc` (herdr-core); padrão `hc` no PATH. |
| `SPECSFY_HERDR_BIN` | Executável do `herdr` (TUI); padrão `herdr` no PATH. |

Nenhuma setting e nenhum exit code novos: os commands usam `USAGE` (2),
`NOT_FOUND` (6), `GENERIC_ERROR` (1) quando um perfil falha no Hermes e
`INTERRUPTED` (130) quando a confirmação é recusada.
