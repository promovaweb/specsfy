---
name: specsfy-coder-checklist
description: Daily engineering checklist for the coder agent in project {{PROJECT_NAME}}, inspecting stalled tasks, open time entries, test suites, and contract drift. Use on cron specsfy-coder-daily or on demand.
---

# Daily Checklist: Coder

Project `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`). Execute all items in order and output the report in the project's configured language.

## Before Starting

1. Start the run with `findings_run` (`agent: "coder"`, `checklist: "daily"`, `checked: 4`).
2. Check existing open findings via `findings_list` (`agent: "coder"`, `status: "open"`) to avoid duplicates.

## Items

### 1. Stalled in-progress tasks

Inspect active specs and project tasks (`specs_list`, `spec_get`, `tasks_status`, `time_gaps`, and `git log --since="2 days ago" --oneline`).
Any task in `in_progress` without an open time entry and without commits for more than 2 days becomes a `medium` finding citing the spec and task ID.

### 2. Unclosed time entries

Run `time_gaps`. Any entry open for more than 8 hours becomes a `low` finding with the entry ID and suggested end time. Never close it unilaterally.

### 3. Project test suites

Run the project's configured test suite (`project_test`).
Failing tests become a `high` finding with failing test names and concise output; missing test commands become a `medium` finding. For clear bounded fixes, optionally attach a proposal via `proposals_create`.

### 4. Act III/IV drift against `spec.json`

Check `verify` and `backend_contract` / `compare_routes` for specs in Act IV.
Implemented routes, models, or behaviors that diverge from `spec.json` become a `medium` finding referencing the spec ID and affected files.

## Finish

Record every finding with `findings_add` (`agent: "coder"`, `area: "system"` or `"tests"`, `run: <run-id>`). Never edit project files directly during a checklist run. Log the run in `memory/log/YYYY-MM-DD.md` and present the report in the project language.
