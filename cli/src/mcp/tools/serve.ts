/**
 * MCP tools of the project servers (spec 0030): `servers_status`,
 * `servers_start` and `servers_stop`, from the same native definitions as
 * `specsfy servers list|start|stop`. The foreground `serve` is not a tool:
 * an agent starts the panel in the background with `servers_start` and the
 * name `panel`.
 */
import { registerCommandTools } from "../../engine/script-command.ts";
import { serveToolDefs } from "../../cli/commands/serve.ts";
import type { Registrar } from "../server.ts";

/** Registers the server tools. */
export function registerServeTools(registrar: Registrar): void {
  registerCommandTools(registrar, serveToolDefs);
}
