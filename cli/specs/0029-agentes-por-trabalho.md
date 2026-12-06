# 0029 Agentes por tipo de trabalho

Status: draft

## Goal

A pessoa define qual agente e qual modelo fazem cada tipo de trabalho do
projeto: orquestração, especificação, código, interface, documentação,
testes e revisão. A escolha fica num arquivo e aparece no painel web, na TUI
e no MCP.

## Behavior

- `.specsfy/agents.json` guarda um papel por tipo de trabalho e exceções por
  spec ou tarefa. Sem o arquivo, todo papel resolve para o agente que está
  rodando.
- `specsfy agents show` lista os papéis com agente, modelo, esforço e o
  comando de lançamento. `specsfy agents set <role> --agent <a> --model <m>
  [--effort <e>]` grava. `specsfy agents override <spec> [<task>] --role <r>
  --agent <a>` grava a exceção; `--remove` apaga.
- `specsfy agents resolve <spec> [<task>]` devolve quem deve executar aquele
  trabalho. O papel da tarefa vem de `spec.json` (`tasks.<id>.role`) ou é
  deduzido: tarefa de fase de interface resolve `interface`, tarefa de
  teste resolve `tests`, as demais `code`.
- As skills consultam `agents_resolve` antes de executar. Quando o agente
  resolvido é outro, a skill orquestradora delega a tarefa pelo comando de
  lançamento do papel; quando não há como delegar no ambiente, executa e
  registra o desvio na entrada de tempo (`note`).
- O Specsfy não inicia agentes sozinho: ele informa o comando. Quem lança é
  a skill ou a pessoa.

## Design

### `.specsfy/agents.json`

```json
{
  "schema": "specsfy.agents/1",
  "roles": {
    "orchestrator": { "agent": "claude-code", "model": "claude-fable-5-2", "effort": "medium" },
    "specification": { "agent": "claude-code", "model": "claude-opus-5-5", "effort": "medium" },
    "code": { "agent": "claude-code", "model": "claude-opus-5-5", "effort": "medium" },
    "interface": { "agent": "claude-code", "model": "claude-fable-5-2", "effort": "medium" },
    "documentation": { "agent": "codex", "model": "gpt-6-sol", "effort": "medium" },
    "tests": { "agent": "claude-code", "model": "claude-opus-5-5", "effort": "medium" },
    "review": { "agent": "codex", "model": "gpt-6-astra", "effort": "high" }
  },
  "overrides": [
    { "spec": "0007", "task": "T003", "role": "interface", "agent": "antigravity-cli", "model": "gemini-4-neon-high" }
  ]
}
```

- Agentes conhecidos: `claude-code`, `codex`, `antigravity-cli`, `opencode`.
  Nome fora da lista é aceito com `command` explícito no papel.
- O comando de lançamento sai de um modelo por agente
  (`claude --model <m> --effort <e>`, `codex -m <m> -c
  model_reasoning_effort=<e>`, `agy --model <m>`, `opencode`), sem flags de
  permissão: essas ficam a cargo de quem lança.
- O modelo é texto livre; o Specsfy não valida nome de modelo.

## Surface

- Commands `agents show|set|unset|override|resolve|init`.
- Tools MCP `agents_show`, `agents_set`, `agents_override`, `agents_resolve`.
- Resource MCP `specsfy://agents`.
- Módulo `src/domain/v2/agents-file.ts`.

## Tasks

- [x] Leitura, validação e gravação do `agents.json`.
- [x] Resolução por papel, com exceção de spec e de tarefa.
- [x] Commands, tools e resource.
- [ ] Skills base consultam a resolução antes de executar (spec 0036).

## Tests

- [x] Projeto sem `agents.json` resolve para o agente atual.
- [x] Exceção de tarefa vence a de spec, que vence o papel.
- [x] Papel desconhecido é recusado com a lista dos aceitos.

## Notes

- 2026-12-06: exemplo do Luiz: Fable como orquestrador e na interface, Opus
  em código e especificação, GPT Sol em documentação.
