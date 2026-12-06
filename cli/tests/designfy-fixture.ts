/**
 * Provides the pinned dependencies without reaching GitHub in CI: the
 * Designfy skills and binary, plus the MVPfy skills (spec 0032) through
 * `prepareMvpfyFixture`, both redirected by `GIT_CONFIG_*`.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DESIGNFY_REPOSITORY, DESIGNFY_SKILLS, DESIGNFY_TAG } from "../src/domain/designfy.ts";
import { prepareMvpfyFixture } from "./mvpfy-fixture.ts";

export function prepareDesignfyFixture(root: string, home: string): Record<string, string> {
  const source = join(root, "designfy-source");
  for (const name of DESIGNFY_SKILLS) {
    const directory = join(source, "skills", name);
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, "SKILL.md"), `---\nname: ${name}\ndescription: Designfy test fixture\n---\n# ${name}\n`);
  }
  for (const args of [
    ["init", "--quiet"],
    ["add", "skills"],
    ["-c", "user.name=Specsfy Test", "-c", "user.email=test@example.invalid", "commit", "--quiet", "-m", "Fixture"],
    ["tag", DESIGNFY_TAG],
  ]) {
    const git = Bun.spawnSync(["git", ...args], { cwd: source });
    if (git.exitCode !== 0) throw new Error(git.stderr.toString());
  }
  const bin = join(home, "bin", DESIGNFY_TAG);
  mkdirSync(bin, { recursive: true });
  const version = `designfy ${DESIGNFY_TAG.slice(1)}`;
  if (process.platform === "win32") {
    const entry = join(root, "designfy.js");
    writeFileSync(entry, `console.log(${JSON.stringify(version)});\n`);
    const build = Bun.spawnSync([process.execPath, "build", "--compile", entry, "--outfile", join(bin, "designfy.exe")]);
    if (build.exitCode !== 0) throw new Error(build.stderr.toString());
  } else {
    writeFileSync(join(bin, "designfy"), `#!/bin/sh\necho '${version}'\n`, { mode: 0o755 });
  }
  return {
    GIT_CONFIG_COUNT: "2",
    GIT_CONFIG_KEY_0: `url.${source}.insteadOf`,
    GIT_CONFIG_VALUE_0: DESIGNFY_REPOSITORY,
    ...prepareMvpfyFixture(root, 1),
  };
}
