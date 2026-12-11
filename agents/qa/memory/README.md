# Memory — qa

Local persistent memory for the `qa` agent in `.specsfy/agents/qa/memory/`.

## Files

- `memory/project.md` — Critical user journeys, recurring regression hotspots, test commands, and known flaky tests.
- `memory/user.md` — Risk tolerance, release quality bar, and preferred bug report format.
- `memory/log/YYYY-MM-DD.md` — Daily log of exploratory passes, acceptance audits, regression findings, and filed bugs.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets. Update via `agents_memory_write`.
