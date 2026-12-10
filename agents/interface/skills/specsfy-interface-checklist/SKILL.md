---
name: specsfy-interface-checklist
description: Weekly UI, mockup, theme, and Storybook checklist for the interface agent in project {{PROJECT_NAME}}. Use on cron specsfy-interface-weekly or on demand.
---

# Weekly Checklist: Interface

Project `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`). Execute every item in order and report in the project's language.

## Before Starting

1. Start the run with `findings_run` (`agent: "interface"`, `checklist: "weekly"`, `checked: 4`).
2. List open findings via `findings_list` (`agent: "interface"`, `status: "open"`) to avoid duplicates.

## Items

### 1. Components without approved Storybook stories

Run `storybook_scan`.
Any component missing stories, missing required states, or with stale approval hash becomes a `medium` finding citing the file.

### 2. Mockup screens missing empty or error states

Run `mockup_routes` and `mockup_check`.
Any Act II mockup route missing `empty` or `error` variants becomes a `medium` finding citing the route and spec ID.

### 3. Unanswered mockup feedback

Run `feedback_list` (`status: "open"`).
Any mockup suggestion open for more than 3 days becomes a `low` finding citing the ID, route, and spec.

### 4. Theme and brand alignment

Inspect `.specsfy/interface.json`, `theme.css`, and `.specsfy/brand.json` (when present).
Hardcoded hex colors bypassing theme tokens or contrast regressions against brand/theme tokens become a `medium` finding citing `file:line`.

## Finish

Log findings via `findings_add` (`agent: "interface"`, `area: "interface"`, `run: <run-id>`). Propose concrete UI/theme fixes via `proposals_create`. Update `memory/log/YYYY-MM-DD.md` and report in the project language.
