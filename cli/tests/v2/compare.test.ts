/**
 * Spec 0035: `compare` against a test server that answers the Inertia page
 * with equal props, with a missing key, with a changed type and with a
 * redirect to the login; the result in `.specsfy/compare.json` and the
 * delivery gate of the `mockup-first` flow in the backend phase.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { compareDeliveryPolicy, compareRoutes, compareShapes, concretePath, pageFromHtml } from "../../src/domain/v2/compare.ts";
import { deliveryReviewPolicy } from "../../src/domain/v2/policies.ts";
import { compareDef } from "../../src/cli/commands/compare.ts";
import { ExitCode } from "../../src/app/exit-codes.ts";
import { isolate, makeProject } from "./helpers.ts";
import { writeMockup } from "./backend-fixture.ts";
import { startPanelServer } from "../../src/server/index.ts";
import { API_BASE } from "../../src/server/contract.ts";

let mode: "equal" | "missing" | "type" | "login" | "html" | "unauthorized" | "versioned" | "versioned-v2" = "equal";
/** Inertia requests seen by the test server in the versioned modes. */
const seen: Array<string | null> = [];
let server: ReturnType<typeof Bun.serve>;

function props(): Record<string, unknown> {
  const base: Record<string, unknown> = { customers: [{ id: "c9", name: "Bia", active: false, seed: 3 }], total: 1, error: null, auth: { user: { id: "u1", name: "Rita" } }, flash: {}, navigation: [], errors: {} };
  if (mode === "missing") delete base.total;
  if (mode === "type") base.total = "1";
  return base;
}

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch(request) {
      if (mode === "login") return new Response(null, { status: 302, headers: { Location: "/login" } });
      if (mode === "unauthorized") return Response.json({ component: "Error", props: { error: { status: 401 } }, url: "/customers", version: "1" }, { status: 401, headers: { "X-Inertia": "true" } });
      const page = { component: "Customers/Index", props: props(), url: new URL(request.url).pathname, version: "1" };
      if (mode === "versioned" || mode === "versioned-v2") {
        // Vite build present: the version is "1"; a visit without it gets 409.
        if (request.headers.get("X-Inertia") === "true") {
          seen.push(request.headers.get("X-Inertia-Version"));
          if (request.headers.get("X-Inertia-Version") !== "1") return new Response(null, { status: 409, headers: { "X-Inertia-Location": page.url } });
          return Response.json(page, { headers: { "X-Inertia": "true" } });
        }
        const html = mode === "versioned"
          ? `<script data-page="app" type="application/json">${JSON.stringify(page)}</script><div id="app"></div>`
          : `<div id="app" data-page="${JSON.stringify(page).replaceAll("&", "&amp;").replaceAll("\"", "&quot;")}"></div>`;
        return new Response(`<html><body>${html}</body></html>`, { headers: { "Content-Type": "text/html" } });
      }
      if (mode === "html") {
        const encoded = JSON.stringify(page).replaceAll("&", "&amp;").replaceAll("\"", "&quot;");
        return new Response(`<html><body><div id="app" data-page="${encoded}"></div></body></html>`, { headers: { "Content-Type": "text/html" } });
      }
      if (request.headers.get("X-Inertia") !== "true") return new Response("<html></html>", { headers: { "Content-Type": "text/html" } });
      return Response.json(page, { headers: { "X-Inertia": "true" } });
    },
  });
});
afterAll(() => server.stop(true));

describe("compare (spec 0035)", () => {
  let project: ReturnType<typeof makeProject>;
  let restore: () => void;
  let base: string;
  beforeEach(() => {
    project = makeProject();
    restore = isolate(project.home);
    writeMockup(project.root);
    base = `http://127.0.0.1:${server.port}`;
    mode = "equal";
  });
  afterEach(() => {
    restore();
    project.cleanup();
  });

  test("equal props match and the result is recorded in .specsfy/compare.json", async () => {
    const result = await compareRoutes(project.root, { url: base });
    expect(result.ok).toBe(true);
    expect(result.routes[0]).toMatchObject({ path: "/customers", status: "match", page: { expected: "Customers/Index", actual: "Customers/Index" }, differences: [] });
    const file = JSON.parse(readFileSync(join(project.root, ".specsfy", "compare.json"), "utf8"));
    expect(file.schema).toBe("specsfy.compare/1");
    expect(file.routes["/customers"].status).toBe("match");
  });

  test("a missing key is listed by route", async () => {
    mode = "missing";
    const result = await compareRoutes(project.root, { url: base, route: "/customers" });
    expect(result.ok).toBe(false);
    expect(result.routes[0]!.status).toBe("different");
    expect(result.routes[0]!.differences).toEqual([{ key: "total", kind: "missing", expected: ["number"], actual: [] }]);
  });

  test("a changed type is listed and the command exits with GATE_FAILED", async () => {
    mode = "type";
    const run = await compareDef.execute(project.root, { url: base });
    expect(run.code).toBe(ExitCode.GATE_FAILED);
    const data = run.data as { routes: Array<{ differences: unknown[] }> };
    expect(data.routes[0]!.differences).toEqual([{ key: "total", kind: "type", expected: ["number"], actual: ["string"] }]);
  });

  test("the page object is read from data-page when the answer is HTML", async () => {
    mode = "html";
    expect((await compareRoutes(project.root, { url: base })).routes[0]!.status).toBe("match");
  });

  test("a 409 version conflict (Vite build present) repeats the visit with the version read from the HTML", async () => {
    for (const kind of ["versioned", "versioned-v2"] as const) {
      mode = kind;
      seen.length = 0;
      const route = (await compareRoutes(project.root, { url: base })).routes[0]!;
      expect(route.status).toBe("match");
      expect(seen).toEqual([null, "1"]);
    }
  });

  test("a protected route without session is skipped with the reason", async () => {
    mode = "login";
    const route = (await compareRoutes(project.root, { url: base })).routes[0]!;
    expect(route.status).toBe("skipped");
    expect(route.reason).toContain("servers.app.login");
  });

  test("an HTTP 401 answer (no login route in Laravel for Go) is skipped with the reason", async () => {
    mode = "unauthorized";
    const route = (await compareRoutes(project.root, { url: base })).routes[0]!;
    expect(route.status).toBe("skipped");
    expect(route.reason).toContain("HTTP 401");
    expect(route.reason).toContain("servers.app.login");
  });

  test("without any application address compare exits with SERVER_UNAVAILABLE", async () => {
    await expect(compareRoutes(project.root, {})).rejects.toMatchObject({ code: ExitCode.SERVER_UNAVAILABLE });
  });

  test("helpers: shapes with empty lists, concrete paths and data-page", () => {
    expect(compareShapes({ items: ["array"], "items[].id": ["string"] }, { items: ["array"] })).toEqual([]);
    expect(compareShapes({ a: ["string"] }, { a: ["string"], b: ["number"] })).toEqual([{ key: "b", kind: "extra", expected: [], actual: ["number"] }]);
    expect(concretePath({ path: "/customers/:id/edit" })).toBe("/customers/1/edit");
    expect(concretePath({ path: "/booking/{clinic}", example: { params: { clinic: "acme" } } })).toBe("/booking/acme");
    expect(pageFromHtml(`<div data-page="{&quot;component&quot;:&quot;X&quot;}"></div>`)?.component).toBe("X");
    expect(pageFromHtml(`<script data-page="app" type="application/json">{"component":"patients/index","props":{"error":null}}</script><div id="app"></div>`)?.component).toBe("patients/index");
    expect(pageFromHtml(`<script data-page="app" type="application/json">not json</script>`)).toBeNull();
  });

  test("delivery gate requires the comparison without difference in the backend phase", async () => {
    const values = { spec: "0007", delivery: true };
    expect(await compareDeliveryPolicy(project.root, values, true)).toBeNull();
    writeFileSync(join(project.root, ".specsfy", "project.json"), JSON.stringify({ schema: "specsfy.project/1", flow: "mockup-first", phase: "backend", mockup: { approvedAt: "2026-12-06T12:00:00Z" } }));
    const before = await compareDeliveryPolicy(project.root, values, true);
    expect(before?.fail).toBe(true);
    expect(before?.messages[0]).toContain("never compared");
    mode = "missing";
    await compareRoutes(project.root, { url: base });
    expect((await compareDeliveryPolicy(project.root, values, true))?.messages[0]).toContain("last comparison is different");
    mode = "equal";
    await compareRoutes(project.root, { url: base });
    expect((await compareDeliveryPolicy(project.root, values, true))?.fail).toBe(false);
    expect(await compareDeliveryPolicy(project.root, values, false)).toBeNull();
    const combined = await deliveryReviewPolicy(project.root, values, true);
    expect(combined === null || !combined.rule.includes("compare")).toBe(true);
    expect(existsSync(join(project.root, ".specsfy", "compare.json"))).toBe(true);
  });
});

describe("compare: panel API (spec 0035)", () => {
  let project: ReturnType<typeof makeProject>;
  let restore: () => void;
  beforeEach(() => {
    project = makeProject();
    restore = isolate(project.home);
    writeMockup(project.root);
    mode = "type";
    process.env.SPECSFY_TAILSCALE = "0";
  });
  afterEach(() => {
    delete process.env.SPECSFY_TAILSCALE;
    restore();
    project.cleanup();
  });

  test("GET /backend/contract, POST /compare and GET /compare", async () => {
    const panel = await startPanelServer(project.root, { host: "127.0.0.1", port: 0, source: { kind: "none" } });
    const api = `http://127.0.0.1:${panel.port}${API_BASE}`;
    try {
      const contract: any = await (await fetch(`${api}/backend/contract?spec=0007`)).json();
      expect(contract).toMatchObject({ ok: true, data: { spec: "0007" } });
      expect(contract.data.routes.map((route: { path: string }) => route.path)).toEqual(["/customers"]);
      expect(contract.data.routes[0].props.total).toEqual(["number"]);

      const empty: any = await (await fetch(`${api}/compare`)).json();
      expect(empty.data).toEqual({ routes: [], counts: { match: 0, different: 0, skipped: 0, error: 0 }, updatedAt: null });

      const unavailable = await fetch(`${api}/compare`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      expect(unavailable.status).toBe(503);
      const missing = await fetch(`${api}/compare`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: `http://127.0.0.1:${server.port}`, route: "/nope" }) });
      expect(missing.status).toBe(404);

      const run: any = await (await fetch(`${api}/compare`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: `http://127.0.0.1:${server.port}` }) })).json();
      expect(run.data).toMatchObject({ ok: false, counts: { match: 0, different: 1, skipped: 0, error: 0 } });
      expect(run.data.routes[0].differences).toEqual([{ key: "total", kind: "type", expected: ["number"], actual: ["string"] }]);

      const last: any = await (await fetch(`${api}/compare`)).json();
      expect(last.data.routes.map((route: { path: string; status: string }) => [route.path, route.status])).toEqual([["/customers", "different"]]);
      expect(last.data.updatedAt).toBe(run.data.routes[0].at);
    } finally {
      await panel.stop();
    }
  });
});
