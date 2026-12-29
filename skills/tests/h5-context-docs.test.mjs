/**
 * Lote H5 skill regression tests (ensaio5-N Next.js fixes):
 * P3 (product-scope.md schema), P4 (interview_status), P6 (importar_mvp.mjs),
 * P8 (monitor ignores skills), P10 (setup uses skills detect),
 * P28 (docs generate reads real SQL), P30 (PROJECT.md & RULES.md in setup),
 * P31 (lint guidance for skills), P44 (monitor ack persists), P46 (docs generate --check agrees).
 */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const skillsRoot = resolve(import.meta.dirname, "..");
const repoRoot = resolve(skillsRoot, "..");
const monitorScript = resolve(skillsRoot, "specsfy-setup/scripts/monitor_context.mjs");
const docScript = resolve(skillsRoot, "specsfy-documentator/scripts/build_documentation.mjs");

async function runNode(script, args) {
  try {
    const { stdout, stderr } = await execFileAsync(process.execPath, [script, ...args], { encoding: "utf8" });
    return { code: 0, stdout, stderr };
  } catch (err) {
    return { code: err.code ?? 1, stdout: err.stdout ?? "", stderr: err.stderr ?? "" };
  }
}

test("P3: product-scope.md documents real MvpFeatureRecord fields (roles, sources, provenance)", async () => {
  const text = await readFile(resolve(skillsRoot, "specsfy-mvp-product/references/product-scope.md"), "utf8");
  assert.ok(text.includes("`roles`"), "must document `roles`");
  assert.ok(text.includes("`sources`"), "must document `sources`");
  assert.ok(text.includes("`provenance`"), "must document `provenance`");
  assert.ok(!text.includes("`authorized_roles`"), "must not cite stale `authorized_roles`");
  assert.ok(!text.includes("`key_rule`"), "must not cite stale `key_rule`");
});

test("P4: specsfy-00-mvp documents when to set interview_status to completed", async () => {
  const text = await readFile(resolve(skillsRoot, "specsfy-00-mvp/SKILL.md"), "utf8");
  assert.ok(text.includes("interview_status"), "must mention interview_status");
  assert.ok(text.includes("completed"), "must mention accepted value completed");
});

test("P8: monitor_context ignores installed skills and .specsfy/run paths", async () => {
  const dir = await mkdtemp(join(tmpdir(), "specsfy-h5-p8-"));
  try {
    const res = await runNode(monitorScript, [
      "--project", dir, "--check", "--json", "--paths",
      ".claude/skills/specsfy-setup/scripts/app/index.ts",
      ".agents/skills/specsfy-design-review/assets/lib/helper.js",
      ".codex/skills/foo/src/bar.ts",
      ".specsfy/run/mockup/app/entry.tsx",
    ]);
    assert.equal(res.code, 0, res.stderr || res.stdout);
    const data = JSON.parse(res.stdout);
    assert.equal(data.status, "current");
    assert.deepEqual(data.application_changes, []);
    assert.deepEqual(data.pending, []);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("P44: monitor_context persists --acknowledge-project-no-change across --check runs and invalidates on new files", async () => {
  const dir = await mkdtemp(join(tmpdir(), "specsfy-h5-p44-"));
  try {
    await mkdir(join(dir, ".specsfy"), { recursive: true });
    // First call acknowledges project and docs no change for app/page.tsx
    const first = await runNode(monitorScript, [
      "--project", dir, "--check", "--json",
      "--acknowledge-project-no-change", "--acknowledge-docs-no-change",
      "--paths", "app/page.tsx",
    ]);
    assert.equal(first.code, 0, first.stderr || first.stdout);
    assert.equal(JSON.parse(first.stdout).status, "current");

    // Second call WITHOUT the flags should stay current for the same changed paths
    const second = await runNode(monitorScript, [
      "--project", dir, "--check", "--json",
      "--paths", "app/page.tsx",
    ]);
    assert.equal(second.code, 0, `expected persisted ack to keep status current, got: ${second.stdout}`);
    assert.equal(JSON.parse(second.stdout).status, "current");

    // Third call with a different changed app file must return pending
    const third = await runNode(monitorScript, [
      "--project", dir, "--check", "--json",
      "--paths", "app/page.tsx", "app/new-feature.tsx",
    ]);
    assert.equal(third.code, 1);
    assert.equal(JSON.parse(third.stdout).status, "pending");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("P28: build_documentation reads real SQL migrations and emits real ER diagram without ENTITY placeholder", async () => {
  const dir = await mkdtemp(join(tmpdir(), "specsfy-h5-p28-"));
  try {
    await mkdir(join(dir, "db/migrations"), { recursive: true });
    await writeFile(join(dir, "package.json"), JSON.stringify({ name: "aula", dependencies: { next: "16.5.3" } }));
    await writeFile(
      join(dir, "db/migrations/0001_init.sql"),
      [
        "CREATE TABLE teachers (",
        "  id INTEGER PRIMARY KEY AUTOINCREMENT,",
        "  name VARCHAR(40) NOT NULL,",
        "  email TEXT NOT NULL UNIQUE",
        ");",
        "CREATE TABLE sessions (",
        "  id TEXT PRIMARY KEY,",
        "  teacher_id INTEGER NOT NULL REFERENCES teachers(id)",
        ");",
      ].join("\n"),
    );
    const res = await runNode(docScript, ["--project", dir]);
    assert.equal(res.code, 0, res.stderr || res.stdout);
    const dbDoc = await readFile(join(dir, "docs/database.md"), "utf8");
    assert.ok(dbDoc.includes("teachers"), "database.md must include real table teachers");
    assert.ok(dbDoc.includes("sessions"), "database.md must include real table sessions");
    assert.ok(dbDoc.includes("teachers ||--o{ sessions"), "erDiagram must include FK relation");
    assert.ok(!dbDoc.includes("ENTITY { string id }"), "database.md must not keep ENTITY placeholder");
    assert.ok(!dbDoc.includes("Os diagramas são exemplos de formato"), "database.md must not say diagram is only an example when SQL was parsed");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("P46: build_documentation --check agrees with write when node_modules package description has trailing spaces", async () => {
  const dir = await mkdtemp(join(tmpdir(), "specsfy-h5-p46-"));
  try {
    await mkdir(join(dir, "node_modules/neo-async"), { recursive: true });
    await writeFile(join(dir, "package.json"), JSON.stringify({ name: "app", dependencies: { "neo-async": "2.6.2" } }));
    await writeFile(
      join(dir, "node_modules/neo-async/package.json"),
      JSON.stringify({ name: "neo-async", version: "2.6.2", description: "Fast async drop-in  \n", repository: "git@github.com:suguru03/neo-async " }),
    );
    const writeRes = await runNode(docScript, ["--project", dir]);
    assert.equal(writeRes.code, 0, writeRes.stderr || writeRes.stdout);
    const checkRes = await runNode(docScript, ["--project", dir, "--check"]);
    assert.equal(checkRes.code, 0, `expected --check to agree with write, got: ${checkRes.stderr || checkRes.stdout}`);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("P30, P31, P10: setup docs cover PROJECT.md/RULES.md filling, linter ignores for skills, and skills detect", async () => {
  const setupSkill = await readFile(resolve(skillsRoot, "specsfy-setup/SKILL.md"), "utf8");
  const setupRef = await readFile(resolve(skillsRoot, "specsfy-setup/references/setup.md"), "utf8");
  const nextGuide = await readFile(resolve(repoRoot, "docs/user/stacks/nextjs.md"), "utf8");

  // P30: PROJECT.md and RULES.md filled during setup
  assert.ok(/PROJECT\.md.*RULES\.md|RULES\.md.*PROJECT\.md/is.test(setupRef) && /preench/i.test(setupRef), "setup.md must require filling PROJECT.md and RULES.md");
  // P31: linter ignore guidance for skills without silent edit
  assert.ok(setupRef.includes(".agents/skills") && /lint|eslint/i.test(setupRef), "setup.md must instruct ignoring skills folders in linter with user consent");
  assert.ok(nextGuide.includes(".agents/skills") && /eslint/i.test(nextGuide), "docs/user/stacks/nextjs.md must document ESLint ignores for skills");
  // P10: setup uses skills detect (and SKILL.md lists it)
  assert.ok(setupSkill.includes("specsfy skills detect"), "specsfy-setup/SKILL.md must list specsfy skills detect");
  assert.ok(setupRef.includes("specsfy skills detect"), "specsfy-setup/references/setup.md must use specsfy skills detect");
});
