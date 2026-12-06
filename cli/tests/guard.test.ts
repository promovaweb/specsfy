/**
 * Guard of the external executables (spec 0042): the suite never runs the
 * person's real `hc`, `herdr` or `hermes`. Checks the three layers set by
 * `tests/preload.ts`: the variables point to a missing path, the PATH starts
 * with sentinels, and a resolution without the variable lands on a sentinel.
 */
import { afterEach, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { herdrExecutable } from "../src/domain/v2/herdr-layout.ts";
import { detectHermes } from "../src/domain/v2/hermes.ts";
import { GUARDED_PROGRAMS, GUARDED_VARIABLES } from "./preload.ts";

const saved = Object.fromEntries(GUARDED_VARIABLES.map((name) => [name, process.env[name]]));
afterEach(() => {
  for (const [name, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

describe("external executables guard", () => {
  test("the three variables are set and name no existing file", () => {
    for (const name of GUARDED_VARIABLES) {
      const value = process.env[name];
      expect(value, name).toBeTruthy();
      expect(existsSync(value!), `${name}=${value}`).toBe(false);
    }
  });

  test("the PATH starts with the sentinels of hc, herdr and hermes", () => {
    const dir = process.env.SPECSFY_TEST_GUARD_DIR!;
    expect(dir).toBeTruthy();
    for (const program of GUARDED_PROGRAMS) {
      const found = Bun.which(program, { PATH: process.env.PATH ?? "" });
      expect(found && dirname(found), program).toBe(dir);
    }
  });

  test("without the variables, resolution reaches a sentinel, not the real program", async () => {
    for (const name of GUARDED_VARIABLES) delete process.env[name];
    const dir = process.env.SPECSFY_TEST_GUARD_DIR!;
    expect(dirname(herdrExecutable("hc"))).toBe(dir);
    expect(dirname(herdrExecutable("herdr"))).toBe(dir);
    const hermes = await Bun.which("hermes", { PATH: process.env.PATH ?? "" });
    expect(dirname(hermes!)).toBe(dir);
    // detectHermes runs the sentinel, which logs the call; clear the line so
    // this deliberate call does not fail the run on exit.
    const info = await detectHermes();
    expect(info.available).toBe(false);
    const log = process.env.SPECSFY_TEST_GUARD_LOG!;
    const content = await Bun.file(log).text();
    expect(content).toContain("hermes --version");
    await Bun.write(log, content.replace(/^hermes --version\n/mu, ""));
  });

  test("a test that reaches a sentinel fails the run", () => {
    const dir = mkdtempSync(join(tmpdir(), "specsfy-guard-probe-"));
    try {
      const probe = join(dir, "probe.test.ts");
      // Deletes the variable and runs whatever "hc" the PATH gives: the preload
      // of the child run puts its own sentinel first.
      writeFileSync(probe, `import { test } from "bun:test";\ntest("probe", () => { delete process.env.SPECSFY_HC_BIN; Bun.spawnSync([Bun.which("hc", { PATH: process.env.PATH ?? "" })!, "ls"]); });\n`);
      const env = { ...process.env } as Record<string, string | undefined>;
      for (const name of ["SPECSFY_TEST_GUARD_DIR", "SPECSFY_TEST_GUARD_LOG", ...GUARDED_VARIABLES]) delete env[name];
      const child = Bun.spawnSync([process.execPath, "test", "--preload", join(import.meta.dir, "preload.ts"), probe], { cwd: dir, env: env as Record<string, string> });
      expect(child.exitCode).not.toBe(0);
      expect(child.stderr.toString()).toContain("specsfy test guard");
      expect(child.stderr.toString()).toContain("hc ls");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 30_000);
});
