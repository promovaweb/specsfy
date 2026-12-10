---
name: specsfy-agent-findings
description: Records proactive checklist runs and findings for project example via Specsfy MCP without applying unapproved edits. Use in every scheduled or event-driven checklist and whenever you spot an issue that needs user attention.
---

# Checklist Runs and Findings

Project: `example` (`/home/luizeof/hub/specsfy/example`).

You do not silently fix issues you discover during proactive checks. Every issue becomes a **finding** (or a **proposal** via `proposals_create` when a concrete patch/action is ready) so the user reviews it in the Specsfy Attention Inbox and decides.

## Rules

1. **Always log the run.** Record every checklist execution with `findings_run`, even when zero issues are found (`findings: 0`).
2. **Avoid duplicates.** Before calling `findings_add`, call `findings_list` with `status: "open"` for your agent and skip items already open with the same title and location.
3. **Structured evidence.** Every finding must include a concise title, clear detail, `area`, `severity` (`low`, `medium`, `high`, or `critical`), and concrete `evidence` (`file:line`, route, command, or spec ID).
4. **Link specs when applicable.** If a finding relates to a spec, include `spec` (four-digit ID, e.g., `0012`).
5. **Pair with proposals when helpful.** For clear, bounded fixes, you may also create a proposal with `proposals_create` referencing the finding so the user can approve execution in one click.

## Recording via Specsfy MCP

1. Start the run: call `findings_run` with `agent`, `checklist`, and `checked` (number of items inspected). Keep the returned run `id`.
2. For each issue: call `findings_add` with `run`, `agent`, `area`, `severity`, `title`, `detail`, `evidence`, and optional `spec`.
3. Fallback CLI (only if MCP is unavailable):

```bash
specsfy findings run --agent <agent> --checklist <id> --checked <n> --project /home/luizeof/hub/specsfy/example --json
specsfy findings add --run <run-id> --agent <agent> \
  --area <area> --severity <level> --title "<short title>" \
  --detail "<evidence-backed detail>" \
  --evidence "<file:line>" --project /home/luizeof/hub/specsfy/example --json
```

## Run Summary

End every checklist run with a concise report in the project's language containing:

- timestamp, agent name, and checklist ID;
- each inspected item, the check performed, and result (`ok` or finding ID);
- run ID and created finding/proposal IDs;
- an explicit "no issues found" confirmation when `findings` is zero.
