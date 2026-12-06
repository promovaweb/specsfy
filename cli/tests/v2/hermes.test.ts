/**
 * Hermes agents (spec 0042): rendered distributions, project name, install
 * without Hermes, install, update and remove against a fake Hermes in a
 * temporary directory on the PATH, status, the outdated warning and the MCP
 * tools. The real Hermes of the machine is never called.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { HERMES_FILES } from "../../src/engine/hermes.gen.ts";
import {
  HERMES_AGENTS,
  hermesCatalog,
  hermesFilePath,
  hermesOutdatedWarning,
  hermesStatus,
  projectName,
  renderDistribution,
  type RenderValues,
} from "../../src/domain/v2/hermes.ts";
import { addFinding, recordRun } from "../../src/domain/v2/findings.ts";
import { CLI_DIR, cliEnv } from "../lifecycle/helpers.ts";
import { isolate, json, makeProject } from "./helpers.ts";

const VALUES: RenderValues = { PROJECT_NAME: "agenda-clara", PROJECT_DIR: "/srv/agenda-clara", SPECSFY_BIN: "/usr/local/bin/specsfy", SPECSFY_VERSION: "0.42.2" };

/** Writes a fake `hermes` that logs argv and copies installed distributions. */
function fakeHermes(dir: string): { bin: string; log: string; copies: string } {
  mkdirSync(dir, { recursive: true });
  const log = join(dir, "calls.log");
  const copies = join(dir, "copies");
  const bin = join(dir, "hermes");
  writeFileSync(bin, `#!/bin/sh
echo "$@" >> "${log}"
if [ "$1" = "--version" ]; then echo "Hermes Agent v0.23.6 (2026.9.24) · stable"; exit 0; fi
if [ "$1" = "profile" ] && [ "$2" = "install" ]; then
  mkdir -p "${copies}/$5" && cp -R "$3/." "${copies}/$5/"
  echo "Installed $5"; exit 0
fi
if [ "$1" = "profile" ] && [ "$2" = "delete" ]; then echo "Deleted $3"; exit 0; fi
exit 0
`);
  chmodSync(bin, 0o755);
  return { bin, log, copies };
}

async function cli(project: ReturnType<typeof makeProject>, env: Record<string, string>, ...args: string[]) {
  const proc = Bun.spawn(["bun", "run", join(CLI_DIR, "src/main.ts"), ...args, "--project", project.root, "--json"], { cwd: CLI_DIR, env: { ...cliEnv(project.home), ...env }, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
  const code = await proc.exited;
  try {
    return { code, json: JSON.parse(stdout), stderr };
  } catch {
    throw new Error(`Not JSON (${code}): ${stdout}\n${stderr}`);
  }
}

describe("hermes: templates", () => {
  test("the catalog lists the seven agents with a checklist and skills that exist", () => {
    const catalog = hermesCatalog();
    expect(catalog.agents.map((agent) => agent.name)).toEqual([...HERMES_AGENTS]);
    for (const agent of catalog.agents) {
      expect(agent.checklists).toHaveLength(1);
      for (const skill of agent.skills) expect(HERMES_FILES[`${agent.name}/skills/${skill}/SKILL.md`]).toBeDefined();
    }
    expect(catalog.agents.filter((agent) => agent.writes).map((agent) => agent.name)).toEqual(["coder", "specs"]);
  });

  test("every distribution renders with the project name and no marker left", () => {
    for (const agent of HERMES_AGENTS) {
      const files = renderDistribution(agent, VALUES);
      for (const required of ["distribution.yaml", "SOUL.md", "config.yaml", "cron/jobs.json", "mcp.json", "skills/specsfy-achados/SKILL.md", "skills/specsfy-herdr/SKILL.md", `skills/specsfy-${agent}-checklist/SKILL.md`]) {
        expect(files.has(required)).toBe(true);
      }
      for (const [, content] of files) expect(content).not.toMatch(/\{\{[A-Z_]+\}\}/u);
      expect(files.get("distribution.yaml")).toContain(`name: agenda-clara-${agent}`);
      expect(files.get("distribution.yaml")).toContain("version: 0.42.2");
      const jobs = JSON.parse(files.get("cron/jobs.json")!);
      expect(jobs.jobs[0]).toMatchObject({ workdir: "/srv/agenda-clara", deliver: "local" });
      expect(jobs.jobs[0].skills).toContain("specsfy-achados");
      expect(JSON.parse(files.get("mcp.json")!).mcpServers.specsfy).toMatchObject({ command: "/usr/local/bin/specsfy", args: ["mcp"], cwd: "/srv/agenda-clara" });
      const checklist = files.get(`skills/specsfy-${agent}-checklist/SKILL.md`)!;
      expect(checklist).toContain("findings run --agent");
      expect(checklist).toContain("Nada encontrado: tudo em");
    }
  });
});

describe("hermes: project", () => {
  let project: ReturnType<typeof makeProject>;
  let restore: () => void;
  beforeEach(() => {
    project = makeProject();
    restore = isolate(project.home);
  });
  const savedHermes = process.env.SPECSFY_HERMES_BIN;
  afterEach(() => {
    restore();
    project.cleanup();
    // Back to the guard of tests/preload.ts, never to an unset variable.
    if (savedHermes === undefined) delete process.env.SPECSFY_HERMES_BIN;
    else process.env.SPECSFY_HERMES_BIN = savedHermes;
  });

  test("project name comes from PROJECT.md or the folder, slugged", async () => {
    expect(await projectName(project.root)).toBe("project");
    writeFileSync(join(project.root, "PROJECT.md"), "# Agenda Clara\n");
    expect(await projectName(project.root)).toBe("agenda-clara");
    writeFileSync(join(project.root, "PROJECT.md"), "# Projeto\n\n| Nome | Clínica São José |\n");
    expect(await projectName(project.root)).toBe("clinica-sao-jose");
  });

  test("status reads hermes.json and the latest run of each checklist; outdated warning", async () => {
    process.env.SPECSFY_HERMES_BIN = join(project.home, "no-hermes");
    writeFileSync(hermesFilePath(project.root), JSON.stringify({ schema: "specsfy.hermes/1", project: "project", agents: { seguranca: { profile: "project-seguranca", version: "0.1.0", installedAt: "2026-12-01T00:00:00Z", checklists: ["daily"] } } }));
    await recordRun(project.root, { agent: "seguranca", checklist: "daily", checked: 4, at: "2026-12-05T12:00:00Z" });
    const latest = await recordRun(project.root, { agent: "seguranca", checklist: "daily", checked: 4, at: "2026-12-06T12:00:00Z" });
    await addFinding(project.root, { agent: "seguranca", title: "x" });
    const status = await hermesStatus(project.root);
    const seguranca = status.agents.find((agent) => agent.name === "seguranca")!;
    expect(seguranca).toMatchObject({ installed: true, version: "0.1.0", outdated: true, openFindings: 1 });
    expect(seguranca.checklists[0]!.lastRun!.id).toBe(latest.id);
    expect(status.agents.find((agent) => agent.name === "coder")).toMatchObject({ installed: false, profile: "project-coder" });
    expect(await hermesOutdatedWarning(project.root)).toContain("project-seguranca (0.1.0)");
  });
});

describe("hermes: CLI with and without Hermes", () => {
  let project: ReturnType<typeof makeProject>;
  beforeEach(() => {
    project = makeProject();
  });
  afterEach(() => project.cleanup());

  test("install without Hermes reports the official command and changes nothing", async () => {
    const result = await cli(project, { SPECSFY_HERMES_BIN: join(project.home, "missing", "hermes") }, "hermes", "install", "--yes");
    expect(result.code).toBe(0);
    expect(result.json.data).toMatchObject({ executed: false, outcomes: [] });
    expect(result.json.data.plan.installCommand).toContain("hermes-agent.nousresearch.com/install.sh");
    expect(existsSync(hermesFilePath(project.root))).toBe(false);
  });

  test("install, update and remove call the fake Hermes and keep hermes.json", async () => {
    const fake = fakeHermes(join(project.home, "fake-bin"));
    const env = { PATH: `${join(project.home, "fake-bin")}:${process.env.PATH}`, SPECSFY_HERMES_BIN: fake.bin, SPECSFY_BIN: "specsfy" };
    const installed = await cli(project, env, "hermes", "install", "--agents", "seguranca,specs", "--yes");
    expect(installed.code).toBe(0);
    expect(installed.json.data.outcomes.map((item: { profile: string; ok: boolean }) => [item.profile, item.ok])).toEqual([["project-specs", true], ["project-seguranca", true]]);
    const calls = readFileSync(fake.log, "utf8");
    expect(calls).toMatch(/profile install \S+\/project-seguranca --name project-seguranca --yes\n/u);
    const yaml = readFileSync(join(fake.copies, "project-seguranca", "distribution.yaml"), "utf8");
    expect(yaml).toContain("name: project-seguranca");
    expect(readFileSync(join(fake.copies, "project-seguranca", "config.yaml"), "utf8")).toContain(`cwd: "${project.root}"`);
    const file = json(hermesFilePath(project.root));
    expect(Object.keys(file.agents).sort()).toEqual(["seguranca", "specs"]);
    expect(file.agents.seguranca).toMatchObject({ profile: "project-seguranca", checklists: ["daily"] });

    const updated = await cli(project, env, "hermes", "update", "--yes");
    expect(updated.code).toBe(0);
    expect(readFileSync(fake.log, "utf8")).toMatch(/--name project-seguranca --yes --force/u);
    expect(json(hermesFilePath(project.root)).agents.seguranca.updatedAt).toBeDefined();

    const status = await cli(project, env, "hermes", "status");
    expect(status.json.data.hermes).toEqual({ available: true, version: "0.23.6" });

    const removed = await cli(project, env, "hermes", "remove", "--agents", "specs", "--yes");
    expect(removed.code).toBe(0);
    expect(readFileSync(fake.log, "utf8")).toContain("profile delete project-specs --yes");
    expect(Object.keys(json(hermesFilePath(project.root)).agents)).toEqual(["seguranca"]);
  });

  test("findings commands: run, add, approve and list", async () => {
    const run = await cli(project, {}, "findings", "run", "--agent", "seguranca", "--checklist", "daily", "--checked", "4");
    expect(run.json.data.findings).toBe(0);
    const added = await cli(project, {}, "findings", "add", "--run", run.json.data.id, "--agent", "seguranca", "--title", "Segredo versionado", "--severity", "critical", "--evidence", "config/x.php:3");
    expect(added.json.data).toMatchObject({ status: "open", severity: "critical", evidence: ["config/x.php:3"] });
    const refused = await cli(project, {}, "findings", "dismiss", added.json.data.id);
    expect(refused.code).toBe(2);
    const approved = await cli(project, {}, "findings", "approve", added.json.data.id);
    expect(approved.json.data.outcome.kind).toBe("inbox");
    const list = await cli(project, {}, "findings", "list", "--agent", "seguranca");
    expect(list.json.data).toMatchObject({ count: 1, open: 0 });
    expect(list.json.data.runs[0].findings).toBe(1);
  });
});

describe("hermes: MCP tools", () => {
  let project: ReturnType<typeof makeProject>;
  let client: Client;
  beforeAll(async () => {
    project = makeProject();
    client = new Client({ name: "test", version: "0.0.0" });
    await client.connect(new StdioClientTransport({ command: "bun", args: ["run", join(CLI_DIR, "src/main.ts"), "mcp"], cwd: project.root, env: { ...cliEnv(project.home), PATH: `${process.env.PATH}`, SPECSFY_HERMES_BIN: join(project.home, "none") }, stderr: "pipe" }));
  });
  afterAll(async () => {
    await client.close();
    project.cleanup();
  });

  test("registers the spec 0042 tools and records a run and a finding", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name)).toEqual(expect.arrayContaining(["findings_add", "findings_run", "findings_list", "findings_set", "herdr_layout", "herdr_state", "hermes_status"]));
    expect(tools.find((tool) => tool.name === "findings_list")!.annotations?.readOnlyHint).toBe(true);
    const run = await client.callTool({ name: "findings_run", arguments: { agent: "dados", checklist: "weekly", checked: "3", project: project.root } });
    const runId = (run.structuredContent as { id: string }).id;
    const added = await client.callTool({ name: "findings_add", arguments: { run: runId, agent: "dados", title: "Migration sem down", evidence: ["database/migrations/x.php"], project: project.root } });
    expect(added.isError).toBeFalsy();
    const set = await client.callTool({ name: "findings_set", arguments: { id: (added.structuredContent as { id: string }).id, status: "resolved", project: project.root } });
    expect((set.structuredContent as { status: string }).status).toBe("resolved");
    const layout = await client.callTool({ name: "herdr_layout", arguments: { project: project.root } });
    expect((layout.structuredContent as { layout: { tabs: unknown[] } }).layout.tabs).toHaveLength(6);
  });
});
