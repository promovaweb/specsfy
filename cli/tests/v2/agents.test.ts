/**
 * Spec 0029: agents by kind of work, exceptions, resolution and the four
 * agents (Claude Code, Codex, Antigravity CLI, OpenCode).
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { AppError } from "../../src/app/errors.ts";
import { ExitCode } from "../../src/app/exit-codes.ts";
import { agentFromProcessName, currentAgent, deduceRole, initAgents, KNOWN_AGENTS, launchCommand, resolveAgent, ROLES, setOverride, setRole, showAgents } from "../../src/domain/v2/agents-file.ts";
import { isolate, json, makeProject, SPEC } from "./helpers.ts";

async function code(fn: () => Promise<unknown>): Promise<number | undefined> {
  try { await fn(); } catch (e) { return e instanceof AppError ? e.code : -1; }
  return undefined;
}

let project: ReturnType<typeof makeProject>;
let restore: () => void;
beforeEach(() => { project = makeProject(); restore = isolate(project.home, "codex"); });
afterEach(() => { restore(); project.cleanup(); });

describe("four agents", () => {
  test("the running agent is detected for the four agents", () => {
    expect(["claude", "/usr/local/bin/codex", "agy", "opencode --auto", "claude.exe"].map(agentFromProcessName)).toEqual(["claude-code", "codex", "antigravity-cli", "opencode", "claude-code"]);
    expect(agentFromProcessName("zsh")).toBeNull();
    for (const agent of KNOWN_AGENTS) {
      process.env.SPECSFY_AGENT = agent;
      expect(currentAgent()).toBe(agent);
    }
    expect(currentAgent("opencode")).toBe("opencode");
  });

  test("agents.json accepts the four agents in any role", async () => {
    for (const role of ROLES) {
      for (const agent of KNOWN_AGENTS) expect((await setRole(project.root, role, { agent, model: "m" })).agent).toBe(agent);
    }
    expect(KNOWN_AGENTS.map((agent) => launchCommand({ agent, model: "m", effort: "high" }))).toEqual([
      "claude --model m --effort high", "codex -m m -c model_reasoning_effort=high", "agy --model m", "opencode",
    ]);
  });

  test("an agent outside the list needs a command", async () => {
    expect(await code(() => setRole(project.root, "code", { agent: "aider" }))).toBe(ExitCode.USAGE);
    expect((await setRole(project.root, "code", { agent: "aider", command: "aider --model x" })).command).toBe("aider --model x");
  });
});

describe("resolution", () => {
  test("a project without agents.json resolves to the running agent", async () => {
    for (const agent of KNOWN_AGENTS) {
      process.env.SPECSFY_AGENT = agent;
      expect(await resolveAgent(project.root, { specPath: project.spec, task: "T002" })).toMatchObject({ agent, role: "code", source: "current" });
    }
    expect((await showAgents(project.root)).roles.every((role) => role.source === "current")).toBe(true);
  });

  test("a task exception wins over a spec exception, which wins over the role", async () => {
    await setRole(project.root, "interface", { agent: "claude-code", model: "claude-fable-5-2", effort: "medium" });
    expect(await resolveAgent(project.root, { specPath: project.spec, task: "T001" })).toMatchObject({ role: "interface", agent: "claude-code", source: "role" });
    await setOverride(project.root, { spec: "0007", role: "interface", agent: "opencode" });
    expect(await resolveAgent(project.root, { specPath: project.spec, task: "T001" })).toMatchObject({ agent: "opencode", source: "override-spec" });
    await setOverride(project.root, { spec: "7", task: "T1", role: "interface", agent: "antigravity-cli", model: "gemini-4-neon-high" });
    expect(await resolveAgent(project.root, { specPath: project.spec, task: "T001" })).toMatchObject({ agent: "antigravity-cli", model: "gemini-4-neon-high", command: "agy --model gemini-4-neon-high", source: "override-task" });
    await setOverride(project.root, { spec: "0007", task: "T001", remove: true });
    expect((await resolveAgent(project.root, { specPath: project.spec, task: "T001" })).source).toBe("override-spec");
    expect(json(join(project.root, ".specsfy", "agents.json")).schema).toBe("specsfy.agents/1");
  });

  test("an unknown role is refused with the accepted list", async () => {
    try {
      await setRole(project.root, "designer", { agent: "codex" });
      throw new Error("accepted");
    } catch (e) {
      expect((e as AppError).code).toBe(ExitCode.USAGE);
      expect((e as AppError).details?.accepted).toEqual([...ROLES]);
    }
    expect(await code(() => resolveAgent(project.root, { specPath: project.spec, role: "designer" }))).toBe(ExitCode.USAGE);
  });

  test("the task role comes from spec.json or is deduced", async () => {
    expect([deduceRole(SPEC, "T001"), deduceRole(SPEC, "T002"), deduceRole(SPEC, "T003"), deduceRole(SPEC, "R001")]).toEqual(["interface", "code", "tests", "review"]);
    writeFileSync(join(dirname(project.spec), "spec.json"), JSON.stringify({ schema: "specsfy.spec/1", tasks: { T002: { role: "documentation" } } }));
    expect((await resolveAgent(project.root, { specPath: project.spec, task: "T002" })).role).toBe("documentation");
  });

  test("init assigns every role and keeps roles already set", async () => {
    await setRole(project.root, "review", { agent: "codex", model: "gpt-6-astra", effort: "high" });
    const result = await initAgents(project.root, { agent: "claude-code" });
    expect(result.roles).toEqual(ROLES.filter((role) => role !== "review"));
    expect(json(join(project.root, ".specsfy", "agents.json")).roles.review.model).toBe("gpt-6-astra");
  });
});
