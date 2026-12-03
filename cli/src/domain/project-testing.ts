/**
 * Detection and safe execution of the consumer project's test suite.
 *
 * Detects Laravel Pest, Laravel for Go and Laravel for Rust. Each runner's
 * database guard runs before the test command. Errors are AppErrors so the
 * CLI and MCP tool map them to exit codes directly.
 */

import { spawn } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { createInterface } from "node:readline";
import { performance } from "node:perf_hooks";
import { parseEnv } from "node:util";
import { AppError, error } from "../app/errors.ts";
import { ExitCode } from "../app/exit-codes.ts";
import { cargoEnablesLaravelDatabase, readCargoDependencies, readCargoWorkspaceMembers, readGoDependencies } from "./catalog.ts";
import { isFile, pathExists, resolvePath } from "./filesystem.ts";
import { assertConsumerProject } from "./skill-lock.ts";

/** Detected test command, run without a shell. */
export interface TestCommand {
  label: string;
  argv: readonly string[];
  cwd: string;
  display: string;
}

/** Result of one run of the consumer's runner. */
export interface TestRun {
  command: TestCommand;
  exit_code: number;
  duration_seconds: number;
  summary_lines: string[];
  /** Every presented output line, in order. */
  output: string[];
}

/** Detects Laravel Pest, Go or Rust without running project code. Raises NOT_FOUND without a known runner. */
export async function detectProjectTestCommand(
  project: string,
): Promise<TestCommand> {
  const root = resolvePath(project);
  if (!(await pathExists(root))) {
    throw error.notFound(`Project not found: ${root}`);
  }
  await assertConsumerProject(root);
  if ((await isFile(join(root, "artisan"))) && (await usesPest(root))) {
    return testCommand(root, "Laravel Pest", ["php", "artisan", "test"]);
  }
  const local = await detectNativeTestCommand(root);
  if (local) return local;

  const directories = await nestedProjects(root);
  const matches = (await Promise.all(directories.map((directory) => detectNativeTestCommand(directory, root))))
    .filter((command): command is TestCommand => command !== undefined);
  if (matches.length === 1) return matches[0]!;
  if (matches.length > 1) {
    const paths = matches.map(({ cwd }) => relative(root, cwd).split(sep).join("/"));
    throw gateFailed(`Multiple Laravel test projects found: ${paths.join(", ")}. Select one with --project <path>.`);
  }
  throw error.notFound(
    "No known test runner found in the project. " +
      "Expected Laravel with Pest, Laravel for Go (go.laravel.com), or Laravel for Rust (laravel-rust).",
  );
}

async function detectNativeTestCommand(directory: string, root = directory): Promise<TestCommand | undefined> {
  if ((await readGoDependencies(directory)).includes("go.laravel.com")) {
    return testCommand(directory, "Laravel for Go", ["go", "test", "./..."], root);
  }
  if ((await readCargoDependencies(directory, false)).includes("laravel-rust")) {
    return testCommand(directory, "Laravel for Rust", ["cargo", "test"], root);
  }
  return undefined;
}

const ignoredProjectDirectories = new Set(["node_modules", "target", "vendor", "dist"]);

async function projectDirectories(root: string) {
  return (await directoryEntries(root))
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith(".") && !ignoredProjectDirectories.has(entry.name))
    .map((entry) => join(root, entry.name));
}

async function directoryEntries(directory: string) {
  try {
    return await readdir(directory, { withFileTypes: true });
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException;
    if (code === "ENOENT" || code === "ENOTDIR") return [];
    throw error;
  }
}

/** Finds directories two levels down and adds explicit Cargo workspace members. */
async function nestedProjects(root: string): Promise<string[]> {
  const children = await projectDirectories(root);
  const nested = new Set([...children, ...(await Promise.all(children.map(projectDirectories))).flat()]);
  for (const member of await readCargoWorkspaceMembers(root)) {
    const wildcard = member.endsWith("/*");
    const path = wildcard ? member.slice(0, -2) : member;
    if (isAbsolute(path) || /[*?\[\]]/u.test(path)) continue;
    const segments = relative(root, resolve(root, path)).split(sep).filter(Boolean);
    let directory = root;
    for (const segment of segments) {
      const child = join(directory, segment);
      if (!(await projectDirectories(directory)).includes(child)) break;
      directory = child;
    }
    if (directory !== resolve(root, path)) continue;
    if (wildcard) {
      for (const child of await projectDirectories(directory)) nested.add(child);
    } else if (directory !== root) {
      nested.add(directory);
    }
  }
  return [...nested].sort();
}

/** Builds the execution metadata shared by the supported runners. */
function testCommand(cwd: string, label: string, argv: readonly string[], root = cwd): TestCommand {
  const location = cwd === root ? "" : ` (${relative(root, cwd).split(sep).join("/")})`;
  return { cwd, label: label + location, argv, display: argv.join(" ") + location };
}

/** Runs the detected runner, streams the lines and keeps the exit code. */
export async function runProjectTests(
  project: string,
  emit: (line: string) => void = console.log,
  signal?: AbortSignal,
): Promise<TestRun> {
  const command = await detectProjectTestCommand(project);
  await assertSafeProjectTestDatabase(command, resolvePath(project));
  const startedAt = performance.now();
  const lines: string[] = [];
  let structuredSummary: string[] = [];
  const [executable, ...arguments_] = command.argv;
  if (!executable) throw new Error("empty test command");
  const child = spawn(executable, arguments_, {
    cwd: command.cwd,
    env: { ...process.env, NO_COLOR: process.env.NO_COLOR ?? "1" },
    stdio: ["ignore", "pipe", "pipe"],
    signal,
  });
  if (!child.stdout) throw new Error("could not capture the test runner output");
  /** Stores and streams one line from the runner. */
  const consume = (line: string): void => {
    const presented = executable === "php"
      ? presentOutputLine(line)
      : { lines: [line], summary: [] };
    lines.push(...presented.lines);
    if (presented.summary.length) structuredSummary = presented.summary;
    for (const item of presented.lines) emit(item);
  };
  createInterface({ input: child.stdout, crlfDelay: Infinity }).on("line", consume);
  if (child.stderr) {
    createInterface({ input: child.stderr, crlfDelay: Infinity }).on(
      "line",
      consume,
    );
  }
  const exitCode = await new Promise<number>((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (code) => resolve(code ?? 1));
  });
  return {
    command,
    exit_code: exitCode,
    duration_seconds: (performance.now() - startedAt) / 1000,
    summary_lines: structuredSummary.length
      ? structuredSummary
      : summaryLines(lines, executable),
    output: lines,
  };
}

const isolatedDatabase = {
  go: {
    file: "tests/tests.go",
    option: "laraveltest.RefreshDatabase",
    pattern: /\blaraveltest\s*\.\s*RefreshDatabase\b/u,
  },
  cargo: {
    file: "src/testing.rs",
    option: ".refresh_database()",
    pattern: /\.\s*refresh_database\s*\(\s*\)/u,
  },
};

/** Applies the database guard for the detected runner before it starts. */
async function assertSafeProjectTestDatabase(command: TestCommand, root: string): Promise<void> {
  const runner = command.argv[0];
  if (runner !== "go" && runner !== "cargo") {
    await assertSafeLaravelTestDatabase(command.cwd);
    return;
  }

  const testingPath = join(command.cwd, ".env.testing");
  const envPath = await isFile(testingPath) ? testingPath : join(command.cwd, ".env");
  if (!(await hasTestDatabase(command.cwd, runner, envPath))) return;

  const { file, option, pattern } = isolatedDatabase[runner];
  const sourcePath = join(command.cwd, file);
  const source = await isFile(sourcePath) ? await readFile(sourcePath, "utf8") : "";
  const code = testSourceCode(source, runner === "cargo");
  if (!pattern.test(code)) {
    const location = relative(root, sourcePath).split(sep).join("/");
    throw gateFailed(`tests suspended: ${location} must enable ${option} to isolate the test database`);
  }
}

/** Discards string literals and comments before looking for an isolation option. */
function testSourceCode(source: string, nestedComments: boolean): string {
  const tokens = /r(#+)"[^]*?"\1|"(?:\\[^]|[^"\\])*"|'(?:\\.|[^'\\\r\n])'|`[^`]*`|\/\*|\/\/[^\r\n]*/gu;
  const comment = /\/\*|\*\//gu;
  let code = "";
  let cursor = 0;
  for (let token = tokens.exec(source); token; token = tokens.exec(source)) {
    code += source.slice(cursor, token.index) + " ";
    if (token[0] === "/*") {
      let depth = 1;
      comment.lastIndex = tokens.lastIndex;
      while (depth > 0) {
        const marker = comment.exec(source);
        if (!marker) {
          tokens.lastIndex = source.length;
          break;
        }
        tokens.lastIndex = comment.lastIndex;
        if (marker[0] === "*/") depth--;
        else if (nestedComments) depth++;
      }
    }
    cursor = tokens.lastIndex;
  }
  return code + source.slice(cursor);
}

async function hasTestDatabase(root: string, runner: "go" | "cargo", envPath: string): Promise<boolean> {
  if (process.env.DATABASE_URL?.trim()) return true;
  if (await isFile(envPath)) {
    if (parseEnv(await readFile(envPath, "utf8")).DATABASE_URL?.trim()) return true;
  }
  const extension = runner === "go" ? ".go" : ".rs";
  const migrations = await directoryEntries(join(root, "database", "migrations"));
  return migrations.some((entry) => entry.isFile() && entry.name.endsWith(extension) &&
    (runner !== "go" || entry.name !== "migrations.go")) ||
    (runner === "cargo" && await cargoEnablesLaravelDatabase(root));
}

/**
 * Stops before the runner is spawned when Laravel has no explicit, separate
 * test database or when the suite may recreate migrations. Raises
 * GATE_FAILED.
 */
export async function assertSafeLaravelTestDatabase(root: string): Promise<void> {
  const developmentPath = join(root, ".env");
  const testingPath = join(root, ".env.testing");
  if (!(await isFile(testingPath))) {
    throw gateFailed(
      "tests suspended: create .env.testing with a database separate from .env",
    );
  }

  const development = (await isFile(developmentPath))
    ? parseEnvironment(await readFile(developmentPath, "utf8"))
    : new Map<string, string>();
  const testing = parseEnvironment(await readFile(testingPath, "utf8"));
  if (testing.get("APP_ENV") !== "testing") {
    throw gateFailed("tests suspended: .env.testing requires APP_ENV=testing");
  }
  if (!testing.get("DB_DATABASE") && !testing.get("DB_URL")) {
    throw gateFailed(
      "tests suspended: .env.testing must declare DB_DATABASE or DB_URL",
    );
  }
  const testingTarget = databaseTarget(testing, development);
  const developmentTarget = databaseTarget(development);
  if (developmentTarget && testingTarget === developmentTarget) {
    throw gateFailed(
      "tests suspended: .env.testing points to the development database",
    );
  }

  const testsPath = join(root, "tests");
  if (!(await pathExists(testsPath))) return;
  for (const path of await phpFiles(testsPath)) {
    const source = await readFile(path, "utf8");
    if (/\b(?:RefreshDatabase|DatabaseMigrations)\b/u.test(source)) {
      throw gateFailed(
        "tests suspended: the suite uses a trait that may recreate migrations",
      );
    }
  }
}

/** GATE_FAILED error raised by the database guard. */
function gateFailed(message: string): AppError {
  return new AppError(ExitCode.GATE_FAILED, message);
}

/** Formats a structured Pest JSON line or keeps plain text. */
export function presentOutputLine(line: string): {
  lines: string[];
  summary: string[];
} {
  let payload: unknown;
  try {
    payload = JSON.parse(line) as unknown;
  } catch {
    return { lines: [line], summary: [] };
  }
  if (
    !payload ||
    typeof payload !== "object" ||
    (payload as Record<string, unknown>).tool !== "pest" ||
    typeof (payload as Record<string, unknown>).result !== "string"
  ) {
    return { lines: [line], summary: [] };
  }
  const value = payload as Record<string, unknown>;
  const total = integer(value.tests);
  const passed = integer(value.passed);
  const errors = integer(value.errors);
  const assertions = integer(value.assertions);
  const duration = integer(value.duration_ms);
  const summary = [
    `Tests: ${total} total · ${passed} passed · ${errors} errors`,
    `Assertions: ${assertions}`,
    `Duration: ${(duration / 1000).toFixed(2)}s`,
  ];
  const lines: string[] = [];
  if (Array.isArray(value.error_details)) {
    for (const detail of value.error_details) {
      if (!detail || typeof detail !== "object") continue;
      const error = detail as Record<string, unknown>;
      lines.push(
        `FAIL  ${String(error.test ?? "Unknown test")}`,
        `      ${String(error.file ?? "unknown file")}:${String(error.line ?? "?")}`,
        `      ${String(error.message ?? "Error without message")}`,
        "",
      );
    }
  }
  if (!lines.length) lines.push(summary[0]!);
  return { lines, summary };
}

async function usesPest(root: string): Promise<boolean> {
  if (
    (await isFile(join(root, "tests", "Pest.php"))) ||
    (await isFile(join(root, "vendor", "bin", "pest")))
  ) {
    return true;
  }
  const path = join(root, "composer.json");
  if (!(await isFile(path))) return false;
  let payload: unknown;
  try {
    payload = JSON.parse(await readFile(path, "utf8")) as unknown;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid composer.json in ${root}: ${message}`);
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  const dependencies = new Set<string>();
  for (const section of ["require", "require-dev"]) {
    const value = (payload as Record<string, unknown>)[section];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      for (const dependency of Object.keys(value)) dependencies.add(dependency);
    }
  }
  return dependencies.has("pestphp/pest");
}

async function phpFiles(root: string): Promise<string[]> {
  const found: string[] = [];
  const pending = [root];
  while (pending.length) {
    const directory = pending.pop();
    if (!directory) continue;
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) pending.push(path);
      else if (entry.isFile() && path.endsWith(".php")) found.push(path);
    }
  }
  return found.sort();
}

function parseEnvironment(source: string): Map<string, string> {
  const environment = new Map<string, string>();
  for (const line of source.split(/\r?\n/u)) {
    const match = /^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/u.exec(line);
    if (!match?.[1] || match[2] === undefined) continue;
    environment.set(match[1], unquote(match[2]));
  }
  return environment;
}

function databaseTarget(
  environment: Map<string, string>,
  fallback = new Map<string, string>(),
): string {
  const get = (name: string): string =>
    environment.get(name) ?? fallback.get(name) ?? "";
  const url = get("DB_URL");
  if (url) return `url:${url}`;
  return [get("DB_CONNECTION"), get("DB_HOST"), get("DB_PORT"), get("DB_DATABASE")].join("|");
}

function unquote(input: string): string {
  if (
    input.length >= 2 &&
    ((input.startsWith('"') && input.endsWith('"')) ||
      (input.startsWith("'") && input.endsWith("'")))
  ) {
    return input.slice(1, -1);
  }
  return input;
}

/** Extracts the final status lines using the runner's output format. */
function summaryLines(lines: string[], runner: string): string[] {
  const markers = ["tests:", "duration:", "passed", "failed", "skipped", "todo"];
  const patterns: Record<string, RegExp> = {
    go: /^(?:ok|FAIL|--- FAIL)(?:[\s:]|$)/u,
    cargo: /^test result:/u,
  };
  const pattern = patterns[runner];
  return lines
    .map((line) => line.trim())
    .filter((line) => pattern?.test(line) ?? markers.some((marker) => line.toLowerCase().includes(marker)))
    .slice(-3);
}

function integer(value: unknown): number {
  return Number.isInteger(value) ? (value as number) : 0;
}
