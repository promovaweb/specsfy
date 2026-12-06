/**
 * `specsfy serve` (spec 0030): every route against a temporary project with
 * `Bun.serve` on port 0, the path rule (outside the list, `..`, symbolic
 * link), the etag conflict, the pending routes and the SSE event after a
 * `spec.md` edit.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { isolate, makeProject, text } from "./helpers.ts";
import { startPanelServer, type PanelServer } from "../../src/server/index.ts";
import { API_BASE } from "../../src/server/contract.ts";
import { notImplemented, PENDING } from "../../src/server/routes/pending.ts";

let project: ReturnType<typeof makeProject>;
let restore: () => void;
let panel: PanelServer;
let base: string;

async function call(method: string, path: string, body?: unknown): Promise<{ status: number; json: any }> {
  const response = await fetch(`${base}${path}`, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
  return { status: response.status, json: await response.json() };
}

beforeAll(async () => {
  project = makeProject();
  restore = isolate(project.home);
  process.env.SPECSFY_TAILSCALE = "0";
  mkdirSync(join(project.root, "specs", "backlog"), { recursive: true });
  writeFileSync(join(project.root, "specs", "backlog", "export-orders.md"), "# Exportar pedidos\n\n| Status | Backlog |\n| Milestones | M01 |\n");
  mkdirSync(join(project.root, "specs", "inbox"), { recursive: true });
  writeFileSync(join(project.root, "specs", "inbox", "idea.md"), "# Ideia\n");
  writeFileSync(join(project.root, "MVP.md"), "# MVP\n\nPrimeira versão.\n");
  panel = await startPanelServer(project.root, { host: "127.0.0.1", port: 0, source: { kind: "none" } });
  base = `http://127.0.0.1:${panel.port}${API_BASE}`;
});

afterAll(async () => {
  await panel.stop();
  restore();
  delete process.env.SPECSFY_TAILSCALE;
  project.cleanup();
});

describe("serve: read routes", () => {
  test("GET /project in the classic flow", async () => {
    const { status, json } = await call("GET", "/project");
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.data).toMatchObject({ flow: "classic", phase: null, file: null });
    expect(json.data.progress.specs["in-progress"]).toBe(1);
  });

  test("GET /specs and GET /specs/:id", async () => {
    const list = await call("GET", "/specs");
    expect(list.json.data.specs[0]).toMatchObject({ id: "0007", state: "in-progress", tasks: { total: 3, done: 1 } });
    const detail = await call("GET", "/specs/0007");
    expect(detail.json.data.markdown).toContain("T001");
    expect(detail.json.data.etag).toMatch(/^[0-9a-f]{64}$/u);
    expect(detail.json.data.taskList.map((task: { id: string }) => task.id)).toEqual(["T001", "T002", "T003"]);
    expect(detail.json.data.nextStates).toEqual(["planned", "review"]);
  });

  test("GET /backlog, /inbox, /milestones and /tree", async () => {
    expect((await call("GET", "/backlog")).json.data[0]).toMatchObject({ slug: "export-orders", milestone: "M01" });
    expect((await call("GET", "/inbox")).json.data[0]).toMatchObject({ name: "idea.md" });
    expect((await call("GET", "/milestones")).json.data[0]).toMatchObject({ id: "M01", backlog_items: 1 });
    const tree = (await call("GET", "/tree")).json.data;
    expect(tree.map((node: { path: string }) => node.path)).toEqual(expect.arrayContaining(["MVP.md", "specs"]));
  });

  test("GET /agents, /timesheet, /time/gaps, /comments and /servers", async () => {
    expect((await call("GET", "/agents")).json.data.exists).toBe(false);
    expect((await call("GET", "/timesheet")).json.data.group).toBe("day");
    expect((await call("GET", "/time/gaps")).json.data).toEqual([]);
    expect((await call("GET", "/comments")).json.data).toEqual([]);
    const servers = (await call("GET", "/servers")).json.data;
    expect(servers.servers.map((server: { name: string }) => server.name)).toEqual(["panel", "mockup", "storybook", "app"]);
  });

  test("unknown route is not_found; a pending route answers 501 with its spec; spec 0042 routes are real", async () => {
    expect((await call("GET", "/nothing")).status).toBe(404);
    const pending = notImplemented("0099", "GET", "/later");
    expect(pending.status).toBe(501);
    expect(await pending.json()).toMatchObject({ ok: false, error: { code: "not_implemented" }, spec: "0099" });
    expect(PENDING.filter((item) => item.spec === "0042")).toEqual([]);
    expect((await call("GET", "/findings")).json).toMatchObject({ ok: true, data: { items: [], runs: [], open: 0 } });
  });

  test("the root answers the page of a panel not built", async () => {
    const response = await fetch(`http://127.0.0.1:${panel.port}/`);
    expect(await response.text()).toContain("não foi compilado");
  });
});

describe("serve: write routes", () => {
  test("task status, flag and time entry", async () => {
    const started = await call("POST", "/specs/0007/tasks/T001/status", { status: "in_progress" });
    expect(started.json.data).toMatchObject({ id: "T001", status: "in_progress", agent: "claude-code" });
    expect(started.json.data.time[0].end).toBeNull();
    expect(text(project.spec)).toContain("- [~] T001");
    const flagged = await call("POST", "/specs/0007/tasks/T001/flag", { text: "Aguardando o layout" });
    expect(flagged.json.data.flag).toBe("Aguardando o layout");
    const bad = await call("POST", "/specs/0007/tasks/T001/status", { status: "nope" });
    expect(bad).toMatchObject({ status: 400, json: { ok: false, error: { code: "invalid_input" } } });
  });

  test("comments: create, reply and patch", async () => {
    const created = await call("POST", "/comments", { spec: "0007", anchor: { type: "document" }, text: "Revisar o título" });
    expect(created.json.data).toMatchObject({ spec: "0007", reviewTask: "R001", status: "open" });
    const id = created.json.data.id;
    expect((await call("POST", `/comments/${id}/replies`, { text: "Feito" })).json.data.replies).toHaveLength(1);
    expect((await call("PATCH", `/comments/${id}`, { status: "planned" })).json.data.status).toBe("planned");
  });

  test("project phase without project.json is invalid_input", async () => {
    expect((await call("POST", "/project/phase", { phase: "mockup" })).json.error.code).toBe("invalid_input");
  });

  test("PUT /agents validates and writes agents.json", async () => {
    const view = await call("PUT", "/agents", { roles: { code: { agent: "codex", model: null, effort: "medium" } }, overrides: [] });
    expect(view.json.data.exists).toBe(true);
    expect(view.json.data.file.roles.code.agent).toBe("codex");
    expect((await call("PUT", "/agents", { roles: { code: { agent: "unknown-agent" } } })).status).toBe(400);
  });

  test("time add records a manual entry", async () => {
    const added = await call("POST", "/time/add", { spec: "0007", task: "T003", start: "2026-12-06T12:00:00Z", end: "2026-12-06T12:30:00Z", agent: "codex" });
    expect(added.json.data).toMatchObject({ spec: "0007", task: "T003", source: "manual", agent: "codex" });
  });
});

describe("serve: path rule and etag", () => {
  test("outside the list, .. and symbolic link are refused", async () => {
    for (const path of ["package.json", "../x.md", "specs/../../x.md", "/etc/passwd", "README.md"]) {
      const result = await call("GET", `/files?path=${encodeURIComponent(path)}`);
      expect(result.status).toBe(403);
      expect(result.json.error.code).toBe("forbidden_path");
    }
    const outside = join(tmpdir(), `specsfy-outside-${Date.now()}`);
    mkdirSync(outside, { recursive: true });
    writeFileSync(join(outside, "secret.md"), "# segredo\n");
    symlinkSync(outside, join(project.root, "docs"));
    const linked = await call("PUT", `/files?path=${encodeURIComponent("docs/secret.md")}`, { content: "x", etag: "" });
    expect(linked.json.error.code).toBe("forbidden_path");
    expect(text(join(outside, "secret.md"))).toBe("# segredo\n");
  });

  test("etag conflict does not overwrite", async () => {
    const read = await call("GET", "/files?path=MVP.md");
    expect(read.json.data.kind).toBe("markdown");
    const written = await call("PUT", "/files?path=MVP.md", { content: "# MVP\n\nSegunda versão.\n", etag: read.json.data.etag });
    expect(written.status).toBe(200);
    const stale = await call("PUT", "/files?path=MVP.md", { content: "# perdido\n", etag: read.json.data.etag });
    expect(stale.status).toBe(409);
    expect(stale.json.error).toMatchObject({ code: "conflict", details: { content: "# MVP\n\nSegunda versão.\n" } });
    expect(text(join(project.root, "MVP.md"))).toBe("# MVP\n\nSegunda versão.\n");
  });

  test("new file under specs/ is created with an empty etag", async () => {
    const created = await call("PUT", `/files?path=${encodeURIComponent("specs/notes.md")}`, { content: "# Notas\n", etag: "" });
    expect(created.status).toBe(200);
    expect(created.json.data.etag).toMatch(/^[0-9a-f]{64}$/u);
  });
});

describe("serve: events", () => {
  test("an edit of spec.md reaches the SSE stream", async () => {
    const controller = new AbortController();
    const response = await fetch(`${base}/events`, { signal: controller.signal });
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    await reader.read();
    writeFileSync(project.spec, text(project.spec).replace("- [ ] T002", "- [x] T002"));
    const deadline = Date.now() + 5000;
    while (!/"task":"T002","status":"done"/u.test(buffer) && Date.now() < deadline) {
      const chunk = await Promise.race([reader.read(), Bun.sleep(5000).then(() => ({ done: true, value: undefined }))]);
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value);
    }
    controller.abort();
    expect(buffer).toContain("event: files.changed");
    expect(buffer).toContain("event: spec.changed");
    const line = buffer.split("\n").find((item) => item.startsWith("data:") && item.includes("task.status") && item.includes("T002"))!;
    expect(JSON.parse(line.slice(5))).toMatchObject({ type: "task.status", payload: { spec: "0007", task: "T002", status: "done" } });
  });
});
