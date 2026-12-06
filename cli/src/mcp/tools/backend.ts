/**
 * MCP tools of the backend phase (spec 0035): `backend_contract` and
 * `compare_routes`, from the same native definitions as `backend contract`
 * and `compare` (`src/cli/commands/compare.ts`).
 */
import { registerCommandTools } from "../../engine/script-command.ts";
import { backendToolDefs } from "../../cli/commands/compare.ts";
import type { Registrar } from "../server.ts";

/** Registers the backend phase tools. */
export function registerBackendTools(registrar: Registrar): void {
  registerCommandTools(registrar, backendToolDefs);
}
