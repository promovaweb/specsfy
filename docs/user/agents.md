# Agentes por papel

Você pode escolher qual agente faz cada tipo de trabalho. Por exemplo: o
Codex escreve o código, o Claude Code cuida da interface e o OpenCode
escreve a documentação. O Specsfy guarda essa escolha em
`.specsfy/agents.json` e cada skill consulta antes de executar uma tarefa.

Sem essa configuração, todo trabalho fica com o agente que está rodando.

## Os papéis

| Papel | Trabalho |
| --- | --- |
| `orchestrator` | conduz o fluxo e chama os demais |
| `specification` | backlog, spec e validação |
| `code` | código de servidor e regras |
| `interface` | telas, componentes e mockup |
| `documentation` | documentação |
| `tests` | testes |
| `review` | tarefas de revisão `R` |

Os agentes conhecidos são `claude-code`, `codex`, `antigravity-cli` e
`opencode`. Outro agente exige `--command` com o comando de lançamento.

## Configurar

A `specsfy-setup` pergunta e grava por você. Pelo terminal:

```bash
specsfy agents init --agent claude-code
specsfy agents set code --agent codex --effort medium
specsfy agents set documentation --agent opencode
specsfy agents show
```

Uma spec ou tarefa pode ter exceção:

```bash
specsfy agents override 0005 T004 --role interface --agent antigravity-cli
```

## Quem executa

Antes de uma tarefa, a skill pergunta ao Specsfy:

```bash
specsfy agents resolve 0005 T004
```

A resposta traz o papel, o agente, o modelo e o comando de lançamento.
Quando o papel aponta outro agente e o ambiente permite abri-lo, a skill
entrega a tarefa a ele. Quando não dá, ela mesma executa e anota o desvio
na entrada de tempo.

O tempo de cada agente aparece na [folha de ponto](timesheet.md), agrupado
com `--group agent` ou `--group role`.
