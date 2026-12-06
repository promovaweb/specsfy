/**
 * Mockup of a v2 project (spec 0033): `mockup/routes.json`, the kit written
 * by `mockup init`, the mockup gate and the approval.
 *
 * `mockup/routes.json` (`specsfy.mockup/1`) maps each path to a real
 * Inertia page of `resources/js/pages/`, to a data function of
 * `mockup/data/<module>.ts` (`<module>.<function>`), to the variants the bar
 * offers and to the form actions. `checkRoutes` validates all of it by
 * reading files, without running Vite.
 *
 * `initMockup` writes the server kit in `.specsfy/run/mockup/` (always
 * rewritten), the `mockup/` folder and what is missing in `resources/js/`
 * for Inertia with React and Tailwind, and lists the dependencies to add to
 * `package.json`. It never installs packages nor starts a server: the
 * supervisor of `specsfy serve` (spec 0030) runs `mockupServerCommand`.
 *
 * `approveMockup` records `mockup.approvedAt` in `.specsfy/project.json`
 * and is refused while a suggestion is `open` or `planned`, an interface
 * task is open or a component lacks an approved story (spec 0034).
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { AppError, error } from "../../app/errors.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { resolveSpecPath, scanSpecPaths } from "../spec-paths.ts";
import { writeTextAtomic } from "../filesystem.ts";
import { parseTasks } from "../progress.ts";
import { nowIso, parseSchema, readJsonFile, writeJsonFile } from "./json-file.ts";
import { currentAgent } from "./agents-file.ts";
import { readProjectFile } from "./project-file.ts";
import { specNumber } from "./spec-file.ts";
import { openFeedback } from "./feedback.ts";
import { scanStorybook, storybookGate, storybookProblems, type StorybookProblem } from "./storybook.ts";
import { APP_ENTRY, MOCKUP_RUNTIME_DIR, PROJECT_FILES, RUNTIME_FILES } from "./mockup-kit/index.ts";

/** Schema of `mockup/routes.json`. */
export const MOCKUP_SCHEMA = "specsfy.mockup/1";
/** Variants every screen of a spec needs in the mockup gate. */
export const REQUIRED_VARIANTS = ["default", "empty", "error"] as const;
/** Methods accepted in `actions`. */
export const ACTION_METHODS = ["post", "put", "patch", "delete"] as const;
/** Dependencies of the mockup, added to package.json when missing. */
export const MOCKUP_DEPENDENCIES: Readonly<Record<string, string>> = {
  "@inertiajs/react": "^3.0.0",
  react: "^19.2.0",
  "react-dom": "^19.2.0",
};
/** Development dependencies of the mockup, added when missing. */
export const MOCKUP_DEV_DEPENDENCIES: Readonly<Record<string, string>> = {
  vite: "^8.0.0",
  "@vitejs/plugin-react": "^5.2.0",
  tailwindcss: "^4.1.0",
  "@tailwindcss/vite": "^4.1.11",
  "@faker-js/faker": "^10.0.0",
  typescript: "^5.7.2",
  "@types/react": "^19.2.0",
  "@types/react-dom": "^19.2.0",
  "@types/node": "^22.13.5",
};

/** One form action of a route. */
export interface MockupAction {
  method: string;
  path: string;
  redirect: string;
  flash?: Record<string, string>;
  errors?: Record<string, string>;
  [key: string]: unknown;
}

/** One route of `mockup/routes.json`. */
export interface MockupRoute {
  path: string;
  page: string;
  data: string;
  variants?: string[];
  spec?: string;
  actions?: MockupAction[];
  [key: string]: unknown;
}

/** Content of `mockup/routes.json`. */
export interface MockupRoutesFile {
  schema: string;
  seed?: number;
  routes: MockupRoute[];
  [key: string]: unknown;
}

/** One problem found by `checkRoutes`. */
export interface RouteIssue {
  level: "error" | "warning";
  route: string | null;
  field: string;
  message: string;
}

/** Path of `mockup/routes.json`. */
export function routesFilePath(root: string): string {
  return join(root, "mockup", "routes.json");
}

/** Reads `mockup/routes.json`; NOT_FOUND when absent. */
export async function readRoutes(root: string): Promise<MockupRoutesFile> {
  const loaded = await readJsonFile<MockupRoutesFile>(routesFilePath(root), MOCKUP_SCHEMA, () => ({ schema: MOCKUP_SCHEMA, routes: [] }));
  if (!loaded.exists) throw error.notFound("mockup/routes.json not found. Run mockup init first.", { path: loaded.path });
  if (!Array.isArray(loaded.data.routes)) loaded.data.routes = [];
  return loaded.data;
}

function kebab(name: string): string {
  return name.split("/").map((part) => part.replace(/([a-z0-9])([A-Z])/gu, "$1-$2").toLowerCase()).join("/");
}

/** File of an Inertia page name (`Customers/Index`), by exact, lower-case or kebab-case name; `null` when absent. */
export function pageFile(root: string, page: string): string | null {
  for (const candidate of [page, page.toLowerCase(), kebab(page)]) {
    for (const extension of ["tsx", "jsx"]) {
      const path = `resources/js/pages/${candidate}.${extension}`;
      if (existsSync(join(root, path))) return path;
    }
  }
  return null;
}

/** Module file and function of a data key (`customers.index` → `mockup/data/customers.ts`, `index`). */
export function dataTarget(key: string): { file: string; name: string } | null {
  const parts = key.split(".").filter(Boolean);
  if (parts.length < 2) return null;
  const name = parts.pop()!;
  return { file: `mockup/data/${parts.join("/")}.ts`, name };
}

/** Whether a TypeScript source exports `name` as a function or constant. */
export function exportsName(source: string, name: string): boolean {
  const escaped = name.replace(/[$]/gu, "\\$");
  return new RegExp(`export\\s+(?:async\\s+)?(?:function\\*?|const|let)\\s+${escaped}\\b`, "u").test(source)
    || new RegExp(`export\\s*\\{[^}]*\\b${escaped}\\b[^}]*\\}`, "u").test(source);
}

/** Matches a route pattern (`/customers/:id`) with a path. */
export function matchRoute(pattern: string, path: string): boolean {
  const clean = (value: string) => (value.replace(/\/+$/u, "") || "/").split("/");
  const want = clean(pattern);
  const got = clean(path.split("?")[0] ?? path);
  return want.length === got.length && want.every((part, index) => part.startsWith(":") ? Boolean(got[index]) : part === got[index]);
}

/** Spec number owning a path in `mockup/routes.json`, or `null`. */
export async function specOfRoute(root: string, path: string): Promise<string | null> {
  if (!existsSync(routesFilePath(root))) return null;
  const file = await readRoutes(root);
  const route = file.routes.find((item) => item.path === path) ?? file.routes.find((item) => matchRoute(item.path, path));
  return route?.spec ? String(route.spec) : null;
}

/** Validates `mockup/routes.json`: schema, seed, paths, pages, data functions, variants, specs and actions. */
export async function checkRoutes(root: string, file?: MockupRoutesFile): Promise<{ routes: number; ok: boolean; issues: RouteIssue[] }> {
  const data = file ?? (await readRoutes(root));
  const issues: RouteIssue[] = [];
  const push = (level: RouteIssue["level"], route: string | null, field: string, message: string) => issues.push({ level, route, field, message });
  const schema = parseSchema(data.schema);
  if (!schema || schema.name !== "specsfy.mockup") push("error", null, "schema", `schema must be ${MOCKUP_SCHEMA}; got ${JSON.stringify(data.schema)}.`);
  else if (schema.version > 1) push("warning", null, "schema", `schema ${data.schema} is newer than ${MOCKUP_SCHEMA}; only known fields are checked.`);
  if (data.seed !== undefined && !Number.isInteger(data.seed)) push("error", null, "seed", "seed must be an integer, so the fake data does not change on reload.");
  if (!data.routes.length) push("warning", null, "routes", "No route declared.");
  const specs = new Map<string, string>();
  for (const specPath of await scanSpecPaths(root)) specs.set(specNumber(specPath), specPath);
  const seen = new Set<string>();
  const sources = new Map<string, string | null>();
  for (const route of data.routes) {
    const id = typeof route?.path === "string" ? route.path : null;
    if (!id || !id.startsWith("/")) {
      push("error", id, "path", `path must start with /; got ${JSON.stringify(route?.path)}.`);
      continue;
    }
    if (seen.has(id)) push("error", id, "path", `Duplicated route ${id}.`);
    seen.add(id);
    if (typeof route.page !== "string" || !route.page) push("error", id, "page", "page is required (Inertia page name, such as Customers/Index).");
    else if (!pageFile(root, route.page)) push("error", id, "page", `Page ${route.page} not found in resources/js/pages/ (exact, lower-case or kebab-case name, .tsx or .jsx).`);
    const target = typeof route.data === "string" ? dataTarget(route.data) : null;
    if (!target) push("error", id, "data", `data must be <module>.<function>, such as customers.index; got ${JSON.stringify(route.data)}.`);
    else {
      if (!sources.has(target.file)) sources.set(target.file, await readFile(join(root, target.file), "utf8").catch(() => null));
      const source = sources.get(target.file);
      if (source === null || source === undefined) push("error", id, "data", `${target.file} not found.`);
      else if (!exportsName(source, target.name)) push("error", id, "data", `${target.file} does not export ${target.name}.`);
    }
    const variants = Array.isArray(route.variants) ? route.variants : [];
    if (!variants.includes("default")) push("error", id, "variants", "variants must include default.");
    if (route.spec !== undefined && route.spec !== null) {
      const number = String(route.spec).padStart(4, "0");
      if (![...specs.keys()].some((key) => key === number || key === String(route.spec))) push("warning", id, "spec", `Spec ${route.spec} not found in specs/.`);
    } else push("warning", id, "spec", "No spec: suggestions of this route go to .specsfy/feedback.json.");
    for (const [index, action] of (Array.isArray(route.actions) ? route.actions : []).entries()) {
      const field = `actions[${index}]`;
      if (!(ACTION_METHODS as readonly string[]).includes(String(action?.method).toLowerCase())) push("error", id, field, `method must be one of ${ACTION_METHODS.join(", ")}; got ${JSON.stringify(action?.method)}.`);
      if (typeof action?.path !== "string" || !action.path.startsWith("/")) push("error", id, field, "path must start with /.");
      if (typeof action?.redirect !== "string" || !action.redirect.startsWith("/")) push("error", id, field, "redirect must start with /.");
    }
  }
  return { routes: data.routes.length, ok: !issues.some((issue) => issue.level === "error"), issues };
}

/** Result of `mockup gate`. */
export interface MockupGateResult {
  spec: string;
  ok: boolean;
  routes: Array<{ path: string; page: string; variants: string[]; missingVariants: string[] }>;
  problems: string[];
}

/** `gate mockup <spec>`: every screen of the spec has a route, data and the variants default, empty and error. */
export async function mockupGate(root: string, spec: string): Promise<MockupGateResult> {
  const specPath = await resolveSpecPath(root, spec);
  const number = specNumber(specPath);
  if (!existsSync(routesFilePath(root))) return { spec: number, ok: false, routes: [], problems: ["mockup/routes.json not found. Run mockup init."] };
  const file = await readRoutes(root);
  const own = file.routes.filter((route) => route.spec !== undefined && route.spec !== null && String(route.spec).padStart(4, "0") === number.padStart(4, "0"));
  const problems: string[] = [];
  if (!own.length) problems.push(`No route of mockup/routes.json declares spec ${number}.`);
  const { issues } = await checkRoutes(root, { ...file, routes: own });
  for (const issue of issues) if (issue.level === "error") problems.push(`${issue.route ?? "routes.json"} ${issue.field}: ${issue.message}`);
  const routes = own.map((route) => {
    const variants = Array.isArray(route.variants) ? route.variants : [];
    const missingVariants = REQUIRED_VARIANTS.filter((name) => !variants.includes(name));
    if (missingVariants.length) problems.push(`${route.path} variants: missing ${missingVariants.join(", ")}.`);
    return { path: route.path, page: route.page, variants, missingVariants };
  });
  return { spec: number, ok: problems.length === 0, routes, problems: [...new Set(problems)] };
}

/** One file of the init plan. */
export interface InitFile {
  path: string;
  action: "create" | "keep" | "rewrite";
}

/** Plan and result of `mockup init`. */
export interface MockupInitResult {
  dryRun: boolean;
  files: InitFile[];
  dependencies: Array<{ name: string; version: string; dev: boolean }>;
  serverCommand: string[];
  next: string[];
}

/** Command that starts the mockup server, run by the supervisor of `specsfy serve`. */
export function mockupServerCommand(port: number | string = "<port>", host?: string): string[] {
  return ["npx", "vite", "--config", `${MOCKUP_RUNTIME_DIR}/vite.config.ts`, ...(host ? ["--host", host] : []), "--port", String(port), "--strictPort"];
}

/** Command that starts Storybook, run by the supervisor of `specsfy serve` (spec 0034). */
export function storybookServerCommand(port: number | string = "<port>", host?: string): string[] {
  return ["npx", "storybook", "dev", "-p", String(port), ...(host ? ["--host", host] : []), "--no-open", "--ci"];
}

/** Writes (or rewrites) the server kit in `.specsfy/run/mockup/`. Returns the written paths. */
export async function writeMockupKit(root: string): Promise<string[]> {
  const written: string[] = [];
  for (const [name, content] of Object.entries(RUNTIME_FILES)) {
    await writeTextAtomic(join(root, MOCKUP_RUNTIME_DIR, name), content);
    written.push(`${MOCKUP_RUNTIME_DIR}/${name}`);
  }
  return written;
}

/**
 * `mockup init`: the kit in `.specsfy/run/mockup/` (rewritten), the
 * `mockup/` folder and the missing Inertia files of `resources/js/`
 * (created only when absent), and the missing dependencies in
 * package.json. `dryRun` returns the plan without writing.
 */
export async function initMockup(root: string, input: { dryRun?: boolean } = {}): Promise<MockupInitResult> {
  const files: InitFile[] = Object.keys(RUNTIME_FILES).map((name) => ({ path: `${MOCKUP_RUNTIME_DIR}/${name}`, action: existsSync(join(root, MOCKUP_RUNTIME_DIR, name)) ? "rewrite" : "create" }));
  const hasRoutes = existsSync(routesFilePath(root));
  const project: Record<string, string> = {};
  for (const [path, content] of Object.entries(PROJECT_FILES)) {
    const starter = path === "mockup/data/welcome.ts" || path === "resources/js/pages/welcome.tsx";
    if (starter && hasRoutes) continue;
    project[path] = content;
  }
  const hasEntry = existsSync(join(root, "resources/js/app.tsx")) || existsSync(join(root, "resources/js/app.jsx"));
  if (!hasEntry) project[APP_ENTRY.path] = APP_ENTRY.content;
  for (const path of Object.keys(project)) files.push({ path, action: existsSync(join(root, path)) ? "keep" : "create" });

  const pkgPath = join(root, "package.json");
  const pkg = existsSync(pkgPath) ? JSON.parse(await readFile(pkgPath, "utf8")) as Record<string, unknown> : { private: true, type: "module" };
  const deps = (pkg.dependencies ?? {}) as Record<string, string>;
  const devDeps = (pkg.devDependencies ?? {}) as Record<string, string>;
  const present = { ...deps, ...devDeps };
  const dependencies = [
    ...Object.entries(MOCKUP_DEPENDENCIES).filter(([name]) => !present[name]).map(([name, version]) => ({ name, version, dev: false })),
    ...Object.entries(MOCKUP_DEV_DEPENDENCIES).filter(([name]) => !present[name]).map(([name, version]) => ({ name, version, dev: true })),
  ];

  if (!input.dryRun) {
    await writeMockupKit(root);
    for (const file of files) if (file.action === "create" && project[file.path] !== undefined) await writeTextAtomic(join(root, file.path), project[file.path]!);
    if (dependencies.length) {
      pkg.dependencies = { ...deps, ...Object.fromEntries(dependencies.filter((item) => !item.dev).map((item) => [item.name, item.version])) };
      pkg.devDependencies = { ...devDeps, ...Object.fromEntries(dependencies.filter((item) => item.dev).map((item) => [item.name, item.version])) };
      await writeTextAtomic(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
    }
  }
  return {
    dryRun: Boolean(input.dryRun),
    files,
    dependencies,
    serverCommand: mockupServerCommand(),
    next: [...(dependencies.length ? ["npm install"] : []), "specsfy mockup check", "specsfy serve"],
  };
}

/** Open interface tasks of a spec: `[UI]`, `[INTERFACE]`, `[MOCKUP]`, `[STORY]` or a path in `resources/js/`. */
export function openInterfaceTasks(content: string): Array<{ task: string; text: string }> {
  return parseTasks(content)
    .filter((task) => task.status !== "done" && /\[(?:UI|INTERFACE|FRONTEND|MOCKUP|STORY|STORYBOOK)\]|resources\/js\//iu.test(task.text))
    .map((task) => ({ task: task.id, text: task.text }));
}

/** First five entries and how many more, for one-line messages. */
function brief(items: string[]): string {
  const unique = [...new Set(items)];
  return unique.length > 5 ? `${unique.slice(0, 5).join(", ")} and ${unique.length - 5} more` : unique.join(", ");
}

/** One condition of the mockup approval. */
export interface ApprovalCondition {
  id: string;
  ok: boolean;
  message: string;
  details?: unknown;
}

/**
 * Conditions of `mockup approve`: suggestions, interface tasks and Storybook
 * approvals. With `specs` (one round of the mockup) only the suggestions,
 * interface tasks and components of those specs count, so a later round
 * already planned in other specs does not block this one.
 */
export async function approvalConditions(root: string, specs: readonly string[] = []): Promise<ApprovalCondition[]> {
  const round = new Set(specs);
  const feedback = (await openFeedback(root)).filter((item) => !round.size || (item.spec !== null && round.has(item.spec)));
  const tasks: Array<{ spec: string; task: string; text: string }> = [];
  for (const specPath of await scanSpecPaths(root)) {
    if (round.size && !round.has(specNumber(specPath))) continue;
    for (const task of openInterfaceTasks(await readFile(specPath, "utf8"))) tasks.push({ spec: specNumber(specPath), ...task });
  }
  let problems: StorybookProblem[];
  if (round.size) {
    problems = [];
    for (const spec of round) problems.push(...(await storybookGate(root, spec)).problems);
  } else {
    problems = storybookProblems(await scanStorybook(root));
  }
  return [
    { id: "no-open-suggestions", ok: !feedback.length, message: feedback.length ? `${feedback.length} suggestion(s) open or planned: ${feedback.map((item) => `${item.id} (${item.status})`).join(", ")}.` : "No suggestion open or planned.", details: feedback.map((item) => ({ id: item.id, status: item.status, spec: item.spec, task: item.reviewTask ?? null })) },
    { id: "interface-tasks-done", ok: !tasks.length, message: tasks.length ? `${tasks.length} interface task(s) open: ${tasks.map((item) => `${item.spec} ${item.task}`).join(", ")}.` : "No interface task open.", details: tasks },
    { id: "stories-approved", ok: !problems.length, message: problems.length ? `${problems.length} Storybook problem(s): ${brief(problems.map((item) => item.component))}. Run storybook scan for the list.` : "Every component has an approved story.", details: problems },
  ];
}

/** One approved round of the mockup, in `mockup.rounds` of `project.json`. */
export interface MockupRound {
  at: string;
  by: string;
  note: string | null;
  /** Specs of the round; empty for an approval of the whole mockup. */
  specs: string[];
}

/**
 * `mockup approve`: records `mockup.approvedAt`, `approvedBy` and `note` in
 * `.specsfy/project.json`, plus the round in `mockup.rounds` and its specs
 * in `mockup.specs`. With `specs`, only those specs are checked. In the
 * `mockup` phase of the `mockup-first` flow the project moves to `backend`
 * with the approval (history reason `mockup approve`). GATE_FAILED with the
 * conditions when any fails; USAGE without `project.json`.
 */
export async function approveMockup(root: string, input: { by?: string; note?: string; specs?: readonly string[] } = {}): Promise<{ approvedAt: string; approvedBy: string; note: string | null; specs: string[]; phase: string | null; conditions: ApprovalCondition[] }> {
  const loaded = await readProjectFile(root);
  if (!loaded.exists) throw error.usage("The mockup approval lives in .specsfy/project.json. Run project init --flow mockup-first first.");
  const specs: string[] = [];
  for (const value of input.specs ?? []) {
    for (const part of String(value).split(",").map((item) => item.trim()).filter(Boolean)) specs.push(specNumber(await resolveSpecPath(root, part)));
  }
  const round = [...new Set(specs)].sort();
  const conditions = await approvalConditions(root, round);
  const failing = conditions.filter((item) => !item.ok);
  if (failing.length) throw new AppError(ExitCode.GATE_FAILED, `The mockup cannot be approved: ${failing.map((item) => item.message).join(" ")}`, { conditions });
  const approvedAt = nowIso();
  const approvedBy = input.by?.trim() || currentAgent();
  const note = input.note?.trim() || null;
  const rounds = (Array.isArray(loaded.data.mockup.rounds) ? loaded.data.mockup.rounds : []) as MockupRound[];
  const approvedSpecs = Array.isArray(loaded.data.mockup.specs) ? (loaded.data.mockup.specs as unknown[]).map(String) : [];
  loaded.data.mockup = {
    ...loaded.data.mockup,
    approvedAt,
    approvedBy,
    note,
    rounds: [...rounds, { at: approvedAt, by: approvedBy, note, specs: round }],
    specs: [...new Set([...approvedSpecs, ...round])].sort(),
  };
  if (loaded.data.flow === "mockup-first" && loaded.data.phase === "mockup") {
    loaded.data.history.push({ at: approvedAt, from: "mockup", to: "backend", by: approvedBy, forced: false, reason: "mockup approve" });
    loaded.data.phase = "backend";
  }
  await writeJsonFile(loaded);
  return { approvedAt, approvedBy, note, specs: round, phase: loaded.data.phase, conditions };
}
