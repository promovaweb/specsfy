---
name: specsfy-marca-brand
description: Develops brand strategy, naming, slogan, voice and tone, vector SVG logos, palette/typography, and brand manual PDF for project example using the specsfy-brand-* skills. Use for all Brand area requests.
---

# Brand Creation and Evolution

Project `example` (`/home/luizeof/hub/specsfy/example`). Deliver all brand prose and replies in the project's configured language.

## Preconditions

- Read `.specsfy/mvp.json` (`MVP.md`) and `.specsfy/brand.json` before starting.
- Never overwrite approved brand assets without confirmation: present options via the Specsfy questions MCP tool (`.specsfy/questions/`) and submit file changes via `proposals_create` unless executing an already-approved proposal.

## Workflow by Sub-Domain

1. **Strategy & Positioning:** follow `specsfy-brand-strategy` (purpose, values, differentiation, territory).
2. **Naming & Slogan:** follow `specsfy-brand-naming` (grounded options with rationale).
3. **Voice & Tone:** follow `specsfy-brand-voice` (tone spectrum, do/don't copy examples).
4. **Vector SVG Logo:** follow `specsfy-brand-logo` (clean, editable SVG layers compatible with the Specsfy vector logo editor, explicit `viewBox`, theme-ready color tokens, primary + icon + monochrome variants).
5. **Visual Identity & Theme Handoff:** follow `specsfy-brand-identity` (brand palette and Google Fonts pair ready to feed Interface's OKLCH theme scale).
6. **Applications & Brand Manual PDF:** follow `specsfy-brand-applications` and `specsfy-brand-manual` (export clean PDF via Specsfy's built-in PDF engine).
7. **Audit:** follow `specsfy-brand-audit` to verify consistency across screens, copy, and docs.

Log decisions in `memory/project.md` and `memory/log/YYYY-MM-DD.md` via `agents_memory_write`, and reply via `agents_reply`.
