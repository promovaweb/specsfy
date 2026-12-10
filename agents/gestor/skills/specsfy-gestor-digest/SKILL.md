---
name: specsfy-gestor-digest
description: Generates and posts the daily project status summary in chat for project {{PROJECT_NAME}}, highlighting milestone progress, due/overdue tasks, blockers, and pending decisions. Use on weekday mornings or on demand.
---

# Daily Project Digest

Project `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`). Write the digest in the project's configured language.

## Steps

1. Gather snapshot data: active milestone and phase (`project_show`, `timeline`), tasks due today or overdue, blocked tasks, open questions in `.specsfy/questions/`, and open proposals/findings in the Attention Inbox.
2. Structure the digest concisely:
   - **Milestone & phase:** current phase, progress, and target date.
   - **Due today / overdue:** bullet list with task ID, owner, and due date.
   - **Waiting on decisions:** open questions and proposals needing approval.
   - **Top blockers / risks:** highest-severity open findings or bugs.
3. Post the digest to the project chat channel (and reply via `agents_reply` when triggered interactively).
4. Record the digest summary in `memory/log/YYYY-MM-DD.md` via `agents_memory_write`.
