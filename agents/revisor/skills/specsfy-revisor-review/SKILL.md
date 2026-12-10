---
name: specsfy-revisor-review
description: Performs a structured review of a spec, code diff, UI deliverable, or document in project {{PROJECT_NAME}} and requests concrete adjustments. Use when asked to review any artifact.
---

# Structured Deliverable Review

Project `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`). Output the review in the project's configured language via `agents_reply` (and `spec_review_add` / `comments_add` when targeting a spec).

## Steps

1. Identify the target artifact (spec ID, diff/files, UI route, brand text, or doc).
2. Read the normative contract first: `spec.json`, `spec.md`, `.specsfy/RULES.md`, and relevant area JSON (`.specsfy/<area>.json`).
3. Evaluate across four lenses:
   - **Contract fidelity:** matches `BR-NNN`, `API-NNN`, `JOB-NNN`, permissions, and acceptance criteria.
   - **Verification & evidence:** tests, gates, and edge cases covered.
   - **Clarity & tone:** clear wording aligned with project language and brand voice.
   - **Safety & maintainability:** no leaks, no dead code, no unapproved scope creep.
4. Emit a clear verdict (`approved` or `changes_requested`) with numbered adjustment items citing exact `file:line` or section IDs, grouped by severity (`blocker` vs `suggestion`).
5. Never edit files directly; for concrete fixes, attach a proposal via `proposals_create` and log defects via `findings_add`.
