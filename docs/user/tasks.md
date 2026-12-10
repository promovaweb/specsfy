# Tarefas do projeto

A área **Tarefas** organiza o trabalho do dia a dia da equipe e dos agentes. Ela é separada das tarefas técnicas de implementação (`T001`, `T002`) que ficam dentro de cada `spec.md`.

Cada tarefa do projeto é salva como um arquivo próprio em `.specsfy/tasks/TASK-NNNN.json`, versionado no Git junto com o restante do repositório. Não há sincronia com ferramentas externas; tudo fica no próprio Specsfy.

## O que uma tarefa guarda

- **Título e descrição** em Markdown;
- **Responsável**, que pode ser uma pessoa da equipe ou um dos 12 agentes do kit;
- **Status:** `todo` (a fazer), `doing` (em andamento), `review` (em revisão), `done` (concluída) ou `blocked` (bloqueada);
- **Prioridade:** `low` (baixa), `medium` (média), `high` (alta) ou `urgent` (urgente);
- **Prazo** (`YYYY-MM-DD`), com destaque automático quando estiver atrasada;
- **Checklist** interno com barra de progresso;
- **Vínculos** com specs e milestones;
- **Anexos e comentários** em Markdown.

## Visões no painel

No menu lateral da área **Tarefas**, você escolhe a visão mais prática para o momento:

- **Quadro:** Kanban com as cinco colunas de status. Você arrasta cartões entre colunas (ou muda o status pelo teclado) e cria tarefas diretamente na coluna desejada.
- **Lista:** tabela completa com busca, filtros por status, prioridade, responsável, spec ou milestone, além de agrupamento por status, prioridade, responsável ou prazo.
- **Calendário:** grade mensal organizada pelo prazo de cada tarefa, com painel lateral destacando tarefas atrasadas e tarefas abertas sem data. Clicar em um dia abre a criação já com a data preenchida.
- **Minhas tarefas:** mostra o que está atribuído a você, além de abas rápidas para **Sem responsável** (com botão para assumir a tarefa) e **Com agentes** (para acompanhar o que foi delegado).

## Virar spec

Quando uma tarefa do dia a dia cresce e passa a exigir mudança de comportamento, regras de negócio ou telas novas, abra o detalhe da tarefa e clique em **Virar spec**.

O painel envia o título, a descrição, o checklist e os vínculos da tarefa para a [Inbox](./inbox.md) em formato estruturado, registra o caminho nos comentários da tarefa e oferece atalho direto para abrir a especificação. Assim, o histórico da tarefa original continua preservado.

## Entregar a um agente

Você pode delegar uma tarefa diretamente a um agente do projeto na tela de detalhe, usando o botão **Entregar a um agente**:

1. Escolha qual agente do kit vai assumir o trabalho (por exemplo, `coder`, `docs`, `marca` ou `geral`).
2. Informe as orientações adicionais para a execução.
3. Confirme a entrega.

O Specsfy atribui a tarefa ao agente, muda o status para `doing`, registra as instruções nos comentários e oferece um atalho para acompanhar a sessão no [Herdr](./herdr.md). Respeitando as regras de autonomia descritas em [Agentes do Specsfy 2.0](./agents.md), o agente propõe alterações antes de gravar mudanças definitivas.

## Comandos no terminal

Para não conflitar com `specsfy tasks` (que opera nas tarefas `T001` dentro das specs), o CLI usa o grupo `specsfy todo` para as tarefas do projeto:

```bash
specsfy todo add --title "Revisar política de reembolso" --priority high --due 2026-12-20 --assignee geral --assignee-kind agent
specsfy todo list --status todo
specsfy todo show TASK-0001
specsfy todo update TASK-0001 --status doing
specsfy todo check TASK-0001 1
specsfy todo comment TASK-0001 --text "Aguardando retorno jurídico."
specsfy todo remove TASK-0001
```

Todas as operações também existem como tools MCP para que os agentes leiam e atualizem tarefas durante a rotina.
