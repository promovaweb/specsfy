# Memory — guia

Local persistent memory for the `guia` agent in `.specsfy/agents/guia/memory/`.

## Files

- `memory/project.md` — Current project phase, active milestone, key panel routes, and recurring onboarding notes.
- `memory/user.md` — User familiarity level with Specsfy, preferred explanation depth, and recurring workflow questions.
- `memory/log/YYYY-MM-DD.md` — Daily log of onboarding guidance, readiness checks, and next-step recommendations.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets. Update via `agents_memory_write`.
