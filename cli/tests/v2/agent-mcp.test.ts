/**
 * Spec 0026, "Compatibilidade com os agentes": the new skills (the three
 * base ones, MVPfy and the specialists) go to the folders of the four agents,
 * and `install`/`update` write the Specsfy MCP entry in `.mcp.json`,
 * `.codex/config.toml`, `opencode.json` and the `agy` plugin of the project,
 * keeping every entry the person already had.
 */
import { chmod, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { AGY_MCP_CONFIG_VARIABLE, agyMcpNotice, codexToml, syncAgentMcp } from "../../src/domain/agent-mcp.ts";
import { DEFAULT_SKILL_AGENTS, FRAMEWORK_SKILLS, planInSync, SkillInstaller, skillDigest, staleClaudeCopies } from "../../src/domain/installer.ts";
import { DESIGNFY_SKILLS } from "../../src/domain/designfy.ts";
import { collectProjectChecks } from "../../src/cli/commands/doctor.ts";
import { MVPFY_SKILLS } from "../../src/domain/mvpfy.ts";
import { Catalog } from "../../src/domain/catalog.ts";
import { HOME_VARIABLE } from "../../src/config/paths.ts";
import { prepareDesignfyFixture } from "../designfy-fixture.ts";
import { temporaryDirectory } from "../domain/helpers.ts";

const KEYS = [AGY_MCP_CONFIG_VARIABLE, "SPECSFY_NPX_COMMAND", "SPECSFY_SKILLS_LOG", HOME_VARIABLE, "GIT_CONFIG_COUNT", "GIT_CONFIG_KEY_0", "GIT_CONFIG_VALUE_0", "GIT_CONFIG_KEY_1", "GIT_CONFIG_VALUE_1"];
const AGENTS = ["claude-code", "codex", "antigravity-cli", "opencode"];

async function writeFramework(source: string, skills: readonly string[]): Promise<void> {
  await mkdir(join(source, "templates"), { recursive: true });
  await mkdir(join(source, "examples"), { recursive: true });
  for (const name of ["Inbox.md", "Backlog.md", "Spec.md", "Tasks.md", "Project.md", "Stack.md", "Rules.md", "Database.md", "UserProfile.md", "Interface.md", "DESIGNSYSTEM.MD"]) {
    await writeFile(join(source, "templates", name), `# ${name}\n`);
  }
  await writeFile(join(source, "examples/Spec.md"), "# Exemplo\n");
  await writeFile(join(source, "Spec.md"), "# Regras\n");
  await writeFile(join(source, "AGENTS.md"), "# Interno\n<!-- specsfy:framework:start -->\nLeia `{{SPECSFY_SPEC_PATH}}`.\n<!-- specsfy:framework:end -->\n");
  for (const name of skills) {
    await mkdir(join(source, name), { recursive: true });
    await writeFile(join(source, name, "SKILL.md"), `---\nname: ${name}\ndescription: fixture\n---\n`);
  }
}

describe("agents compatibility (spec 0026)", () => {
  let previous: Record<string, string | undefined>;
  let root: string;
  let log: string;

  beforeEach(async () => {
    previous = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));
    root = await temporaryDirectory();
    const home = join(root, "home");
    await mkdir(home, { recursive: true });
    log = join(root, "argv.jsonl");
    // Fake skills CLI: logs argv and copies each skill to .agents/skills and,
    // when claude-code is among the agents, to .claude/skills.
    const command = join(root, "skills");
    await writeFile(command,
      "#!/usr/bin/env node\n" +
      "const fs=require('node:fs');const p=require('node:path');\n" +
      "const a=process.argv.slice(2);if(a[0]==='skills')a.shift();\n" +
      `fs.appendFileSync(${JSON.stringify(log)},JSON.stringify(a)+'\\n');\n` +
      "const lp=p.join(process.cwd(),'skills-lock.json');const l=fs.existsSync(lp)?JSON.parse(fs.readFileSync(lp,'utf8')):{version:1,skills:{}};\n" +
      "if(a[0]!=='add')process.exit(0);const s=a[1];const agents=a.filter((v,i)=>a[i-1]==='--agent');\n" +
      "const dirs=[p.join(process.cwd(),'.agents','skills')];if(agents.includes('claude-code'))dirs.push(p.join(process.cwd(),'.claude','skills'));\n" +
      "for(let i=0;i<a.length;i++){if(a[i]!=='--skill')continue;const n=a[i+1];for(const d of dirs){fs.mkdirSync(d,{recursive:true});fs.cpSync(p.join(s,n),p.join(d,n),{recursive:true,force:true});}l.skills[n]={source:s,sourceType:'local',computedHash:'test'};}\n" +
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

  test("the new base skills, MVPfy and the specialists are installed for the four agents", async () => {
    expect(DEFAULT_SKILL_AGENTS.split(",")).toEqual(AGENTS);
    for (const name of ["specsfy-00-mvp", "specsfy-changelog", "specsfy-mockup-review"]) expect(FRAMEWORK_SKILLS).toContain(name);
    const source = join(root, "source");
    const project = join(root, "consumer");
    await mkdir(project);
    const base = ["specsfy-00-mvp", "specsfy-changelog", "specsfy-mockup-review"];
    await writeFramework(source, base);
    const installer = await SkillInstaller.create(project);
    await installer.installBaseFromCheckout(source, base, true);
    const specialists = join(root, "specialists");
    const names = Catalog.embedded().entries.filter((entry) => entry.v2).map((entry) => `specsfy-specialist-${entry.name}`);
    expect(names.length).toBe(3);
    for (const name of names) {
      await mkdir(join(specialists, name), { recursive: true });
      await writeFile(join(specialists, name, "SKILL.md"), `---\nname: ${name}\ndescription: fixture\n---\n`);
    }
    await installer.installFromCheckout(specialists, names, "specialists");
    for (const name of [...base, ...MVPFY_SKILLS, ...names]) {
      expect(existsSync(join(project, ".agents", "skills", name, "SKILL.md"))).toBe(true);
      expect(existsSync(join(project, ".claude", "skills", name, "SKILL.md"))).toBe(true);
    }
    const calls = readFileSync(log, "utf8").trim().split("\n").map((line) => JSON.parse(line) as string[]).filter((argv) => argv[0] === "add");
    expect(calls.length).toBeGreaterThanOrEqual(3);
    for (const argv of calls) {
      const agents = argv.filter((_, index) => argv[index - 1] === "--agent");
      expect(agents).toEqual(["universal", ...AGENTS]);
    }
  });

  test("install writes the Specsfy MCP entry for the four agents and keeps existing entries", async () => {
    const source = join(root, "source");
    const project = join(root, "consumer");
    await mkdir(join(project, ".codex"), { recursive: true });
    await writeFramework(source, ["specsfy-02-backlog"]);
    await writeFile(join(project, ".mcp.json"), JSON.stringify({ mcpServers: { other: { command: "other", args: ["serve"] } } }));
    await writeFile(join(project, ".codex/config.toml"), 'model = "gpt"\n\n[mcp_servers.other]\ncommand = "other"\n');
    await writeFile(join(project, "opencode.json"), JSON.stringify({ $schema: "https://opencode.ai/config.json", mcp: { other: { type: "local", command: ["other"] } }, theme: "dark" }));
    const installer = await SkillInstaller.create(project, false, { mvpfy: false });
    const changed = await installer.installBaseFromCheckout(source, ["specsfy-02-backlog"]);
    const claude = JSON.parse(await readFile(join(project, ".mcp.json"), "utf8"));
    expect(claude.mcpServers.other).toEqual({ command: "other", args: ["serve"] });
    expect(claude.mcpServers.specsfy).toEqual({ command: "specsfy", args: ["mcp"] });
    const codex = await readFile(join(project, ".codex/config.toml"), "utf8");
    expect(codex).toContain('model = "gpt"');
    expect(codex).toContain('[mcp_servers.other]\ncommand = "other"');
    expect(codex).toContain('[mcp_servers.specsfy]\ncommand = "specsfy"\nargs = ["mcp"]');
    const opencode = JSON.parse(await readFile(join(project, "opencode.json"), "utf8"));
    expect(opencode.theme).toBe("dark");
    expect(opencode.mcp.other).toEqual({ type: "local", command: ["other"] });
    expect(opencode.mcp.specsfy).toEqual({ type: "local", command: ["specsfy", "mcp"], enabled: true });
    const agy = JSON.parse(await readFile(join(project, ".agents/plugins/specsfy/mcp_config.json"), "utf8"));
    expect(agy.mcpServers.specsfy).toEqual({ command: "specsfy", args: ["mcp"] });
    expect(JSON.parse(await readFile(join(project, ".agents/plugins/specsfy/plugin.json"), "utf8"))).toEqual({ name: "specsfy" });
    expect(changed).toContain(join(project, ".mcp.json"));
    expect((await syncAgentMcp(project, false)).changed).toEqual([]);
  });

  test("update plans and restores a missing agent entry without touching the others", async () => {
    const source = join(root, "source");
    const project = join(root, "consumer");
    await mkdir(project);
    await writeFramework(source, ["specsfy-02-backlog"]);
    const installer = await SkillInstaller.create(project, false, { mvpfy: false });
    await installer.installBaseFromCheckout(source, ["specsfy-02-backlog"]);
    const repo = join(root, "repo");
    await mkdir(repo);
    await Bun.$`cp -r ${source} ${join(repo, "skills")}`.quiet();
    await mkdir(join(repo, "specialists"), { recursive: true });
    await writeFile(join(project, "opencode.json"), JSON.stringify({ mcp: { mine: { type: "remote", url: "https://example.invalid" } } }));
    const check = await installer.reconcileFromCheckout(repo, true);
    expect(check.plan.files).toContain(join(project, "opencode.json"));
    expect(check.plan.files).not.toContain(join(project, ".mcp.json"));
    expect(check.changed).toEqual([]);
    expect(JSON.parse(await readFile(join(project, "opencode.json"), "utf8")).mcp.specsfy).toBeUndefined();
    await installer.reconcileFromCheckout(repo);
    const opencode = JSON.parse(await readFile(join(project, "opencode.json"), "utf8"));
    expect(opencode.mcp.mine).toEqual({ type: "remote", url: "https://example.invalid" });
    expect(opencode.mcp.specsfy.command).toEqual(["specsfy", "mcp"]);
  });

  test("an unreadable JSON is reported and left untouched; the Codex table is replaced in place", async () => {
    const project = await temporaryDirectory();
    try {
      await writeFile(join(project, ".mcp.json"), "{ not json");
      const result = await syncAgentMcp(project);
      expect(result.skipped.map((item) => item.path)).toEqual([join(project, ".mcp.json")]);
      expect(await readFile(join(project, ".mcp.json"), "utf8")).toBe("{ not json");
    } finally {
      await rm(project, { recursive: true, force: true });
    }
    const replaced = codexToml('[mcp_servers.specsfy]\ncommand = "old"\n\n[mcp_servers.specsfy.env]\nX = "1"\n\n[mcp_servers.other]\ncommand = "o"\n');
    expect(replaced).toBe('[mcp_servers.specsfy]\ncommand = "specsfy"\nargs = ["mcp"]\n\n[mcp_servers.other]\ncommand = "o"\n');
    expect(codexToml(replaced)).toBe(replaced);
    expect(codexToml(null)).toBe('[mcp_servers.specsfy]\ncommand = "specsfy"\nargs = ["mcp"]\n');
  });

  test("skills already in .agents/skills without .claude/skills are pending for Claude Code in install and update", async () => {
    const source = join(root, "source");
    const project = join(root, "consumer");
    await mkdir(project);
    await writeFramework(source, FRAMEWORK_SKILLS);
    const specialists = join(root, "specialists");
    const specialist = "specsfy-specialist-x";
    await mkdir(join(specialists, specialist), { recursive: true });
    await writeFile(join(specialists, specialist, "SKILL.md"), `---\nname: ${specialist}\ndescription: fixture\n---\n`);
    // Before: the project had the skills only in .agents/skills (Claude Code was not a target).
    const before = await SkillInstaller.create(project, false, { agents: "universal" });
    await before.installBaseFromCheckout(source, FRAMEWORK_SKILLS, true);
    await before.installFromCheckout(specialists, [specialist], "specialists");
    expect(existsSync(join(project, ".claude", "skills"))).toBe(false);
    const managed = [...FRAMEWORK_SKILLS, ...DESIGNFY_SKILLS, ...MVPFY_SKILLS, specialist];
    expect(await staleClaudeCopies(project, managed)).toEqual(managed);
    // The example keeps only .agents/skills: without claude-code nothing is pending.
    const repo = join(root, "repo");
    await mkdir(repo);
    await Bun.$`cp -r ${source} ${join(repo, "skills")} && cp -r ${specialists} ${join(repo, "specialists")}`.quiet();
    expect(planInSync((await before.reconcileFromCheckout(repo, true, true)).plan)).toBe(true);
    // doctor --project reports the missing copies.
    const doctor = await collectProjectChecks(project, { agents: "universal,claude-code", updateCheck: false });
    expect(doctor.find((check) => check.name === "claude-skills")).toMatchObject({ status: "warn" });
    // update --check plans every copy; update writes them.
    const after = await SkillInstaller.create(project, false);
    const check = await after.reconcileFromCheckout(repo, true, true);
    expect([...check.plan.update].sort()).toEqual([...FRAMEWORK_SKILLS, specialist].sort());
    for (const name of [...DESIGNFY_SKILLS, ...MVPFY_SKILLS]) expect(check.plan.files).toContain(join(project, ".agents", "skills", name));
    expect(check.changed).toEqual([]);
    expect(existsSync(join(project, ".claude", "skills"))).toBe(false);
    const update = await after.reconcileFromCheckout(repo, false, true);
    expect(update.changed).toContain(join(project, ".claude", "skills", "specsfy-setup"));
    expect(await staleClaudeCopies(project, managed)).toEqual([]);
    for (const name of managed) {
      expect(await skillDigest(join(project, ".claude", "skills", name))).toBe(await skillDigest(join(project, ".agents", "skills", name)));
    }
    expect(planInSync((await after.reconcileFromCheckout(repo, true, true)).plan)).toBe(true);
    expect((await collectProjectChecks(project, { agents: "universal,claude-code", updateCheck: false })).find((check) => check.name === "claude-skills")).toMatchObject({ status: "ok" });
    // install takes the same path, and a divergent copy also counts as pending.
    await writeFile(join(project, ".claude", "skills", "specsfy-setup", "SKILL.md"), "changed\n");
    await rm(join(project, ".claude", "skills", "mvpfy"), { recursive: true });
    await rm(join(project, ".claude", "skills", specialist), { recursive: true });
    expect(await after.staleClaudeSpecialists()).toEqual([specialist]);
    const installed = await after.installBaseFromCheckout(source, FRAMEWORK_SKILLS, true);
    expect(installed).toEqual(expect.arrayContaining([join(project, ".claude", "skills", "specsfy-setup"), join(project, ".claude", "skills", "mvpfy")]));
    await after.installFromCheckout(specialists, await after.staleClaudeSpecialists(), "specialists");
    expect(await staleClaudeCopies(project, managed)).toEqual([]);
  }, 60_000);

  test("the agy advice reads the global file only to detect a specsfy server already in use", async () => {
    const project = join(root, "My App");
    await mkdir(project);
    const global = join(root, "gemini", "mcp_config.json");
    process.env[AGY_MCP_CONFIG_VARIABLE] = global;
    const missing = await agyMcpNotice(project);
    expect(missing).toMatchObject({ project_plugin: ".agents/plugins/specsfy/", global_config: global, status: "missing", server: "specsfy" });
    expect(JSON.parse(missing.snippet)).toEqual({ mcpServers: { specsfy: { command: "specsfy", args: ["mcp"] } } });
    expect(missing.message).toContain(".agents/plugins/specsfy/");
    expect(missing.message).toContain("rename it");
    expect(existsSync(global)).toBe(false);
    await mkdir(join(root, "gemini"));
    const other = JSON.stringify({ mcpServers: { specsfy: { command: "node", args: ["/elsewhere/specsfy.js"] }, keep: { command: "x" } } });
    await writeFile(global, other);
    const collision = await agyMcpNotice(project);
    expect(collision).toMatchObject({ status: "collision", server: "specsfy-my-app" });
    expect(JSON.parse(collision.snippet).mcpServers["specsfy-my-app"]).toEqual({ command: "specsfy", args: ["mcp"] });
    expect(await readFile(global, "utf8")).toBe(other);
    await writeFile(global, JSON.stringify({ mcpServers: { specsfy: { command: "specsfy", args: ["mcp"] } } }));
    expect((await agyMcpNotice(project)).status).toBe("configured");
    await writeFile(global, "{ not json");
    expect((await agyMcpNotice(project)).status).toBe("missing");
    expect(await readFile(global, "utf8")).toBe("{ not json");
  });
});
