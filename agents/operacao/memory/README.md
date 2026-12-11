# Memory — operacao

Local persistent memory for the `operacao` agent in `.specsfy/agents/operacao/memory/`.

## Files

- `memory/project.md` — Local server ports, Docker/Compose topology, runtime versions, and recurring environment quirks.
- `memory/user.md` — Preferred hosting/deploy setup, alert thresholds, and local dev workflow.
- `memory/log/YYYY-MM-DD.md` — Daily log of health checks, log diagnostics, and operational proposals.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets. Update via `agents_memory_write`.
