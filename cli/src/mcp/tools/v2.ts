/**
 * MCP tools of the v2 data layer (specs 0026 to 0029 and 0039).
 *
 * Every tool comes from the same native definition as its CLI command, so
 * the two never diverge: `project_show`, `project_phase`, `project_init`;
 * `tasks_status`, `tasks_flag`, `spec_reviews`, `spec_review_add`;
 * `time_start`, `time_stop`, `time_add`, `time_fix`, `time_gaps`, `timesheet`;
 * `agents_show`, `agents_set`, `agents_override`, `agents_resolve`;
 * `comments_list`, `comments_add`, `comments_reply`, `comments_set`.
 */
import { registerCommandTools } from "../../engine/script-command.ts";
import { projectV2Defs } from "../../cli/commands/project-v2.ts";
import { lifecycleV2ToolDefs } from "../../cli/commands/lifecycle.ts";
import { timeToolDefs } from "../../cli/commands/time.ts";
import { agentsToolDefs } from "../../cli/commands/agents.ts";
import { commentsToolDefs } from "../../cli/commands/comments.ts";
import type { Registrar } from "../server.ts";

/** Registers the v2 tools. */
export function registerV2Tools(registrar: Registrar): void {
  registerCommandTools(registrar, [...projectV2Defs, ...lifecycleV2ToolDefs, ...timeToolDefs, ...agentsToolDefs, ...commentsToolDefs]);
}
