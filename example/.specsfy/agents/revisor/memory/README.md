# Memory — revisor

Local persistent memory for the `revisor` agent in `.specsfy/agents/revisor/memory/`.

## Files

- `memory/project.md` — Recurring review patterns, quality standards, known edge cases, and accepted exceptions.
- `memory/user.md` — Strictness preferences, tone expectations, and priority defect categories.
- `memory/log/YYYY-MM-DD.md` — Daily log of completed reviews, requested adjustments, findings, and proposals.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets. Update via `agents_memory_write`.
