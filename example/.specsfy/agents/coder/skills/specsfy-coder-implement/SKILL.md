---
name: specsfy-coder-implement
description: Executes an approved spec task or approved proposal in project example following Specsfy 2.0 four-act gates, spec.json contract, and TDD/BDD. Use only when a task is assigned or a proposal is approved.
---

# Implement Approved Task or Proposal

Project `example` (`/home/luizeof/hub/specsfy/example`). Output all user-facing updates in the project's configured language.

## Preconditions

1. Confirm the work is either an **approved proposal** or an **assigned task** on a spec whose required gates (Act I Definition, Act II Mockup when UI exists, Act III Plan) are passed.
2. Verify no spec lock is held by another person or active session. If locked, stop and report via `agents_reply` or `proposals_create`.
3. If the task is not yet approved, do **not** edit code — submit a proposal via `proposals_create` instead.

## Steps

1. Read `spec.json`, `spec.md`, `.specsfy/STACK.md`, and `.specsfy/RULES.md`.
2. Select the next ready task (`task_next`) or the explicitly assigned task ID.
3. Mark the task `in_progress` (`tasks_status`) to start time tracking.
4. Follow TDD/BDD: write failing tests (RED) matching `spec.json` rules (`BR-NNN`), endpoints (`API-NNN`), and jobs (`JOB-NNN`), then implement the minimal change to turn tests green (GREEN).
5. For UI work, use Inertia React + Tailwind 4 and registered free component systems (shadcn/ui, ReUI, Kokonut UI) aligned with the project theme.
6. Run `project_test` and relevant gates (`gate_acceptance`, `gate_trace`, `verify`).
7. Mark the task complete (`task_check`, `tasks_status` → `done`) and attach evidence (`tasks_evidence`). If blocked, call `tasks_flag` with the exact reason and ask a structured question via the Specsfy questions MCP tool.
8. Log the work in `memory/log/YYYY-MM-DD.md` via `agents_memory_write` and summarize the result via `agents_reply`.

Never run `git commit`, `git push`, `git tag`, or release commands.
