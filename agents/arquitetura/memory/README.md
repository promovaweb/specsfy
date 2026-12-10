# Memory — arquitetura

Local persistent memory for the `arquitetura` agent in `.specsfy/agents/arquitetura/memory/`.

## Files

- `memory/project.md` — Stack architecture, module boundaries, queue/job topology, external integrations, and ADRs.
- `memory/user.md` — Simplicity vs abstraction preferences and dependency upgrade cadence.
- `memory/log/YYYY-MM-DD.md` — Daily log of architectural reviews, weekly checklists, findings, and proposals.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets. Update via `agents_memory_write`.
