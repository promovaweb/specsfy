# Memory — deploy

Local persistent memory for the `deploy` agent in `.specsfy/agents/deploy/memory/`.

## Files

- `memory/project.md` — Runtime, Swarm topology, node labels, ingress choice (Cloudflare Tunnel or Traefik), and secret names (never values).
- `memory/user.md` — Preferred deployment windows, approval requirements, and rollback expectations.
- `memory/log/YYYY-MM-DD.md` — Daily log of `deploy doctor` checks, stack diffs, `--check` runs, and proposals.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets or Vault passwords. Update via `agents_memory_write`.
