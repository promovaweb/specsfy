/**
 * v2 surface over the real CLI and a real MCP stdio session: commands, tools
 * and the `specsfy://agents` resource of specs 0026 to 0029 and 0039.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { CLI_DIR, cliEnv, runCli } from "../lifecycle/helpers.ts";
import { makeProject, text } from "./helpers.ts";

let project: ReturnType<typeof makeProject>;
let client: Client;
const env = () => ({ ...cliEnv(project.home), SPECSFY_AGENT: "opencode" });

beforeAll(async () => {
  project = makeProject();
  client = new Client({ name: "test", version: "0.0.0" });
  await client.connect(new StdioClientTransport({ command: "bun", args: ["run", join(CLI_DIR, "src/main.ts"), "mcp"], cwd: project.root, env: { ...env(), PATH: `${process.env.PATH}` }, stderr: "pipe" }));
});
afterAll(async () => {
  await client.close();
  project.cleanup();
});

async function cli(...args: string[]) {
  const proc = Bun.spawn(["bun", "run", join(CLI_DIR, "src/main.ts"), ...args, "--project", project.root, "--json"], { cwd: CLI_DIR, env: env(), stdout: "pipe", stderr: "pipe" });
  const [stdout] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
  return { code: await proc.exited, json: JSON.parse(stdout) };
}

const TOOLS = [
  "project_show", "project_phase", "project_init", "tasks_status", "tasks_flag", "spec_reviews", "spec_review_add",
  "time_start", "time_stop", "time_add", "time_fix", "time_gaps", "timesheet",
  "agents_show", "agents_set", "agents_override", "agents_resolve",
  "comments_list", "comments_add", "comments_reply", "comments_set",
];

describe("v2 surface", () => {
  test("registers every tool and the agents resource", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name)).toEqual(expect.arrayContaining(TOOLS));
    expect(tools.find((tool) => tool.name === "project_show")!.annotations?.readOnlyHint).toBe(true);
    expect(tools.find((tool) => tool.name === "tasks_status")!.annotations?.readOnlyHint).toBe(false);
    const resource = await client.readResource({ uri: "specsfy://agents" });
    const body = JSON.parse(String((resource.contents[0] as { text: string }).text));
    expect(body.roles[0]).toMatchObject({ role: "orchestrator", agent: "opencode", source: "current" });
  });

  test("tasks_status and comments_add over MCP write the spec", async () => {
    const status = await client.callTool({ name: "tasks_status", arguments: { spec: "0007", task: "T001", status: "in_progress", project: project.root } });
    expect(status.isError).toBeFalsy();
    expect(text(project.spec)).toContain("- [~] T001");
    const added = await client.callTool({ name: "comments_add", arguments: { spec: "0007", text: "Revisar o título", project: project.root } });
    expect((added.structuredContent as { review_task: string }).review_task).toBe("R001");
  });

  test("CLI: project, phase with --force, gate tasks in the mockup phase", async () => {
    expect((await cli("project", "init", "--mvp", "skipped")).json.data.phase).toBe("specification");
    const refused = await cli("project", "phase", "backend");
    expect(refused.code).toBe(10);
    expect((await cli("project", "phase", "mockup")).code).toBe(0);
    const gate = await cli("gate", "tasks", "0007", "--allow-draft");
    expect(gate.code).toBe(10);
    expect(gate.json.data.policy[0]).toMatchObject({ rule: "mockup-phase", fail: true });
  });

  test("CLI: time, timesheet and agents", async () => {
    expect((await cli("time", "add", "0007", "T003", "--start", "2026-12-06T10:00:00Z", "--end", "2026-12-06T11:00:00Z")).code).toBe(0);
    const sheet = await cli("timesheet", "--group", "agent", "--timezone", "UTC", "--from", "2026-12-06", "--to", "2026-12-06");
    expect(sheet.json.data.groups).toEqual([{ key: "opencode", seconds: 3600, entries: 1, agents: { opencode: 3600 } }]);
    expect((await cli("agents", "set", "review", "--agent", "codex", "--model", "gpt-6-astra", "--effort", "high")).json.data.command).toBe("codex -m gpt-6-astra -c model_reasoning_effort=high");
    const unknown = await cli("agents", "set", "designer", "--agent", "codex");
    expect(unknown.code).toBe(2);
    expect((await cli("agents", "resolve", "0007", "R001")).json.data).toMatchObject({ role: "review", agent: "codex" });
  });

  test("CLI: a v1 command on a project without v2 files keeps working", async () => {
    const other = makeProject();
    try {
      mkdirSync(join(other.root, "docs"), { recursive: true });
      writeFileSync(join(other.root, "docs", ".keep"), "");
      const result = await runCli(["tasks", "check", "0007", "T001", "--project", other.root, "--json"], other.home);
      expect(result.code).toBe(0);
      expect(result.json.data.checked).toBe(true);
      expect(await Bun.file(join(other.root, "specs", "in-progress", "0007-orders", "spec.json")).exists()).toBe(false);
    } finally {
      other.cleanup();
    }
  });
});
