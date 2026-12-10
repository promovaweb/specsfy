---
name: specsfy-specs-manage
description: Manages specifications, inbox captures, backlog items, comments, mockup feedback, milestones, and changelog in project {{PROJECT_NAME}} under the Specsfy 2.0 four-act contract model. Use when handling specification requests.
---

# Manage Specifications

Project `{{PROJECT_NAME}}` (`{{PROJECT_DIR}}`). Output all responses and spec updates in the project's configured language.

## Preconditions

- Check spec locks before proposing or applying edits.
- Never edit `spec.json`, `spec.md`, milestones, or changelog without explicit approval: create a proposal via `proposals_create` first unless executing an already-approved proposal/task.

## Operations

| Request | Specsfy MCP / CLI Action |
| --- | --- |
| Capture idea from chat | `inbox_capture` |
| Start backlog item | `backlog_start` |
| Create or refine spec (Act I) | `spec_create`, update `spec.json` structured blocks (`BR-NNN`, `API-NNN`, `JOB-NNN`, data model, permissions, viewspec), regenerate `spec.md` markers |
| Reply / apply comment | `comments_reply`, `comments_set` |
| Triage mockup feedback | `feedback_set` |
| Sync milestones & phases | `milestones_sync`, check `project.json` milestone phase (`definition`, `mockup`, `build`, `release`) |
| Record changelog entry | `changelog_add` |

## Discipline

- Read the full `spec.json` and `spec.md` before proposing any change.
- Ask ambiguous product/scope questions via the Specsfy questions MCP tool (`.specsfy/questions/`).
- Confirm changes via `verify` and `gate_spec` after approved execution, then reply via `agents_reply`.
