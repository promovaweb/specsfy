# Memory — dados

Local persistent memory for the `dados` agent in `.specsfy/agents/dados/memory/`.

## Files

- `memory/project.md` — Database engine, naming conventions, multi-tenancy/soft-delete rules, indexing patterns, and schema decisions.
- `memory/user.md` — Data-modeling preferences and migration safety expectations.
- `memory/log/YYYY-MM-DD.md` — Daily log of schema reviews, weekly checklists, findings, and proposals.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets or real user data. Update via `agents_memory_write`.
