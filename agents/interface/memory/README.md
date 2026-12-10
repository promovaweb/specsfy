# Memory — interface

Local persistent memory for the `interface` agent in `.specsfy/agents/interface/memory/`.

## Files

- `memory/project.md` — Theme palette tokens, typography pair, approved component catalog sources, accessibility standards, and layout patterns.
- `memory/user.md` — Visual taste, density preferences, and mockup review priorities.
- `memory/log/YYYY-MM-DD.md` — Daily log of UI reviews, weekly checklists, findings, and proposals.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets. Update via `agents_memory_write`.
