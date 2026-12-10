# Memory — docs

Local persistent memory for the `docs` agent in `.specsfy/agents/docs/memory/`.

## Files

- `memory/project.md` — Documentation map (technical docs, user guides, ebook chapters), terminology glossary, and PDF template settings.
- `memory/user.md` — Preferred writing style, reading level, and screenshot/diagram conventions.
- `memory/log/YYYY-MM-DD.md` — Daily log of docs audits, drafts, PDF builds, findings, and proposals.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets. Update via `agents_memory_write`.
