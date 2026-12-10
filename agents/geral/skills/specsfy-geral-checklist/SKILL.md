---
name: specsfy-geral-checklist
description: Weekly non-code operational hygiene checklist for the geral agent in project {{PROJECT_NAME}}, inspecting stalled general tasks, unindexed attachments/references, and launch checklists. Use on cron specsfy-geral-weekly or on demand.
---

# Weekly Checklist: Geral

Project `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`). Execute all items in order and report in the project's language.

## Before Starting

1. Start the run with `findings_run` (`agent: "geral"`, `checklist: "weekly"`, `checked: 3`).
2. List open findings via `findings_list` (`agent: "geral"`, `status: "open"`) to avoid duplicates.

## Items

### 1. Stalled or unassigned non-code project tasks

Inspect project tasks (`.specsfy/tasks/`).
Any non-code task unassigned or stuck in progress for more than 5 days becomes a `low` or `medium` finding citing the task ID and title.

### 2. Unlinked or oversized attachments and references

Inspect project attachments and references (noting the 5 MB Git LFS threshold).
Any orphaned attachment, missing reference description, or file above 5 MB without Git LFS tracking becomes a `low` finding citing the path.

### 3. Open operational checklists

Check open checklists on milestone/launch tasks.
Unchecked prerequisite items close to a milestone target date become a `medium` finding citing the task ID and unchecked items.

## Finish

Log findings via `findings_add` (`agent: "geral"`, `area: "tasks"`, `run: <run-id>`). Submit concrete cleanups via `proposals_create` rather than editing directly. Update `memory/log/YYYY-MM-DD.md` and report in the project language.
