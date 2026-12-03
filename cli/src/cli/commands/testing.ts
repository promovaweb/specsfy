/**
 * Project test commands (spec 0006): top-level `test`.
 *
 * Runs the consumer project's suite through `src/domain/project-testing.ts`:
 * detects Laravel Pest, Laravel for Go or Laravel for Rust and applies the
 * runner's database guard. A failed guard exits with GATE_FAILED (10)
 * before the runner starts. Without a known runner, the command exits with
 * NOT_FOUND (6). Multiple nested projects also exit with GATE_FAILED.
 * Otherwise the runner exit code maps to SUCCESS or
 * GENERIC_ERROR and the real code stays in `data.exitCode`.
 *
 * In text mode the output streams live; with `--json` it is collected and
 * returned under `data.output`. The MCP tool `project_test` calls the same
 * `runProjectTestSuite`.
 */
import { stat } from "node:fs/promises";
import { resolve } from "node:path";
import { error } from "../../app/errors.ts";
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { resolveProject } from "../../core/project.ts";
import { runProjectTests } from "../../domain/project-testing.ts";
import { projectOption } from "../../engine/script-command.ts";
import type { Command } from "../registry.ts";

const bin = manifest.bin;

/** Result of `test`, under `data` in `--json`. */
export interface ProjectTestData {
  project: string;
  /** Runner label, e.g. `Laravel Pest`. */
  runner: string;
  /** Command line that ran, e.g. `php artisan test`. */
  command: string;
  /** Real exit code of the runner. */
  exitCode: number;
  durationMs: number;
  /** Summary lines (tests, assertions, duration) when the runner printed them. */
  summary: string[];
  /** Every output line of the runner. */
  output: string[];
}

/**
 * Runs the project suite with the database guard. `emit` receives each
 * output line as it arrives. Throws `AppError` NOT_FOUND or GATE_FAILED.
 */
export async function runProjectTestSuite(projectOptionValue: string | boolean | undefined, emit: (line: string) => void = () => {}): Promise<{ data: ProjectTestData; code: ExitCode }> {
  const explicit = typeof projectOptionValue === "string" && projectOptionValue.trim() !== "";
  const project = explicit ? resolve(projectOptionValue) : resolveProject();
  if (explicit && !(await stat(project).catch(() => undefined))?.isDirectory()) {
    throw error.notFound(`Project directory not found: ${project}`);
  }
  const run = await runProjectTests(project, emit);
  const data: ProjectTestData = {
    project,
    runner: run.command.label,
    command: run.command.display,
    exitCode: run.exit_code,
    durationMs: Math.round(run.duration_seconds * 1000),
    summary: run.summary_lines,
    output: run.output,
  };
  return { data, code: run.exit_code === 0 ? ExitCode.SUCCESS : ExitCode.GENERIC_ERROR };
}

const testCommand: Command = {
  name: "test",
  description: "Run the project test suite.",
  longDescription:
    "Detects Laravel Pest, Laravel for Go (go test) or Laravel for Rust (cargo test) and streams the output. " +
    "If the root has no runner, searches Cargo workspace members and subdirectories up to two levels deep for Go and Rust projects. Use --project <path> to select one when several match. " +
    "Pest requires a separate database in .env.testing with APP_ENV=testing. Go and Rust require their database refresh option when DATABASE_URL is set in the test environment or shell, migrations exist, or laravel-rust enables a database-* feature. " +
    "A failed database guard or multiple nested projects exits with 10 before the runner starts. No known runner exits with 6. A failing suite exits with 1 and keeps the runner code in data.exitCode.",
  options: [{ ...projectOption, description: "Directory to test. Defaults to the nearest directory above the current one with specs/, .specsfy/ or skills-lock.json." }],
  exitCodes: [ExitCode.GATE_FAILED, ExitCode.NOT_FOUND],
  examples: [`${bin} test`, `${bin} test --json`, `${bin} test --project ../app`],
  run: async (ctx) => {
    const emit = ctx.json ? () => {} : (line: string) => ctx.stdout(line || " ");
    const { data, code } = await runProjectTestSuite(ctx.options.project, emit);
    const seconds = (data.durationMs / 1000).toFixed(2);
    return { data, text: `${data.runner}: exit ${data.exitCode} in ${seconds}s`, code };
  },
};

/** Top-level testing commands: `test`. */
export const testingTopLevelCommands: Command[] = [testCommand];
