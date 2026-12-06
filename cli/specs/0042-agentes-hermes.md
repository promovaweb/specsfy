# 0042 Agentes Hermes do projeto

Status: draft

## Goal

O projeto ganha, por escolha da pessoa, uma equipe de agentes Hermes com
memória longa: um que desenvolve, um que cuida das specs, especialistas para
conversar sobre áreas do sistema e um de segurança. Eles enxergam o projeto,
rodam checklists por cron, sugerem mudanças e acionam o Claude Code e o
Codex pelo Herdr, no mesmo harness que a pessoa usa.

## Behavior

### Os agentes

Cada agente é um perfil do Hermes com o nome do projeto na frente
(`<projeto>-<agente>`), a pasta do projeto como diretório de trabalho e a
memória própria do perfil.

| Agente | Para quê | Checklist por cron |
| --- | --- | --- |
| `coder` | desenvolver: pega a próxima tarefa da spec, aciona o Claude Code ou o Codex pelo Herdr conforme o `agents.json`, acompanha, revisa o resultado e registra tempo e status | diária: tarefas paradas em desenvolvimento, entradas de tempo sem fim, testes do projeto |
| `specs` | gerir as specs: monta spec a partir de conversa, responde comentários, aplica sugestões do mockup, cuida de backlog, milestones e changelog | diária: comentários e revisões abertos, elos soltos do `trace map`, specs sem gate, divergência entre spec e código |
| `produto` | conversar sobre o produto: MVP, público, prioridade, o que entra na próxima versão | semanal: itens do MVP sem spec, milestone atrasada em relação ao alvo, linha do tempo |
| `dados` | conversar sobre banco e modelagem olhando o schema e as migrations do sistema | semanal: migration sem rollback declarado, tabela sem índice em chave de busca, divergência entre `DATABASE.md` e as migrations |
| `interface` | conversar sobre front-end e design: páginas, componentes, Storybook, acessibilidade, responsividade | semanal: componente sem story aprovada, tela sem variação vazia ou de erro, sugestão do mockup sem resposta |
| `arquitetura` | conversar sobre o servidor: módulos, rotas, filas, desempenho, dependências | semanal: dependência desatualizada, rota sem teste, regra de `RULES.md` descumprida |
| `seguranca` | rotinas de segurança da aplicação | diária: dependências com vulnerabilidade conhecida, segredo em arquivo versionado, rota sem autorização, cabeçalhos e configuração de produção |

- Os agentes de conversa respondem com base nas specs, no `MVP.md`, nos
  documentos de `.specsfy/` e no código, pelo MCP do Specsfy. Eles citam a
  spec ou o arquivo de onde tiraram a resposta.
- Toda checklist roda sempre e sempre relata: quando não acha nada, diz que
  rodou e que está tudo em ordem, com a data e os itens conferidos.
- O que um agente encontra vira um achado, não uma mudança. O achado fica
  gravado, aparece no painel e, quando a pessoa aprova, vira captura no
  inbox ou comentário na spec correspondente. Só o `coder` e o `specs`
  alteram arquivos do projeto, e só dentro das regras do método.
- Para ler ou escrever código, os agentes usam o Herdr: abrem o Claude Code
  ou o Codex numa aba pelo padrão de abas do projeto e leem o resultado
  pela tela. Eles não editam código direto.

### Instalação

- O monorepo do Specsfy traz a pasta `hermes/` com um diretório por agente.
  A instalação é opcional.
- `specsfy hermes install [--agents <lista>]` confere se o Hermes está
  instalado, mostra o plano (perfis, cron de cada um, pasta de trabalho),
  pede confirmação e instala os perfis com o nome do projeto. Sem o Hermes
  na máquina, mostra o comando oficial de instalação e não faz mais nada.
- `specsfy hermes status` lista os perfis do projeto com versão, cron e a
  última execução de cada checklist. `specsfy hermes update` leva os perfis
  à versão do framework, preservando memória e dados da pessoa.
  `specsfy hermes remove [--agents <lista>]` remove os perfis, com
  confirmação.
- O `specsfy update` avisa quando os perfis instalados estão atrás da
  versão do framework, sem atualizar sozinho.

### Padrão de abas no Herdr

- O Specsfy sugere um padrão de abas para o espaço do projeto no Herdr:
  `orquestrador`, `codigo`, `interface`, `specs`, `servidores` e `hermes`.
  `specsfy herdr layout` mostra o padrão e, com `--apply`, abre as abas que
  faltam, sem fechar nem mover o que a pessoa abriu.
- O padrão fica em `.specsfy/herdr.json`. O estado atual das abas (qual
  terminal está em qual aba, com que agente e fazendo o quê) fica em
  `.specsfy/run/herdr.json`, atualizado por `specsfy herdr sync` e pelos
  agentes antes de agir.
- Os agentes Hermes leem o estado para saber onde atuar: usam a aba do
  papel certo, abrem uma aba nova quando ela está ocupada e nunca escrevem
  no terminal em que a pessoa está digitando.

## Design

### Pasta `hermes/` do monorepo

```text
hermes/
  README.md
  agents.json                  catálogo: nome, descrição, cron, skills
  <agente>/
    distribution.yaml          manifesto do perfil
    SOUL.md                    papel, limites e modo de responder
    config.yaml                modelo e ferramentas
    cron/jobs.json             checklists agendadas
    mcp.json                   servidor MCP do Specsfy
    skills/<skill>/SKILL.md    checklists e rotinas do agente
```

- A instalação usa a distribuição de perfil do Hermes
  (`hermes profile install <pasta> --name <projeto>-<agente>`). O binário
  monta a distribuição numa pasta temporária a partir dos modelos embutidos,
  trocando `{{PROJECT_NAME}}`, `{{PROJECT_DIR}}` e `{{SPECSFY_BIN}}`.
- O nome do projeto vem do `PROJECT.md` ou da pasta, em minúsculas, só com
  letras, números e hífen.
- Cada job de cron roda com a pasta do projeto como diretório de trabalho e
  entrega o resultado no próprio perfil. Onde mais entregar (Telegram,
  Discord, outro gateway) fica a cargo da pessoa.
- Os perfis não trazem credencial. O modelo de cada perfil segue o padrão
  do Hermes da máquina, e a pessoa troca pelo próprio Hermes.
- As skills dos perfis chamam o Herdr pela skill `herdrfy` e o Specsfy pelo
  MCP `specsfy mcp`. As flags e os formatos do Hermes são conferidos contra
  o `hermes --help` da versão instalada no momento de implementar; a versão
  mínima fica no `distribution.yaml`.

### Arquivos do projeto

`.specsfy/hermes.json` (versionado): agentes escolhidos, versão instalada
de cada um e as checklists ligadas.

`.specsfy/findings.json` (versionado), achados dos agentes:

```json
{
  "schema": "specsfy.findings/1",
  "runs": [
    { "id": "r-20261206-0900-seguranca", "agent": "seguranca", "checklist": "daily", "at": "2026-12-06T12:00:00Z", "checked": 14, "findings": 1 }
  ],
  "items": [
    { "id": "a-20261206-01", "run": "r-20261206-0900-seguranca", "agent": "seguranca", "area": "security", "severity": "high", "title": "Rota /admin/exports sem policy", "detail": "…", "evidence": ["routes/web.php:88"], "status": "open", "spec": null, "resolution": null }
  ]
}
```

`status`: `open`, `approved` (virou inbox ou comentário), `dismissed`,
`resolved`. Uma execução sem achado grava a linha em `runs` com
`findings: 0`.

`.specsfy/herdr.json`:

```json
{
  "schema": "specsfy.herdr/1",
  "space": "meu-projeto",
  "tabs": [
    { "name": "orquestrador", "role": "orchestrator", "purpose": "sessão principal" },
    { "name": "codigo", "role": "code", "purpose": "agentes de código, uma aba por agente em paralelo" },
    { "name": "interface", "role": "interface", "purpose": "agentes de interface e mockup" },
    { "name": "specs", "role": "specification", "purpose": "especificação e revisão" },
    { "name": "servidores", "role": null, "purpose": "specsfy serve, mockup, Storybook e aplicação" },
    { "name": "hermes", "role": null, "purpose": "conversa com os agentes Hermes" }
  ]
}
```

- `src/domain/v2/hermes.ts`, `findings.ts` e `herdr-layout.ts`. O estado do
  Herdr é lido pelos comandos do próprio Herdr (`hc` no Desktop, `herdr` no
  TUI); fora do Herdr, os comandos de layout informam isso e saem com zero.

## Surface

- Commands `hermes install|status|update|remove|list`,
  `findings list|show|approve|dismiss|resolve`, `herdr layout|sync|show`.
- Tools MCP `findings_add`, `findings_run`, `findings_list`,
  `findings_set`, `herdr_layout`, `herdr_state`, `hermes_status`.
- API: `GET /findings`, `PATCH /findings/:id`, `GET /hermes`; evento
  `finding.created`.
- Painel: tela Agentes ganha os agentes Hermes com a última execução de
  cada checklist; tela Achados com aprovar e descartar.
- Pasta `hermes/` no monorepo, na tabela de módulos do `AGENTS.md` da raiz.

## Tasks

- [x] Pasta `hermes/` com os sete agentes: manifesto, `SOUL.md`, cron e
  skills de checklist.
- [x] `hermes install|status|update|remove` com detecção do Hermes e plano.
- [x] Achados: arquivo, commands, tools, rotas, aprovação que vira inbox ou
  comentário.
- [x] Padrão de abas: `herdr.json`, `layout`, `sync` e leitura pelos
  agentes.
- [x] Telas no painel e documentação.

## Tests

- [x] Distribuição montada com o nome do projeto, sem marcador sobrando.
- [x] `hermes install` sem o Hermes na máquina informa e não altera nada.
- [x] Execução sem achado grava a linha em `runs`.
- [x] Achado aprovado cria a captura no inbox com a referência.
- [x] `herdr layout --apply` fora do Herdr sai com zero e explica.
- [ ] Ensaio real: instalar o perfil `seguranca` num projeto de teste,
  rodar a checklist pelo `hermes cron run` e ler o achado no painel.

## Notes

- 2026-12-06: pedido do Luiz: agentes Hermes opcionais, com o nome do
  projeto, cron, memória longa, acesso ao Claude Code e ao Codex pelo
  Herdr, pasta `hermes/` e `specsfy hermes install`.
- 2026-12-06: gateway próprio para esses agentes fica em aberto, a decidir
  com o Luiz depois do primeiro ensaio.
