/**
 * Comparison between the mockup and the running application (spec 0035).
 *
 * `compareRoutes` asks the application for each route of
 * `mockup/routes.json` as an Inertia visit (`X-Inertia: true`; on a version
 * conflict `409` it reads the version from the HTML page and repeats the
 * visit with `X-Inertia-Version`; on an HTML answer, the page object is read
 * from the `<script data-page>` of Inertia v3 or the `data-page` attribute) and
 * checks, without a browser, what data can tell:
 *
 * - the component the application renders is the page of the mockup;
 * - the props have the keys and JSON types of the contract deduced by
 *   `backendContract` (missing key, extra key and type change are listed);
 *   the types the page declares, in depth, are accepted too, so a field
 *   typed `string | null` takes both even when the example data showed
 *   one, and a declared optional prop may be absent;
 * - shared props (`mockup/shared.ts`), `errors` (always, with or without
 *   the key in the contract) and the props the Inertia adapter of the stack
 *   adds to every response (`adapterProps` of the stack, such as `head` in
 *   Laravel for Go) are not compared; the result lists them as ignored.
 *
 * Protected routes need a session: `servers.app.login` in
 * `.specsfy/servers.json` is a development login route visited first, or
 * the file `.specsfy/run/app-cookie` (not versioned) holds a `Cookie`
 * header. Without them a redirect to a login page, or an HTTP 401 or 419
 * answer, makes the route `skipped`, with the reason.
 *
 * The last result of each route is kept in `.specsfy/compare.json`
 * (`specsfy.compare/1`), read by `compareDeliveryPolicy`: in the
 * `mockup-first` flow, in the `backend` or `delivered` phase, the delivery
 * gate requires every route of the spec compared without difference.
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { AppError } from "../../app/errors.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { resolveSpecPath } from "../spec-paths.ts";
import type { PolicyResult } from "../../engine/script-command.ts";
import { appServer, backendContract, shapeOf, type RouteContract, type Shape } from "./backend.ts";
import { stackInfo } from "./stacks.ts";
import { matchRoute, readRoutes, routesFilePath } from "./mockup.ts";
import { nowIso, readJsonFile, writeJsonFile } from "./json-file.ts";
import { readProjectFile } from "./project-file.ts";
import { specNumber } from "./spec-file.ts";

/** Schema of `.specsfy/compare.json`. */
export const COMPARE_SCHEMA = "specsfy.compare/1";

/** One difference between the contract and the application. */
export interface PropDifference {
  key: string;
  kind: "missing" | "extra" | "type" | "page";
  expected: string[];
  actual: string[];
}

/** A top-level prop of the answer left out of the comparison, and why. */
export interface IgnoredProp {
  key: string;
  reason: "adapter" | "shared" | "errors";
}

/** Result of one route. */
export interface RouteComparison {
  path: string;
  url: string | null;
  spec: string | null;
  status: "match" | "different" | "skipped" | "error";
  page: { expected: string; actual: string | null };
  differences: PropDifference[];
  /** Props of the answer left out of the comparison (adapter, shared, `errors`). */
  ignored: IgnoredProp[];
  reason: string | null;
  at: string;
}

/** Content of `.specsfy/compare.json`. */
export interface CompareFile {
  schema: string;
  routes: Record<string, RouteComparison>;
  [key: string]: unknown;
}

/** Result of `compare`. */
export interface CompareResult {
  base: string;
  ok: boolean;
  routes: RouteComparison[];
  counts: { match: number; different: number; skipped: number; error: number };
}

/** Path of `.specsfy/compare.json`. */
export function compareFilePath(root: string): string {
  return join(root, ".specsfy", "compare.json");
}

/** Reads `.specsfy/compare.json`; a missing file yields no routes. */
export async function readCompareFile(root: string) {
  const loaded = await readJsonFile<CompareFile>(compareFilePath(root), COMPARE_SCHEMA, () => ({ schema: COMPARE_SCHEMA, routes: {} }));
  if (!loaded.data.routes || typeof loaded.data.routes !== "object") loaded.data.routes = {};
  return loaded;
}

function normalizePage(value: string): string {
  return value.replace(/\.(tsx|jsx)$/u, "").split("/").map((part) => part.replace(/[-_\s]/gu, "").toLowerCase()).join("/");
}

function parentOf(path: string): { parent: string; kind: "item" | "key" } | null {
  if (path.endsWith("[]")) return { parent: path.slice(0, -2), kind: "item" };
  const dot = path.lastIndexOf(".");
  return dot < 0 ? null : { parent: path.slice(0, dot), kind: "key" };
}

/** True when `path` or one of its ancestors is open in the declared shape (`<path>.*`). */
function openDeclared(declared: Shape, path: string): boolean {
  if (declared["*"]) return true;
  let current = path;
  for (;;) {
    const parent = parentOf(current);
    if (!parent) return false;
    if (declared[`${parent.parent}.*`]) return true;
    current = parent.parent;
  }
}

/**
 * Structural comparison of a contract shape with the props of the
 * application. A nested key is only checked when its parent exists with
 * content (a non-empty array, an object), so an empty list or a null
 * object does not report every child. Keys in `ignore` (shared props,
 * `errors`, adapter props) and their children are skipped.
 *
 * `declared` is the shape the page types declare (`RouteContract.declared`):
 * a declared type is accepted besides the types of the contract, a key the
 * types declare as optional or nullable may be absent, and a key the types
 * declare (or that sits under an open declared path) is not extra. Without
 * declared types the comparison is the plain structural one.
 */
export function compareShapes(contract: Shape, actual: Shape, ignore: readonly string[] = [], declared: Shape = {}): PropDifference[] {
  const ignored = (path: string) => ignore.some((key) => path === key || path.startsWith(`${key}.`) || path.startsWith(`${key}[]`));
  const differences: PropDifference[] = [];
  for (const [key, expected] of Object.entries(contract)) {
    if (ignored(key)) continue;
    const got = actual[key];
    const accepted = declared[key] ? [...new Set([...expected, ...declared[key]!])] : expected;
    if (!got) {
      if (declared[key]?.includes("null")) continue;
      const parent = parentOf(key);
      if (parent) {
        const parentTypes = actual[parent.parent];
        if (!parentTypes) continue;
        if (parent.kind === "item") continue;
        if (!parentTypes.includes("object")) continue;
      }
      differences.push({ key, kind: "missing", expected, actual: [] });
    } else if (!got.every((type) => accepted.includes(type))) {
      differences.push({ key, kind: "type", expected, actual: got });
    }
  }
  for (const [key, got] of Object.entries(actual)) {
    if (contract[key] || ignored(key)) continue;
    if (declared[key] && got.every((type) => declared[key]!.includes(type))) continue;
    if (openDeclared(declared, key)) continue;
    const parent = parentOf(key);
    if (parent && !contract[parent.parent]) continue;
    differences.push({ key, kind: "extra", expected: [], actual: got });
  }
  return differences.sort((a, b) => a.key.localeCompare(b.key));
}

/** Concrete path of a pattern: `:id` and `{id}` take the route example or `1`. */
export function concretePath(route: { path: string; example?: unknown }): string {
  const params = route.example && typeof route.example === "object" && (route.example as { params?: unknown }).params && typeof (route.example as { params?: unknown }).params === "object"
    ? (route.example as { params: Record<string, unknown> }).params
    : {};
  return route.path.replace(/:([A-Za-z_]\w*)|\{([A-Za-z_]\w*)\??\}/gu, (_all, a: string | undefined, b: string | undefined) => encodeURIComponent(String(params[(a ?? b)!] ?? "1")));
}

function decodeEntities(value: string): string {
  return value.replace(/&quot;/gu, "\"").replace(/&#039;|&#39;|&apos;/gu, "'").replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/&amp;/gu, "&");
}

/**
 * Inertia page object of an HTML answer: the JSON of a
 * `<script data-page="app" type="application/json">` element (Inertia v3,
 * as Laravel for Go renders it) or of a `data-page` attribute (earlier
 * protocol). The first candidate that parses as a page object wins, so the
 * attribute value `app` of the script form is not taken for the page.
 */
export function pageFromHtml(html: string): { component?: string; props?: Record<string, unknown>; version?: unknown } | null {
  const script = /<script[^>]*data-page[^>]*>([\s\S]*?)<\/script>/u.exec(html);
  const attribute = /data-page="([^"]*)"/u.exec(html) ?? /data-page='([^']*)'/u.exec(html);
  const candidates = [script?.[1], attribute ? decodeEntities(attribute[1]!) : undefined].filter((item): item is string => Boolean(item?.trim()));
  for (const raw of candidates) {
    try {
      const page = JSON.parse(raw) as { component?: string; props?: Record<string, unknown>; version?: unknown };
      if (page && typeof page === "object" && typeof page.component === "string") return page;
    } catch {
      // Not JSON (the attribute of the script form is a name): try the next candidate.
    }
  }
  return null;
}

function cookiesOf(response: Response): string[] {
  const all = typeof (response.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie === "function"
    ? (response.headers as Headers & { getSetCookie: () => string[] }).getSetCookie()
    : (response.headers.get("set-cookie") ? [response.headers.get("set-cookie")!] : []);
  return all.map((item) => item.split(";")[0]!).filter(Boolean);
}

/** Session of the comparison: cookie file or development login route. */
async function session(root: string, base: string, login: string | null, fetcher: typeof fetch): Promise<string | null> {
  const file = join(root, ".specsfy", "run", "app-cookie");
  if (existsSync(file)) {
    const value = (await readFile(file, "utf8")).trim();
    if (value) return value;
  }
  if (!login) return null;
  try {
    const response = await fetcher(new URL(login, `${base}/`).toString(), { redirect: "manual", signal: AbortSignal.timeout(10_000) });
    const cookies = cookiesOf(response);
    return cookies.length ? cookies.join("; ") : null;
  } catch {
    return null;
  }
}

type FetchedPage = { component?: string; props?: Record<string, unknown>; version?: unknown };

/** Reads the page object of an answer: JSON body first, then the HTML forms. */
function pageOf(response: Response, text: string): FetchedPage | null {
  let page: FetchedPage | null = null;
  if ((response.headers.get("content-type") ?? "").includes("json") || text.trimStart().startsWith("{")) {
    try { page = JSON.parse(text); } catch { page = null; }
  }
  return page?.component ? page : pageFromHtml(text);
}

/**
 * Fetches the Inertia page of a URL; `redirect` is the Location of a 3xx
 * answer. A `409` means the asset version differs (the application has a
 * Vite build in `public/build`, so its version is no longer empty): the
 * page is fetched as a plain visit (at `X-Inertia-Location` when given),
 * the version is read from the page object of that HTML, and the Inertia
 * visit is repeated with `X-Inertia-Version`. When the repeat still fails,
 * the page object of the HTML answer is used.
 */
export async function fetchInertiaPage(url: string, cookie: string | null, fetcher: typeof fetch = fetch): Promise<{ status: number; page: FetchedPage | null; redirect: string | null }> {
  const headers: Record<string, string> = { "X-Inertia": "true", "X-Requested-With": "XMLHttpRequest", Accept: "text/html, application/xhtml+xml" };
  if (cookie) headers.Cookie = cookie;
  const get = (target: string, extra: Record<string, string>) => fetcher(target, { headers: extra, redirect: "manual", signal: AbortSignal.timeout(15_000) });
  let response = await get(url, headers);
  if (response.status === 409) {
    const location = response.headers.get("x-inertia-location");
    const target = location ? new URL(location, url).toString() : url;
    const plain: Record<string, string> = { Accept: "text/html, application/xhtml+xml" };
    if (cookie) plain.Cookie = cookie;
    response = await get(target, plain);
    if (response.status >= 300 && response.status < 400) return { status: response.status, page: null, redirect: response.headers.get("location") };
    const html = await response.text();
    const htmlPage = pageOf(response, html);
    const version = htmlPage?.version;
    if (typeof version === "string" || typeof version === "number") {
      const retry = await get(url, { ...headers, "X-Inertia-Version": String(version) });
      if (retry.status >= 300 && retry.status < 400) return { status: retry.status, page: null, redirect: retry.headers.get("location") };
      if (retry.status !== 409) {
        const page = pageOf(retry, await retry.text());
        if (page?.component) return { status: retry.status, page, redirect: null };
      }
    }
    return { status: response.status, page: htmlPage, redirect: null };
  }
  if (response.status >= 300 && response.status < 400) return { status: response.status, page: null, redirect: response.headers.get("location") };
  return { status: response.status, page: pageOf(response, await response.text()), redirect: null };
}

/** Compares one route contract with the application answer. */
export async function compareRoute(base: string, contract: RouteContract, route: { path: string; example?: unknown }, options: { cookie: string | null; shared: Shape; adapterProps?: readonly string[]; fetcher?: typeof fetch }): Promise<RouteComparison> {
  const url = `${base}${concretePath(route)}`;
  const result: RouteComparison = { path: contract.path, url, spec: contract.spec, status: "match", page: { expected: contract.page, actual: null }, differences: [], ignored: [], reason: null, at: nowIso() };
  if (contract.source === "none") {
    return { ...result, status: "skipped", reason: `No contract: the data module did not run (${contract.errors.join("; ") || "unknown reason"}) and the page declares no props.` };
  }
  let answer: Awaited<ReturnType<typeof fetchInertiaPage>>;
  try {
    answer = await fetchInertiaPage(url, options.cookie, options.fetcher);
  } catch (e) {
    return { ...result, status: "error", reason: `Could not reach ${url}: ${e instanceof Error ? e.message : String(e)}` };
  }
  if (answer.redirect) {
    const protectedRoute = /login|signin|entrar|auth/iu.test(answer.redirect);
    return { ...result, status: protectedRoute ? "skipped" : "error", reason: protectedRoute
      ? `Protected route redirected to ${answer.redirect}; set servers.app.login in .specsfy/servers.json or a Cookie header in .specsfy/run/app-cookie.`
      : `Redirected to ${answer.redirect} (HTTP ${answer.status}).` };
  }
  if (answer.status === 401 || answer.status === 419) {
    return { ...result, status: "skipped", reason: `Protected route answered HTTP ${answer.status} (no session; Laravel for Go answers 401 when the application has no login route); set servers.app.login in .specsfy/servers.json or a Cookie header in .specsfy/run/app-cookie.` };
  }
  if (!answer.page?.component) return { ...result, status: "error", reason: `HTTP ${answer.status} without an Inertia page object.` };
  result.page.actual = answer.page.component;
  if (normalizePage(answer.page.component) !== normalizePage(contract.page)) {
    result.differences.push({ key: "(component)", kind: "page", expected: [contract.page], actual: [answer.page.component] });
  }
  const sharedKeys = Object.keys(options.shared).filter((key) => !key.includes(".") && !key.includes("[")).filter((key) => !contract.props[key]);
  const adapter = [...(options.adapterProps ?? [])];
  const reasons = new Map<string, IgnoredProp["reason"]>();
  for (const key of sharedKeys) reasons.set(key, "shared");
  for (const key of adapter) reasons.set(key, "adapter");
  reasons.set("errors", "errors");
  const props = answer.page.props ?? {};
  result.ignored = [...reasons].filter(([key]) => Object.hasOwn(props, key)).map(([key, reason]) => ({ key, reason }));
  result.differences.push(...compareShapes(contract.props, shapeOf(props), [...reasons.keys()], contract.declared ?? {}));
  if (result.differences.length) result.status = "different";
  return result;
}

/**
 * `compare [--route <path>] [--spec <spec>] [--url <base>]`: compares the
 * routes of `mockup/routes.json` with the application and records each
 * result in `.specsfy/compare.json`. SERVER_UNAVAILABLE when no address is
 * known; NOT_FOUND without `mockup/routes.json` or for an unknown route.
 */
export async function compareRoutes(root: string, input: { route?: string | null; spec?: string | null; url?: string | null; fetcher?: typeof fetch } = {}): Promise<CompareResult> {
  const routesFile = await readRoutes(root);
  const app = await appServer(root);
  const base = (input.url?.trim() || app.url || (app.command ? `http://127.0.0.1:${app.port}` : "")).replace(/\/+$/u, "");
  if (!base) {
    throw new AppError(ExitCode.SERVER_UNAVAILABLE, "No application address: set servers.app.url or servers.app.command in .specsfy/servers.json, or pass --url.", { file: ".specsfy/servers.json" });
  }
  const number = input.spec ? specNumber(await resolveSpecPath(root, input.spec)).padStart(4, "0") : null;
  let routes = routesFile.routes;
  if (input.route) {
    routes = routes.filter((route) => route.path === input.route || matchRoute(route.path, String(input.route)));
    if (!routes.length) throw new AppError(ExitCode.NOT_FOUND, `Route ${input.route} not found in ${routesFilePath(root).slice(root.length + 1)}.`, { route: input.route });
  }
  if (number) routes = routes.filter((route) => route.spec !== undefined && route.spec !== null && String(route.spec).padStart(4, "0") === number);
  const contract = await backendContract(root, null);
  const cookie = await session(root, base, app.login, input.fetcher ?? fetch);
  const adapterProps = app.backend ? stackInfo(app.backend)?.adapterProps ?? [] : [];
  const results: RouteComparison[] = [];
  for (const route of routes) {
    const own = contract.routes.find((item) => item.path === route.path);
    if (!own) continue;
    results.push(await compareRoute(base, own, route, { cookie, shared: contract.shared, adapterProps, fetcher: input.fetcher }));
  }
  const loaded = await readCompareFile(root);
  for (const item of results) loaded.data.routes[item.path] = item;
  if (results.length && !loaded.readOnly) await writeJsonFile(loaded);
  const count = (status: RouteComparison["status"]) => results.filter((item) => item.status === status).length;
  const counts = { match: count("match"), different: count("different"), skipped: count("skipped"), error: count("error") };
  return { base, ok: counts.different === 0 && counts.error === 0, routes: results, counts };
}

/** Human-readable lines of a comparison. */
export function compareText(result: CompareResult): string {
  const marks = { match: "✓", different: "✗", skipped: "-", error: "!" };
  const lines = [`Application: ${result.base}`];
  for (const route of result.routes) {
    lines.push(`${marks[route.status]} ${route.path}  ${route.status}${route.reason ? `: ${route.reason}` : ""}`);
    if (route.ignored?.length) {
      const label = { adapter: "adapter", shared: "shared", errors: "validation" };
      lines.push(`    ignored ${route.ignored.map((item) => `${item.key} (${label[item.reason]})`).join(", ")}`);
    }
    for (const item of route.differences) lines.push(`    ${item.kind.padEnd(7)} ${item.key}  expected ${item.expected.join("|") || "-"}  got ${item.actual.join("|") || "-"}`);
  }
  lines.push(`${result.counts.match} match, ${result.counts.different} different, ${result.counts.skipped} skipped, ${result.counts.error} error`);
  return lines.join("\n");
}

/**
 * Delivery gate (spec 0035): in the `mockup-first` flow, in the `backend`
 * or `delivered` phase, every route of the spec in `mockup/routes.json`
 * needs a recorded comparison without difference. `null` in `classic`, in
 * earlier phases, outside delivery mode or when the spec has no route.
 */
export async function compareDeliveryPolicy(project: string, values: Record<string, unknown>, active: boolean): Promise<PolicyResult | null> {
  if (!active || !values.spec) return null;
  const loaded = await readProjectFile(project);
  if (!loaded.exists || loaded.data.flow !== "mockup-first" || !["backend", "delivered"].includes(String(loaded.data.phase))) return null;
  if (!existsSync(routesFilePath(project))) return null;
  let number: string;
  try {
    number = specNumber(await resolveSpecPath(project, String(values.spec))).padStart(4, "0");
  } catch {
    return null;
  }
  const routes = (await readRoutes(project)).routes.filter((route) => route.spec !== undefined && route.spec !== null && String(route.spec).padStart(4, "0") === number);
  if (!routes.length) return null;
  const recorded = (await readCompareFile(project)).data.routes;
  const problems = routes
    .map((route) => ({ path: route.path, result: recorded[route.path] ?? null }))
    .filter((item) => item.result?.status !== "match");
  if (!problems.length) return { rule: "compare", fail: false, messages: [], details: { routes: routes.map((route) => route.path) } };
  return {
    rule: "compare",
    fail: true,
    messages: problems.map((item) => item.result
      ? `${item.path}: last comparison is ${item.result.status}${item.result.differences.length ? ` (${item.result.differences.length} difference(s))` : ""}${item.result.reason ? `: ${item.result.reason}` : ""}. Run specsfy compare --route ${item.path}.`
      : `${item.path}: never compared with the application. Run specsfy compare --route ${item.path}.`),
    details: { problems: problems.map((item) => ({ path: item.path, status: item.result?.status ?? "missing" })) },
  };
}
