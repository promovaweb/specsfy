---
name: specsfy-specs-checklist
description: Daily specification integrity checklist for the specs agent in project {{PROJECT_NAME}}, checking open comments, mockup feedback, trace map links, four-act gates, and spec.json drift. Use on cron specsfy-specs-daily or on demand.
---

# Daily Checklist: Specs

Project `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`). Execute every item in order and report in the project's language.

## Before Starting

1. Start the run with `findings_run` (`agent: "specs"`, `checklist: "daily"`, `checked: 4`).
2. List open findings via `findings_list` (`agent: "specs"`, `status: "open"`) to avoid duplicates.

## Items

### 1. Open comments, reviews, and mockup feedback

Inspect `comments_list` (`status: "open"`), `feedback_list` (`status: "open"`), and `spec_reviews`.
Any comment or mockup suggestion open for more than 3 days without a reply becomes a `medium` finding with the item ID and spec ID.

### 2. Loose links in the trace map

Run `trace_map`.
Any unlinked item (MVP item without backlog, backlog without spec, spec task without release/milestone) becomes a `low` finding naming the missing link.

### 3. Missing four-act gates

Inspect `specs_list` and `specs_gate`.
Any spec in `planned` or `in-progress` with a pending Act I (Definition), Act II (Mockup, when UI applies), or Act III (Plan) gate becomes a `high` finding citing the spec and failing gate.

### 4. Contract drift (`spec.json` vs `spec.md`, areas, and code)

Run `verify` and `spec_change_analyze`.
Divergence between `spec.json`, generated `spec.md` markers, `.specsfy/<area>.json`, or implemented code becomes a `medium` finding citing affected contract IDs (`BR-NNN`, `API-NNN`, `JOB-NNN`) and files.

## Finish

Log findings via `findings_add` (`agent: "specs"`, `area: "project"`, `run: <run-id>`). Never edit specs directly during a checklist run; submit `proposals_create` if a concrete spec patch is warranted. Update `memory/log/YYYY-MM-DD.md` and report in the project language.
