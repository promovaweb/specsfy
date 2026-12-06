/**
 * Test preload: keeps the suite away from the person's real `hc`, `herdr`
 * and `hermes` (spec 0042). A wave-3 test once opened real Herdr terminals.
 *
 * 1. `SPECSFY_HC_BIN`, `SPECSFY_HERDR_BIN` and `SPECSFY_HERMES_BIN` point to
 *    a path that does not exist when the caller did not set them.
 * 2. A directory of sentinel executables named `hc`, `herdr` and `hermes`
 *    goes first on the PATH, so a test that deletes one of the variables
 *    resolves the sentinel, never the real program. A sentinel logs its
 *    argv and exits 127.
 * 3. A global `afterAll` fails the run when any sentinel was called and
 *    prints the calls.
 *
 * `tests/guard.test.ts` checks the three layers.
 */
import { afterAll } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";

/** The variables that name the external executables. */
export const GUARDED_VARIABLES = ["SPECSFY_HC_BIN", "SPECSFY_HERDR_BIN", "SPECSFY_HERMES_BIN"] as const;
/** The external programs the suite must never run. */
export const GUARDED_PROGRAMS = ["hc", "herdr", "hermes"] as const;

const MISSING = join(tmpdir(), "specsfy-test-guard-missing", "nonexistent");
for (const name of GUARDED_VARIABLES) {
  if (!process.env[name]?.trim()) process.env[name] = MISSING;
}

if (!process.env.SPECSFY_TEST_GUARD_DIR) {
  const dir = mkdtempSync(join(tmpdir(), "specsfy-test-guard-"));
  const log = join(dir, "calls.log");
  writeFileSync(log, "");
  for (const program of GUARDED_PROGRAMS) {
    if (process.platform === "win32") {
      writeFileSync(join(dir, `${program}.cmd`), `@echo off\r\necho ${program} %*>>"${log}"\r\nexit /b 127\r\n`);
    } else {
      const path = join(dir, program);
      writeFileSync(path, `#!/bin/sh\necho "${program} $*" >> "${log}"\nexit 127\n`);
      chmodSync(path, 0o755);
    }
  }
  process.env.SPECSFY_TEST_GUARD_DIR = dir;
  process.env.SPECSFY_TEST_GUARD_LOG = log;
  process.env.PATH = `${dir}${delimiter}${process.env.PATH ?? ""}`;
  afterAll(() => {
    const calls = existsSync(log) ? readFileSync(log, "utf8").trim() : "";
    if (!calls) return;
    process.stderr.write(`\nspecsfy test guard: a test reached an external program without a fake:\n${calls}\n`);
    process.exitCode = 1;
    throw new Error(`specsfy test guard: external program called without a fake:\n${calls}`);
  });
}
mkdirSync(join(tmpdir(), "specsfy-test-guard-missing"), { recursive: true });
