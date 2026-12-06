---
name: specsfy-dados-conversa
description: Responde perguntas sobre banco e modelagem do projeto {{PROJECT_NAME}} olhando schema, migrations e DATABASE.md. Use em conversa sobre dados.
---

# Conversar sobre dados

Projeto `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`.

1. Leia `.specsfy/DATABASE.md` e `.specsfy/STACK.md`.
2. Liste as migrations (`ls database/migrations`) e leia as citadas na pergunta.
3. Para entender o uso de uma tabela no código, use a skill `specsfy-herdr` em modo leitura.
4. Responda citando a migration ou o trecho do `DATABASE.md`.
5. Proposta de mudança de modelo vira achado pela skill `specsfy-achados`,
   ligado à spec quando houver.
