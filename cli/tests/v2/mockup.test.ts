/**
 * Spec 0033: `mockup init`, `mockup/routes.json` validation, the mockup gate
 * and the generated Inertia protocol (visit, navigation, form submission,
 * partial reload, seed) and origin plugin, imported from a written kit.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ExitCode } from "../../src/app/exit-codes.ts";
import { checkRoutes, initMockup, mockupGate, mockupServerCommand } from "../../src/domain/v2/mockup.ts";
import { isolate, json, makeProject } from "./helpers.ts";

let project: ReturnType<typeof makeProject>;
let restore: () => void;

beforeEach(() => {
  project = makeProject();
  restore = isolate(project.home);
  writeFileSync(join(project.root, "package.json"), JSON.stringify({ private: true, dependencies: { react: "^19.0.0" } }, null, 2));
});
afterEach(() => {
  restore();
  project.cleanup();
});

describe("mockup init", () => {
  test("dry run writes nothing and lists the plan", async () => {
    const plan = await initMockup(project.root, { dryRun: true });
    expect(plan.files.map((file) => file.path)).toEqual(expect.arrayContaining([".specsfy/run/mockup/vite.config.ts", "mockup/routes.json", "resources/js/app.tsx"]));
    expect(plan.dependencies.map((item) => item.name)).toContain("vite");
    expect(plan.dependencies.map((item) => item.name)).not.toContain("react");
    expect(existsSync(join(project.root, "mockup"))).toBe(false);
  });

  test("writes the kit and the project files, keeps existing ones and passes the check", async () => {
    mkdirSync(join(project.root, "resources", "js"), { recursive: true });
    writeFileSync(join(project.root, "resources", "js", "app.tsx"), "// mine\n");
    const result = await initMockup(project.root);
    for (const name of ["vite.config.ts", "plugin.ts", "protocol.ts", "source-plugin.ts", "bar.ts", "viewports.ts", "entry.tsx", "tsconfig.json"]) {
      expect(existsSync(join(project.root, ".specsfy", "run", "mockup", name))).toBe(true);
    }
    expect(readFileSync(join(project.root, "resources", "js", "app.tsx"), "utf8")).toBe("// mine\n");
    expect(result.files.find((file) => file.path === "resources/js/app.tsx")).toBeUndefined();
    expect(json(join(project.root, "mockup", "routes.json"))).toMatchObject({ schema: "specsfy.mockup/1", seed: 20261206 });
    expect(json(join(project.root, "package.json")).devDependencies).toMatchObject({ vite: expect.any(String), "@faker-js/faker": expect.any(String) });
    expect(await checkRoutes(project.root)).toMatchObject({ ok: true, routes: 1 });
    const again = await initMockup(project.root);
    expect(again.files.find((file) => file.path === "mockup/routes.json")?.action).toBe("keep");
    expect(again.files.find((file) => file.path === ".specsfy/run/mockup/plugin.ts")?.action).toBe("rewrite");
    expect(mockupServerCommand(4311)).toEqual(["npx", "vite", "--config", ".specsfy/run/mockup/vite.config.ts", "--port", "4311", "--strictPort"]);
  });
});

describe("routes and gate", () => {
  function routes(list: unknown[]): void {
    mkdirSync(join(project.root, "mockup", "data"), { recursive: true });
    mkdirSync(join(project.root, "resources", "js", "pages", "orders"), { recursive: true });
    writeFileSync(join(project.root, "resources", "js", "pages", "orders", "index.tsx"), "export default function Index() { return null; }\n");
    writeFileSync(join(project.root, "mockup", "data", "orders.ts"), "export function index() { return {}; }\n");
    writeFileSync(join(project.root, "mockup", "routes.json"), JSON.stringify({ schema: "specsfy.mockup/1", seed: 7, routes: list }));
  }

  test("check reports missing page, data function, default variant and bad action", async () => {
    routes([
      { path: "/orders", page: "Orders/Index", data: "orders.index", variants: ["default", "empty", "error"], spec: "0007" },
      { path: "/missing", page: "Nope", data: "orders.show", variants: ["empty"], spec: "0007", actions: [{ method: "get", path: "/x", redirect: "/x" }] },
    ]);
    const result = await checkRoutes(project.root);
    expect(result.ok).toBe(false);
    const fields = result.issues.filter((issue) => issue.level === "error").map((issue) => `${issue.route} ${issue.field}`);
    expect(fields).toEqual(["/missing page", "/missing data", "/missing variants", "/missing actions[0]"]);
  });

  test("gate mockup requires a route with default, empty and error", async () => {
    routes([{ path: "/orders", page: "Orders/Index", data: "orders.index", variants: ["default"], spec: "0007" }]);
    const failing = await mockupGate(project.root, "0007");
    expect(failing.ok).toBe(false);
    expect(failing.problems).toEqual(["/orders variants: missing empty, error."]);
    routes([{ path: "/orders", page: "Orders/Index", data: "orders.index", variants: ["default", "empty", "error"], spec: "0007" }]);
    expect(await mockupGate(project.root, "0007")).toMatchObject({ ok: true, routes: [{ path: "/orders" }] });
  });
});

describe("generated protocol", () => {
  let protocol: any;
  let source: any;
  const file = {
    schema: "specsfy.mockup/1",
    seed: 42,
    routes: [
      { path: "/customers", page: "Customers/Index", data: "customers.index", variants: ["default", "empty"], spec: "0004", actions: [{ method: "post", path: "/customers", redirect: "/customers", flash: { success: "Created." } }] },
      { path: "/customers/:id", page: "Customers/Show", data: "customers.show", variants: ["default"], actions: [{ method: "delete", path: "/customers/:id", redirect: "/customers", flash: { success: "Archived." } }] },
      { path: "/customers/new", page: "Customers/Form", data: "customers.create" },
    ],
  };
  const seen: unknown[] = [];
  const deps = {
    version: "v1",
    routes: async () => file,
    data: async (key: string, context: { params: Record<string, string>; variant: string; seed: number }) => {
      seen.push({ key, ...context });
      return { key, variant: context.variant, id: context.params.id ?? null, value: (context.seed * 7919) % 1000 };
    },
    shared: async () => ({ auth: { user: { name: "Ana" } }, flash: {} }),
    html: async (page: unknown) => protocol.renderDocument(page, ["/resources/js/app.tsx"]),
  };

  beforeEach(async () => {
    await initMockup(project.root);
    protocol = await import(join(project.root, ".specsfy", "run", "mockup", "protocol.ts"));
    source = await import(join(project.root, ".specsfy", "run", "mockup", "source-plugin.ts"));
  });

  test("first visit returns HTML with the page object for Inertia v2 and v3", async () => {
    const response = await protocol.handleMockupRequest({ method: "GET", url: "/customers", headers: {} }, deps);
    expect(response.status).toBe(200);
    expect(response.headers["Content-Type"]).toContain("text/html");
    expect(response.body).toContain('<script data-page="app" type="application/json">');
    expect(response.body).toContain('<div id="app" data-page="');
    const page = JSON.parse(/<script data-page="app" type="application\/json">(.*?)<\/script>/u.exec(response.body)![1]!);
    expect(page).toMatchObject({ component: "Customers/Index", url: "/customers", version: "v1", props: { key: "customers.index", variant: "default", auth: { user: { name: "Ana" } } } });
  });

  test("Inertia visit returns JSON, prefers static segments and passes params", async () => {
    const response = await protocol.handleMockupRequest({ method: "GET", url: "/customers/cus_01", headers: { "x-inertia": "true", "x-inertia-version": "v1" } }, deps);
    expect(response.headers["X-Inertia"]).toBe("true");
    expect(JSON.parse(response.body)).toMatchObject({ component: "Customers/Show", props: { id: "cus_01" } });
    const form = await protocol.handleMockupRequest({ method: "GET", url: "/customers/new", headers: { "x-inertia": "true" } }, deps);
    expect(JSON.parse(form.body).component).toBe("Customers/Form");
    const stale = await protocol.handleMockupRequest({ method: "GET", url: "/customers", headers: { "x-inertia": "true", "x-inertia-version": "old" } }, deps);
    expect(stale).toMatchObject({ status: 409, headers: { "X-Inertia-Location": "/customers" } });
    expect(await protocol.handleMockupRequest({ method: "GET", url: "/unknown", headers: {} }, deps)).toBeNull();
  });

  test("form submission redirects with 303 and the flash reaches the next visit once", async () => {
    const posted = await protocol.handleMockupRequest({ method: "POST", url: "/customers", headers: { "x-inertia": "true" } }, deps);
    expect(posted).toMatchObject({ status: 303, headers: { Location: "/customers" } });
    const cookie = String(posted.headers["Set-Cookie"]).split(";")[0];
    const next = await protocol.handleMockupRequest({ method: "GET", url: "/customers", headers: { "x-inertia": "true", cookie } }, deps);
    expect(JSON.parse(next.body).props.flash).toEqual({ success: "Created." });
    expect(String(next.headers["Set-Cookie"])).toContain("Max-Age=0");
    const deleted = await protocol.handleMockupRequest({ method: "DELETE", url: "/customers/cus_09", headers: {} }, deps);
    expect(deleted.headers.Location).toBe("/customers");
    const unknown = await protocol.handleMockupRequest({ method: "PUT", url: "/nothing", headers: { referer: "http://x/customers" } }, deps);
    expect(unknown).toMatchObject({ status: 303, headers: { Location: "/customers" } });
  });

  test("variant from cookie or query, partial reload and fixed seed", async () => {
    const empty = await protocol.handleMockupRequest({ method: "GET", url: "/customers", headers: { "x-inertia": "true", cookie: "specsfy_variant=empty" } }, deps);
    expect(JSON.parse(empty.body).props.variant).toBe("empty");
    const unknown = await protocol.handleMockupRequest({ method: "GET", url: "/customers?__variant=many", headers: { "x-inertia": "true" } }, deps);
    expect(JSON.parse(unknown.body).props.variant).toBe("default");
    const partial = await protocol.handleMockupRequest({ method: "GET", url: "/customers", headers: { "x-inertia": "true", "x-inertia-partial-component": "Customers/Index", "x-inertia-partial-data": "variant" } }, deps);
    expect(Object.keys(JSON.parse(partial.body).props).sort()).toEqual(["errors", "variant"]);
    const first = await protocol.handleMockupRequest({ method: "GET", url: "/customers", headers: { "x-inertia": "true" } }, deps);
    const second = await protocol.handleMockupRequest({ method: "GET", url: "/customers", headers: { "x-inertia": "true" } }, deps);
    expect(first.body).toBe(second.body);
    expect(seen.every((item) => (item as { seed: number }).seed === 42)).toBe(true);
  });

  test("the origin plugin marks intrinsic elements with file, line and component", () => {
    const code = "import { useState } from 'react';\nexport function CustomerCard() {\n  const [a] = useState<string>('');\n  return (\n    <div className=\"x\">\n      <Badge /><span>{a}</span>\n    </div>\n  );\n}\n";
    const marked = source.markSource(code, "resources/js/components/customer-card.tsx");
    expect(marked).toContain('<div data-specsfy-source="resources/js/components/customer-card.tsx:5" data-specsfy-component="CustomerCard" className="x">');
    expect(marked).toContain('<span data-specsfy-source="resources/js/components/customer-card.tsx:6"');
    expect(marked).toContain("useState<string>");
    expect(marked).toContain("<Badge />");
    expect(marked.split("\n").length).toBe(code.split("\n").length);
  });
});

describe("surface", () => {
  test("CLI commands and MCP tools of specs 0033 and 0034", async () => {
    const { Client } = await import("@modelcontextprotocol/sdk/client/index.js");
    const { StdioClientTransport } = await import("@modelcontextprotocol/sdk/client/stdio.js");
    const { CLI_DIR, cliEnv } = await import("../lifecycle/helpers.ts");
    const env = { ...cliEnv(project.home), SPECSFY_AGENT: "codex" };
    const cli = async (...args: string[]) => {
      const proc = Bun.spawn(["bun", "run", join(CLI_DIR, "src/main.ts"), ...args, "--project", project.root, "--json"], { cwd: CLI_DIR, env, stdout: "pipe", stderr: "pipe" });
      const [stdout] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
      return { code: await proc.exited, json: JSON.parse(stdout) };
    };
    expect((await cli("mockup", "init")).code).toBe(0);
    expect((await cli("mockup", "check")).json.data).toMatchObject({ ok: true });
    const added = await cli("feedback", "add", "--route", "/", "--text", "Título maior", "--kind", "typography", "--viewport", "phone");
    expect(added.json.data).toMatchObject({ status: "open", viewport: { name: "phone", width: 390 }, file: ".specsfy/feedback.json" });
    expect((await cli("gate", "mockup", "0007")).code).toBe(ExitCode.GATE_FAILED);
    expect((await cli("gate", "storybook", "0007")).json.data).toMatchObject({ skipped: true });
    const client = new Client({ name: "test", version: "0.0.0" });
    await client.connect(new StdioClientTransport({ command: "bun", args: ["run", join(CLI_DIR, "src/main.ts"), "mcp"], cwd: project.root, env, stderr: "pipe" }));
    try {
      const names = (await client.listTools()).tools.map((tool) => tool.name);
      expect(names).toEqual(expect.arrayContaining(["mockup_routes", "mockup_check", "mockup_approve", "gate_mockup", "feedback_list", "feedback_set", "storybook_scan", "storybook_scaffold", "storybook_approve", "gate_storybook"]));
      const listed = await client.callTool({ name: "feedback_list", arguments: { project: project.root } });
      expect((listed.structuredContent as { count: number }).count).toBe(1);
    } finally {
      await client.close();
    }
  }, 60000);
});
