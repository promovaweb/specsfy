# Kit padrão de agentes do Specsfy 2.0

Esta pasta traz o **kit padrão de agentes do Specsfy 2.0**, instalado nos projetos consumidores em `.specsfy/agents/<nome>/`.

Os perfis mantêm a estrutura compatível com o Hermes (`SOUL.md`, `config.yaml`, `mcp.json`, `skills/`, `cron/jobs.json`, `distribution.yaml`), acrescida de `profile.json` e `memory/`, para que qualquer agente possa ser editado de forma estruturada no Specsfy e exportado ao Hermes quando desejado. A fonte de verdade do perfil é `profile.json`, e o `SOUL.md` é sempre renderizado a partir dele pelo binário. Em execução, os agentes **não rodam pelo Hermes**: o Specsfy 2.0 executa cada agente diretamente pelo **herdr-core**, numa aba própria do Herdr, usando o agente de código (Claude Code, Codex, Antigravity CLI ou OpenCode) e o modelo configurados em `config.yaml`.

> **Nota sobre a contagem:** o kit reúne **22 agentes**: os 7 perfis migrados de `hermes/`, os 5 perfis do núcleo operacional (`revisor`, `gestor`, `geral`, `marca`, `docs`), os 8 perfis de apoio ao ciclo completo (`guia`, `qa`, `operacao`, `copy`, `pesquisa`, `suporte`, `metricas`, `release`) e os 2 perfis da área Deploy (`deploy`, `docker`).

## Regra de autonomia

Todo `SOUL.md` do kit segue as mesmas salvaguardas:

- **Nada muda no projeto sem aprovação.** Alterações sugeridas viram uma **proposta** pela tool MCP `proposals_create` (ou tarefa do projeto) e só são executadas depois que a pessoa aprova.
- **Trava por spec.** Se uma pessoa ou outra sessão de código está trabalhando numa spec, agentes proativos operam em modo somente leitura e apenas registram achados ou propostas.
- **Achados e relatórios.** Toda checklist proativa registra a execução via `findings_run` e cada problema via `findings_add`, inclusive quando não encontra nada.
- **Chat e perguntas.** Respostas no chat do agente passam por `agents_reply`; dúvidas que pedem decisão da pessoa usam o protocolo estruturado de perguntas via MCP (`.specsfy/questions/`).
- **Idioma.** As instruções e skills dos agentes são escritas em inglês e produzem toda saída no idioma configurado no projeto (`{{PROJECT_LANGUAGE}}` / `.specsfy/project.json`).
- **Sem Git nem segredos.** Nenhum agente faz commit, push, tag ou release, e nenhum segredo entra em respostas, achados, propostas ou memória.

## Os 22 agentes do kit

<!-- markdownlint-disable MD013 -->
| Agente | Áreas no painel | Escreve após aprovação | Rotina agendada | Gatilhos por evento |
| --- | --- | --- | --- | --- |
| `coder` | Sistema, Testes, Tarefas | Sim | Diária às 9h | `test.failed`, `gate.failed`, `proposal.approved`, `task.assigned` |
| `specs` | Projeto, Sistema, Interface, MVP | Sim | Diária às 9h | `spec.changed`, `comment.created`, `mockup.feedback`, `gate.failed`, `proposal.approved` |
| `produto` | MVP, Projeto | Não | Segunda às 9h | `mvp.updated`, `milestone.changed`, `spec.changed` |
| `dados` | Sistema | Não | Segunda às 9h | `spec.changed`, `migration.added`, `gate.failed` |
| `interface` | Interface, Marca | Não | Segunda às 9h | `mockup.feedback`, `spec.changed`, `brand.updated`, `gate.failed` |
| `arquitetura` | Sistema, Testes, Operação | Não | Segunda às 9h | `spec.changed`, `dependency.changed`, `test.failed` |
| `seguranca` | Sistema, Operação | Não | Diária às 9h | `dependency.changed`, `spec.changed`, `release.planned` |
| `revisor` | Projeto, Sistema, Interface, Docs | Não | Seg–sex às 10h | `spec.changed`, `gate.failed`, `comment.created`, `task.completed` |
| `gestor` | Projeto, Tarefas, Operação | Não | Seg–sex às 8h | `task.overdue`, `question.unanswered`, `milestone.changed`, `comment.created` |
| `geral` | Projeto, Tarefas | Sim | Segunda às 10h | `task.assigned`, `proposal.approved`, `comment.created` |
| `marca` | Marca, Interface | Sim | Segunda às 10h | `brand.updated`, `mvp.updated`, `proposal.approved` |
| `docs` | Docs, Projeto | Sim | Segunda às 11h | `spec.changed`, `release.planned`, `proposal.approved` |
| `guia` | Projeto | Não | Segunda às 9h | `milestone.changed`, `question.unanswered`, `spec.changed` |
| `qa` | Testes, Sistema, Interface | Não | Seg–sex às 10h | `test.failed`, `gate.failed`, `task.completed`, `spec.changed` |
| `operacao` | Operação, Sistema | Não | Diária às 8h | `test.failed`, `gate.failed`, `release.planned`, `dependency.changed` |
| `copy` | Marca, Interface, Docs | Não | Terça às 10h | `brand.updated`, `mockup.feedback`, `spec.changed` |
| `pesquisa` | MVP, Projeto | Não | Quarta às 10h | `mvp.updated`, `spec.changed`, `question.unanswered` |
| `suporte` | Docs, Projeto | Não | Quinta às 11h | `spec.changed`, `release.planned`, `comment.created` |
| `metricas` | MVP, Projeto, Tarefas | Não | Sexta às 9h | `milestone.changed`, `mvp.updated`, `task.completed` |
| `release` | Operação, Docs, Projeto | Não | Sexta às 14h | `release.planned`, `milestone.changed`, `gate.failed` |
| `deploy` | Deploy, Operação | Sim | Diária às 8h | `release.planned`, `gate.failed`, `dependency.changed`, `proposal.approved` |
| `docker` | Deploy, Sistema | Sim | Segunda às 9h | `dependency.changed`, `release.planned`, `proposal.approved` |
<!-- markdownlint-enable MD013 -->

Os 7 primeiros (`coder`, `specs`, `produto`, `dados`, `interface`, `arquitetura`, `seguranca`) foram migrados de `hermes/` e revisados para o Specsfy 2.0 (4 atos, contrato estruturado no `spec.json`, tarefas do projeto, chat, perguntas MCP e áreas). Os 5 seguintes (`revisor`, `gestor`, `geral`, `marca`, `docs`) ampliam a cobertura para revisão, gestão diária, operações não-código, área de Marca (`specsfy-brand-*`) e documentação/ebook em PDF. Os 8 últimos (`guia`, `qa`, `operacao`, `copy`, `pesquisa`, `suporte`, `metricas`, `release`) completam a equipe com onboarding, QA exploratório, operação/Docker, copy/microcopy, pesquisa de MVP, suporte/FAQ, métricas e preparo de release.

## Estrutura da pasta

```text
agents/
  catalog.json                    catálogo bilíngue (pt-BR/en) com áreas, eventos, checklists e skills
  README.md                       este guia
  _shared/skills/                 skills compartilhadas (autonomia/propostas, achados, memória)
  <agente>/
    profile.json                  fonte estruturada do perfil do agente (specsfy.agent-profile/1)
    SOUL.md                       papel, limites, autonomia, comunicação e skills (renderizado de profile.json)
    config.yaml                   runtime herdr-core (agente de código, modelo, cwd), Git da memória e MCP
    mcp.json                      servidor MCP do Specsfy
    distribution.yaml             manifesto para exportação ao Hermes
    cron/jobs.json                rotinas proativas agendadas
    memory/README.md              formato da memória (project.md, user.md, log/AAAA-MM-DD.md)
    skills/                       (legado nos 12 agentes iniciais; agentes novos habilitam skills instaladas no projeto em .agents/skills/)
```

## Memória e versionamento

Cada agente mantém sua memória em `.specsfy/agents/<agente>/memory/`:

- `memory/project.md`: fatos duradouros do projeto, convenções e decisões aprovadas;
- `memory/user.md`: preferências da pessoa e estilo de trabalho;
- `memory/log/AAAA-MM-DD.md`: registro diário de execuções, achados e propostas.

O versionamento em Git da memória e das conversas é opcional por agente (`memory.git` e `conversations.git` em `config.yaml`, ambos `false` por padrão) e mantido no `.gitignore` do projeto pelo binário `specsfy`.

## Marcadores de instalação

Ao instalar ou exportar um perfil, o `specsfy` substitui os marcadores:

- `{{PROJECT_NAME}}`: nome do projeto;
- `{{PROJECT_DIR}}`: caminho raiz do projeto;
- `{{PROJECT_LANGUAGE}}`: idioma configurado do projeto (`pt-BR` ou `en`);
- `{{SPECSFY_BIN}}`: caminho do binário `specsfy`;
- `{{SPECSFY_VERSION}}`: versão atual do Specsfy.
