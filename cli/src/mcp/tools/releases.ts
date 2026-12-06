/**
 * MCP tools of releases, changelog and timeline (specs 0040 and 0041).
 *
 * Every tool comes from the same native definition as its CLI command:
 * `changelog_show`, `changelog_add`, `changelog_check`, `release_plan`,
 * `release_cut`, `release_list`, `timeline` and `trace_map`.
 */
import { registerCommandTools } from "../../engine/script-command.ts";
import { releaseToolDefs } from "../../cli/commands/changelog.ts";
import { timelineToolDefs } from "../../cli/commands/timeline.ts";
import type { Registrar } from "../server.ts";

/** Registers the release, changelog and timeline tools. */
export function registerReleaseTools(registrar: Registrar): void {
  registerCommandTools(registrar, [...releaseToolDefs, ...timelineToolDefs]);
}
