/**
 * MCP tool of the v1 to v2 migrator (spec 0043): `migrate_v2`, built from
 * the same native definition as `specsfy migrate v2`. With `check: true`
 * it only reads; it writes only with `yes: true`.
 */
import { registerCommandTools } from "../../engine/script-command.ts";
import { migrateToolDefs } from "../../cli/commands/migrate.ts";
import type { Registrar } from "../server.ts";

/** Registers the `migrate_v2` tool. */
export function registerMigrateTools(registrar: Registrar): void {
  registerCommandTools(registrar, migrateToolDefs);
}
