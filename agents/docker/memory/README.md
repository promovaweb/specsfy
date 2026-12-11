# Memory — docker

Local persistent memory for the `docker` agent in `.specsfy/agents/docker/memory/`.

## Files

- `memory/project.md` — Base images, target architectures, BuildKit cache strategy, runtime extensions, and image size baselines.
- `memory/user.md` — Preferred base image families (alpine/slim/distroless) and build conventions.
- `memory/log/YYYY-MM-DD.md` — Daily log of Dockerfile audits, layer inspections, and build error fixes.

## Versioning

Controlled by `memory.git` in `config.yaml` (`false` by default). Never store secrets or registry tokens. Update via `agents_memory_write`.
