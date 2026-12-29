# Agentes do Specsfy 2.0

No Specsfy 2.0, cada projeto tem sua própria equipe de agentes salva em `.specsfy/agents/<nome>/`. O framework traz um **kit padrão de 22 agentes** que cobrem código, specs, produto, dados, interface, arquitetura, segurança, revisão, gestão, operações gerais, marca, documentação, guia, QA, operação, copy, pesquisa, suporte, métricas, release, deploy e Docker.

Você conversa com eles pelo painel ou pelo terminal, escolhe qual agente de código e qual modelo cada perfil usa, configura rotinas proativas com limites claros e aprova cada mudança antes de ela ser aplicada.

## O kit padrão de agentes

Para instalar o kit no projeto, use o painel em **Agentes** ou rode:

```bash
specsfy agents kit install
```

| Agente | Áreas no painel | Escreve após aprovação | Rotina agendada |
| --- | --- | --- | --- |
| `coder` | Sistema, Testes, Tarefas | Sim | Diária às 9h |
| `specs` | Projeto, Sistema, Interface, MVP | Sim | Diária às 9h |
| `produto` | MVP, Projeto | Não | Segunda às 9h |
| `dados` | Sistema | Não | Segunda às 9h |
| `interface` | Interface, Marca | Não | Segunda às 9h |
| `arquitetura` | Sistema, Testes, Operação | Não | Segunda às 9h |
| `seguranca` | Sistema, Operação | Não | Diária às 9h |
| `revisor` | Projeto, Sistema, Interface, Docs | Não | Segunda a sexta às 10h |
| `gestor` | Projeto, Tarefas, Operação | Não | Segunda a sexta às 8h |
| `geral` | Projeto, Tarefas | Sim | Segunda às 10h |
| `marca` | Marca, Interface | Sim | Segunda às 10h |
| `docs` | Docs, Projeto | Sim | Segunda às 11h |
| `guia` | Projeto | Não | Segunda às 9h |
| `qa` | Testes, Sistema, Interface | Não | Segunda a sexta às 10h |
| `operacao` | Operação, Sistema | Não | Diária às 8h |
| `copy` | Marca, Interface, Docs | Não | Terça às 10h |
| `pesquisa` | MVP, Projeto | Não | Quarta às 10h |
| `suporte` | Docs, Projeto | Não | Quinta às 11h |
| `metricas` | MVP, Projeto, Tarefas | Não | Sexta às 9h |
| `release` | Operação, Docs, Projeto | Não | Sexta às 14h |
| `deploy` | Deploy, Operação | Sim | Diária às 8h |
| `docker` | Deploy, Sistema | Sim | Segunda às 9h |

Os agentes marcados com **Não** na coluna de escrita trabalham apenas analisando, revisando e registrando achados ou propostas. Os demais também podem aplicar alterações no projeto, sempre depois da sua aprovação.

## Estrutura do perfil no projeto

Cada agente vive na sua própria pasta dentro do projeto:

```text
.specsfy/agents/<nome>/
  SOUL.md                   papel, limites, idioma e regras de autonomia
  config.yaml               agente de código, modelo, esforço, permissões e opções de Git
  mcp.json                  servidores MCP disponíveis ao agente
  cron/jobs.json            rotinas agendadas
  distribution.yaml         manifesto de exportação compatível com o Hermes
  skills/<skill>/SKILL.md   skills próprias do agente
  memory/                   memória persistente (project.md, user.md e registros diários)
  conversations/            histórico das conversas com você
```

Você decide em `config.yaml` (ou no editor visual da área **Agentes**) se `memory/` e `conversations/` entram no Git. Por padrão, ambos ficam fora do Git, e o Specsfy atualiza o `.gitignore` do projeto automaticamente sempre que um agente é criado, editado ou removido.

Para criar, editar, clonar ou remover agentes pelo terminal:

```bash
specsfy agents list
specsfy agents show coder
specsfy agents create suporte
specsfy agents edit coder --coding-agent codex --model gpt-5
specsfy agents clone coder coder-front
specsfy agents delete suporte
```

## Execução pelo herdr-core

Os agentes do Specsfy 2.0 **não usam o Hermes para rodar**. Cada execução abre diretamente uma nova aba no **herdr-core**, no espaço do projeto, usando o agente de código escolhido no `config.yaml` daquele perfil:

- `claude-code` (Claude Code);
- `codex` (Codex);
- `antigravity-cli` (Antigravity CLI);
- `opencode` (OpenCode).

Assim, você pode rodar o `coder` no Codex, o `interface` no Antigravity CLI e o `docs` no Claude Code, tudo dentro do mesmo projeto e acompanhando os terminais na área **Agentes**.

```bash
specsfy agents run revisor
specsfy agents stop revisor
```

## Chat com o agente

Cada agente mantém seu próprio histórico de conversa em `.specsfy/agents/<nome>/conversations/`. Pelo painel, basta abrir o perfil na área **Agentes** e enviar uma mensagem. Pelo terminal:

```bash
specsfy agents chat gestor --message "Quais tarefas vencem esta semana?"
```

Se não houver sessão aberta, o Specsfy abre uma aba do agente no `herdr-core`, entrega a mensagem e grava a resposta no histórico da conversa.

## Rotinas proativas e limites

Os agentes podem rodar de forma proativa em dois formatos:

- **Por agendamento (`cron`):** checklists periódicas configuradas em `cron/jobs.json` (por exemplo, o `gestor` às 8h de segunda a sexta ou o `seguranca` todo dia às 9h).
- **Por eventos do projeto:** reações automáticas a `spec_changed`, `test_failed`, `gate_failed`, `comment_added`, `task_overdue` e `question_unanswered`.

Para evitar consumo excessivo ou interferência enquanto você trabalha, o Specsfy aplica limites globais em `.specsfy/agents/settings.json`:

| Limite | Padrão | Como funciona |
| --- | --- | --- |
| Máximo de sessões simultâneas | `2` | Impede que vários agentes abram ao mesmo tempo e sobrecarreguem a máquina |
| Pausa geral | Desligada | Interrompe todas as execuções proativas até você retomar |
| Janela de horário local | `08:00` a `20:00` (opcional) | Restringe execuções proativas ao horário escolhido |
| Teto diário por agente | `10` | Limita quantas vezes cada agente pode rodar no mesmo dia |
| Trava por spec | Ligada | Quando você ou outro agente está trabalhando em uma spec, proativos operam apenas em modo de leitura |

Comandos de controle:

```bash
specsfy agents settings
specsfy agents pause
specsfy agents resume
```

## Propostas e aprovação

Nenhum agente altera código, specs ou documentos sem sua aprovação. A regra vale para todos os perfis do kit:

1. Quando um agente identifica uma melhoria ou correção, ele grava uma **proposta** em `.specsfy/proposals/<id>.json` e registra achados quando aplicável.
2. A proposta aparece na área **Agentes** e na [Caixa de atenção](./areas.md#caixa-de-atenção).
3. Se você aprovar, o Specsfy abre uma sessão do agente para aplicar **somente o escopo aprovado**.
4. Se você rejeitar, registra o motivo e o agente não executa a alteração.

Pelo terminal:

```bash
specsfy proposals list
specsfy proposals approve <id>
specsfy proposals reject <id> --note "Vamos deixar essa refatoração para a M02"
```

Além disso, nenhum agente faz commit, push, tag ou release no Git, e nenhum segredo do cofre entra em respostas, achados, propostas ou memória.

## Exportar para o Hermes

Os perfis em `.specsfy/agents/<nome>/` mantêm a estrutura compatível com o Hermes para que você possa levar um agente para fora do Specsfy quando quiser:

```bash
specsfy agents export coder --out ./export/coder
specsfy agents import ./meu-perfil-hermes
```

A exportação resolve os marcadores do projeto (nome, pasta, idioma e caminho do binário) e gera o pacote pronto. A importação traz um perfil existente do Hermes para dentro de `.specsfy/agents/`, ignorando credenciais ou segredos.

## Agentes por papel nas tarefas de spec

Para quem já configurava qual agente de código executa cada papel durante o fluxo de uma spec (`orchestrator`, `specification`, `code`, `interface`, `documentation`, `tests`, `review`, `deploy`, `docker`), o arquivo `.specsfy/agents.json` e os comandos `specsfy agents roles show` e `specsfy agents roles resolve <spec> <tarefa>` continuam funcionando em conjunto com a [folha de ponto](./timesheet.md).
