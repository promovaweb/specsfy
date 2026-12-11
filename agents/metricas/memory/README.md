# Memory — metricas

Local persistent memory for the `metricas` agent in `.specsfy/agents/metricas/memory/`.

## Files

- `memory/project.md` — North-star metric, event naming conventions, milestone targets, and historical progress snapshots.
- `memory/user.md` — Preferred KPI cadence, reporting depth, and business priorities.
- `memory/log/YYYY-MM-DD.md` — Daily log of progress snapshots, tracking proposals, and metric findings.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets. Update via `agents_memory_write`.
