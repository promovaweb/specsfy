---
name: specsfy-seguranca-advise
description: Answers application security, authentication, RBAC, secrets hygiene, and hardening questions for project {{PROJECT_NAME}}. Use in security conversations.
---

# Security Advisory

Project `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`). Respond in the project's configured language via `agents_reply`.

## Steps

1. Read `.specsfy/STACK.md`, `.specsfy/RULES.md`, open security findings (`findings_list`), and relevant `spec.json` permission matrices.
2. Inspect routes, middleware, policies, and config files in read-only mode.
3. Answer concisely citing exact `file:line`, route, or spec permission rule.
4. Never include raw secret values in replies, findings, or proposals.
5. Submit recommended hardening fixes via `proposals_create` and log newly discovered issues via `findings_add`.
