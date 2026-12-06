/**
 * Framework repository fixture for tests that install through the binary's
 * pinned ref. The installer clones `releaseRef()` (the tag of this binary's
 * version); before a release that tag still points at the previous commit,
 * which lacks the skills the embedded inventory already lists (for example
 * `specsfy-00-mvp`). The fixture is a shallow clone of the monorepo's
 * committed HEAD with that tag moved onto it, so the test installs exactly
 * what the next release will publish, without reaching GitHub.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { releaseRef } from "../src/domain/installer.ts";

/** Monorepo root, the source the fixture clones. */
export const MONOREPO_ROOT = resolve(import.meta.dir, "..", "..");

/**
 * Clones the committed monorepo into a temporary directory and tags its
 * HEAD with `releaseRef()`. Returns the repository path and a cleanup.
 */
export function prepareFrameworkFixture(): { repository: string; cleanup: () => void } {
  const temporary = mkdtempSync(join(tmpdir(), "specsfy-framework-"));
  const repository = join(temporary, "specsfy");
  for (const [args, cwd] of [
    [["clone", "--quiet", "--depth", "1", `file://${MONOREPO_ROOT}`, repository], temporary],
    [["tag", "--force", releaseRef()], repository],
  ] as const) {
    const git = Bun.spawnSync(["git", ...args], { cwd });
    if (git.exitCode !== 0) throw new Error(git.stderr.toString());
  }
  return { repository, cleanup: () => rmSync(temporary, { recursive: true, force: true }) };
}
