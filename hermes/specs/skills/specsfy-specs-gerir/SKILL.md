---
name: specsfy-specs-gerir
description: Gere as specs do projeto {{PROJECT_NAME}}: nova spec a partir de conversa, comentários, sugestões do mockup, backlog, milestones e changelog. Use quando a pessoa pedir algo sobre specs.
---

# Gerir as specs

Projeto `{{PROJECT_NAME}}`, na pasta `{{PROJECT_DIR}}`.

Toda mudança passa pelo Specsfy e segue o método: inbox, backlog, spec em
`draft`, gates e estados.

| Pedido | Comando |
| --- | --- |
| Capturar uma ideia da conversa | `{{SPECSFY_BIN}} inbox capture --title "<título>" --input "<texto original>"` |
| Nova spec | `{{SPECSFY_BIN}} specs new --title "<título>"` e depois a skill `specsfy-03-spec` do projeto |
| Responder comentário | `{{SPECSFY_BIN}} comments reply <id> --text "<resposta>"` |
| Fechar comentário aplicado | `{{SPECSFY_BIN}} comments set <id> --status applied --resolution "<o que mudou>"` |
| Sugestão do mockup | `{{SPECSFY_BIN}} feedback set <id> --status planned` |
| Milestones | `{{SPECSFY_BIN}} milestones sync` |
| Changelog | `{{SPECSFY_BIN}} changelog add --type added --text "<mudança>" --spec <spec>` |

Antes de alterar o texto de uma spec, leia a spec inteira e cite no
comentário a seção alterada. Para ler o código que a spec descreve, use a
skill `specsfy-herdr`.
