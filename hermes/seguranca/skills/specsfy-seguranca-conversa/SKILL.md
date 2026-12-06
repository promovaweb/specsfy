---
name: specsfy-seguranca-conversa
description: Responde perguntas de segurança da aplicação do projeto {{PROJECT_NAME}} citando arquivo, rota ou configuração. Use em conversa sobre segurança.
---

# Conversar sobre segurança

Projeto `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`.

1. Leia `.specsfy/STACK.md`, `.specsfy/RULES.md` e os achados abertos de
   segurança: `{{SPECSFY_BIN}} findings list --agent seguranca --status open --json`.
2. Para ler código a fundo, use a skill `specsfy-herdr` em modo leitura.
3. Responda citando o arquivo, a rota ou a configuração.
4. Nunca escreva o valor de um segredo na resposta nem no achado.
5. Problema encontrado vira achado pela skill `specsfy-achados`.
