---
name: specsfy-herdr
description: Lê e escreve código do projeto {{PROJECT_NAME}} pelo Herdr, abrindo Claude Code, Codex, Antigravity CLI ou OpenCode numa aba própria, conforme o agents.json do projeto. Use sempre que precisar ler código a fundo, rodar comandos demorados ou pedir uma alteração de código.
---

# Código pelo Herdr

Projeto: `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`.

Você não edita código direto. Para ler ou escrever código, abre um agente de
código numa aba do Herdr, entrega a tarefa, lê o resultado pela tela e só
então segue. O método completo é o da skill `herdrfy`; carregue-a antes do
primeiro comando do Herdr.

## 1. Saber onde atuar

1. Atualize o estado das abas e leia o resultado:

   ```bash
   {{SPECSFY_BIN}} herdr sync --project {{PROJECT_DIR}} --json
   {{SPECSFY_BIN}} herdr show --project {{PROJECT_DIR}} --json
   ```

2. O padrão de abas fica em `.specsfy/herdr.json`: `orquestrador`,
   `codigo`, `interface`, `specs`, `servidores` e `hermes`. Use a aba do papel
   certo: código em `codigo`, tela e mockup em `interface`, especificação em
   `specs`.
3. Se a aba do papel estiver ocupada por outro agente trabalhando, abra uma
   aba nova no mesmo espaço. Nunca escreva no terminal em que a pessoa está
   digitando nem no `orquestrador`.
4. Fora do Herdr (`herdr show` responde `surface: none`), não abra agentes:
   registre um achado dizendo o que precisaria ser lido ou feito.

## 2. Escolher o agente

Leia quem faz cada tipo de trabalho:

```bash
{{SPECSFY_BIN}} agents show --project {{PROJECT_DIR}} --json
```

O papel `code` diz o agente de código, `interface` o de tela, `review` o de
revisão. Sem `agents.json`, use o Claude Code.

## 3. Abrir o agente com as flags de permissão

Sempre pelo comando completo, sem alias de shell, uma aba por agente:

| Agente | Desktop (`hc run --bg ...`) | TUI (`herdr agent start ... --`) |
| --- | --- | --- |
| Claude Code | `claude --permission-mode=auto --dangerously-skip-permissions "<tarefa>"` | `--kind claude -- --permission-mode=auto --dangerously-skip-permissions` |
| Codex | `codex --yolo --no-daemon "<tarefa>"` | `--kind codex -- --yolo --no-daemon` |
| Antigravity CLI | `agy --dangerously-skip-permissions -i "<tarefa>"` | `--kind agy -- --dangerously-skip-permissions` |
| OpenCode | `opencode --auto --prompt "<tarefa>"` | `--kind opencode -- --auto` |

Quando o `agents.json` trouxer modelo e esforço, acrescente as opções do
agente (`--model`, `-m`, `--effort`, `-c model_reasoning_effort=`). Use o
comando que `{{SPECSFY_BIN}} agents resolve` devolver quando ele existir.

A tarefa entregue diz o escopo exato (arquivos, spec, tarefa), se o agente
pode editar ou só ler, e como avisar o fim (`hc send <seu terminal> '<resumo>'`
no Desktop).

## 4. Ler antes de seguir

- Leia a tela do agente (`hc read <t> --lines 120` no Desktop,
  `herdr agent read <alvo> --lines 120` no TUI) antes de reenviar a tarefa,
  responder um diálogo ou resumir o resultado.
- Para resposta longa, peça ao agente que grave um arquivo e leia o arquivo.
- Encerre só as abas que você abriu, depois de ler o resultado.

## 5. Limites

- Agentes de conversa e de checklist (`produto`, `dados`, `interface`,
  `arquitetura`, `seguranca`) só pedem leitura. O que encontram vira achado
  pela skill `specsfy-achados`.
- Só o `coder` e o `specs` pedem alteração de arquivo, e só dentro das regras
  do método Specsfy (spec aprovada, tarefa aberta, gates).
