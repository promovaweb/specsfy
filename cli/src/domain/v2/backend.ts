/**
 * Backend phase of the `mockup-first` flow (spec 0035).
 *
 * With the mockup approved, the server is built from the contract the
 * mockup already fixed. For each route of `mockup/routes.json` that belongs
 * to a spec, `backendContract` deduces:
 *
 * - the props the page receives, by running the data function of the route
 *   (`mockup/data/<module>.ts`) with the seed of `routes.json` for every
 *   variant, in a child process of this binary acting as Bun, from the
 *   project folder (so `@faker-js/faker` resolves from its `node_modules`);
 * - the props declared by the page itself (`interface …Props` or
 *   `type …Props` of `resources/js/pages/<Page>.tsx`), used when the data
 *   module cannot run and recorded as `declared` otherwise;
 * - the write routes: each form action becomes a route with validation of
 *   the fields named in its `errors`.
 *
 * A shape is a flat map from a prop path (`items[].id`) to the sorted list
 * of JSON types seen (`string`, `number`, `boolean`, `null`, `array`,
 * `object`). The same shape is used by `compare` against the application.
 *
 * `appServer` tells how the application is reached: `servers.app.url`, or
 * `servers.app.command`, or the default command of the stack
 * (`STACK_DEFAULTS`, overridable by the `v2` field of a specialist catalog
 * entry through `stackFromCatalog`).
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { resolveSpecPath } from "../spec-paths.ts";
import { readServersFile, preference } from "../../server/processes.ts";
import { dataTarget, pageFile, readRoutes, routesFilePath, type MockupAction, type MockupRoute } from "./mockup.ts";
import { readProjectFile } from "./project-file.ts";
import { specNumber } from "./spec-file.ts";

/** JSON types a prop can have. */
export type ShapeType = "string" | "number" | "boolean" | "null" | "array" | "object";
/** Flat shape: prop path → sorted JSON types. */
export type Shape = Record<string, ShapeType[]>;

/** What the binary knows of each backend stack (spec 0035, `v2` of the specialist catalog). */
export interface StackInfo {
  /** Command that serves the application; `{host}` and `{port}` are replaced. */
  command: string;
  /** Folder of the Inertia pages. */
  pages: string;
  /** Server adapter of Inertia. */
  adapter: string;
  /** Command of the server tests. */
  test: string;
}

/** Defaults by `stack.backend`, used when the catalog entry has no `v2` field. */
export const STACK_DEFAULTS: Readonly<Record<string, StackInfo>> = {
  "laravel-php": { command: "php artisan serve --host={host} --port={port}", pages: "resources/js/pages", adapter: "inertiajs/inertia-laravel", test: "php artisan test" },
  "laravel-go": { command: "go run .", pages: "resources/js/pages", adapter: "Inertia adapter of Laravel for Go", test: "go test ./..." },
  "laravel-rust": { command: "cargo run", pages: "resources/js/pages", adapter: "Inertia adapter of Laravel for Rust", test: "cargo test" },
};

/**
 * Reads the optional `v2` field of a specialist catalog entry
 * (`{ server, pages, adapter, test }`) over the defaults of the stack.
 * Unknown or missing values keep the default.
 */
export function stackFromCatalog(backend: string, entry?: { v2?: unknown } | null): StackInfo | null {
  const base = STACK_DEFAULTS[backend];
  if (!base) return null;
  const v2 = entry?.v2 && typeof entry.v2 === "object" ? entry.v2 as Record<string, unknown> : {};
  const text = (value: unknown, fallback: string) => (typeof value === "string" && value.trim() ? value.trim() : fallback);
  return { command: text(v2.server ?? v2.command, base.command), pages: text(v2.pages, base.pages), adapter: text(v2.adapter, base.adapter), test: text(v2.test, base.test) };
}

/** How the application is reached by `serve` and `compare`. */
export interface AppServerInfo {
  /** Explicit address (`servers.app.url`), or `null`. */
  url: string | null;
  /** Command Specsfy runs, or `null`. */
  command: string | null;
  port: number;
  /** Where the command came from. */
  source: "url" | "servers.json" | "stack" | "none";
  backend: string | null;
  /** `servers.app.login`: development login route or `null`. */
  login: string | null;
}

/** Application server of the project: URL, command (servers.json, then the stack default) and login. */
export async function appServer(root: string): Promise<AppServerInfo> {
  const file = (await readServersFile(root)).data;
  const pref = preference(file, "app");
  const backend = (await readProjectFile(root)).data.stack.backend ?? (existsSync(join(root, "artisan")) ? "laravel-php" : null);
  const login = typeof pref.login === "string" && pref.login.trim() ? pref.login.trim() : null;
  const url = typeof pref.url === "string" && pref.url.trim() ? pref.url.trim().replace(/\/+$/u, "") : null;
  if (url) return { url, command: null, port: pref.port, source: "url", backend, login };
  if (typeof pref.command === "string" && pref.command.trim()) return { url: null, command: pref.command.trim(), port: pref.port, source: "servers.json", backend, login };
  const stack = backend ? stackFromCatalog(backend) : null;
  return { url: null, command: stack?.command ?? null, port: pref.port, source: stack ? "stack" : "none", backend, login };
}

/** JSON type of a value. */
export function typeOf(value: unknown): ShapeType {
  if (value === null || value === undefined) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "object") return "object";
  if (typeof value === "number" || typeof value === "bigint") return "number";
  if (typeof value === "boolean") return "boolean";
  return "string";
}

function add(shape: Shape, path: string, type: ShapeType): void {
  const list = shape[path] ?? (shape[path] = []);
  if (!list.includes(type)) {
    list.push(type);
    list.sort();
  }
}

/** Flattens props into a shape; `into` merges several values (variants). */
export function shapeOf(value: unknown, into: Shape = {}, prefix = ""): Shape {
  const type = typeOf(value);
  if (prefix) add(into, prefix, type);
  if (type === "object") {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) shapeOf(child, into, prefix ? `${prefix}.${key}` : key);
  } else if (type === "array") {
    for (const item of value as unknown[]) shapeOf(item, into, `${prefix}[]`);
  }
  return into;
}

/** Merges shapes. */
export function mergeShapes(...shapes: Shape[]): Shape {
  const out: Shape = {};
  for (const shape of shapes) for (const [path, types] of Object.entries(shape)) for (const type of types) add(out, path, type);
  return out;
}

function tsType(raw: string): ShapeType[] {
  const types = new Set<ShapeType>();
  for (const part of raw.split("|").map((item) => item.trim()).filter(Boolean)) {
    if (/\[\]$|^Array<|^ReadonlyArray</u.test(part)) types.add("array");
    else if (/^(string|`.*`|'.*'|".*")$/u.test(part)) types.add("string");
    else if (/^number$/u.test(part)) types.add("number");
    else if (/^(boolean|true|false)$/u.test(part)) types.add("boolean");
    else if (/^(null|undefined)$/u.test(part)) types.add("null");
    else types.add("object");
  }
  return [...types].sort();
}

/**
 * Top-level props declared by a page (`interface XProps { … }` or
 * `type XProps = { … }`), with TypeScript types mapped to JSON types.
 * Unknown named types count as `object`; optional props also allow `null`.
 */
export function pagePropsShape(source: string): Shape {
  const start = /(?:interface|type)\s+\w*Props\b[^{=]*=?\s*\{/u.exec(source);
  if (!start) return {};
  let depth = 1;
  let index = start.index + start[0].length;
  const begin = index;
  while (index < source.length && depth > 0) {
    if (source[index] === "{") depth += 1;
    else if (source[index] === "}") depth -= 1;
    index += 1;
  }
  const body = source.slice(begin, index - 1);
  const shape: Shape = {};
  let level = 0;
  let current = "";
  const flush = () => {
    const match = /^\s*(?:readonly\s+)?['"]?([A-Za-z_$][\w$]*)['"]?(\?)?\s*:\s*([\s\S]+?)\s*$/u.exec(current);
    if (match) {
      const types = tsType(match[3]!.replace(/\s+/gu, " "));
      if (match[2]) types.push("null");
      shape[match[1]!] = [...new Set(types)].sort();
    }
    current = "";
  };
  for (const char of body) {
    if (char === "{" || char === "<" || char === "(" || char === "[") level += 1;
    if (char === "}" || char === ">" || char === ")" || char === "]") level -= 1;
    if ((char === ";" || char === "\n" || char === ",") && level === 0) flush();
    else current += char;
  }
  flush();
  return shape;
}

/** One write route of the contract (a form action). */
export interface ContractAction {
  method: string;
  path: string;
  redirect: string;
  /** Fields validated by the server, from the action's `errors`. */
  validates: string[];
}

/** Contract of one route. */
export interface RouteContract {
  path: string;
  page: string;
  pageFile: string | null;
  data: string;
  spec: string | null;
  variants: string[];
  /** Props the controller must return (union of the variants). */
  props: Shape;
  /** Props declared by the page types. */
  declared: Shape;
  /** `data` when the data module ran, `types` when only the page types were read, `none` otherwise. */
  source: "data" | "types" | "none";
  errors: string[];
  actions: ContractAction[];
}

/** Result of `backend contract`. */
export interface BackendContract {
  spec: string | null;
  seed: number | null;
  /** Props shared by every page (`mockup/shared.ts`), ignored per route by `compare`. */
  shared: Shape;
  routes: RouteContract[];
  errors: string[];
}

const RUNNER = `// Generated by specsfy backend contract: runs one mockup data function per variant.
import { pathToFileURL } from "node:url";
const [file, name, variantsJson, seedText, sharedFile] = process.argv.slice(2);
const seed = Number(seedText);
const out = { variants: {}, shared: null, errors: [] };
try {
  const mod = await import(pathToFileURL(file).href);
  const value = mod[name];
  if (value === undefined) out.errors.push(file + " does not export " + name);
  else for (const variant of JSON.parse(variantsJson)) {
    try {
      const result = typeof value === "function" ? await value(variant, { variant, seed, params: {}, query: {} }) : value;
      out.variants[variant] = result ?? {};
    } catch (error) { out.errors.push(variant + ": " + (error && error.message ? error.message : String(error))); }
  }
} catch (error) { out.errors.push((error && error.message ? error.message : String(error))); }
if (sharedFile) {
  try {
    const mod = await import(pathToFileURL(sharedFile).href);
    const value = mod.createSharedProps ?? mod.shared ?? mod.default;
    out.shared = typeof value === "function" ? await value({}, seed) : (value ?? null);
  } catch (error) { out.errors.push("shared: " + (error && error.message ? error.message : String(error))); }
}
console.log(JSON.stringify(out));
`;

/** Output of the data runner. */
interface RunnerOutput {
  variants: Record<string, unknown>;
  shared: unknown;
  errors: string[];
}

/**
 * Runs a mockup data function for each variant with the seed, in a child
 * process of this binary acting as Bun (`BUN_BE_BUN=1`), from the project.
 * Never throws: failures come back in `errors`.
 */
export async function runDataFunction(root: string, key: string, variants: readonly string[], seed: number, withShared = false): Promise<RunnerOutput> {
  const target = dataTarget(key);
  if (!target) return { variants: {}, shared: null, errors: [`data must be <module>.<function>; got ${key}`] };
  const file = join(root, target.file);
  if (!existsSync(file)) return { variants: {}, shared: null, errors: [`${target.file} not found`] };
  const runDir = join(root, ".specsfy", "run");
  await mkdir(runDir, { recursive: true });
  const runner = join(runDir, "contract-runner.mjs");
  await writeFile(runner, RUNNER);
  const shared = withShared && existsSync(join(root, "mockup", "shared.ts")) ? join(root, "mockup", "shared.ts") : "";
  try {
    const child = Bun.spawn([process.execPath, runner, file, target.name, JSON.stringify(variants), String(seed), shared], {
      cwd: root,
      env: { ...process.env, BUN_BE_BUN: "1", NO_COLOR: "1" },
      stdout: "pipe",
      stderr: "pipe",
    });
    const timer = setTimeout(() => child.kill(), 20_000);
    const [stdout, stderr, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
    clearTimeout(timer);
    const line = stdout.trim().split(/\r?\n/u).pop() ?? "";
    try {
      return JSON.parse(line) as RunnerOutput;
    } catch {
      return { variants: {}, shared: null, errors: [`data runner exited with ${code}: ${(stderr || stdout).trim().slice(0, 400)}`] };
    }
  } catch (e) {
    return { variants: {}, shared: null, errors: [e instanceof Error ? e.message : String(e)] };
  }
}

function actionContract(action: MockupAction): ContractAction {
  return {
    method: String(action.method ?? "post").toLowerCase(),
    path: String(action.path ?? ""),
    redirect: String(action.redirect ?? ""),
    validates: action.errors && typeof action.errors === "object" ? Object.keys(action.errors) : [],
  };
}

/** Contract of one route of `mockup/routes.json`. */
export async function routeContract(root: string, route: MockupRoute, seed: number): Promise<RouteContract> {
  const variants = Array.isArray(route.variants) && route.variants.length ? route.variants.map(String) : ["default"];
  const file = typeof route.page === "string" ? pageFile(root, route.page) : null;
  const declared = file ? pagePropsShape(await readFile(join(root, file), "utf8").catch(() => "")) : {};
  const ran = typeof route.data === "string" ? await runDataFunction(root, route.data, variants, seed) : { variants: {}, shared: null, errors: ["route has no data"] };
  const values = Object.values(ran.variants);
  const props = values.length ? mergeShapes(...values.map((value) => shapeOf(value))) : declared;
  return {
    path: route.path,
    page: route.page,
    pageFile: file,
    data: route.data,
    spec: route.spec === undefined || route.spec === null ? null : String(route.spec).padStart(4, "0"),
    variants,
    props,
    declared,
    source: values.length ? "data" : Object.keys(declared).length ? "types" : "none",
    errors: ran.errors,
    actions: (Array.isArray(route.actions) ? route.actions : []).map(actionContract),
  };
}

/**
 * `backend contract [spec]`: the contract of the routes of a spec (every
 * route when `spec` is omitted). NOT_FOUND without `mockup/routes.json`.
 */
export async function backendContract(root: string, spec?: string | null): Promise<BackendContract> {
  const file = await readRoutes(root);
  const seed = Number.isInteger(file.seed) ? Number(file.seed) : 20261206;
  const number = spec ? specNumber(await resolveSpecPath(root, spec)).padStart(4, "0") : null;
  const routes = number ? file.routes.filter((route) => route.spec !== undefined && route.spec !== null && String(route.spec).padStart(4, "0") === number) : file.routes;
  const contracts: RouteContract[] = [];
  for (const route of routes) contracts.push(await routeContract(root, route, seed));
  let shared: Shape = {};
  const errors: string[] = [];
  if (routes[0] && existsSync(join(root, "mockup", "shared.ts"))) {
    const ran = await runDataFunction(root, routes[0].data, ["default"], seed, true);
    if (ran.shared && typeof ran.shared === "object") shared = shapeOf(ran.shared);
    errors.push(...ran.errors.filter((item) => item.startsWith("shared:")));
  }
  if (number && !routes.length) errors.push(`No route of ${routesFilePath(root).slice(root.length + 1)} declares spec ${number}.`);
  return { spec: number, seed, shared, routes: contracts, errors };
}

/** Human-readable lines of a contract. */
export function contractText(contract: BackendContract): string {
  const lines: string[] = [];
  for (const route of contract.routes) {
    lines.push(`GET ${route.path} → ${route.page} (${route.source}${route.spec ? `, spec ${route.spec}` : ""})`);
    for (const [path, types] of Object.entries(route.props)) lines.push(`  ${path}: ${types.join(" | ")}`);
    for (const action of route.actions) lines.push(`  ${action.method.toUpperCase()} ${action.path} → ${action.redirect}${action.validates.length ? ` (validates ${action.validates.join(", ")})` : ""}`);
    for (const error of route.errors) lines.push(`  ! ${error}`);
  }
  for (const error of contract.errors) lines.push(`! ${error}`);
  return lines.join("\n") || "No route in mockup/routes.json.";
}
