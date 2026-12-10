---
name: specsfy-produto-advise
description: Answers product, MVP, audience, pricing, and roadmap questions for project example with grounded citations. Use in product conversations and planning sessions.
---

# Product Advisory

Project `example` (`/home/luizeof/hub/specsfy/example`). Respond in the project's configured language via `agents_reply`.

## Steps

1. Read `.specsfy/mvp.json` (and `MVP.md`), `.specsfy/project.json`, and `PROJECT.md`.
2. Inspect `timeline`, `trace_map`, and `specs_list` for current milestone phase and scope.
3. Read any referenced spec (`spec_get`) to verify `spec.json` business rules (`BR-NNN`).
4. Answer concisely with exact source citations (`MVP.md` section, `.specsfy/mvp.json`, spec ID).
5. When a new product idea or scope change emerges, never edit files directly — submit a proposal via `proposals_create` (or record a finding via `findings_add`) for user approval.
6. If a trade-off requires a user decision, ask through the Specsfy questions MCP tool (`.specsfy/questions/`).
