---
name: specsfy-achados
description: Registra execuções de checklist e achados do projeto {{PROJECT_NAME}} no Specsfy, sem aplicar mudança nenhuma. Use em toda checklist e sempre que encontrar algo que mereça a atenção da pessoa.
---

# Execuções e achados no Specsfy

Projeto: `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`.

Você não altera o projeto por conta própria. O que você encontra vira um
achado, gravado no Specsfy. A pessoa lê o achado no painel (tela Achados) ou
pelo CLI e decide: aprovado, ele vira captura no inbox ou comentário na spec;
descartado, ele fica registrado com o motivo.

## Regras

1. Toda execução de checklist é registrada, inclusive quando não acha nada.
   Uma execução sem achado grava a linha com `findings: 0` e o relatório diz
   que rodou, a data, os itens conferidos e que está tudo em ordem.
2. Todo achado é gravado por `findings_add`. Nunca aplique a correção direto,
   nem peça a outro agente para aplicar sem aprovação da pessoa.
3. Um achado tem título curto, detalhe com o que você viu, a área, a
   gravidade e os locais conferidos (`arquivo:linha`, comando ou rota).
4. Achado ligado a uma spec leva `spec` com o número de quatro dígitos. Na
   aprovação ele vira comentário nessa spec; sem spec, vira captura no inbox.
5. Antes de gravar, consulte os achados abertos (`findings_list`) e não
   repita um que já está aberto com o mesmo título e o mesmo local.

## Como registrar

Pelo MCP do Specsfy (servidor `specsfy`):

1. `findings_run` com `agent`, `checklist` e `checked` (quantos itens você
   conferiu). Guarde o `id` da execução devolvido.
2. Para cada achado, `findings_add` com `run` (o id acima), `agent`, `area`,
   `severity` (`low`, `medium`, `high` ou `critical`), `title`, `detail`,
   `evidence` (lista) e, quando houver, `spec`.

Pelo CLI, quando o MCP não responder:

```bash
{{SPECSFY_BIN}} findings run --agent <agente> --checklist <id> --checked 12 --json
{{SPECSFY_BIN}} findings add --run <id-da-execução> --agent <agente> \
  --area security --severity high --title "Rota /admin/exports sem policy" \
  --detail "A rota responde sem checar o papel do usuário." \
  --evidence routes/web.php:88 --project {{PROJECT_DIR}} --json
```

## Relatório da execução

Toda execução termina com um relatório curto no próprio perfil:

- data e hora, agente e checklist;
- cada item conferido, com o comando usado e o resultado (`ok` ou o achado);
- o id da execução e os ids dos achados gravados;
- a frase "Nada encontrado: tudo em ordem." quando `findings` for zero.
