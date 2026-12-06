/**
 * Findings of the Hermes agents (spec 0042): runs without findings, ids,
 * filters, dismissal reason, approval into an inbox capture or a spec
 * comment, unknown keys, the HTTP routes and the `finding.created` event.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { AppError } from "../../src/app/errors.ts";
import { ExitCode } from "../../src/app/exit-codes.ts";
import { addFinding, findingsFilePath, listFindings, recordRun, setFinding } from "../../src/domain/v2/findings.ts";
import { listComments } from "../../src/domain/v2/comments.ts";
import { diffSnapshots, takeSnapshot } from "../../src/server/events.ts";
import { startPanelServer } from "../../src/server/index.ts";
import { API_BASE } from "../../src/server/contract.ts";
import { isolate, json, makeProject } from "./helpers.ts";

let project: ReturnType<typeof makeProject>;
let restore: () => void;

beforeEach(() => {
  project = makeProject();
  restore = isolate(project.home);
});
afterEach(() => {
  restore();
  project.cleanup();
});

async function code(promise: Promise<unknown>): Promise<number> {
  try {
    await promise;
    return 0;
  } catch (e) {
    return e instanceof AppError ? e.code : -1;
  }
}

describe("findings: runs and items", () => {
  test("a run without findings records its line with findings 0", async () => {
    const run = await recordRun(project.root, { agent: "seguranca", checklist: "daily", checked: 4, at: "2026-12-06T12:00:00Z" });
    expect(run).toMatchObject({ id: "r-20261206-1200-seguranca", agent: "seguranca", checklist: "daily", checked: 4, findings: 0 });
    const file = json(findingsFilePath(project.root));
    expect(file.schema).toBe("specsfy.findings/1");
    expect(file.runs).toHaveLength(1);
    expect(file.items).toEqual([]);
    const again = await recordRun(project.root, { agent: "seguranca", checklist: "daily", at: "2026-12-06T12:00:00Z" });
    expect(again.id).toBe("r-20261206-1200-seguranca-2");
  });

  test("findings get daily ids, raise the run counter and filter", async () => {
    const run = await recordRun(project.root, { agent: "seguranca", checklist: "daily", checked: 4 });
    const first = await addFinding(project.root, { run: run.id, agent: "seguranca", area: "security", severity: "high", title: "Rota /admin/exports sem policy", evidence: "routes/web.php:88,app/Http/Kernel.php", at: "2026-12-06T12:01:00Z" });
    const second = await addFinding(project.root, { agent: "dados", title: "Migration sem down", spec: "7", at: "2026-12-06T12:02:00Z" });
    expect(first).toMatchObject({ id: "a-20261206-01", status: "open", severity: "high", evidence: ["routes/web.php:88", "app/Http/Kernel.php"], spec: null });
    expect(second).toMatchObject({ id: "a-20261206-02", severity: "medium", area: "general", spec: "0007" });
    expect(json(findingsFilePath(project.root)).runs[0].findings).toBe(1);
    expect((await listFindings(project.root, { agent: "dados" })).items.map((item) => item.id)).toEqual(["a-20261206-02"]);
    expect((await listFindings(project.root, { status: "open" })).open).toBe(2);
    expect(await code(addFinding(project.root, { run: "r-nope", agent: "seguranca", title: "x" }))).toBe(ExitCode.NOT_FOUND);
    expect(await code(addFinding(project.root, { agent: "Segurança!", title: "x" }))).toBe(ExitCode.USAGE);
    expect(await code(addFinding(project.root, { agent: "seguranca", title: "x", severity: "urgent" }))).toBe(ExitCode.USAGE);
  });

  test("dismissal needs the reason; unknown keys survive", async () => {
    const item = await addFinding(project.root, { agent: "interface", title: "Tela sem estado vazio" });
    const path = findingsFilePath(project.root);
    const raw = json(path);
    raw.custom = { keep: true };
    writeFileSync(path, JSON.stringify(raw));
    expect(await code(setFinding(project.root, item.id, { status: "dismissed" }))).toBe(ExitCode.USAGE);
    const dismissed = await setFinding(project.root, item.id, { status: "dismissed", resolution: "não se aplica" });
    expect(dismissed).toMatchObject({ status: "dismissed", resolution: "não se aplica" });
    expect(json(path).custom).toEqual({ keep: true });
    expect((await setFinding(project.root, item.id, { status: "open" })).resolution).toBeNull();
  });
});

describe("findings: approval", () => {
  test("approved finding without spec creates the inbox capture with the reference", async () => {
    const item = await addFinding(project.root, { agent: "produto", area: "product", title: "Exportar pedidos em CSV", detail: "Item do MVP sem spec." });
    const approved = await setFinding(project.root, item.id, { status: "approved" });
    expect(approved.status).toBe("approved");
    expect(approved.outcome).toMatchObject({ kind: "inbox", spec: null });
    expect(approved.outcome!.ref).toMatch(/^specs\/inbox\/.+\.md$/u);
    const capture = readFileSync(join(project.root, approved.outcome!.ref), "utf8");
    expect(capture).toContain(item.id);
    expect(capture).toContain("Exportar pedidos em CSV");
    const again = await setFinding(project.root, item.id, { status: "approved" });
    expect(again.outcome).toEqual(approved.outcome);
    expect(readdirSync(join(project.root, "specs", "inbox")).filter((name) => name.endsWith(".md"))).toHaveLength(1);
  });

  test("approved finding with spec becomes a comment on the spec", async () => {
    const item = await addFinding(project.root, { agent: "seguranca", severity: "high", title: "Rota sem policy", spec: "0007", evidence: ["routes/web.php:88"] });
    const approved = await setFinding(project.root, item.id, { status: "approved" });
    expect(approved.outcome).toMatchObject({ kind: "comment", spec: "0007" });
    const comments = await listComments(project.root);
    expect(comments).toHaveLength(1);
    expect(comments[0]).toMatchObject({ id: approved.outcome!.ref, author: "hermes:seguranca" });
    expect(comments[0]!.text).toContain("routes/web.php:88");
  });
});

describe("findings: server", () => {
  test("GET /findings, PATCH /findings/:id, GET /hermes and finding.created", async () => {
    process.env.SPECSFY_TAILSCALE = "0";
    const savedHermes = process.env.SPECSFY_HERMES_BIN;
    process.env.SPECSFY_HERMES_BIN = join(project.home, "no-hermes");
    const before = await takeSnapshot(project.root);
    const item = await addFinding(project.root, { agent: "seguranca", title: "Segredo versionado", severity: "critical" });
    const events = diffSnapshots(before, await takeSnapshot(project.root));
    expect(events.find((event) => event.type === "finding.created")?.payload).toMatchObject({ id: item.id, agent: "seguranca", severity: "critical", spec: null });
    const panel = await startPanelServer(project.root, { host: "127.0.0.1", port: 0, source: { kind: "none" } });
    const base = `http://127.0.0.1:${panel.port}${API_BASE}`;
    try {
      const list: any = await (await fetch(`${base}/findings?status=open`)).json();
      expect(list).toMatchObject({ ok: true, data: { open: 1 } });
      expect(list.data.items[0].id).toBe(item.id);
      const bad = await fetch(`${base}/findings/${item.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: "dismissed" }) });
      expect(bad.status).toBe(400);
      const patched: any = await (await fetch(`${base}/findings/${item.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: "dismissed", resolution: "falso positivo" }) })).json();
      expect(patched.data).toMatchObject({ status: "dismissed", resolution: "falso positivo" });
      const hermes: any = await (await fetch(`${base}/hermes`)).json();
      expect(hermes.data.hermes.available).toBe(false);
      expect(hermes.data.agents.map((agent: { name: string }) => agent.name)).toEqual(["coder", "specs", "produto", "dados", "interface", "arquitetura", "seguranca"]);
      expect(hermes.data.agents.at(-1)).toMatchObject({ installed: false, openFindings: 0 });
    } finally {
      await panel.stop();
      delete process.env.SPECSFY_TAILSCALE;
      if (savedHermes === undefined) delete process.env.SPECSFY_HERMES_BIN;
      else process.env.SPECSFY_HERMES_BIN = savedHermes;
    }
    expect(existsSync(join(project.root, ".specsfy", "hermes.json"))).toBe(false);
  });
});
