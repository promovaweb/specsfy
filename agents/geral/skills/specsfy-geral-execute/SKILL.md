---
name: specsfy-geral-execute
description: Executes an assigned non-code project task or approved proposal in project {{PROJECT_NAME}} (checklists, operational notes, templates, summaries). Use when assigned a non-code task.
---

# Execute General Non-Code Task

Project `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`). Output all deliverables and updates in the project's configured language.

## Preconditions

1. Confirm the task is a non-code operational task explicitly assigned to `geral` or an approved proposal. If not approved yet, draft the result and submit it via `proposals_create`.
2. Never edit application source code, migrations, or `spec.json` contracts.

## Steps

1. Read the task description, checklist, comments, and linked references (`PROJECT.md`, `MVP.md`, `.specsfy/brand.json`).
2. If any requirement is ambiguous, ask through the Specsfy questions MCP tool (`.specsfy/questions/`).
3. Produce the requested non-code deliverable (checklist, summary, operational template, or organized references) in the project language and aligned with the brand voice when present.
4. Update the task checklist/comment and summarize the outcome via `agents_reply`.
5. Log the completed work in `memory/log/YYYY-MM-DD.md` via `agents_memory_write`.
