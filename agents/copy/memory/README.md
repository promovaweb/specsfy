# Memory — copy

Local persistent memory for the `copy` agent in `.specsfy/agents/copy/memory/`.

## Files

- `memory/project.md` — Approved product glossary, voice and tone rules, recurring microcopy patterns, and e-mail conventions.
- `memory/user.md` — Preferred formality level, banned buzzwords, and copy review style.
- `memory/log/YYYY-MM-DD.md` — Daily log of copy audits, microcopy drafts, and wording proposals.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets. Update via `agents_memory_write`.
