---
name: specsfy-revisor-checklist
description: Weekday quality and review-queue checklist for the revisor agent in project example, checking pending reviews, failed gates, missing task evidence, and deliverable consistency. Use on cron specsfy-revisor-weekday or on demand.
---

# Weekday Checklist: Revisor

Project `example` (`/home/luizeof/hub/specsfy/example`). Execute all items in order and report in the project's language.

## Before Starting

1. Start the run with `findings_run` (`agent: "revisor"`, `checklist: "weekday"`, `checked: 4`).
2. List open findings via `findings_list` (`agent: "revisor"`, `status: "open"`) to avoid duplicates.

## Items

### 1. Pending reviews on specs and deliverables

Inspect `specs_list` and `spec_reviews`.
Specs waiting in review without a recorded verdict for more than 2 days become a `medium` finding citing the spec ID.

### 2. Failed or stale four-act gates

Run `specs_gate` and `verify`.
Any failing gate (`gate_spec`, `gate_mockup`, `gate_tasks`, `gate_acceptance`, `gate_evidence`, `gate_trace`) becomes a `high` finding with the spec ID and failing check.

### 3. Completed tasks without evidence

Inspect `tasks_status` and `gate_evidence` for active specs.
Any task marked `done` without test/verification evidence becomes a `medium` finding citing the spec and task ID.

### 4. Text, copy, and rules consistency

Check recent diffs (`git diff` / `git log -n 5 --stat`) against `.specsfy/RULES.md`, brand voice (`.specsfy/brand.json`), and `spec.json`.
Violations or regressions become a `low` or `medium` finding with exact `file:line`.

## Finish

Log findings via `findings_add` (`agent: "revisor"`, `area: "project"`, `run: <run-id>`). Never edit files directly; submit concrete fix suggestions via `proposals_create` or review comments. Update `memory/log/YYYY-MM-DD.md` and report in the project language.
