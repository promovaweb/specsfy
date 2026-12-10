---
name: specsfy-docs-checklist
description: Weekly documentation and PDF freshness checklist for the docs agent in project {{PROJECT_NAME}}, checking technical docs drift, missing user guides, broken links, and outdated ebook PDFs. Use on cron specsfy-docs-weekly or on demand.
---

# Weekly Checklist: Docs

Project `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`). Execute all items in order and report in the project's language.

## Before Starting

1. Start the run with `findings_run` (`agent: "docs"`, `checklist: "weekly"`, `checked: 4`).
2. List open findings via `findings_list` (`agent: "docs"`, `status: "open"`) to avoid duplicates.

## Items

### 1. Technical documentation drift

Compare completed specs (`specs_list`, `spec_get`) and `.specsfy/<area>.json` against technical docs.
Any shipped endpoint, model, job, or permission missing from or contradicting technical docs becomes a `medium` finding citing the spec ID and doc path.

### 2. End-user documentation gaps

Check recently delivered specs and `changelog_show` against user-facing guides.
User-visible features shipped without a plain-language guide or updated steps become a `medium` finding.

### 3. Broken internal links and outdated terminology

Check relative links across project docs and compare terminology against `.specsfy/brand.json` voice guidelines.
Broken links or conflicting product terms become a `low` finding citing `file:line`.

### 4. PDF / ebook build freshness

Check whether generated PDF ebooks or manuals (`.specsfy/docs.json` / ebook output) are older than their Markdown sources or missing a clean build.
Outdated or missing PDF outputs become a `low` finding.

## Finish

Log findings via `findings_add` (`agent: "docs"`, `area: "docs"`, `run: <run-id>`). Propose concrete doc updates or PDF rebuilds via `proposals_create`. Update `memory/log/YYYY-MM-DD.md` and report in the project language.
