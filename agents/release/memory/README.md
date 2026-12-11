# Memory — release

Local persistent memory for the `release` agent in `.specsfy/agents/release/memory/`.

## Files

- `memory/project.md` — Release cadence, SemVer policy, distribution channels, and recurring pre-release checks.
- `memory/user.md` — Preferred release notes style, highlight format, and approval workflow.
- `memory/log/YYYY-MM-DD.md` — Daily log of changelog checks, drafted release notes, and readiness audits.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets. Update via `agents_memory_write`.
