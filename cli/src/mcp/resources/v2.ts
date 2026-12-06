/**
 * Resource `specsfy://agents` (spec 0029): the roles of the project found
 * from the server's working directory, with agent, model, effort, launch
 * command and exceptions, as JSON. Without `.specsfy/agents.json` every role
 * shows the running agent.
 */
import { manifest } from "../../app/manifest.ts";
import { AppError } from "../../app/errors.ts";
import { resolveProject } from "../../core/project.ts";
import { showAgents } from "../../domain/v2/agents-file.ts";
import type { Registrar } from "../server.ts";

/** Registers the v2 resources. */
export function registerV2Resources({ server, catalog }: Registrar): void {
  const uri = `${manifest.bin}://agents`;
  catalog.resources.push({ uri, name: "agents", description: "Agent, model and launch command of each role of the project, as JSON." });
  server.registerResource(
    "agents",
    uri,
    { title: "Agents by role", description: "Roles of .specsfy/agents.json with the launch command of each one, as JSON.", mimeType: "application/json" },
    async (resource) => {
      let body: unknown;
      try {
        body = await showAgents(resolveProject(undefined));
      } catch (e) {
        body = { error: e instanceof AppError ? e.toJSON() : { message: e instanceof Error ? e.message : String(e) } };
      }
      return { contents: [{ uri: resource.href, mimeType: "application/json", text: JSON.stringify(body, null, 2) }] };
    },
  );
}
