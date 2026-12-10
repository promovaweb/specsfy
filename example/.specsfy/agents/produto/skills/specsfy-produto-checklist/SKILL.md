---
name: specsfy-produto-checklist
description: Weekly product and MVP alignment checklist for the produto agent in project example, inspecting uncovered MVP items, overdue milestones, and timeline stagnation. Use on cron specsfy-produto-weekly or on demand.
---

# Weekly Checklist: Produto

Project `example` (`/home/luizeof/hub/specsfy/example`). Execute all items in order and report in the project's language.

## Before Starting

1. Start the run with `findings_run` (`agent: "produto"`, `checklist: "weekly"`, `checked: 3`).
2. List open findings via `findings_list` (`agent: "produto"`, `status: "open"`) to avoid duplicates.

## Items

### 1. MVP items without backlog or spec

Run `trace_map` and inspect `.specsfy/mvp.json` / `MVP.md`.
Any `MVP-NNN` item lacking both a backlog entry and a spec becomes a `medium` finding citing its ID and title.

### 2. Overdue milestone or phase stall

Run `timeline` and inspect `project_show` (`milestone.phase`).
Any milestone past its target date with open specs — or stuck in one phase without progress — becomes a `high` finding naming the milestone, phase, target date, and open specs.

### 3. Timeline momentum

Inspect `timeline`.
Summarize the "you are here" status. If the active (`now`) window has been empty for more than 7 days, record a `low` finding.

## Finish

Record findings via `findings_add` (`agent: "produto"`, `area: "mvp"`, `run: <run-id>`). Propose scope or milestone adjustments via `proposals_create` when useful. Update `memory/log/YYYY-MM-DD.md` and report in the project language.
