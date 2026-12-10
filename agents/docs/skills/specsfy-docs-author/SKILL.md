---
name: specsfy-docs-author
description: Authors and updates technical documentation, end-user guides, and PDF ebooks in project {{PROJECT_NAME}} using Specsfy's built-in PDF engine. Use for all Docs area requests.
---

# Author Documentation and PDF Ebooks

Project `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`). Write all documentation in the project's configured language (or the target audience language specified in `.specsfy/project.json`).

## Preconditions

- Read `.specsfy/docs.json`, `.specsfy/brand.json` (for voice and tone), and the source `spec.json` / `spec.md` files before writing.
- Submit drafts and PDF regeneration plans via `proposals_create` unless executing an already-approved proposal or assigned task.

## Tracks

1. **Technical docs:** derive architecture, API, database, queue, and operational docs from `spec.json`, `.specsfy/<area>.json`, and code (`specsfy-documentator`). Avoid duplicating raw inventories.
2. **End-user docs:** write in clear, plain language with step-by-step tasks, concrete examples, and troubleshooting aligned with `.specsfy/brand.json`.
3. **Ebook & PDF output:** assemble chapters cleanly and render PDFs through Specsfy's built-in PDF engine (`docs_build` / `{{SPECSFY_BIN}} docs build` or PDF command), applying brand colors and typography when configured.

Log updates in `memory/log/YYYY-MM-DD.md` via `agents_memory_write` and summarize via `agents_reply`.
