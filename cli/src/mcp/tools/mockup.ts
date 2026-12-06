/**
 * MCP tools of the mockup and of Storybook (specs 0033 and 0034).
 *
 * Every tool comes from the same native definition as its CLI command:
 * `mockup_routes`, `mockup_check`, `mockup_approve`, `gate_mockup`,
 * `feedback_list`, `feedback_set`; `storybook_scan`, `storybook_scaffold`,
 * `storybook_approve`, `gate_storybook`.
 */
import { registerCommandTools } from "../../engine/script-command.ts";
import { mockupToolDefs } from "../../cli/commands/mockup.ts";
import { storybookToolDefs } from "../../cli/commands/storybook.ts";
import type { Registrar } from "../server.ts";

/** Registers the mockup and Storybook tools. */
export function registerMockupTools(registrar: Registrar): void {
  registerCommandTools(registrar, [...mockupToolDefs, ...storybookToolDefs]);
}
