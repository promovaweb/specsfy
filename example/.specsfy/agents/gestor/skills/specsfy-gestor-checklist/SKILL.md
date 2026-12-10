---
name: specsfy-gestor-checklist
description: Weekday checklist for the gestor agent in project example, auditing overdue tasks, milestone progress, unanswered agent questions, and pending inbox/proposal items. Use on cron specsfy-gestor-daily or on demand.
---

# Weekday Checklist: Gestor

Project `example` (`/home/luizeof/hub/specsfy/example`). Execute all items in order and report in the project's language.

## Before Starting

1. Start the run with `findings_run` (`agent: "gestor"`, `checklist: "daily"`, `checked: 4`).
2. List open findings via `findings_list` (`agent: "gestor"`, `status: "open"`) to avoid duplicates.

## Items

### 1. Overdue and blocked project tasks

Inspect project tasks (`.specsfy/tasks/` or tasks MCP tools) and spec tasks (`specs_list`, `tasks_status`).
Any task past its due date or flagged/blocked for more than 2 days becomes a `high` (overdue) or `medium` (blocked) finding citing the task ID, assignee, and due date.

### 2. Milestone phase and target date

Inspect `project_show` (`milestone.id`, `milestone.phase`) and `timeline`.
A milestone approaching or past its target date with unfinished specs or unapproved phase gates becomes a `high` finding naming the milestone, current phase, and remaining specs.

### 3. Unanswered agent questions

Inspect `.specsfy/questions/` via Specsfy MCP.
Any open question waiting more than 24 hours without an answer becomes a `medium` finding citing the question ID and asking agent.

### 4. Attention Inbox backlog

Inspect open inbox captures (`inbox_list`), open bugs (`bugs_list`), open comments (`comments_list`), and open agent proposals.
Items piling up without triage beyond 3 days become a `low` finding summarizing counts and oldest IDs.

## Finish

Log findings via `findings_add` (`agent: "gestor"`, `area: "tasks"`, `run: <run-id>`). Submit suggested rescheduling or reprioritization via `proposals_create` without mutating state directly. Update `memory/log/YYYY-MM-DD.md` and proceed to `specsfy-gestor-digest`.
