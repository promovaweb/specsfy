/**
 * Routes wired by the integration of the second wave (specs 0033, 0034,
 * 0040 and 0041 on top of spec 0030): changelog, releases and the cut,
 * timeline, trace map, mockup suggestions and routes, Storybook approval,
 * the `release.changed` event, the default commands of the supervisor and
 * the two copies of the API contract.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isolate, makeProject } from "./helpers.ts";
import { startPanelServer, type PanelServer } from "../../src/server/index.ts";
import { API_BASE } from "../../src/server/contract.ts";
import { addChangelogItem } from "../../src/domain/v2/changelog.ts";
import { defaultCommand } from "../../src/server/processes.ts";
import { addComment, specTarget } from "../../src/domain/v2/comments.ts";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { registerV2Tools } from "../../src/mcp/tools/v2.ts";
import type { Catalog as McpCatalog } from "../../src/mcp/server.ts";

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
  writeFileSync(join(project.root, "MVP.md"), "# MVP\n\n## MVP-001 Pedidos\n\n## MVP-002 Relatórios\n");
  panel = await startPanelServer(project.root, { host: "127.0.0.1", port: 0, source: { kind: "none" } });
  base = `http://127.0.0.1:${panel.port}${API_BASE}`;
});

afterAll(async () => {
  await panel.stop();
  restore();
  delete process.env.SPECSFY_TAILSCALE;
  project.cleanup();
});

describe("serve: versions, timeline and trace", () => {
  test("empty project: changelog, releases and timeline answer without data", async () => {
    const changelog = await call("GET", "/changelog");
    expect(changelog.status).toBe(200);
    expect(changelog.json.data).toMatchObject({ schema: "specsfy.changelog/1" });
    const releases = (await call("GET", "/releases")).json.data;
    expect(releases).toMatchObject({ current: null, suggested: null, inSync: true });
    expect(releases.releases[0]).toMatchObject({ version: null, status: "unreleased", byType: { added: 0 } });
    const timeline = (await call("GET", "/timeline")).json.data;
    expect(timeline.here).toMatchObject({ mvp: { total: 2, delivered: 0 }, mvpPercent: 0 });
    expect(timeline.events.every((event: { id: string; order: number }) => typeof event.id === "string" && typeof event.order === "number")).toBe(true);
  });

  test("cut through the API, then list, show and trace", async () => {
    await addChangelogItem(project.root, { type: "added", text: "Lista de pedidos.", spec: "0007" });
    const before = (await call("GET", "/releases")).json.data;
    expect(before.suggested).toMatchObject({ version: "0.1.0", bump: "minor" });
    const cut = await call("POST", "/releases/cut", { summary: "Primeira versão", date: "2026-12-06" });
    expect(cut.status).toBe(200);
    expect(cut.json.data).toMatchObject({ version: "0.1.0", status: "released", date: "2026-12-06", byType: { added: 1 } });
    expect(cut.json.data.specs[0]).toMatchObject({ id: "0007", state: "in-progress" });
    const after = (await call("GET", "/releases")).json.data;
    expect(after.current).toBe("0.1.0");
    expect((await call("GET", "/releases/0.1.0")).json.data.items[0].text).toBe("Lista de pedidos.");
    expect((await call("GET", "/releases/9.9.9")).status).toBe(404);
    expect((await call("POST", "/releases/cut", {})).status).toBe(400);
    const timeline = (await call("GET", "/timeline")).json.data;
    expect(timeline.lanes.some((lane: { kind: string; id: string; zone: string }) => lane.kind === "release" && lane.id === "0.1.0" && lane.zone === "done")).toBe(true);
    expect((await call("GET", "/timeline?type=release")).json.data.events.every((event: { type: string }) => event.type === "release")).toBe(true);
    const trace = (await call("GET", "/trace")).json.data;
    expect(trace.chains.find((chain: { spec: { id: string } | null }) => chain.spec?.id === "0007")).toMatchObject({ release: "0.1.0", tasks: { total: 3 } });
    expect(trace.issues.map((issue: { type: string }) => issue.type)).toEqual(expect.arrayContaining(["mvp-without-spec", "spec-without-milestone"]));
  });
});

describe("serve: mockup and Storybook", () => {
  test("mockup routes are empty without routes.json and listed with it", async () => {
    expect((await call("GET", "/mockup/routes")).json.data).toEqual({ seed: 0, routes: [] });
    mkdirSync(join(project.root, "mockup"), { recursive: true });
    writeFileSync(join(project.root, "mockup", "routes.json"), JSON.stringify({ schema: "specsfy.mockup/1", seed: 7, routes: [{ path: "/orders", page: "Orders/Index", data: "orders.index", spec: "0007" }] }));
    expect((await call("GET", "/mockup/routes")).json.data).toEqual({ seed: 7, routes: [{ path: "/orders", page: "Orders/Index", data: "orders.index", variants: ["default"], spec: "0007" }] });
  });

  test("a suggestion from the panel creates the review task and follows the patch", async () => {
    const created = await call("POST", "/feedback", { route: "/orders", text: "Botão apertado no celular.", kind: "spacing", variant: "default", viewport: { name: "phone", width: 390, height: 844 }, target: null });
    expect(created.status).toBe(200);
    expect(created.json.data).toMatchObject({ route: "/orders", spec: "0007", status: "open", viewport: { name: "phone", width: 390 }, target: null });
    expect(readFileSync(project.spec, "utf8")).toContain(`[sugestão ${created.json.data.id}]`);
    expect((await call("GET", "/feedback?status=open")).json.data).toHaveLength(1);
    const patched = await call("PATCH", `/feedback/${created.json.data.id}`, { status: "applied", resolution: "Padding de 16px" });
    expect(patched.json.data).toMatchObject({ status: "applied", resolution: "Padding de 16px" });
    expect((await call("PATCH", `/feedback/${created.json.data.id}`, { status: "dismissed", resolution: null })).status).toBe(400);
  });

  test("Storybook scan, approve and revoke", async () => {
    expect((await call("GET", "/storybook")).json.data).toEqual({ components: [], totals: { approved: 0, pending: 0, stale: 0, revoked: 0, "missing-story": 0 } });
    const dir = join(project.root, "resources", "js", "components");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "order-card.tsx"), "export function OrderCard() { return <div />; }\n");
    let view = (await call("GET", "/storybook")).json.data;
    expect(view.components[0]).toMatchObject({ name: "OrderCard", state: "missing-story", storyId: null });
    writeFileSync(join(dir, "order-card.stories.tsx"), "export default { component: OrderCard };\nexport const Default: Story = {};\n");
    view = (await call("GET", "/storybook")).json.data;
    expect(view.components[0]).toMatchObject({ state: "pending", storyId: "order-card--default" });
    const approved = await call("POST", "/storybook/approve", { file: "resources/js/components/order-card.tsx", by: "luiz" });
    expect(approved.json.data).toMatchObject({ state: "approved", approvedBy: "luiz" });
    const revoked = await call("POST", "/storybook/approve", { file: "resources/js/components/order-card.tsx", revoke: true });
    expect(revoked.json.data).toMatchObject({ state: "revoked", approvedAt: null, revokedBy: expect.any(String) });
  });
});

/**
 * Opens the SSE stream, runs the action and returns the first event of the
 * type whose data matches `match` (the vigil can batch older changes).
 */
async function nextEvent(type: string, action: () => Promise<string | void>): Promise<any> {
  const controller = new AbortController();
  const response = await fetch(`${base}/events`, { signal: controller.signal });
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  await reader.read();
  const match = (await action()) ?? "";
  const found = () => buffer.split("\n").find((item) => item.startsWith("data:") && item.includes(`"${type}"`) && item.includes(match));
  const deadline = Date.now() + 5000;
  while (!found() && Date.now() < deadline) {
    const chunk = await Promise.race([reader.read(), Bun.sleep(5000).then(() => ({ done: true, value: undefined }))]);
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value);
  }
  controller.abort();
  const line = found();
  return line ? JSON.parse(line.slice(5)) : null;
}

describe("serve: feedback event", () => {
  test("a suggestion created through the API reaches the SSE stream as feedback.created", async () => {
    let id = "";
    const event = await nextEvent("feedback.created", async () => {
      id = (await call("POST", "/feedback", { route: "/orders", text: "Contraste baixo.", kind: "color" })).json.data.id;
      return id;
    });
    expect(event).toMatchObject({ type: "feedback.created", payload: { id, route: "/orders", kind: "color" } });
  });
});

describe("serve: comment event (spec 0039)", () => {
  test("a reply created through the MCP tool comments_reply reaches the panel as comment.changed", async () => {
    let id = "";
    // The panel sees the new comment first, so the reply below is a change of a known comment.
    const first = await nextEvent("comment.created", async () => {
      id = (await addComment(project.root, specTarget(project.spec), { text: "Faltou o prazo de cancelamento.", author: "luiz" })).id;
      return id;
    });
    expect(first).toMatchObject({ type: "comment.created", payload: { id, spec: "0007" } });
    const server = new McpServer({ name: "t", version: "0" });
    const catalog: McpCatalog = { name: "t", version: "0", tools: [], resources: [], prompts: [] };
    registerV2Tools({ server, catalog });
    const [a, b] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: "c", version: "0" });
    await Promise.all([server.connect(a), client.connect(b)]);
    try {
      const event = await nextEvent("comment.changed", async () => {
        const reply = await client.callTool({ name: "comments_reply", arguments: { id: id, text: "Incluí o prazo na RN-04.", project: project.root } });
        expect(reply.isError).toBeFalsy();
        return id;
      });
      expect(event).toMatchObject({ type: "comment.changed", payload: { id: id, spec: "0007", replies: 1 } });
    } finally {
      await client.close();
    }
  });
});

describe("serve: release event", () => {
  test("a change of changelog.json reaches the SSE stream as release.changed", async () => {
    const controller = new AbortController();
    const response = await fetch(`${base}/events`, { signal: controller.signal });
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    await reader.read();
    await addChangelogItem(project.root, { type: "fixed", text: "Filtro de pedidos.", spec: "0007" });
    const deadline = Date.now() + 5000;
    while (!buffer.includes("event: release.changed") && Date.now() < deadline) {
      const chunk = await Promise.race([reader.read(), Bun.sleep(5000).then(() => ({ done: true, value: undefined }))]);
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value);
    }
    controller.abort();
    const line = buffer.split("\n").find((item) => item.startsWith("data:") && item.includes("release.changed"))!;
    expect(JSON.parse(line.slice(5))).toMatchObject({ type: "release.changed", payload: { version: null, status: "unreleased" } });
  });
});

describe("supervisor defaults", () => {
  test("mockup and Storybook get a command when their files exist", () => {
    const other = makeProject();
    try {
      expect(defaultCommand(other.root, "mockup")).toBeNull();
      expect(defaultCommand(other.root, "storybook")).toBeNull();
      mkdirSync(join(other.root, "mockup"), { recursive: true });
      writeFileSync(join(other.root, "mockup", "routes.json"), "{}");
      mkdirSync(join(other.root, ".storybook"), { recursive: true });
      expect(defaultCommand(other.root, "mockup")).toBe("npx vite --config .specsfy/run/mockup/vite.config.ts --host {host} --port {port} --strictPort");
      expect(defaultCommand(other.root, "storybook")).toBe("npx storybook dev -p {port} --host {host} --no-open --ci");
    } finally {
      other.cleanup();
    }
  });
});

describe("API contract", () => {
  test("cli/src/server/contract.ts is an exact copy of web/src/api/contract.ts", () => {
    const web = join(import.meta.dir, "..", "..", "..", "web", "src", "api", "contract.ts");
    if (!existsSync(web)) return;
    const cli = join(import.meta.dir, "..", "..", "src", "server", "contract.ts");
    expect(readFileSync(cli, "utf8")).toBe(readFileSync(web, "utf8"));
  });
});
