/**
 * MCP tools of the testing commands (spec 0006): `project_test`, which runs
 * the project suite through the same `runProjectTestSuite` as `test`. A
 * failing suite returns isError with the output; a missing database proof
 * or runner returns the `AppError` (GATE_FAILED or NOT_FOUND).
 */
import { z } from "zod";
import { AppError } from "../../app/errors.ts";
import { runProjectTestSuite } from "../../cli/commands/testing.ts";
import type { Registrar } from "../server.ts";

/** Registers `project_test`. */
export function registerTestingTools({ server, catalog }: Registrar): void {
  catalog.tools.push({ name: "project_test", description: "Run the project test suite with the separate test database guard." });
  server.registerTool(
    "project_test",
    {
      title: "Run the project test suite",
      description:
        "Runs Laravel Pest, Laravel for Go (go test) or Laravel for Rust (cargo test) after checking test database isolation. " +
        "If the root has no runner, searches Cargo workspace members and subdirectories up to two levels deep for Go and Rust projects. Set project to one of the paths if several match. " +
        "Pest requires a separate database in .env.testing. Go and Rust require their database refresh option when DATABASE_URL is set in the test environment or shell, migrations exist, or laravel-rust enables a database-* feature. " +
        "Returns { runner, command, exitCode, durationMs, summary, output }. A failed database guard or multiple nested projects returns error code 10 before the runner starts. No known runner returns code 6.",
      inputSchema: {
        project: z.string().optional().describe("Directory to test. Defaults to the nearest directory with specs/, .specsfy/ or skills-lock.json."),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async (input) => {
      try {
        const { data } = await runProjectTestSuite(input.project);
        return {
          content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
          structuredContent: data as unknown as Record<string, unknown>,
          isError: data.exitCode !== 0,
        };
      } catch (e) {
        return {
          content: [{ type: "text" as const, text: JSON.stringify(e instanceof AppError ? e.toJSON() : { message: e instanceof Error ? e.message : String(e) }) }],
          isError: true,
        };
      }
    },
  );
}
