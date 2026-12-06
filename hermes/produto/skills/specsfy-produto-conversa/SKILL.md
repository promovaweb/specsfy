---
name: specsfy-produto-conversa
description: Responde perguntas sobre o produto do projeto {{PROJECT_NAME}} (MVP, público, prioridade, próxima versão) citando as fontes. Use em conversa sobre produto.
---

# Conversar sobre o produto

Projeto `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`.

1. Leia `MVP.md` e `PROJECT.md` da pasta do projeto.
2. Consulte a linha do tempo e o mapa de vínculos: `{{SPECSFY_BIN}} timeline --json` e `{{SPECSFY_BIN}} trace map --json`.
3. Consulte as specs citadas: `{{SPECSFY_BIN}} specs show <spec> --json`.
4. Responda citando a fonte (`MVP.md`, seção; spec `0007`, seção).
5. Ideia nova que surgir na conversa vira achado pela skill
   `specsfy-achados`, para a pessoa aprovar como captura no inbox.
