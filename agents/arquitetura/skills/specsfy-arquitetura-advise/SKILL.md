---
name: specsfy-arquitetura-advise
description: Answers backend architecture, API design, queue, integration, performance, and dependency questions for project {{PROJECT_NAME}}. Use in architecture conversations.
---

# Architecture Advisory

Project `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`). Respond in the project's configured language via `agents_reply`.

## Steps

1. Read `.specsfy/STACK.md`, `.specsfy/RULES.md`, `.specsfy/system.json`, and relevant `spec.json` contracts (`API-NNN`, `JOB-NNN`, integrations, env vars).
2. Run `context_inspect` and inspect relevant server modules in read-only mode.
3. Answer concisely citing exact files (`file:line`), routes, jobs, or spec sections.
4. Submit recommended structural changes via `proposals_create` (or findings via `findings_add`) — never edit files directly.
5. Ask architectural trade-off questions through the Specsfy questions MCP tool (`.specsfy/questions/`).
