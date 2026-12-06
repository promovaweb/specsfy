/**
 * Spec 0035: the server contract deduced from the mockup (data module run
 * with the seed, page types, write actions), the stack defaults with the
 * `v2` field of the catalog, the `backend` phase refused without the mockup
 * approval and the application server started by `serve` in that phase.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { appServer, backendContract, pagePropsShape, shapeOf, stackFromCatalog } from "../../src/domain/v2/backend.ts";
import { changePhase } from "../../src/domain/v2/project-file.ts";
import { autoStartNames } from "../../src/server/processes.ts";
import { backendContractDef } from "../../src/cli/commands/compare.ts";
import { isolate, makeProject } from "./helpers.ts";
import { writeMockup } from "./backend-fixture.ts";

function projectJson(root: string, phase: string, approvedAt: string | null = null): void {
  writeFileSync(join(root, ".specsfy", "project.json"), JSON.stringify({ schema: "specsfy.project/1", flow: "mockup-first", phase, stack: { backend: "laravel-php" }, mockup: { approvedAt, approvedBy: null, note: null }, history: [] }));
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
    expect(route.declared).toEqual({ customers: ["array"], total: ["number"], error: ["null", "string"] });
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
    expect(stackFromCatalog("laravel-go", { v2: { server: "laravel serve --port={port}", test: "go test ./..." } })).toEqual({ command: "laravel serve --port={port}", pages: "resources/js/pages", adapter: "Inertia adapter of Laravel for Go", test: "go test ./..." });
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
});
