# Agentes Hermes do Specsfy

<!-- markdownlint-disable MD033 -->
<p align="center">
  <picture>
    <source srcset="../brand/logo/icon.svg" type="image/svg+xml">
    <img src="../brand/logo/icon.png" alt="Logo do Specsfy" width="128">
  </picture>
</p>
<!-- markdownlint-enable MD033 -->

Esta pasta traz uma equipe opcional de agentes [Hermes](https://hermes-agent.nousresearch.com)
para o seu projeto. Cada agente é um perfil do Hermes com memória própria,
uma checklist que roda sozinha pelo cron e acesso ao Specsfy pelo MCP. Eles
olham o projeto, avisam o que encontram e, quando o assunto é código, abrem o
Claude Code, o Codex, o Antigravity CLI ou o OpenCode pelo Herdr, no mesmo
lugar em que você trabalha.

Nenhum agente muda o projeto por conta própria. O que eles encontram vira um
**achado**: você lê no painel do Specsfy (tela Achados) ou no terminal e
decide. Aprovado, o achado vira captura no inbox ou comentário na spec.

## Os agentes

| Agente | Para quê | Checklist |
| --- | --- | --- |
| `coder` | desenvolve: pega a próxima tarefa, aciona o agente de código pelo Herdr, revisa e registra tempo e status | diária: tarefas paradas, tempo sem fim, testes |
| `specs` | cuida das specs: spec a partir de conversa, comentários, sugestões do mockup, backlog, milestones e changelog | diária: comentários abertos, elos soltos, specs sem gate, spec e código divergentes |
| `produto` | conversa sobre MVP, público, prioridade e próxima versão | semanal: MVP sem spec, milestone atrasada, linha do tempo |
| `dados` | conversa sobre banco e modelagem | semanal: migration sem rollback, coluna de busca sem índice, `DATABASE.md` divergente |
| `interface` | conversa sobre front-end e design | semanal: componente sem story aprovada, tela sem estado vazio ou de erro, sugestão sem resposta |
| `arquitetura` | conversa sobre o servidor | semanal: dependência desatualizada, rota sem teste, regra do `RULES.md` descumprida |
| `seguranca` | rotinas de segurança | diária: dependência vulnerável, segredo versionado, rota sem autorização, configuração de produção |

Só o `coder` e o `specs` alteram arquivos do projeto, e só dentro das regras
do método. Os outros conversam e registram achados.

## Instalar

Você precisa do Hermes instalado (versão 0.23 ou mais nova). Na pasta do
projeto:

```bash
specsfy hermes list                         # mostra os agentes disponíveis
specsfy hermes install                      # instala todos, com confirmação
specsfy hermes install --agents seguranca,specs
```

O Specsfy mostra o plano antes: o nome de cada perfil
(`<projeto>-<agente>`), a checklist com o horário e a pasta de trabalho. Só
depois da sua confirmação ele chama o Hermes. Sem o Hermes na máquina, ele
mostra o comando oficial de instalação e não muda nada.

Os jobs de cron chegam pausados, como em toda distribuição do Hermes. Para
ligar a checklist de um agente:

```bash
hermes -p <projeto>-seguranca cron list
hermes -p <projeto>-seguranca cron resume <id>
```

## Usar no dia a dia

```bash
specsfy hermes status        # perfis, versão e a última execução de cada checklist
specsfy findings list        # achados abertos
specsfy findings approve <id>
specsfy findings dismiss <id> --resolution "não se aplica"
specsfy hermes update        # leva os perfis à versão do Specsfy, sem apagar memória
specsfy hermes remove --agents dados
```

Para conversar com um agente, use o próprio Hermes:
`hermes -p <projeto>-produto chat`.

## Abas do Herdr

O Specsfy sugere um padrão de abas para o espaço do projeto no Herdr:
`orquestrador`, `codigo`, `interface`, `specs`, `servidores` e `hermes`.

```bash
specsfy herdr layout           # mostra o padrão
specsfy herdr layout --apply   # abre as abas que faltam, sem mexer nas suas
specsfy herdr sync             # grava quem está em cada aba
```

Os agentes leem esse estado antes de agir: usam a aba do papel certo, abrem
uma aba nova quando ela está ocupada e nunca escrevem no terminal em que você
está digitando.

## O que tem em cada pasta

```text
hermes/
  agents.json                 catálogo: nome, descrição, checklist e skills
  _shared/skills/             skills que todo agente recebe (achados e Herdr)
  <agente>/
    distribution.yaml         manifesto do perfil
    SOUL.md                   papel, limites e modo de responder
    config.yaml               pasta de trabalho e o MCP do Specsfy
    cron/jobs.json            checklist agendada
    mcp.json                  servidor MCP do Specsfy
    skills/<skill>/SKILL.md   checklist e rotina do agente
```

Os arquivos têm os marcadores `{{PROJECT_NAME}}`, `{{PROJECT_DIR}}`,
`{{SPECSFY_BIN}}` e `{{SPECSFY_VERSION}}`. O `specsfy hermes install` troca os
marcadores, monta a distribuição numa pasta temporária e instala com
`hermes profile install`. Os perfis não trazem credencial nem modelo: seguem
o padrão do Hermes da sua máquina.

A referência dos commands está em
[`docs/hermes.md`](https://github.com/promovaweb/specsfy-cli/blob/main/docs/hermes.md),
no repositório do binário.
