---
name: specsfy-arquitetura-checklist
description: Weekly backend architecture checklist for the arquitetura agent in project example, checking outdated dependencies, untested routes, RULES.md compliance, and API contract alignment. Use on cron specsfy-arquitetura-weekly or on demand.
---

# Weekly Checklist: Arquitetura

Project `example` (`/home/luizeof/hub/specsfy/example`). Execute all items in order and report in the project's language.

## Before Starting

1. Start the run with `findings_run` (`agent: "arquitetura"`, `checklist: "weekly"`, `checked: 4`).
2. List open findings via `findings_list` (`agent: "arquitetura"`, `status: "open"`) to avoid duplicates.

## Items

### 1. Outdated direct dependencies

Use only the package managers declared in `.specsfy/STACK.md` (`composer outdated --direct --format=json`, `npm outdated --json`, `bun outdated`, `go list -m -u all`, or `cargo outdated`).
Direct dependency a major version behind becomes a `low` finding; an EOL/unsupported version becomes `medium`.

### 2. Routes without tests

Run `context_inspect` and `compare_routes`, then verify test coverage for declared endpoints.
Any route without a matching test becomes a `medium` finding citing method, path, and route file.

### 3. Violations of `.specsfy/RULES.md`

Read `.specsfy/RULES.md` and check verifiable rules across the codebase.
Each violation becomes a `medium` finding citing the rule and `file:line`.

### 4. API & queue contract drift

Check `backend_contract` against `spec.json` (`API-NNN`, `JOB-NNN`).
Implemented endpoints or jobs missing from `spec.json` (or declared in `spec.json` but divergent in code) become a `medium` finding.

## Finish

Log findings via `findings_add` (`agent: "arquitetura"`, `area: "system"`, `run: <run-id>`). Propose refactorings via `proposals_create` without editing directly. Update `memory/log/YYYY-MM-DD.md` and report in the project language.
