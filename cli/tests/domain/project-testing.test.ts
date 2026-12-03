/** Contracts of the detection and execution of the consumer project tests. */
import { chmod, cp, mkdir, readFile, rm, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";
import {
  assertSafeLaravelTestDatabase,
  detectProjectTestCommand,
  presentOutputLine,
  runProjectTests,
} from "../../src/domain/project-testing.ts";
import { ExitCode } from "../../src/app/exit-codes.ts";
import { runProjectTestSuite } from "../../src/cli/commands/testing.ts";
import { temporaryDirectory } from "./helpers.ts";

describe("consumer project runner", () => {
  async function configureSafeDatabase(project: string): Promise<void> {
    await writeFile(
      join(project, ".env"),
      "APP_ENV=local\nDB_CONNECTION=mysql\nDB_HOST=127.0.0.1\nDB_DATABASE=produto_dev\n",
    );
    await writeFile(
      join(project, ".env.testing"),
      "APP_ENV=testing\nDB_DATABASE=produto_test\n",
    );
  }

  test("detects Laravel Pest without running code", async () => {
    const project = await temporaryDirectory();
    await writeFile(join(project, "artisan"), "#!/usr/bin/env php\n");
    await writeFile(
      join(project, "composer.json"),
      JSON.stringify({ "require-dev": { "pestphp/pest": "^4" } }),
    );

    await expect(detectProjectTestCommand(project)).resolves.toEqual({
      label: "Laravel Pest",
      argv: ["php", "artisan", "test"],
      cwd: project,
      display: "php artisan test",
    });
  });

  test("accepts the Pest fixture and refuses projects without a runner", async () => {
    const project = await temporaryDirectory();
    await expect(detectProjectTestCommand(project)).rejects.toMatchObject({ code: ExitCode.NOT_FOUND, message: expect.stringContaining("test runner") });
    await writeFile(join(project, "artisan"), "");
    await mkdir(join(project, "tests"));
    await writeFile(join(project, "tests/Pest.php"), "<?php\n");
    await expect(detectProjectTestCommand(project)).resolves.toMatchObject({
      label: "Laravel Pest",
    });
  });

  test("presents the structured report without raw JSON", () => {
    const result = presentOutputLine(
      JSON.stringify({
        tool: "pest",
        result: "failed",
        tests: 2,
        passed: 1,
        errors: 1,
        assertions: 3,
        duration_ms: 1250,
        error_details: [
          {
            test: "DashboardTest::loads dashboard",
            file: "/project/tests/DashboardTest.php",
            line: 12,
            message: "Expected status 200.",
          },
        ],
      }),
    );
    expect(result.summary).toEqual([
      "Tests: 2 total · 1 passed · 1 errors",
      "Assertions: 3",
      "Duration: 1.25s",
    ]);
    expect(result.lines).toContain("FAIL  DashboardTest::loads dashboard");
    expect(result.lines.join("\n")).not.toContain("error_details");
  });

  test("streams the output and keeps the Pest exit code", async () => {
    const project = await temporaryDirectory();
    const commands = await temporaryDirectory();
    await writeFile(join(project, "artisan"), "");
    await mkdir(join(project, "tests"));
    await writeFile(join(project, "tests/Pest.php"), "<?php\n");
    await configureSafeDatabase(project);
    const php = join(commands, "php");
    await writeFile(
      php,
      "#!/bin/sh\nprintf 'PASS  Tests/Unit/ExampleTest.php\\n1 failed\\n'\nexit 1\n",
    );
    await chmod(php, 0o755);
    const previousPath = process.env.PATH;
    process.env.PATH = `${commands}:${previousPath ?? ""}`;
    const output: string[] = [];
    try {
      const result = await runProjectTests(project, (line) => output.push(line));
      expect(result.exit_code).toBe(1);
      expect(result.summary_lines).toEqual(["1 failed"]);
      expect(result.output).toEqual(["PASS  Tests/Unit/ExampleTest.php", "1 failed"]);
      expect(output).toEqual([
        "PASS  Tests/Unit/ExampleTest.php",
        "1 failed",
      ]);
    } finally {
      if (previousPath === undefined) delete process.env.PATH;
      else process.env.PATH = previousPath;
    }
  });

  test("suspends tests without .env.testing before starting the runner", async () => {
    const project = await temporaryDirectory();
    await writeFile(join(project, "artisan"), "");
    await mkdir(join(project, "tests"));
    await writeFile(join(project, "tests/Pest.php"), "<?php\n");

    await expect(runProjectTests(project)).rejects.toMatchObject({ code: ExitCode.GATE_FAILED, message: expect.stringContaining(".env.testing") });
  });

  test("refuses the development database and destructive traits", async () => {
    const project = await temporaryDirectory();
    await writeFile(join(project, "artisan"), "");
    await mkdir(join(project, "tests"));
    await writeFile(
      join(project, ".env"),
      "APP_ENV=local\nDB_CONNECTION=mysql\nDB_DATABASE=produto_dev\n",
    );
    await writeFile(
      join(project, ".env.testing"),
      "APP_ENV=testing\nDB_DATABASE=produto_dev\n",
    );
    await writeFile(join(project, "tests/Pest.php"), "<?php\n");

    await expect(assertSafeLaravelTestDatabase(project)).rejects.toThrow(
      "development database",
    );

    await writeFile(
      join(project, ".env.testing"),
      "APP_ENV=testing\nDB_DATABASE=produto_test\n",
    );
    await writeFile(
      join(project, "tests/Pest.php"),
      "<?php\nuse Illuminate\\Foundation\\Testing\\RefreshDatabase;\n",
    );
    await expect(assertSafeLaravelTestDatabase(project)).rejects.toThrow(
      "recreate migrations",
    );
  });
});

const fixtures = join(import.meta.dir, "../fixtures");
const rustWithoutDatabase = '[dependencies]\nlaravel-rust = "0.1"\n';

test("detects Pest, Go and Rust in order, and lists all three when no runner is found", async () => {
  const project = await temporaryDirectory();
  await expect(detectProjectTestCommand(project)).rejects.toMatchObject({
    code: ExitCode.NOT_FOUND,
    message: expect.stringMatching(/Pest.*Laravel for Go.*Laravel for Rust/u),
  });
  await cp(join(fixtures, "laravel-rust"), project, { recursive: true });
  await expect(detectProjectTestCommand(project)).resolves.toEqual({
    label: "Laravel for Rust", argv: ["cargo", "test"], cwd: project, display: "cargo test",
  });
  await cp(join(fixtures, "laravel-go"), project, { recursive: true });
  await expect(detectProjectTestCommand(project)).resolves.toEqual({
    label: "Laravel for Go", argv: ["go", "test", "./..."], cwd: project, display: "go test ./...",
  });
  await writeFile(join(project, "artisan"), "");
  await writeFile(join(project, "tests/Pest.php"), "");
  await expect(detectProjectTestCommand(project)).resolves.toMatchObject({ label: "Laravel Pest" });
});

test("finds one nested runner with its relative path and lists ambiguous projects", async () => {
  const project = await temporaryDirectory();
  const go = join(project, "services/web");
  await cp(join(fixtures, "laravel-go"), go, { recursive: true });
  for (const directory of ["node_modules", "target", "vendor", "dist", ".git", ".hidden", "too/deep"]) {
    await cp(join(fixtures, "laravel-rust"), join(project, directory, "example"), { recursive: true });
  }
  await expect(detectProjectTestCommand(project)).resolves.toEqual({
    label: "Laravel for Go (services/web)", display: "go test ./... (services/web)",
    argv: ["go", "test", "./..."], cwd: go,
  });
  await cp(join(fixtures, "laravel-rust"), join(project, "services/api"), { recursive: true });
  await expect(detectProjectTestCommand(project)).rejects.toMatchObject({
    code: ExitCode.GATE_FAILED,
    message: expect.stringMatching(/services\/api.*services\/web.*--project <path>/su),
  });
  // --project must select the member even if a parent has the Specsfy markers.
  await mkdir(join(project, ".specsfy"));
  await unlink(join(go, "tests/tests.go"));
  await expect(runProjectTestSuite(go)).rejects.toMatchObject({
    code: ExitCode.GATE_FAILED,
    message: expect.stringContaining("tests/tests.go must enable laraveltest.RefreshDatabase"),
  });
});

test.each(["platform/apps/api", "platform/apps/*"])("finds deep Cargo workspace members (%s)", async (member) => {
  const project = await temporaryDirectory();
  const app = join(project, "platform/apps/api");
  await cp(join(fixtures, "laravel-rust"), app, { recursive: true });
  await rm(join(app, "database"), { recursive: true });
  await unlink(join(app, "src/testing.rs"));
  await writeFile(join(app, "Cargo.toml"), '[package]\nname = "app"\nversion = "0.1.0"\n[dependencies]\nlaravel-rust = { workspace = true }\n');
  await writeFile(join(project, "Cargo.toml"),
    `[workspace]\nmembers = [\n  "${member}", # API\n]\n[workspace.dependencies]\nlaravel-rust = { version = "0.1", features = ["database-sqlite"] }\n`,
  );
  await expect(detectProjectTestCommand(project)).resolves.toEqual({
    label: "Laravel for Rust (platform/apps/api)", display: "cargo test (platform/apps/api)",
    argv: ["cargo", "test"], cwd: app,
  });
  for (const root of [project, app]) {
    await expect(runProjectTests(root, () => {})).rejects.toMatchObject({
      code: ExitCode.GATE_FAILED, message: expect.stringContaining("src/testing.rs must enable .refresh_database()"),
    });
  }
});

test("Rust migrations require isolation without a database feature or URL", async () => {
  const project = await temporaryDirectory();
  await cp(join(fixtures, "laravel-rust"), project, { recursive: true });
  await writeFile(join(project, "Cargo.toml"), rustWithoutDatabase);
  await unlink(join(project, "src/testing.rs"));
  await expect(runProjectTests(project, () => {})).rejects.toMatchObject({
    code: ExitCode.GATE_FAILED, message: expect.stringContaining("src/testing.rs must enable .refresh_database()"),
  });
});

for (const runner of [
  {
    name: "Go",
    fixture: "laravel-go",
    file: "tests/tests.go",
    option: "laraveltest.RefreshDatabase",
    source: "laraveltest.RefreshDatabase,",
    executable: "go",
    summary: ["ok\tapp/tests/unit\t0.02s", "--- FAIL: TestExample (0.00s)", "FAIL\tapp/tests/feature\t0.03s"],
  },
  {
    name: "Rust",
    fixture: "laravel-rust",
    file: "src/testing.rs",
    option: ".refresh_database()",
    source: "builder.refresh_database()",
    executable: "cargo",
    summary: ["test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out"],
  },
]) {
  test(`checks the Laravel for ${runner.name} database before running and summarizes plain text`, async () => {
    const root = await temporaryDirectory();
    const project = join(root, "apps", runner.fixture);
    const commands = await temporaryDirectory();
    const setup = join(project, runner.file);
    const reported = ["unrelated output", ...runner.summary, "another line"];
    await cp(join(fixtures, runner.fixture), project, { recursive: true });
    const bootstrap = await readFile(setup, "utf8");
    await writeFile(join(commands, runner.executable),
      `#!${process.execPath}\nif (process.cwd() !== ${JSON.stringify(project)}) process.exit(2);\nconsole.log(${JSON.stringify(reported.join("\n"))});\nprocess.exit(1);\n`,
      { mode: 0o755 },
    );

    const previousPath = process.env.PATH;
    const previousDatabase = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    process.env.PATH = `${commands}:${previousPath ?? ""}`;
    /** Runs the stand-in executable through the same path as the real runner. */
    const run = () => runProjectTests(root, () => {});
    const refusal = {
      code: ExitCode.GATE_FAILED,
      message: expect.stringContaining(`${runner.file}`),
    };
    try {
      await expect(run()).resolves.toMatchObject({ summary_lines: runner.summary, exit_code: 1, output: reported });
      await unlink(setup);
      await expect(run()).rejects.toMatchObject(refusal);
      if (runner.name === "Rust") {
        await rm(join(project, "database"), { recursive: true });
        await expect(run()).rejects.toMatchObject(refusal);
        await writeFile(join(project, "Cargo.toml"), rustWithoutDatabase);
      } else {
        await unlink(join(project, "database/migrations/0001_01_01_000000_create_widgets_table.go"));
      }
      await expect(run()).resolves.toMatchObject({ summary_lines: runner.summary });
      process.env.DATABASE_URL = "sqlite::memory:";
      await expect(run()).rejects.toMatchObject(refusal);
      delete process.env.DATABASE_URL;
      await writeFile(join(project, ".env"), "DATABASE_URL=postgres://localhost/dev\n");
      await expect(run()).rejects.toMatchObject(refusal);

      await writeFile(setup, "    // " + runner.source);
      await expect(run()).rejects.toMatchObject({ ...refusal, message: expect.stringContaining(runner.option) });
      await writeFile(setup, "    /* " + runner.source + " */");
      await expect(run()).rejects.toMatchObject(refusal);
      await writeFile(setup, JSON.stringify(runner.source));
      await expect(run()).rejects.toMatchObject(refusal);
      if (runner.name === "Rust") {
        await writeFile(setup, `/* /* nested */ ${runner.source} */`);
        await expect(run()).rejects.toMatchObject(refusal);
        await writeFile(setup, `r#"text with " and ${runner.source}"#`);
        await expect(run()).rejects.toMatchObject(refusal);
      }
      await writeFile(setup, bootstrap);
      await expect(run()).resolves.toMatchObject({ summary_lines: runner.summary });

      await unlink(setup);
      await writeFile(join(project, ".env.testing"), 'DATABASE_URL="" # no database\n');
      await expect(run()).resolves.toMatchObject({ summary_lines: runner.summary });
      await writeFile(join(project, ".env.testing"), "DATABASE_URL=postgres://localhost/test\n");
      await expect(run()).rejects.toMatchObject(refusal);
    } finally {
      if (previousDatabase === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previousDatabase;
      if (previousPath === undefined) delete process.env.PATH;
      else process.env.PATH = previousPath;
    }
  });
}
