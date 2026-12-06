/**
 * Spec 0043: migrator from v1 to v2. A v1 project with specs in every state,
 * in a Git repository with dated commits and a tag, migrated by
 * `planMigration` and `applyMigration` and by `specsfy migrate v2`.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { scanSpecs } from "../../src/domain/progress.ts";
import { agentOfAuthor, applyMigration, completedStages, migratedPhase, migrationNotice, planMigration } from "../../src/domain/v2/migrate-v1.ts";
import { collectProjectChecks } from "../../src/cli/commands/doctor.ts";
import { runCli } from "../lifecycle/helpers.ts";
import { isolate, json, text } from "./helpers.ts";

function spec(number: string, title: string, gates: { definition: string; plan: string; delivery: string }, tasks: string, extra = ""): string {
  return `# ${number} ${title}

| Metadado | Valor |
| --- | --- |
| Status | Draft |
| Milestones | M01 |
| Definition Gate | ${gates.definition} |
| Plan Gate | ${gates.plan} |
| Delivery Gate | ${gates.delivery} |

## 5. Regras de negócio

Atende ao item MVP-00${Number(number)} do MVP.

### 14. Tarefas

#### Implementação

${tasks}
${extra}`;
}

const PENDING = { definition: "Pending", plan: "Pending", delivery: "Pending" };
const DEFINED = { definition: "Passed", plan: "Pending", delivery: "Pending" };
const PLANNED = { definition: "Passed", plan: "Passed", delivery: "Pending" };
const DONE = { definition: "Passed", plan: "Passed", delivery: "Passed" };

const SPECS: Array<[string, string, string]> = [
  ["draft", "0001-rascunho", spec("0001", "Rascunho", PENDING, "- [ ] T001 [CODE] Criar a tela — Depends: none\n")],
  ["defined", "0002-definida", spec("0002", "Definida", DEFINED, "- [ ] T001 [UI] Criar a lista — Depends: none\n")],
  ["planned", "0003-planejada", spec("0003", "Planejada", PLANNED, "- [ ] T001 [TEST] Cobrir o filtro — Depends: none\n- [ ] T002 [DOC] Documentar — Depends: T001\n")],
  ["in-progress", "0004-em-andamento", spec("0004", "Em andamento", PLANNED, "- [x] T001 [CODE] Criar o modelo — Depends: none\n- [~] T002 [CODE] Criar a rota — Depends: T001\n- [!] T003 [UI] Criar a página — Depends: T002\n- [ ] T004 [TEST] Cobrir — Depends: T003\n",
    "\n## 15. Comentários e revisão\n\n- [ ] R001 [comentário c-20261201-100000-a1] Revisar o texto do botão\n")],
  ["review", "0005-revisao", spec("0005", "Revisão", PLANNED, "- [x] T001 [CODE] Criar o filtro — Depends: none\n")],
  ["completed", "0006-entregue", spec("0006", "Entregue", DONE, "- [x] T001 [CODE] Criar a exportação — Depends: none\n- [x] T002 [TEST] Cobrir — Depends: T001\n")],
  ["completed", "0007-entregue-depois", spec("0007", "Entregue depois", DONE, "- [x] T001 [CODE] Criar o relatório — Depends: none\n")],
];

let base: string;
let root: string;
let home: string;
let restore: () => void;

function git(...args: string[]): string {
  return gitAt("2026-11-01T12:00:00Z", ...args);
}

function gitAt(date: string, ...args: string[]): string {
  const env = { ...process.env, GIT_AUTHOR_NAME: "Pessoa", GIT_AUTHOR_EMAIL: "pessoa@example.com", GIT_COMMITTER_NAME: "Pessoa", GIT_COMMITTER_EMAIL: "pessoa@example.com", GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date };
  const run = Bun.spawnSync(["git", "-C", root, ...args], { stdout: "pipe", stderr: "pipe", env });
  if (run.exitCode !== 0) throw new Error(run.stderr.toString());
  return run.stdout.toString().trim();
}

function write(path: string, content: string): void {
  mkdirSync(join(root, path, ".."), { recursive: true });
  writeFileSync(join(root, path), content);
}

/** Builds the v1 project: specs move through the states in dated commits; v0.1.0 tags the delivery of 0006. */
function buildProject(): void {
  base = mkdtempSync(join(tmpdir(), "specsfy-migrate-"));
  root = join(base, "project");
  home = join(base, "home");
  mkdirSync(home, { recursive: true });
  mkdirSync(root, { recursive: true });
  git("init", "-q", "-b", "main");
  write("specs/milestones/M01.md", "# Milestone 1\n\nSpecs: `0006-entregue`.\n");
  write("specs/backlog/0001-exportacao.md", "# Backlog: Exportação\n\n| Metainformação | Valor |\n| --- | --- |\n| ID | BACKLOG-0001 |\n| Status | Promoted |\n| MVP | MVP-006 |\n| Spec promovida | `specs/completed/0006-entregue/spec.md` |\n");
  write("CHANGELOG.md", "# Changelog\n\n## [0.1.0] - 2026-11-03\n\n### Adicionado\n\n- Exportação de pedidos.\n");
  write("artisan", "#!/usr/bin/env php\n");
  for (const [state, slug, content] of SPECS) {
    const first = state === "completed" ? "in-progress" : state;
    write(`specs/${first}/${slug}/spec.md`, content);
  }
  git("add", "-A");
  gitAt("2026-11-01T12:00:00Z", "commit", "-q", "-m", "specs da v1");
  write("specs/in-progress/0006-entregue/notes.md", "trabalho\n");
  git("add", "-A");
  gitAt("2026-11-02T09:00:00Z", "commit", "-q", "-m", "0006 T001 exportação");
  mkdirSync(join(root, "specs", "completed"), { recursive: true });
  gitAt("2026-11-02T11:30:00Z", "mv", "specs/in-progress/0006-entregue", "specs/completed/0006-entregue");
  gitAt("2026-11-02T11:30:00Z", "commit", "-q", "-m", "0006 entregue");
  gitAt("2026-11-03T10:00:00Z", "tag", "v0.1.0");
  gitAt("2026-11-04T10:00:00Z", "mv", "specs/in-progress/0007-entregue-depois", "specs/completed/0007-entregue-depois");
  gitAt("2026-11-04T10:00:00Z", "commit", "-q", "-m", "0007 entregue");
}

/** Every file under the project, except .git, with its content. */
function snapshot(): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      if (name === ".git") continue;
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else out.set(relative(root, path), readFileSync(path, "utf8"));
    }
  };
  walk(root);
  return out;
}

function specMarkdowns(files: Map<string, string>): Record<string, string> {
  return Object.fromEntries([...files].filter(([path]) => path.endsWith("spec.md")).sort());
}

async function progress(): Promise<unknown[]> {
  return (await scanSpecs(root)).map((item) => ({ slug: item.slug, gates: [item.definition_gate, item.plan_gate, item.delivery_gate], percent: item.percent, done: item.completed_tasks, total: item.total_tasks, tasks: item.task_status, review: item.review }));
}

beforeEach(() => {
  buildProject();
  restore = isolate(home, "claude-code");
});
afterEach(() => {
  restore();
  rmSync(base, { recursive: true, force: true });
});

describe("plan and apply", () => {
  test("plans every file, applies it and a second run changes nothing", async () => {
    const plan = await planMigration(root);
    expect(plan.needed).toBe(true);
    expect(plan.flow).toBe("classic");
    expect(plan.project).toMatchObject({ action: "create" });
    expect(plan.project.reason).toContain("laravel-php");
    expect(plan.agents.action).toBe("create");
    expect(plan.specs.map((item) => [item.spec, item.folder, item.action])).toEqual([
      ["0001", "draft", "create"], ["0002", "defined", "create"], ["0003", "planned", "create"], ["0004", "in-progress", "create"],
      ["0005", "review", "create"], ["0006", "completed", "create"], ["0007", "completed", "create"],
    ]);
    expect(plan.changelog).toMatchObject({ action: "create", releases: 1, items: 1 });
    expect(plan.releases).toEqual([
      expect.objectContaining({ spec: "0006", version: "0.1.0", tag: "v0.1.0", action: "create" }),
      expect.objectContaining({ spec: "0007", version: null, action: "skip" }),
    ]);
    expect(plan.mcp.every((item) => item.action === "create")).toBe(true);
    expect(plan.skills.map((item) => item.folder)).toEqual([".agents/skills", ".claude/skills"]);

    const result = await applyMigration(plan);
    expect(result.applied).toBe(true);
    expect(json(join(root, ".specsfy/project.json"))).toMatchObject({ schema: "specsfy.project/1", flow: "classic", origin: "existing", phase: null, stack: { backend: "laravel-php" } });
    expect(json(join(root, ".specsfy/agents.json")).roles.code.agent).toBe("claude-code");
    expect(json(join(root, ".specsfy/changelog.json")).releases.some((release: { version: string }) => release.version === "0.1.0")).toBe(true);
    expect(text(join(root, ".mcp.json"))).toContain("specsfy");

    const s4 = json(join(root, "specs/in-progress/0004-em-andamento/spec.json"));
    expect(s4.tasks).toMatchObject({
      T001: { status: "done", role: "code" },
      T002: { status: "in_progress", role: "code" },
      T003: { status: "error", role: "interface" },
      T004: { status: "open", role: "tests" },
      R001: { status: "open", role: "review" },
    });
    expect(Object.keys(s4.stages)).toEqual(["specify", "validate", "tasks"]);
    expect(s4.mvp).toEqual(["MVP-004"]);
    expect(s4.links).toEqual({ milestones: ["M01"] });
    const s1 = json(join(root, "specs/draft/0001-rascunho/spec.json"));
    expect(s1.stages).toEqual({});
    const s6 = json(join(root, "specs/completed/0006-entregue/spec.json"));
    expect(s6.release).toBe("0.1.0");
    expect(Object.keys(s6.stages)).toEqual(["specify", "validate", "tasks", "implement"]);
    expect(s6.links).toEqual({ milestones: ["M01"], backlog: ["BACKLOG-0001"] });
    expect(s6.mvp).toEqual(["MVP-006"]);
    expect(s6.tasks.T001.time).toBeUndefined();
    expect(json(join(root, "specs/completed/0007-entregue-depois/spec.json")).release).toBeUndefined();

    const before = snapshot();
    const again = await planMigration(root);
    expect(again.needed).toBe(false);
    expect([again.project, again.agents, again.changelog, ...again.specs, ...again.mcp].every((item) => item.action === "current" || item.action === "skip")).toBe(true);
    expect((await applyMigration(again)).applied).toBe(false);
    expect(snapshot()).toEqual(before);
  });

  test("spec.md stays byte for byte and gates and progress are the same in the classic flow", async () => {
    const markdown = specMarkdowns(snapshot());
    const counters = await progress();
    await applyMigration(await planMigration(root));
    expect(specMarkdowns(snapshot())).toEqual(markdown);
    expect(await progress()).toEqual(counters);
  });

  test("an incomplete spec.json is updated, keeping its keys; a divergent marker follows spec.md", async () => {
    writeFileSync(join(root, "specs/review/0005-revisao/spec.json"), JSON.stringify({ schema: "specsfy.spec/1", spec: "0005", tasks: { T001: { status: "open", agent: "codex" } }, stages: {}, reviews: [], custom: 1 }));
    const plan = await planMigration(root);
    const item = plan.specs.find((entry) => entry.spec === "0005")!;
    expect(item.action).toBe("update");
    expect(item.divergences).toEqual([{ task: "T001", markdown: "done", json: "open" }]);
    expect(plan.warnings.some((warning) => warning.includes("spec 0005 T001"))).toBe(true);
    await applyMigration(plan);
    const file = json(join(root, "specs/review/0005-revisao/spec.json"));
    expect(file).toMatchObject({ custom: 1, tasks: { T001: { status: "done", agent: "codex", role: "code" } } });
    expect(Object.keys(file.stages)).toEqual(["specify", "validate", "tasks", "implement"]);
  });

  test("a project without specs migrates only the project and the agents", async () => {
    rmSync(join(root, "specs"), { recursive: true, force: true });
    rmSync(join(root, "CHANGELOG.md"));
    mkdirSync(join(root, "specs"));
    const plan = await planMigration(root);
    expect(plan.specs).toEqual([]);
    expect(plan.changelog.action).toBe("skip");
    expect(plan.warnings).toContain("The project has no spec: only the project and the agents are migrated.");
    await applyMigration(plan);
    expect(existsSync(join(root, ".specsfy/project.json"))).toBe(true);
    expect(existsSync(join(root, ".specsfy/agents.json"))).toBe(true);
  });

  test("a failure in the middle restores what the run wrote", async () => {
    const before = snapshot();
    const plan = await planMigration(root);
    let writes = 0;
    await expect(applyMigration(plan, { afterWrite: () => { if (++writes === 4) throw new Error("disk full"); } })).rejects.toThrow("disk full");
    expect(snapshot()).toEqual(before);
    expect(existsSync(join(root, ".specsfy"))).toBe(false);
  });

  test("an existing project.json keeps its flow and refuses a different --flow", async () => {
    write(".specsfy/project.json", JSON.stringify({ schema: "specsfy.project/1", flow: "classic", phase: null }));
    await expect(planMigration(root, { flow: "mockup-first" })).rejects.toThrow(/does not change it/);
    const plan = await planMigration(root, { flow: "classic" });
    expect(plan.project.action).toBe("current");
  });
});

describe("time from Git", () => {
  test("only with the option: tasks without commits of their own split the window of the spec, without overlap", async () => {
    const without = await planMigration(root);
    expect(without.specs.every((item) => item.time === 0)).toBe(true);
    const plan = await planMigration(root, { timeFromGit: true });
    const s6 = plan.specs.find((item) => item.spec === "0006")!;
    expect(s6.time).toBe(2);
    await applyMigration(plan);
    const file = json(join(root, "specs/completed/0006-entregue/spec.json"));
    // The first commit added every spec at once and stays out; 0006 alone was
    // touched at 09:00 and 11:30, split between T001 and T002.
    expect(file.tasks.T001.time).toEqual([expect.objectContaining({ source: "suggested", agent: "human", start: "2026-11-02T09:00:00Z", end: "2026-11-02T10:15:00Z" })]);
    expect(file.tasks.T002.time).toEqual([expect.objectContaining({ start: "2026-11-02T10:15:00Z", end: "2026-11-02T11:30:00Z" })]);
    expect(file.tasks.T001.time).toHaveLength(1);
    expect(json(join(root, "specs/draft/0001-rascunho/spec.json")).tasks.T001.time).toBeUndefined();
    const again = await planMigration(root, { timeFromGit: true });
    expect(again.needed).toBe(false);
  });

  test("a task cited with the spec in two commits gets their window, capped at maxEntryHours", async () => {
    gitAt("2026-11-05T08:00:00Z", "commit", "-q", "--allow-empty", "-m", "0006 T002 começo");
    gitAt("2026-11-05T19:00:00Z", "commit", "-q", "--allow-empty", "-m", "0006 T002 fim");
    await applyMigration(await planMigration(root, { timeFromGit: true }));
    const file = json(join(root, "specs/completed/0006-entregue/spec.json"));
    expect(file.tasks.T002.time).toEqual([expect.objectContaining({ start: "2026-11-05T08:00:00Z", end: "2026-11-05T16:00:00Z" })]);
    expect(file.tasks.T001.time).toEqual([expect.objectContaining({ start: "2026-11-02T09:00:00Z", end: "2026-11-02T11:30:00Z" })]);
  });

  test("the shared window leaves out the stretch a task window already covers", async () => {
    gitAt("2026-11-02T10:00:00Z", "commit", "-q", "--allow-empty", "-m", "0006 T001 fim");
    await applyMigration(await planMigration(root, { timeFromGit: true }));
    const file = json(join(root, "specs/completed/0006-entregue/spec.json"));
    expect(file.tasks.T001.time).toEqual([expect.objectContaining({ start: "2026-11-02T09:00:00Z", end: "2026-11-02T10:00:00Z" })]);
    expect(file.tasks.T002.time).toEqual([expect.objectContaining({ start: "2026-11-02T10:00:00Z", end: "2026-11-02T11:30:00Z" })]);
  });

  test("the author names the agent when it is a known one", () => {
    expect(agentOfAuthor("Claude <noreply@anthropic.com>")).toBe("claude-code");
    expect(agentOfAuthor("codex <codex@openai.com>")).toBe("codex");
    expect(agentOfAuthor("Pessoa <pessoa@example.com>")).toBe("human");
  });
});

describe("mockup-first", () => {
  test("computes the phase, adds the phases block only to open specs and records the history", async () => {
    const plan = await planMigration(root, { flow: "mockup-first" });
    expect(plan.project.phase).toBe("mockup");
    expect(plan.specs.filter((item) => item.phases).map((item) => item.spec)).toEqual(["0001", "0002", "0003", "0004", "0005"]);
    await applyMigration(plan);
    const project = json(join(root, ".specsfy/project.json"));
    expect(project).toMatchObject({ flow: "mockup-first", phase: "mockup", mvp: { mode: "skipped" } });
    expect(project.history).toEqual([expect.objectContaining({ from: null, to: "mockup", by: "claude-code", reason: "migrate v2" })]);
    expect(text(join(root, "specs/in-progress/0004-em-andamento/spec.md"))).toContain("### 14. Tarefas\n\n#### Fases do fluxo mockup-first");
    expect(json(join(root, "specs/in-progress/0004-em-andamento/spec.json")).phases.backend.phase).toBe("backend");
    expect(text(join(root, "specs/completed/0006-entregue/spec.md"))).not.toContain("Fases do fluxo");
    expect((await planMigration(root)).needed).toBe(false);
  });

  test("phase rules", () => {
    expect(migratedPhase([{ folder: "completed", definition_gate: "Passed" }], false)).toBe("delivered");
    expect(migratedPhase([{ folder: "planned", definition_gate: "Passed" }], true)).toBe("backend");
    expect(migratedPhase([{ folder: "defined", definition_gate: "Passed" }], false)).toBe("mockup");
    expect(migratedPhase([{ folder: "draft", definition_gate: "Pending" }], false)).toBe("specification");
    expect(migratedPhase([], false)).toBe("specification");
    expect(completedStages("draft", { definition_gate: "Pending", plan_gate: "Pending", delivery_gate: "Pending" })).toEqual([]);
  });
});

describe("notices and CLI", () => {
  test("doctor --project and migrationNotice point a v1 project to migrate v2 --check", async () => {
    expect((await migrationNotice(root))!.message).toContain("migrate v2 --check");
    const checks = await collectProjectChecks(root, { updateCheck: false, path: "" });
    expect(checks.find((check) => check.name === "migration")).toMatchObject({ status: "warn" });
    await applyMigration(await planMigration(root));
    expect(await migrationNotice(root)).toBeNull();
    const after = await collectProjectChecks(root, { updateCheck: false, path: "" });
    expect(after.find((check) => check.name === "migration")).toMatchObject({ status: "ok" });
  });

  test("--check writes nothing and exits 10, --yes applies, then --check exits 0", async () => {
    const before = snapshot();
    const check = await runCli(["migrate", "v2", "--check", "--project", root, "--json"], home);
    expect(check.code).toBe(10);
    expect(check.json.data.needed).toBe(true);
    expect(check.json.data.writes).toBeUndefined();
    expect(snapshot()).toEqual(before);
    const applied = await runCli(["migrate", "v2", "--yes", "--project", root, "--json"], home);
    expect(applied.code).toBe(0);
    expect(applied.json.data).toMatchObject({ applied: true, remaining: false });
    expect((await runCli(["migrate", "v2", "--check", "--project", root], home)).code).toBe(0);
  });

  test("without a subcommand, migrate is still the v1 alias of specs migrate", async () => {
    const legacy = await runCli(["migrate", "--project", root, "--json"], home);
    expect(legacy.code).toBe(0);
    expect(legacy.json.data.count).toBe(0);
  });

  test("a folder that is not a project exits 6", async () => {
    const empty = join(base, "empty");
    mkdirSync(empty);
    await expect(planMigration(empty)).rejects.toMatchObject({ code: 6 });
  });
});
