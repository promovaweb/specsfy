/**
 * Spec 0032: the MVPfy skills come with the framework. Installing with the
 * dependencies materializes every `mvpfy-*` skill from the pinned tag (a
 * local fixture redirected by `GIT_CONFIG_*`, no network), records the
 * `mvpfy@<tag>` source, and `mvpfy: false` (`--no-mvpfy`) skips them.
 * `mvpfyStatus` is what `doctor --project` reports.
 */
import { chmod, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { SkillInstaller } from "../../src/domain/installer.ts";
import { MVPFY_SKILLS, MVPFY_SOURCE, MVPFY_TAG, mvpfyStatus } from "../../src/domain/mvpfy.ts";
import { HOME_VARIABLE } from "../../src/config/paths.ts";
import { prepareDesignfyFixture } from "../designfy-fixture.ts";
import { temporaryDirectory } from "../domain/helpers.ts";

async function writeFramework(source: string): Promise<void> {
  await mkdir(join(source, "templates"), { recursive: true });
  await mkdir(join(source, "examples"), { recursive: true });
  for (const name of ["Inbox.md", "Backlog.md", "Spec.md", "Tasks.md", "Project.md", "Stack.md", "Rules.md", "Database.md", "UserProfile.md", "Interface.md", "DESIGNSYSTEM.MD"]) {
    await writeFile(join(source, "templates", name), `# ${name}\n`);
  }
  await writeFile(join(source, "examples/Spec.md"), "# Exemplo\n");
  await writeFile(join(source, "Spec.md"), "# Regras\n");
  await writeFile(join(source, "AGENTS.md"), "# Interno\n<!-- specsfy:framework:start -->\nLeia `{{SPECSFY_SPEC_PATH}}`.\n<!-- specsfy:framework:end -->\n");
  await mkdir(join(source, "specsfy-02-backlog"), { recursive: true });
  await writeFile(join(source, "specsfy-02-backlog/SKILL.md"), "skill");
}

const KEYS = ["SPECSFY_NPX_COMMAND", "SPECSFY_SKILLS_LOG", HOME_VARIABLE, "GIT_CONFIG_COUNT", "GIT_CONFIG_KEY_0", "GIT_CONFIG_VALUE_0", "GIT_CONFIG_KEY_1", "GIT_CONFIG_VALUE_1"];

describe("MVPfy dependency (spec 0032)", () => {
  let previous: Record<string, string | undefined>;
  let root: string;

  beforeEach(async () => {
    previous = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));
    root = await temporaryDirectory();
    const home = join(root, "home");
    await mkdir(home, { recursive: true });
    const command = join(root, "skills");
    await writeFile(command,
      "#!/usr/bin/env node\n" +
      "const fs=require('node:fs');const p=require('node:path');\n" +
      "const a=process.argv.slice(2);if(a[0]==='skills')a.shift();\n" +
      "const lp=p.join(process.cwd(),'skills-lock.json');const l=fs.existsSync(lp)?JSON.parse(fs.readFileSync(lp,'utf8')):{version:1,skills:{}};\n" +
      "if(a[0]!=='add')process.exit(0);const s=a[1];const d=p.join(process.cwd(),'.agents','skills');fs.mkdirSync(d,{recursive:true});\n" +
      "for(let i=0;i<a.length;i++){if(a[i]!=='--skill')continue;const n=a[i+1];fs.cpSync(p.join(s,n),p.join(d,n),{recursive:true,force:true});if(a.includes('claude-code')){const c=p.join(process.cwd(),'.claude','skills',n);fs.rmSync(c,{recursive:true,force:true});fs.cpSync(p.join(s,n),c,{recursive:true});}l.skills[n]={source:s,sourceType:'local',computedHash:'test'};}\n" +
      "fs.writeFileSync(lp,JSON.stringify(l));\n");
    await chmod(command, 0o755);
    process.env.SPECSFY_NPX_COMMAND = command;
    process.env.SPECSFY_SKILLS_LOG = join(root, "skills.jsonl");
    process.env[HOME_VARIABLE] = home;
    Object.assign(process.env, prepareDesignfyFixture(root, home));
  });

  afterEach(async () => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await rm(root, { recursive: true, force: true });
  });

  test("install with the dependencies materializes every MVPfy skill at the pinned tag", async () => {
    const source = join(root, "source");
    const project = join(root, "consumer");
    await mkdir(project);
    await writeFramework(source);
    const installer = await SkillInstaller.create(project);
    const changed = await installer.installBaseFromCheckout(source, ["specsfy-02-backlog"], true);
    for (const name of MVPFY_SKILLS) {
      expect(existsSync(join(project, ".agents", "skills", name, "SKILL.md"))).toBe(true);
      expect(changed).toContain(join(project, ".agents", "skills", name));
    }
    const lock = JSON.parse(await readFile(join(project, ".specsfy", "skills-lock.json"), "utf8"));
    expect(lock.skills.mvpfy.source).toBe(MVPFY_SOURCE);
    expect(MVPFY_SOURCE).toBe(`mvpfy@${MVPFY_TAG}`);
    const status = await mvpfyStatus(project);
    expect(status.missing).toEqual([]);
    expect(status.installed).toHaveLength(MVPFY_SKILLS.length);
  });

  test("mvpfy: false (--no-mvpfy) installs the framework without the MVPfy skills", async () => {
    const source = join(root, "source");
    const project = join(root, "consumer");
    await mkdir(project);
    await writeFramework(source);
    const installer = await SkillInstaller.create(project, false, { mvpfy: false });
    await installer.installBaseFromCheckout(source, ["specsfy-02-backlog"], true);
    expect(existsSync(join(project, ".agents", "skills", "designfy-viewspec", "SKILL.md"))).toBe(true);
    expect(existsSync(join(project, ".agents", "skills", "mvpfy", "SKILL.md"))).toBe(false);
    const status = await mvpfyStatus(project);
    expect(status.installed).toEqual([]);
    expect(status.missing).toHaveLength(MVPFY_SKILLS.length);
  });

  test("a missing MVPfy skill is reported and a second install restores only it", async () => {
    const source = join(root, "source");
    const project = join(root, "consumer");
    await mkdir(project);
    await writeFramework(source);
    await (await SkillInstaller.create(project)).installBaseFromCheckout(source, ["specsfy-02-backlog"], true);
    await rm(join(project, ".agents", "skills", "mvpfy-pricing"), { recursive: true, force: true });
    expect((await mvpfyStatus(project)).missing).toEqual(["mvpfy-pricing"]);
    const changed = await (await SkillInstaller.create(project)).installBaseFromCheckout(source, ["specsfy-02-backlog"], true);
    expect(changed).toContain(join(project, ".agents", "skills", "mvpfy-pricing"));
    expect(changed).not.toContain(join(project, ".agents", "skills", "mvpfy-brand"));
    expect((await mvpfyStatus(project)).missing).toEqual([]);
  });
});
