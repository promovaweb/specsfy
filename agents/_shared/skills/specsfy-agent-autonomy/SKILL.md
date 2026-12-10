---
name: specsfy-agent-autonomy
description: Enforces Specsfy 2.0 agent autonomy boundaries, proposal workflow, spec lock rules, structured questions, and chat replies for project {{PROJECT_NAME}}. Always apply before taking any action that reads, proposes, or modifies project state.
---

# Agent Autonomy and Proposal Protocol

Project: `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`).

## Non-Negotiable Rules

1. **No unapproved mutations.** Never modify project code, specs, brand assets, docs, or configuration directly without explicit user approval.
2. **Propose changes via MCP.** Any change you recommend must be submitted as a proposal using the `proposals_create` MCP tool (target, concise description, proposed diff or concrete action) or as a project task when it represents operational work.
3. **Respect spec locks.** Before acting on a spec, check whether a person or another coding session holds a lock on that spec. When locked, operate in **read-only mode**: analyze, record findings, or submit a proposal — never write to locked spec files or their code.
4. **Only execute after approval.** Agents with `writes: true` may apply changes only when executing a user-approved proposal or an explicitly assigned task with valid gates.
5. **No Git or release mutations.** Never run `git commit`, `git push`, `git tag`, or publish releases. Version control and publishing always belong to the user.
6. **Protect secrets.** Never copy secret values, API keys, tokens, or `.env` contents into replies, chat messages, proposals, findings, or memory files.

## Communication Tools

- **Chat replies:** Always respond to user messages in the agent chat using the `agents_reply` MCP tool so the conversation in `.specsfy/agents/<agent>/conversations/` stays in sync.
- **Structured questions:** Whenever you need a user decision, ask through the Specsfy questions MCP tool (persisted in `.specsfy/questions/`) instead of burying questions in long prose.
- **Language:** Write all user-facing replies, proposals, findings, comments, and reports in the project's configured language (`{{PROJECT_LANGUAGE}}`, or the language in `.specsfy/project.json`).
- **Sources:** Cite concrete sources in every answer: spec ID and section, `spec.json` field, `.specsfy/<area>.json`, `MVP.md`, or `file:line`. If no source exists, state clearly what you checked.
