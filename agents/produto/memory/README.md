# Memory — produto

Local persistent memory for the `produto` agent in `.specsfy/agents/produto/memory/`.

## Files

- `memory/project.md` — Product thesis, target segments, pricing assumptions, key metrics, and milestone priorities.
- `memory/user.md` — Founder/product owner preferences, risk tolerance, and release cadence.
- `memory/log/YYYY-MM-DD.md` — Daily log of product discussions, weekly checklists, findings, and proposals.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets. Update via `agents_memory_write`.
