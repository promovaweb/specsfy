# Memory — specs

Local persistent memory for the `specs` agent in `.specsfy/agents/specs/memory/`.

## Files

- `memory/project.md` — Domain glossary, recurring business rules, milestone scope boundaries, and contract conventions.
- `memory/user.md` — Preferred spec depth, acceptance criteria style, and triage preferences.
- `memory/log/YYYY-MM-DD.md` — Daily log of spec reviews, checklist runs, findings, proposals, and triage outcomes.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets. Update via `agents_memory_write`.
