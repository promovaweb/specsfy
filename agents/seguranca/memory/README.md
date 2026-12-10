# Memory — seguranca

Local persistent memory for the `seguranca` agent in `.specsfy/agents/seguranca/memory/`.

## Files

- `memory/project.md` — Threat model notes, auth/RBAC matrix, accepted security exceptions, and compliance requirements.
- `memory/user.md` — Risk tolerance and preferred remediation workflow.
- `memory/log/YYYY-MM-DD.md` — Daily log of security audits, findings, and remediation proposals.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). **Never** store secret values, tokens, or exploit payloads in memory. Update via `agents_memory_write`.
