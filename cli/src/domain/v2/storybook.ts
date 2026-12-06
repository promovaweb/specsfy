/**
 * Storybook of the project: discovery, approval and gate (spec 0034).
 *
 * `scanStorybook` walks `resources/js/components/` and reads, by text
 * analysis, the stories exported by `<name>.stories.tsx`
 * (`export const X: Story`), without running Storybook. The approval of a
 * component lives in `.specsfy/storybook.json` with the SHA-256 of the
 * component and of the story: any change in either reopens it (`stale`).
 *
 * Minimum stories: a domain component needs `Default` plus `Empty`,
 * `Loading` and `Error` when its source shows those states; a component
 * copied into `components/ui/` (shadcn, ReUI, Kokonut UI) needs one story.
 *
 * `storybookGate` checks the components of a spec: the paths and component
 * names quoted in `spec.md` (`specComponents`) plus the approvals recorded
 * for the spec. It
 * always runs in the `mockup-first` flow; in `classic` it runs only when
 * the project has Storybook (`.storybook/` or `.specsfy/storybook.json`).
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { basename, dirname, join, relative } from "node:path";
import { error } from "../../app/errors.ts";
import { resolveSpecPath } from "../spec-paths.ts";
import { writeTextAtomic } from "../filesystem.ts";
import { nowIso, readJsonFile, writeJsonFile, type LoadedJson } from "./json-file.ts";
import { currentAgent } from "./agents-file.ts";
import { readProjectFile } from "./project-file.ts";
import { specNumber } from "./spec-file.ts";
import { STORYBOOK_FILES } from "./mockup-kit/index.ts";

/** Schema of `.specsfy/storybook.json`. */
export const STORYBOOK_SCHEMA = "specsfy.storybook/1";
/** Folder scanned for components. */
export const COMPONENTS_DIR = "resources/js/components";
/** Development dependencies added by `storybook init`. */
export const STORYBOOK_DEPENDENCIES: Readonly<Record<string, string>> = {
  storybook: "^9.1.0",
  "@storybook/react-vite": "^9.1.0",
  "@storybook/addon-a11y": "^9.1.0",
  "@storybook/addon-docs": "^9.1.0",
};

/** One approval of `.specsfy/storybook.json`. */
export interface StorybookRecord {
  story: string;
  stories: string[];
  hash: string;
  approvedAt: string | null;
  approvedBy: string | null;
  spec: string | null;
  /** When and by whom the last approval was revoked; cleared by a new approval. */
  revokedAt?: string | null;
  revokedBy?: string | null;
  [key: string]: unknown;
}

interface StorybookFile {
  schema: string;
  components: Record<string, StorybookRecord>;
  [key: string]: unknown;
}

/** Approval state of a component. */
export type ApprovalState = "approved" | "stale" | "pending" | "revoked" | "no-story";

/** One component as `scan` sees it. */
export interface ComponentView {
  component: string;
  name: string;
  ui: boolean;
  story: string;
  hasStory: boolean;
  stories: string[];
  required: string[];
  missing: string[];
  hash: string | null;
  approval: ApprovalState;
  approvedAt: string | null;
  approvedBy: string | null;
  /** Set when the approval was revoked (`storybook revoke`) and not given again. */
  revokedAt: string | null;
  revokedBy: string | null;
  spec: string | null;
}

/** Path of `.specsfy/storybook.json`. */
export function storybookFilePath(root: string): string {
  return join(root, ".specsfy", "storybook.json");
}

async function readStorybookFile(root: string): Promise<LoadedJson<StorybookFile>> {
  const loaded = await readJsonFile<StorybookFile>(storybookFilePath(root), STORYBOOK_SCHEMA, () => ({ schema: STORYBOOK_SCHEMA, components: {} }));
  if (!loaded.data.components || typeof loaded.data.components !== "object" || Array.isArray(loaded.data.components)) loaded.data.components = {};
  return loaded;
}

/** Whether the project has Storybook configured or approvals recorded. */
export function hasStorybook(root: string): boolean {
  return existsSync(join(root, ".storybook")) || existsSync(storybookFilePath(root));
}

async function walk(directory: string): Promise<string[]> {
  let entries: Array<{ name: string; isDirectory(): boolean }>;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    return [];
  }
  const out: string[] = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else out.push(path);
  }
  return out;
}

/** Whether a path is a component source (not a story, test or type file). */
export function isComponentFile(path: string): boolean {
  return /\.(t|j)sx$/u.test(path) && !/\.(stories|test|spec)\.(t|j)sx$/u.test(path);
}

/** Story file of a component: `<name>.stories.tsx` next to it. */
export function storyPathOf(component: string): string {
  return component.replace(/\.(t|j)sx$/u, ".stories.$1sx");
}

/** PascalCase name of a component file (`customer-card.tsx` → `CustomerCard`). */
export function componentName(path: string): string {
  return basename(path).replace(/\.(t|j)sx$/u, "").split(/[-_.\s]+/u).filter(Boolean).map((part) => part[0]!.toUpperCase() + part.slice(1)).join("");
}

/** Names of the stories exported by a story file (`export const X: Story` or `StoryObj`). */
export function storyNames(content: string): string[] {
  const names = new Set<string>();
  for (const match of content.matchAll(/export\s+const\s+([A-Z]\w*)\s*:\s*(?:Story|StoryObj)\b/gu)) names.add(match[1]!);
  for (const match of content.matchAll(/export\s+const\s+([A-Z]\w*)\s*=\s*\{[^]*?\}\s*satisfies\s+(?:Story|StoryObj)\b/gu)) names.add(match[1]!);
  return [...names];
}

/** States a component source shows: `Empty`, `Loading` and `Error`. */
export function componentStates(content: string): string[] {
  const code = content.replace(/\/\*[^]*?\*\/|\/\/[^\n]*/gu, "");
  const states: string[] = [];
  if (/\b(?:is)?empty\b|\bemptyState\b|\.length\s*===\s*0|\bno\s+\w+\s+yet\b/iu.test(code)) states.push("Empty");
  if (/\b(?:is)?loading\b|\bskeleton\b/iu.test(code)) states.push("Loading");
  if (/\berror\b/iu.test(code)) states.push("Error");
  return states;
}

/** Variants declared in the props as a string union (`variant?: 'a' | 'b'`). */
export function propVariants(content: string): string[] {
  const out = new Set<string>();
  for (const match of content.matchAll(/\b(?:variant|size|tone|density|layout)\??\s*:\s*((?:'[\w-]+'\s*\|?\s*)+)/gu)) {
    for (const value of match[1]!.matchAll(/'([\w-]+)'/gu)) out.add(value[1]!.split("-").map((part) => part[0]!.toUpperCase() + part.slice(1)).join(""));
  }
  return [...out];
}

/** Minimum stories of a component. */
export function requiredStories(component: string, content: string): string[] {
  if (/(^|\/)components\/ui\//u.test(component)) return [];
  return ["Default", ...componentStates(content)];
}

/** `sha256:` of the component plus its story. */
export function componentHash(component: string, story: string | null): string {
  return `sha256:${createHash("sha256").update(component).update("\0").update(story ?? "").digest("hex")}`;
}

async function viewOf(root: string, component: string, records: Record<string, StorybookRecord>): Promise<ComponentView> {
  const source = await readFile(join(root, component), "utf8");
  const story = storyPathOf(component);
  const storyContent = await readFile(join(root, story), "utf8").catch(() => null);
  const stories = storyContent ? storyNames(storyContent) : [];
  const ui = /(^|\/)components\/ui\//u.test(component);
  const required = requiredStories(component, source);
  const missing = storyContent ? (ui ? (stories.length ? [] : ["one story"]) : required.filter((name) => !stories.includes(name))) : [];
  const hash = storyContent ? componentHash(source, storyContent) : null;
  const record = records[component];
  const approval: ApprovalState = !storyContent ? "no-story" : !record?.approvedAt ? (record?.revokedAt ? "revoked" : "pending") : record.hash === hash ? "approved" : "stale";
  return {
    component,
    name: componentName(component),
    ui,
    story,
    hasStory: Boolean(storyContent),
    stories,
    required: ui ? [] : required,
    missing,
    hash,
    approval,
    approvedAt: record?.approvedAt ?? null,
    approvedBy: record?.approvedBy ?? null,
    revokedAt: record?.approvedAt ? null : record?.revokedAt ?? null,
    revokedBy: record?.approvedAt ? null : record?.revokedBy ?? null,
    spec: record?.spec ?? null,
  };
}

/** Components of `resources/js/components/` with their stories and approval state, sorted by path. */
export async function scanStorybook(root: string): Promise<ComponentView[]> {
  const records = (await readStorybookFile(root)).data.components;
  const files = (await walk(join(root, COMPONENTS_DIR))).filter(isComponentFile).map((path) => relative(root, path).split("\\").join("/")).sort();
  return Promise.all(files.map((file) => viewOf(root, file, records)));
}

/** Resolves a component argument: a path, a file name or a PascalCase name. */
export async function resolveComponent(root: string, value: string): Promise<string> {
  const direct = value.replace(/\\/gu, "/").replace(/^\.\//u, "");
  if (isComponentFile(direct) && existsSync(join(root, direct))) return direct;
  const inside = `${COMPONENTS_DIR}/${direct}`;
  for (const candidate of [inside, `${inside}.tsx`]) if (isComponentFile(candidate) && existsSync(join(root, candidate))) return candidate;
  const files = (await walk(join(root, COMPONENTS_DIR))).filter(isComponentFile).map((path) => relative(root, path).split("\\").join("/"));
  const matches = files.filter((file) => componentName(file) === value || basename(file).replace(/\.(t|j)sx$/u, "") === value);
  if (matches.length === 1) return matches[0]!;
  if (matches.length > 1) throw error.usage(`Component "${value}" is ambiguous: ${matches.join(", ")}. Give the path.`, { matches });
  throw error.notFound(`Component not found: ${value}`);
}

/** Records the approval of a component with the current hash. Refused without story or with missing stories. */
export async function approveComponent(root: string, value: string, input: { by?: string; spec?: string } = {}): Promise<ComponentView> {
  const component = await resolveComponent(root, value);
  const loaded = await readStorybookFile(root);
  const view = await viewOf(root, component, loaded.data.components);
  if (!view.hasStory) throw error.usage(`${component} has no story (${view.story}). Run storybook scaffold first.`);
  if (view.missing.length) throw error.usage(`${view.story} lacks the minimum stories: ${view.missing.join(", ")}.`, { missing: view.missing });
  const spec = input.spec ? specNumber(await resolveSpecPath(root, input.spec)) : loaded.data.components[component]?.spec ?? null;
  loaded.data.components[component] = {
    ...(loaded.data.components[component] ?? {}),
    story: view.story,
    stories: view.stories,
    hash: view.hash!,
    approvedAt: nowIso(),
    approvedBy: input.by?.trim() || currentAgent(),
    revokedAt: null,
    revokedBy: null,
    spec,
  };
  await writeJsonFile(loaded);
  return viewOf(root, component, loaded.data.components);
}

/**
 * Revokes the approval of a component: the state becomes `revoked`, with
 * who revoked and when, until a new approval (keeps the spec link).
 */
export async function revokeComponent(root: string, value: string, input: { by?: string } = {}): Promise<ComponentView> {
  const component = await resolveComponent(root, value);
  const loaded = await readStorybookFile(root);
  const record = loaded.data.components[component];
  if (!record?.approvedAt) throw error.usage(`${component} has no approval to revoke.`);
  record.approvedAt = null;
  record.approvedBy = null;
  record.revokedAt = nowIso();
  record.revokedBy = input.by?.trim() || currentAgent();
  await writeJsonFile(loaded);
  return viewOf(root, component, loaded.data.components);
}

/** Source of the initial story of a component. */
export function scaffoldStory(component: string, source: string): { exportName: string; stories: string[]; content: string } {
  const name = componentName(component);
  const exported = [...source.matchAll(/export\s+(default\s+)?(?:function|const)\s+([A-Z]\w*)/gu)].map((match) => ({ isDefault: Boolean(match[1]), name: match[2]! }));
  const chosen = exported.find((item) => item.name === name) ?? exported.find((item) => !item.isDefault) ?? exported[0];
  const exportName = chosen?.name ?? name;
  const importLine = chosen?.isDefault ? `import ${exportName} from './${basename(component).replace(/\.(t|j)sx$/u, "")}';` : `import { ${exportName} } from './${basename(component).replace(/\.(t|j)sx$/u, "")}';`;
  const stories = [...new Set(["Default", ...propVariants(source), ...(component.includes("/ui/") ? [] : componentStates(source))])];
  const folder = dirname(component).replace(/^resources\/js\/components\/?/u, "").split("/").filter(Boolean).map((part) => componentName(`${part}.tsx`));
  const body = stories.map((story) => `export const ${story}: Story = {\n  // TODO(specsfy): fill the props of the ${story} story.\n  args: {} as Story['args'],\n};`).join("\n\n");
  const content = [
    `/** Stories of ${exportName}, created by specsfy storybook scaffold. Complete the args of each story. */`,
    "import type { Meta, StoryObj } from '@storybook/react-vite';",
    importLine,
    "",
    "const meta = {",
    `  title: '${["Components", ...folder, exportName].join("/")}',`,
    `  component: ${exportName},`,
    "  tags: ['autodocs'],",
    `} satisfies Meta<typeof ${exportName}>;`,
    "",
    "export default meta;",
    "type Story = StoryObj<typeof meta>;",
    "",
    body,
    "",
  ].join("\n");
  return { exportName, stories, content };
}

/** Creates `<name>.stories.tsx` next to the component; refuses when it exists. */
export async function scaffoldComponent(root: string, value: string): Promise<{ component: string; story: string; stories: string[]; created: boolean }> {
  const component = await resolveComponent(root, value);
  const story = storyPathOf(component);
  if (existsSync(join(root, story))) throw error.usage(`${story} already exists.`, { story });
  const scaffold = scaffoldStory(component, await readFile(join(root, component), "utf8"));
  await writeTextAtomic(join(root, story), scaffold.content);
  return { component, story, stories: scaffold.stories, created: true };
}

/** Plan and result of `storybook init`. */
export interface StorybookInitResult {
  dryRun: boolean;
  files: Array<{ path: string; action: "create" | "keep" }>;
  dependencies: Array<{ name: string; version: string }>;
  scripts: Array<{ name: string; command: string }>;
  next: string[];
}

/** Writes `.storybook/main.ts`, `preview.tsx` and the package.json entries that are missing. */
export async function initStorybook(root: string, input: { dryRun?: boolean } = {}): Promise<StorybookInitResult> {
  const files: StorybookInitResult["files"] = Object.keys(STORYBOOK_FILES).map((path) => ({ path, action: existsSync(join(root, path)) ? "keep" : "create" }));
  const pkgPath = join(root, "package.json");
  const pkg = existsSync(pkgPath) ? JSON.parse(await readFile(pkgPath, "utf8")) as Record<string, Record<string, string> | undefined> : { private: true as never, type: "module" as never };
  const present = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  const dependencies = Object.entries(STORYBOOK_DEPENDENCIES).filter(([name]) => !present[name]).map(([name, version]) => ({ name, version }));
  const scripts = [{ name: "storybook", command: "storybook dev -p 4312 --no-open" }].filter((item) => !pkg.scripts?.[item.name]);
  if (!input.dryRun) {
    for (const file of files) if (file.action === "create") await writeTextAtomic(join(root, file.path), STORYBOOK_FILES[file.path]!);
    if (dependencies.length || scripts.length) {
      pkg.devDependencies = { ...(pkg.devDependencies ?? {}), ...Object.fromEntries(dependencies.map((item) => [item.name, item.version])) };
      pkg.scripts = { ...(pkg.scripts ?? {}), ...Object.fromEntries(scripts.map((item) => [item.name, item.command])) };
      await writeTextAtomic(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
    }
  }
  return { dryRun: Boolean(input.dryRun), files, dependencies, scripts, next: dependencies.length ? ["npm install"] : [] };
}

/**
 * Components a spec creates or changes: paths or file names quoted in
 * spec.md, component names in backticks (`CustomerCard`) or as JSX
 * (`<CustomerCard`), plus approvals linked to the spec. Names in plain prose
 * are ignored, so words such as Button or Label do not link a component.
 */
export async function specComponents(root: string, specPath: string, views?: ComponentView[]): Promise<ComponentView[]> {
  const all = views ?? (await scanStorybook(root));
  const content = await readFile(specPath, "utf8");
  const number = specNumber(specPath);
  return all.filter((view) => {
    if (view.spec === number) return true;
    if (content.includes(view.component) || content.includes(basename(view.component))) return true;
    return content.includes(`\`${view.name}\``) || new RegExp(`<${view.name}\\b`, "u").test(content);
  });
}

/** One failing reason of the Storybook gate. */
export interface StorybookProblem {
  component: string;
  reason: "no-story" | "missing-stories" | "not-approved" | "stale-approval" | "revoked";
  message: string;
}

/** Result of `gate storybook`. */
export interface StorybookGateResult {
  spec: string;
  flow: string;
  skipped: boolean;
  ok: boolean;
  components: ComponentView[];
  problems: StorybookProblem[];
  message: string;
}

/** Problems of a set of components (no story, missing stories, no or stale approval). */
export function storybookProblems(components: readonly ComponentView[]): StorybookProblem[] {
  const out: StorybookProblem[] = [];
  for (const view of components) {
    if (!view.hasStory) out.push({ component: view.component, reason: "no-story", message: `${view.component} has no story (${view.story}).` });
    else if (view.missing.length) out.push({ component: view.component, reason: "missing-stories", message: `${view.story} lacks ${view.missing.join(", ")}.` });
    if (view.hasStory && view.approval === "pending") out.push({ component: view.component, reason: "not-approved", message: `${view.component} has no approval.` });
    if (view.hasStory && view.approval === "revoked") out.push({ component: view.component, reason: "revoked", message: `${view.component}: approval revoked by ${view.revokedBy} at ${view.revokedAt}; approve it again.` });
    if (view.approval === "stale") out.push({ component: view.component, reason: "stale-approval", message: `${view.component} changed after the approval of ${view.approvedAt}; approve it again.` });
  }
  return out;
}

/** `gate storybook <spec>`: the components of the spec have stories, the minimum stories and a valid approval. */
export async function storybookGate(root: string, spec: string): Promise<StorybookGateResult> {
  const specPath = await resolveSpecPath(root, spec);
  const flow = (await readProjectFile(root)).data.flow;
  const number = specNumber(specPath);
  if (flow !== "mockup-first" && !hasStorybook(root)) {
    return { spec: number, flow, skipped: true, ok: true, components: [], problems: [], message: "Skipped: classic flow without Storybook (.storybook/ or .specsfy/storybook.json)." };
  }
  const components = await specComponents(root, specPath);
  const problems = storybookProblems(components);
  return {
    spec: number,
    flow,
    skipped: false,
    ok: problems.length === 0,
    components,
    problems,
    message: problems.length ? `${problems.length} problem(s) in ${components.length} component(s).` : components.length ? `${components.length} component(s) with approved stories.` : "The spec quotes no component of resources/js/components/.",
  };
}

