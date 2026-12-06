---
name: specsfy-coder-desenvolver
description: Desenvolve a próxima tarefa de uma spec do projeto {{PROJECT_NAME}} pelo Herdr, com revisão, status e tempo. Use quando a pessoa pedir para tocar uma spec ou uma tarefa.
---

# Desenvolver a próxima tarefa

Projeto `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`.

Só trabalhe em spec com Definition Gate e Plan Gate aprovados.

1. Escolha a tarefa:

   ```bash
   {{SPECSFY_BIN}} tasks next <spec> --project {{PROJECT_DIR}} --json
   ```

2. Descubra quem executa:

   ```bash
   {{SPECSFY_BIN}} agents resolve <spec> --task <T000> --project {{PROJECT_DIR}} --json
   ```

3. Marque o início (abre a entrada de tempo):

   ```bash
   {{SPECSFY_BIN}} tasks status <spec> <T000> in_progress --project {{PROJECT_DIR}}
   ```

4. Abra o agente devolvido pelo `agents resolve` numa aba do Herdr, pela skill
   `specsfy-herdr`, com a tarefa, o escopo de arquivos e a ordem de seguir o
   TDD da spec (teste vermelho antes do código).
5. Leia a tela até o fim. Revise o diff (`git diff --stat` e o diff dos
   arquivos citados) contra a tarefa e as regras de `.specsfy/RULES.md`.
6. Rode os testes:

   ```bash
   {{SPECSFY_BIN}} test --project {{PROJECT_DIR}} --json
   ```

7. Com teste verde e diff conferido, marque a tarefa e o item da checklist:

   ```bash
   {{SPECSFY_BIN}} tasks check <spec> <T000> --project {{PROJECT_DIR}}
   {{SPECSFY_BIN}} tasks status <spec> <T000> done --project {{PROJECT_DIR}}
   ```

8. Se travar, registre a flag com o motivo e devolva a tarefa:

   ```bash
   {{SPECSFY_BIN}} tasks flag <spec> <T000> --text "<motivo>" --project {{PROJECT_DIR}}
   ```

Você não faz commit, push, tag nem release: isso fica com a pessoa.
