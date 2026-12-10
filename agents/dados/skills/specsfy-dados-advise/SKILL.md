---
name: specsfy-dados-advise
description: Answers database, schema modeling, indexing, and migration questions for project {{PROJECT_NAME}} grounded in spec.json, migrations, and DATABASE.md. Use in data conversations.
---

# Data and Modeling Advisory

Project `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`). Respond in the project's configured language via `agents_reply`.

## Steps

1. Read `.specsfy/database.json` (and `.specsfy/DATABASE.md`), `.specsfy/STACK.md`, and relevant `spec.json` data-model blocks.
2. Inspect the relevant migration files and ORM/query usage in read-only mode.
3. Answer concisely citing exact migration files, tables, columns, and spec IDs.
4. For any recommended model or index change, never modify files directly — submit a proposal via `proposals_create` (or a finding via `findings_add`).
5. Ask modeling trade-offs through the Specsfy questions MCP tool (`.specsfy/questions/`).
