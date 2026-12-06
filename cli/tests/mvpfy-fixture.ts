/**
 * Local Git repository with the pinned MVPfy skills (spec 0032), so tests
 * and the smoke install the framework without reaching GitHub. Returns the
 * `GIT_CONFIG_*` entries that redirect `MVPFY_REPOSITORY` to the fixture,
 * starting at `index` so they can be merged with other redirects.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MVPFY_REPOSITORY, MVPFY_SKILLS, MVPFY_TAG } from "../src/domain/mvpfy.ts";

/** Creates the fixture under `root` and returns its Git redirect entries. */
export function prepareMvpfyFixture(root: string, index = 0): Record<string, string> {
  const source = join(root, "mvpfy-source");
  for (const name of MVPFY_SKILLS) {
    const directory = join(source, "skills", name);
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, "SKILL.md"), `---\nname: ${name}\ndescription: MVPfy test fixture\n---\n# ${name}\n`);
  }
  for (const args of [
    ["init", "--quiet"],
    ["add", "skills"],
    ["-c", "user.name=Specsfy Test", "-c", "user.email=test@example.invalid", "commit", "--quiet", "-m", "Fixture"],
    ["tag", MVPFY_TAG],
  ]) {
    const git = Bun.spawnSync(["git", ...args], { cwd: source });
    if (git.exitCode !== 0) throw new Error(git.stderr.toString());
  }
  return {
    [`GIT_CONFIG_KEY_${index}`]: `url.${source}.insteadOf`,
    [`GIT_CONFIG_VALUE_${index}`]: MVPFY_REPOSITORY,
  };
}
