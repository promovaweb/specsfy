/**
 * Defects found by the v2 example project (batch S): each test reproduces
 * one case reported in the example run and checks the fix.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { hostname } from "node:os";
import { basename, dirname, join } from "node:path";
import { appendReviewTask, parseReviewTasks, scanSpecs, shortSpecTitle } from "../../src/domain/progress.ts";
import { equivalentSpecJson, planMigration } from "../../src/domain/v2/migrate-v1.ts";
import { initProject, serverTaskViolations, showProject } from "../../src/domain/v2/project-file.ts";
import { projectSummary } from "../../src/server/views.ts";
import { approveMockup } from "../../src/domain/v2/mockup.ts";
import { setStatus } from "../../src/domain/v2/task-status.ts";
import { timeSettings, timesheet } from "../../src/domain/v2/time.ts";
import { addComment, setComment, specTarget } from "../../src/domain/v2/comments.ts";
import { agyMcpNotice, AGY_MCP_CONFIG_VARIABLE, existingCommand, syncAgentMcp } from "../../src/domain/agent-mcp.ts";
import { writeProjectSettings } from "../../src/config/project-settings.ts";
import { explainMissingSkill } from "../../src/domain/installer.ts";
import { frameworkSettings, requiredOnly } from "../../src/cli/commands/framework.ts";
import { AppError } from "../../src/app/errors.ts";
import { ExitCode } from "../../src/app/exit-codes.ts";
import { allowedHosts, defaultCommand, serveHost } from "../../src/server/processes.ts";
import viteTemplate from "../../src/domain/v2/mockup-kit/runtime/vite.config.ts.tpl" with { type: "text" };
import storybookTemplate from "../../src/domain/v2/mockup-kit/storybook/main.ts.tpl" with { type: "text" };
import { runCli } from "../lifecycle/helpers.ts";
import { isolate, json, makeProject, SPEC, text, writeSettings } from "./helpers.ts";

let project: ReturnType<typeof makeProject>;
let restore: () => void;
beforeEach(() => { project = makeProject(); restore = isolate(project.home); });
afterEach(() => { restore(); project.cleanup(); });

const specJson = () => join(dirname(project.spec), "spec.json");

describe("migrate v2 on a native v2 project (item 20)", () => {
  test("spec.json written by tasks status is current, not an update; the project is not v1", async () => {
    await initProject(project.root, { flow: "classic" });
    await setStatus(project.root, project.spec, "T001", "in_progress");
    const plan = await planMigration(project.root);
    const spec = plan.specs.find((item) => item.spec === "0007")!;
    expect(spec.action).toBe("current");
    expect(spec.reason).toContain("kept by the v2 commands");
    expect(plan.v1).toBe(false);
  });

  test("a native spec without spec.json needs nothing yet: spec.md is in charge", async () => {
    await initProject(project.root, { flow: "classic" });
    const plan = await planMigration(project.root);
    expect(plan.specs[0]!.action).toBe("current");
    expect(plan.v1).toBe(false);
  });

  test("a v1 project (no project.json, spec without spec.json) is v1", async () => {
    const plan = await planMigration(project.root);
    expect(plan.v1).toBe(true);
    expect(plan.specs[0]!.action).toBe("create");
  });

  test("equivalence: an absent record follows spec.md; a contradicting record is not equal", () => {
    const tasks = [{ id: "T001", status: "open" as const }, { id: "T003", status: "done" as const }];
    expect(equivalentSpecJson(JSON.stringify({ tasks: {} }), tasks)).toBe(true);
    expect(equivalentSpecJson(null, tasks)).toBe(true);
    expect(equivalentSpecJson(JSON.stringify({ tasks: { T001: { status: "in_progress" }, T003: { status: "done" } } }), tasks)).toBe(true);
    expect(equivalentSpecJson(JSON.stringify({ tasks: { T003: { status: "open" } } }), tasks)).toBe(false);
  });

  test("without a terminal and without --yes the command says what to pass (exit 2, not a silent 130)", async () => {
    const run = await runCli(["migrate", "v2", "--project", project.root], project.home);
    expect(run.code).toBe(2);
    expect(run.stderr).toContain("No terminal to confirm the migration");
    expect(run.stderr).toContain("--yes");
  });
});

describe("command name of the MCP entry (items 6, 16, 20)", () => {
  test("a command the person adjusted stays; new files use it too", async () => {
    writeFileSync(join(project.root, ".mcp.json"), JSON.stringify({ mcpServers: { specsfy: { command: "specsfy2", args: ["mcp"] } } }));
    await syncAgentMcp(project.root);
    expect(json(join(project.root, ".mcp.json")).mcpServers.specsfy.command).toBe("specsfy2");
    expect(json(join(project.root, "opencode.json")).mcp.specsfy.command).toEqual(["specsfy2", "mcp"]);
    expect(text(join(project.root, ".codex", "config.toml"))).toContain('command = "specsfy2"');
    expect(json(join(project.root, ".agents/plugins/specsfy/mcp_config.json")).mcpServers.specsfy.command).toBe("specsfy2");
    // a second run changes nothing
    expect((await syncAgentMcp(project.root, false)).changed).toEqual([]);
  });

  test("the project key mcp.command wins over the files", async () => {
    writeFileSync(join(project.root, ".mcp.json"), JSON.stringify({ mcpServers: { specsfy: { command: "specsfy", args: ["mcp"] } } }));
    writeProjectSettings(project.root, { mcp: { command: "specsfy2" } });
    await syncAgentMcp(project.root);
    expect(json(join(project.root, ".mcp.json")).mcpServers.specsfy.command).toBe("specsfy2");
  });

  test("existingCommand reads the codex table", () => {
    expect(existingCommand({ agent: "codex", path: ".codex/config.toml" }, '[other]\ncommand = "x"\n\n[mcp_servers.specsfy]\ncommand = "specsfy2"\nargs = ["mcp"]\n')).toBe("specsfy2");
  });

  test("the agy advice uses the same name", async () => {
    const previous = process.env[AGY_MCP_CONFIG_VARIABLE];
    process.env[AGY_MCP_CONFIG_VARIABLE] = join(project.root, "agy-global.json");
    try {
      writeProjectSettings(project.root, { mcp: { command: "specsfy2" } });
      const notice = await agyMcpNotice(project.root);
      expect(notice.snippet).toContain('"command": "specsfy2"');
    } finally {
      if (previous === undefined) delete process.env[AGY_MCP_CONFIG_VARIABLE];
      else process.env[AGY_MCP_CONFIG_VARIABLE] = previous;
    }
  });
});

describe("project timezone (item 13)", () => {
  test("time.timezone of the project wins over the user one", async () => {
    writeSettings(project.home, { time: { timezone: "America/New_York" } });
    expect(timeSettings(project.root).timezone).toBe("America/New_York");
    writeProjectSettings(project.root, { time: { timezone: "America/Sao_Paulo" } });
    expect(timeSettings(project.root).timezone).toBe("America/Sao_Paulo");
    expect((await timesheet(project.root)).timezone).toBe("America/Sao_Paulo");
  });

  test("config set --project writes .specsfy/settings.json", async () => {
    const run = await runCli(["config", "set", "time.timezone", "America/Sao_Paulo", "--project", project.root, "--json"], project.home);
    expect(run.code).toBe(0);
    expect(run.json.data.scope).toBe("project");
    expect(json(join(project.root, ".specsfy", "settings.json"))).toEqual({ time: { timezone: "America/Sao_Paulo" } });
    const get = await runCli(["config", "get", "time.timezone", "--project", project.root, "--json"], project.home);
    expect(get.json.data.value).toBe("America/Sao_Paulo");
    expect(existsSync(join(project.home, "settings.json"))).toBe(false);
  });
});

describe("framework source of the project", () => {
  test("catalog.repository and skills.agents of the project win over the user ones", () => {
    writeSettings(project.home, { catalog: { repository: "/user/source" }, skills: { agents: "codex" } });
    expect(frameworkSettings(project.root)).toEqual({ repository: "/user/source", agents: "codex" });
    writeProjectSettings(project.root, { catalog: { repository: "/project/source" } });
    expect(frameworkSettings(project.root)).toEqual({ repository: "/project/source", agents: "codex" });
    expect(frameworkSettings().repository).toBe("/user/source");
  });
});

describe("time of the review task (item 4)", () => {
  test("comments set closes the open entry of the R task", async () => {
    const created = await addComment(project.root, specTarget(project.spec), { text: "Revisar o texto." });
    await setStatus(project.root, project.spec, created.review_task!, "in_progress");
    expect(json(specJson()).tasks.R001.time[0].end).toBeNull();
    await setComment(project.root, created.id, { status: "applied", resolution: "Texto revisado." });
    const record = json(specJson()).tasks.R001;
    expect(record.status).toBe("done");
    expect(record.time[0].end).not.toBeNull();
  });

  test("tasks status done on a task already done closes the open entry", async () => {
    await setStatus(project.root, project.spec, "T001", "in_progress");
    const data = json(specJson());
    data.tasks.T001.status = "done";
    writeFileSync(specJson(), JSON.stringify(data));
    writeFileSync(project.spec, readFileSync(project.spec, "utf8").replace("- [~] T001", "- [x] T001"));
    const result = await setStatus(project.root, project.spec, "T001", "done");
    expect(result.time.stopped).not.toBeNull();
    expect(json(specJson()).tasks.T001.time[0].end).not.toBeNull();
  });
});

describe("number of the review section (item 3)", () => {
  const template = "# 0001 X\n\n### 14. Tarefas\n\n- [ ] T001 [CODE] a\n\n### 15. Ordem de execução\n\nT001\n\n## Ato III\n\n### 16. Dependências\n\n### 17. Decisões\n\n### 18. Definition of Done\n\n- [ ] ok\n";

  test("a new section takes the next free number and goes after the last one", () => {
    const out = appendReviewTask(template, "comentário c-1", "texto").content;
    expect(out).toContain("### 19. Comentários e revisão");
    expect(out.match(/^### 15\./gmu)).toHaveLength(1);
    expect(out.indexOf("### 19.")).toBeGreaterThan(out.indexOf("### 18."));
    expect(parseReviewTasks(out).map((task) => task.id)).toEqual(["R001"]);
  });

  test("older specs with 15. Comentários e revisão are still read and appended to", () => {
    const old = `${template}\n### 15. Comentários e revisão\n\n- [ ] R001 [comentário c-1] a\n`;
    expect(parseReviewTasks(old).map((task) => task.id)).toEqual(["R001"]);
    const out = appendReviewTask(old, "comentário c-2", "b").content;
    expect(parseReviewTasks(out).map((task) => task.id)).toEqual(["R001", "R002"]);
    expect(out).not.toContain("19. Comentários");
  });
});


describe("install --specialist (item 6)", () => {
  test("a skill missing in the pinned source explains the tag and suggests --latest", () => {
    const failure = new AppError(ExitCode.GENERIC_ERROR, "invalid or missing skill in the source: specsfy-00-mvp");
    const fallback = explainMissingSkill(failure, "https://example.com/specsfy.git", "v9.9.9", false) as AppError;
    expect(fallback.message).toContain("The tag v9.9.9 of this binary does not exist in https://example.com/specsfy.git yet");
    expect(fallback.message).toContain("--latest");
    const pinned = explainMissingSkill(failure, "https://example.com/specsfy.git", "v9.9.9", true) as AppError;
    expect(pinned.message).toContain("older line of the framework");
    expect(pinned.code).toBe(ExitCode.GENERIC_ERROR);
    const other = new AppError(ExitCode.GENERIC_ERROR, "something else");
    expect(explainMissingSkill(other, "r", "v1", true)).toBe(other);
  });

  test("a specialist that entered as a requirement is reported with who required it", () => {
    const resolved = [
      { name: "specsfy-specialist-docker", requires: [] },
      { name: "specsfy-specialist-server", requires: ["specsfy-specialist-docker"] },
      { name: "specsfy-specialist-delivery", requires: ["specsfy-specialist-server", "specsfy-specialist-docker"] },
    ];
    expect(requiredOnly(["specsfy-specialist-delivery"], resolved)).toEqual([
      { name: "specsfy-specialist-docker", by: ["specsfy-specialist-server", "specsfy-specialist-delivery"] },
      { name: "specsfy-specialist-server", by: ["specsfy-specialist-delivery"] },
    ]);
  });
});

describe("mockup and Storybook over the network (item 18)", () => {
  test("the default commands pass {host}, and serve.host of the project wins", async () => {
    mkdirSync(join(project.root, "mockup"), { recursive: true });
    writeFileSync(join(project.root, "mockup", "routes.json"), "{}");
    mkdirSync(join(project.root, ".storybook"), { recursive: true });
    expect(defaultCommand(project.root, "mockup")).toContain("--host {host}");
    expect(defaultCommand(project.root, "storybook")).toContain("--host {host}");
    const file = { schema: "specsfy.servers/1", host: "0.0.0.0", servers: {} };
    expect(serveHost(file, undefined, project.root)).toBe("0.0.0.0");
    writeProjectSettings(project.root, { serve: { host: "100.64.0.1", allowedHosts: ".ts.net, example.test" } });
    expect(serveHost(file, undefined, project.root)).toBe("100.64.0.1");
    expect(allowedHosts(project.root)).toEqual(expect.arrayContaining([hostname(), ".ts.net", "example.test"]));
  });

  test("the kit accepts every host name with 0.0.0.0 and the machine name otherwise", () => {
    expect(viteTemplate).toContain("server: { host, allowedHosts, fs: { allow: [root] } }");
    expect(viteTemplate).toContain("host === '0.0.0.0' || host === '::'");
    expect(viteTemplate).toContain("SPECSFY_ALLOWED_HOSTS");
    expect(viteTemplate).not.toContain("host: '127.0.0.1'");
    expect(storybookTemplate).toContain("server: { ...viteConfig.server, allowedHosts }");
  });
});

describe("mockup rounds and gates of the mockup phase (items 8, 9, 10)", () => {
  function secondSpec(): string {
    const directory = join(project.root, "specs", "planned", "0009-agenda");
    mkdirSync(directory, { recursive: true });
    const path = join(directory, "spec.md");
    writeFileSync(path, SPEC.replace("# 0007 Pedidos", "# 0009 Agenda").replace("- [ ] T001 [UI]", "- [x] T001 [UI]"));
    return path;
  }

  async function mockupPhase(): Promise<void> {
    await initProject(project.root, { flow: "mockup-first", mvp: "skipped" });
    const path = join(project.root, ".specsfy", "project.json");
    const data = json(path);
    data.phase = "mockup";
    writeFileSync(path, JSON.stringify(data));
  }

  test("mockup approve --spec approves one round while another spec still has interface tasks, and the phase moves to backend", async () => {
    secondSpec();
    await mockupPhase();
    let failure: unknown;
    try { await approveMockup(project.root, { by: "luiz" }); } catch (caught) { failure = caught; }
    expect((failure as AppError).code).toBe(ExitCode.GATE_FAILED);
    const approved = await approveMockup(project.root, { by: "luiz", note: "Rodada 1", specs: ["0009"] });
    expect(approved).toMatchObject({ specs: ["0009"], phase: "backend" });
    const file = json(join(project.root, ".specsfy", "project.json"));
    expect(file.mockup).toMatchObject({ approvedBy: "luiz", specs: ["0009"], rounds: [{ by: "luiz", note: "Rodada 1", specs: ["0009"] }] });
    expect(file.phase).toBe("backend");
    expect(file.history.at(-1)).toMatchObject({ from: "mockup", to: "backend", reason: "mockup approve" });
  });

  test("gate tasks in the mockup phase accepts server tasks under Fase de servidor and refuses them in Fase de interface", () => {
    const content = [
      "### 14. Tarefas", "", "#### Fase de interface", "",
      "- [ ] T001 [UI] Criar a página em resources/js/pages/patients/index.tsx — Depends: none",
      "- [ ] T002 [CODE] Criar o model Patient em app/Models/Patient.php — Depends: none", "",
      "#### Fase de servidor", "",
      "- [ ] T003 [CODE] [MIGRATION] Criar a migration em database/migrations/create_patients.go — Depends: T001", "",
      "### 15. Ordem de execução", "",
    ].join("\n");
    expect(serverTaskViolations(content).map((item) => item.task)).toEqual(["T002"]);
  });
});

describe("panel additions: short spec title and project name", () => {
  test("spec titles drop the template prefix for display; the file keeps its H1", async () => {
    const path = join(project.root, "specs", "planned", "0009-agenda", "spec.md");
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, SPEC.replace("# 0007 Pedidos", "# Especificação integrada: Agenda do dia"));
    const spec = (await scanSpecs(project.root)).find((item) => item.path === path);
    expect(spec?.title).toBe("Agenda do dia");
    expect(text(path)).toContain("# Especificação integrada: Agenda do dia");
    expect(shortSpecTitle("Especificacao integrada:  Ficha")).toBe("Ficha");
  });

  test("project init --name records the name; project show and the panel use it, the folder is the default", async () => {
    expect((await showProject(project.root)).name).toBe(basename(project.root));
    await initProject(project.root, { flow: "mockup-first", mvp: "skipped", name: "  Clínica Bem-Estar " });
    expect(json(join(project.root, ".specsfy", "project.json")).name).toBe("Clínica Bem-Estar");
    expect(await showProject(project.root)).toMatchObject({ name: "Clínica Bem-Estar", nameSource: "project" });
    expect((await projectSummary(project.root)).name).toBe("Clínica Bem-Estar");
  });
});
