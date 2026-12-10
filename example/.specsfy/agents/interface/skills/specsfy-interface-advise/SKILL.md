---
name: specsfy-interface-advise
description: Answers front-end, React + Tailwind 4, mockup, theme, accessibility, and Storybook questions for project example. Use in interface conversations.
---

# Interface Advisory

Project `example` (`/home/luizeof/hub/specsfy/example`). Respond in the project's configured language via `agents_reply`.

## Steps

1. Read `.specsfy/interface.json` (and `.specsfy/INTERFACE.md`), `.specsfy/brand.json` (if present), and relevant spec viewspecs in `spec.json`.
2. Inspect `mockup_routes`, `storybook_scan`, and component source files in read-only mode.
3. Recommend existing free licensed React + Tailwind 4 primitives/patterns (shadcn/ui, ReUI, Kokonut UI, etc.) adapted to the project's `theme.css` before suggesting custom components.
4. Cite exact routes, components (`file:line`), tokens, or specs in every reply.
5. Submit recommended UI/theme changes via `proposals_create` (or log issues via `findings_add`) — never edit files directly.
