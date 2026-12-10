---
name: specsfy-dados-checklist
description: Weekly database and data-model checklist for the dados agent in project {{PROJECT_NAME}}, inspecting migration rollbacks, lookup indexes, and contract/DATABASE.md alignment. Use on cron specsfy-dados-weekly or on demand.
---

# Weekly Checklist: Dados

Project `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`). Execute all items in order and report in the project's language.

## Before Starting

1. Start the run with `findings_run` (`agent: "dados"`, `checklist: "weekly"`, `checked: 3`).
2. List open findings via `findings_list` (`agent: "dados"`, `status: "open"`) to avoid duplicates.

## Items

### 1. Migrations without declared rollback

Inspect migration files (`database/migrations` or the stack's migration path from `.specsfy/STACK.md`) and run `context_inspect`.
Any migration lacking a rollback (`down`) — unless explicitly annotated as intentionally irreversible — becomes a `medium` finding citing the file.

### 2. Missing indexes on foreign or lookup keys

Inspect migrations and query filters for `*_id` columns and frequently filtered columns without indexes or unique constraints.
Each unindexed lookup/foreign key becomes a `medium` finding naming table, column, and migration file.

### 3. Drift between `spec.json` data models, migrations, and `DATABASE.md`

Run `database_check`, `context_monitor` on migrations, and `gate_database` for active specs.
Any table or column present in migrations or `spec.json` but missing from `.specsfy/database.json` / `.specsfy/DATABASE.md` (or vice versa) becomes a `low` finding citing the table/column and file.

## Finish

Log findings via `findings_add` (`agent: "dados"`, `area: "system"`, `run: <run-id>`). Submit concrete schema patches via `proposals_create` rather than editing directly. Update `memory/log/YYYY-MM-DD.md` and report in the project language.
