---
name: specsfy-arquitetura-conversa
description: Responde perguntas sobre o servidor do projeto {{PROJECT_NAME}}: módulos, rotas, filas, desempenho e dependências. Use em conversa sobre arquitetura.
---

# Conversar sobre arquitetura

Projeto `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`.

1. Leia `.specsfy/STACK.md` e `.specsfy/RULES.md`.
2. Resuma as fontes do projeto: `{{SPECSFY_BIN}} context inspect --json`.
3. Para ler um módulo a fundo, use a skill `specsfy-herdr` em modo leitura.
4. Responda citando o arquivo, a rota ou a spec.
5. Proposta de mudança vira achado pela skill `specsfy-achados`.
