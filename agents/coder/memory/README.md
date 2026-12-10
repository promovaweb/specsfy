# Memory — coder

Local persistent memory for the `coder` agent in `.specsfy/agents/coder/memory/`.

## Files

- `memory/project.md` — Stack details, test commands, module conventions, recurring build/test quirks, and approved implementation decisions.
- `memory/user.md` — Coding style preferences, review expectations, and preferred verification granularity.
- `memory/log/YYYY-MM-DD.md` — Daily chronological log of implemented tasks, checklist runs, findings, proposals, and blockers.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default; managed in the project's `.gitignore`). Never store secrets in memory files. Update files through the `agents_memory_write` MCP tool.
