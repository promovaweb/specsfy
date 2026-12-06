/**
 * MCP tools of the Hermes agents (spec 0042).
 *
 * Every tool comes from the same native definition as its CLI command:
 * `findings_add`, `findings_run`, `findings_list`, `findings_set`,
 * `herdr_layout`, `herdr_state` and `hermes_status`. Installing, updating
 * and removing profiles stay CLI only, behind a confirmation.
 */
import { registerCommandTools } from "../../engine/script-command.ts";
import { findingsToolDefs } from "../../cli/commands/findings.ts";
import { herdrToolDefs } from "../../cli/commands/herdr.ts";
import { hermesToolDefs } from "../../cli/commands/hermes.ts";
import type { Registrar } from "../server.ts";

/** Registers the findings, Herdr layout and Hermes status tools. */
export function registerHermesTools(registrar: Registrar): void {
  registerCommandTools(registrar, [...findingsToolDefs, ...herdrToolDefs, ...hermesToolDefs]);
}
