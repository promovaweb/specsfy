/**
 * Spec 0035: the server contract deduced from the mockup (data module run
 * with the seed, page types, write actions), the stack defaults with the
 * `v2` field of the catalog, the `backend` phase refused without the mockup
 * approval and the application server started by `serve` in that phase.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { appServer, backendContract, pagePropsShape, shapeOf, stackFromCatalog, stackInfo } from "../../src/domain/v2/backend.ts";
import { projectBackend } from "../../src/domain/v2/stacks.ts";
import { changePhase } from "../../src/domain/v2/project-file.ts";
import { autoStartNames, defaultCommand } from "../../src/server/processes.ts";
import { backendContractDef } from "../../src/cli/commands/compare.ts";
import { isolate, makeProject } from "./helpers.ts";
import { writeMockup } from "./backend-fixture.ts";

function projectJson(root: string, phase: string, approvedAt: string | null = null, backend = "laravel-php"): void {
  writeFileSync(join(root, ".specsfy", "project.json"), JSON.stringify({ schema: "specsfy.project/1", flow: "mockup-first", phase, stack: { backend }, mockup: { approvedAt, approvedBy: null, note: null }, history: [] }));
}

describe("backend contract (spec 0035)", () => {
  let project: ReturnType<typeof makeProject>;
  let restore: () => void;
  beforeEach(() => {
    project = makeProject();
    restore = isolate(project.home);
    writeMockup(project.root);
  });
  afterEach(() => {
    restore();
    project.cleanup();
  });

  test("shapeOf flattens nested props and merges variants", () => {
    expect(shapeOf({ items: [{ id: "a", tags: ["x"] }], error: null, meta: { page: 1 } })).toEqual({
      items: ["array"], "items[]": ["object"], "items[].id": ["string"], "items[].tags": ["array"], "items[].tags[]": ["string"], error: ["null"], meta: ["object"], "meta.page": ["number"],
    });
  });

  test("the contract comes from the data module run with the seed, for every variant", async () => {
    const contract = await backendContract(project.root, "0007");
    expect(contract.spec).toBe("0007");
    expect(contract.seed).toBe(7);
    const route = contract.routes[0]!;
    expect(route.source).toBe("data");
    expect(route.errors).toEqual([]);
    expect(route.props).toEqual({
      customers: ["array"], "customers[]": ["object"], "customers[].id": ["string"], "customers[].name": ["string"], "customers[].active": ["boolean"], "customers[].seed": ["number"],
      total: ["number"], error: ["null", "string"],
    });
    expect(route.declared).toEqual({
      customers: ["array"], "customers[]": ["object"], "customers[].id": ["string"], "customers[].name": ["string"], "customers[].active": ["boolean"],
      total: ["number"], error: ["null", "string"],
    });
    expect(route.actions).toEqual([{ method: "post", path: "/customers", redirect: "/customers", validates: ["name", "email"] }]);
    expect(Object.keys(contract.shared)).toContain("auth.user.name");
    const text = (await backendContractDef.execute(project.root, { spec: "0007" })).text;
    expect(typeof text === "function" ? text() : text).toContain("POST /customers → /customers (validates name, email)");
  });

  test("without a runnable data module the page types are the contract", async () => {
    writeFileSync(join(project.root, "mockup", "data", "customers.ts"), "export const other = 1;\n");
    const route = (await backendContract(project.root, "0007")).routes[0]!;
    expect(route.source).toBe("types");
    expect(route.props).toEqual(route.declared);
    expect(route.errors.join(" ")).toContain("does not export index");
  });

  test("page types map TypeScript to JSON types; optional props allow null", () => {
    expect(pagePropsShape("type PageProps = { title: string; count?: number; rows: Row[]; user: User | null; flag: boolean }")).toEqual({
      title: ["string"], count: ["null", "number"], rows: ["array"], user: ["null", "object"], flag: ["boolean"],
    });
  });

  test("stack defaults and the v2 field of a catalog entry", async () => {
    expect(stackFromCatalog("laravel-php")?.command).toBe("php artisan serve --host={host} --port={port}");
    expect(stackFromCatalog("laravel-go", { v2: { server: "laravel serve --port={port}", test: "go test ./..." } })).toEqual({ command: "laravel serve --port={port}", pages: "resources/js/pages", adapter: "Inertia adapter of Laravel for Go", test: "go test ./...", adapterProps: ["head"] });
    expect(stackFromCatalog("laravel-go", { v2: { adapterProps: [] } })?.adapterProps).toEqual([]);
    expect(stackFromCatalog("laravel-go", { v2: { adapterProps: "head" } })?.adapterProps).toEqual(["head"]);
    expect(stackFromCatalog("rails")).toBeNull();
    projectJson(project.root, "backend");
    expect(await appServer(project.root)).toMatchObject({ source: "stack", backend: "laravel-php", port: 8000 });
    writeFileSync(join(project.root, ".specsfy", "servers.json"), JSON.stringify({ schema: "specsfy.servers/1", servers: { app: { url: "http://127.0.0.1:9000/", login: "/dev/login" } } }));
    expect(await appServer(project.root)).toMatchObject({ source: "url", url: "http://127.0.0.1:9000", login: "/dev/login" });
  });

  test("the backend phase is refused without the mockup approval", async () => {
    projectJson(project.root, "mockup");
    await expect(changePhase(project.root, "backend", {})).rejects.toThrow("no recorded approval");
    projectJson(project.root, "mockup", "2026-12-06T12:00:00Z");
    expect((await changePhase(project.root, "backend", {})).to).toBe("backend");
  });

  test("serve starts the application in the backend phase only", async () => {
    writeFileSync(join(project.root, ".specsfy", "servers.json"), JSON.stringify({ schema: "specsfy.servers/1", servers: { app: { command: "php artisan serve --port={port}" } } }));
    projectJson(project.root, "mockup");
    expect(await autoStartNames(project.root)).not.toContain("app");
    projectJson(project.root, "backend", "2026-12-06T12:00:00Z");
    expect(await autoStartNames(project.root)).toContain("app");
  });

  test("the catalog v2 gives the serve command of the three stacks", async () => {
    expect(stackInfo("laravel-php")).toEqual({ command: "php artisan serve --host={host} --port={port}", pages: "resources/js/pages", adapter: "inertiajs/inertia-laravel", test: "php artisan test", adapterProps: [] });
    expect(stackInfo("laravel-go")?.adapterProps).toEqual(["head"]);
    expect(stackInfo("laravel-go")).toMatchObject({ command: "go run .", test: "go test ./..." });
    expect(stackInfo("laravel-rust")).toMatchObject({ command: "cargo run", test: "cargo test" });
    expect(stackInfo("rails")).toBeNull();
    for (const [backend, command] of [["laravel-php", "php artisan serve --host={host} --port={port}"], ["laravel-go", "go run ."], ["laravel-rust", "cargo run"]] as const) {
      projectJson(project.root, "backend", "2026-12-06T12:00:00Z", backend);
      expect(defaultCommand(project.root, "app")).toBe(command);
      expect(await appServer(project.root)).toMatchObject({ source: "stack", backend, command });
      expect(await autoStartNames(project.root)).toContain("app");
    }
  });

  test("without project.json the stack comes from artisan, go.mod or Cargo.toml", () => {
    expect(projectBackend(project.root)).toBeNull();
    expect(defaultCommand(project.root, "app")).toBeNull();
    writeFileSync(join(project.root, "go.mod"), "module app\n\nrequire go.laravel.com/framework v0.4.0\n");
    expect(projectBackend(project.root)).toBe("laravel-go");
    expect(defaultCommand(project.root, "app")).toBe("go run .");
  });
});
