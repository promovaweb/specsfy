---
name: specsfy-agent-memory
description: Reads and updates persistent agent memory files (memory/project.md, memory/user.md, memory/log/YYYY-MM-DD.md) for project example via Specsfy MCP. Use at the start and end of meaningful sessions and proactive runs.
---

# Agent Memory Protocol

Project: `example` (`/home/luizeof/hub/specsfy/example`).

Each agent keeps its own local memory inside `.specsfy/agents/<agent>/memory/`.

## Memory Files

- `memory/project.md`: durable project facts, architectural constraints, naming conventions, recurring pitfalls, and approved decisions relevant to this agent.
- `memory/user.md`: user preferences, tone, review habits, priority signals, and recurring instructions.
- `memory/log/YYYY-MM-DD.md`: chronological log of sessions, checklist runs, findings, proposals, and open follow-ups for that date.

## Rules

1. **Read before acting.** Load `memory/project.md`, `memory/user.md`, and today's `memory/log/YYYY-MM-DD.md` (if present) at the start of a session to avoid repeating past mistakes or asking answered questions.
2. **Write via MCP.** Persist updates using the `agents_memory_write` MCP tool rather than inventing ad-hoc files outside `memory/`.
3. **Keep it concise and factual.** Record verified facts with dates and source references (spec ID, file path, decision date). Prune obsolete notes when superseding them.
4. **Never store secrets.** Never write credentials, tokens, passwords, or private `.env` values into memory files (remember that `memory.git` in `config.yaml` may be enabled by the user).
5. **Log proactive runs.** Append a short entry to `memory/log/YYYY-MM-DD.md` after every cron or event-triggered run with the run ID and outcome.
