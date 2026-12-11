# Memory — suporte

Local persistent memory for the `suporte` agent in `.specsfy/agents/suporte/memory/`.

## Files

- `memory/project.md` — Frequent end-user questions, approved support macros, known limitations, and KB structure.
- `memory/user.md` — Support tone, escalation rules, and SLA conventions.
- `memory/log/YYYY-MM-DD.md` — Daily log of drafted support replies, FAQ proposals, and KB gap findings.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets. Update via `agents_memory_write`.
