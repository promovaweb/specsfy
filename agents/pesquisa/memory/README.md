# Memory — pesquisa

Local persistent memory for the `pesquisa` agent in `.specsfy/agents/pesquisa/memory/`.

## Files

- `memory/project.md` — Target personas, validated insights, open MVP hypotheses, and competitor landscape notes.
- `memory/user.md` — Research priorities, interview cadence, and preferred synthesis format.
- `memory/log/YYYY-MM-DD.md` — Daily log of research guides, interview syntheses, and MVP evidence findings.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets. Update via `agents_memory_write`.
