/**
 * Tab layout of the project space in Herdr (spec 0042).
 *
 * `.specsfy/herdr.json` (versioned) holds the suggested tabs: orquestrador,
 * codigo, interface, specs, servidores and hermes. `.specsfy/run/herdr.json`
 * (runtime) holds the state read from Herdr: which terminal is in which tab,
 * with which agent and doing what. The Hermes agents read it before acting.
 *
 * The surface comes from the environment: `HC_TERMINAL_ID` means herdr-core
 * (Desktop, command `hc`), `HERDR_ENV=1` means the Herdr TUI (`herdr`).
 * Outside Herdr every command explains that and changes nothing.
 * `SPECSFY_HC_BIN` and `SPECSFY_HERDR_BIN` point to other executables
 * (tests use fakes).
 * `applyLayout` only opens the tabs that are missing; it never closes,
 * moves or renames what the person opened.
 */
import { randomBytes } from "node:crypto";
import { basename, join } from "node:path";
import { nowIso, readJsonFile, writeJsonFile, type LoadedJson } from "./json-file.ts";
import { projectName } from "./hermes.ts";

/** Schema of `.specsfy/herdr.json`. */
export const HERDR_SCHEMA = "specsfy.herdr/1";
/** Schema of `.specsfy/run/herdr.json`. */
export const HERDR_STATE_SCHEMA = "specsfy.herdr-state/1";

/** One tab of the layout. */
export interface LayoutTab {
  name: string;
  role: string | null;
  purpose: string;
  [key: string]: unknown;
}

/** `.specsfy/herdr.json`. */
export interface HerdrLayout {
  schema: string;
  space: string;
  tabs: LayoutTab[];
  [key: string]: unknown;
}

/** Herdr surface. */
export type HerdrSurface = "desktop" | "tui" | "none";

/** One terminal or pane seen in a tab. */
export interface TabTerminal {
  id: string;
  name: string | null;
  agent: string | null;
  status: string | null;
  cwd: string | null;
}

/** State of one tab. */
export interface TabState {
  name: string;
  role: string | null;
  present: boolean;
  busy: boolean;
  terminals: TabTerminal[];
}

/** `.specsfy/run/herdr.json`. */
export interface HerdrState {
  schema: string;
  surface: HerdrSurface;
  space: string;
  /** Time of the last `herdr sync`; `null` in `herdr show` before the first one. */
  syncedAt: string | null;
  tabs: TabState[];
  /** Tabs of the space that are not in the layout. */
  extra: TabState[];
  message: string | null;
  [key: string]: unknown;
}

/** The default tabs of spec 0042. */
export function defaultTabs(): LayoutTab[] {
  return [
    { name: "orquestrador", role: "orchestrator", purpose: "sessão principal" },
    { name: "codigo", role: "code", purpose: "agentes de código, uma aba por agente em paralelo" },
    { name: "interface", role: "interface", purpose: "agentes de interface e mockup" },
    { name: "specs", role: "specification", purpose: "especificação e revisão" },
    { name: "servidores", role: null, purpose: "specsfy serve, mockup, Storybook e aplicação" },
    { name: "hermes", role: null, purpose: "conversa com os agentes Hermes" },
  ];
}

/** Path of `.specsfy/herdr.json`. */
export function layoutFilePath(root: string): string {
  return join(root, ".specsfy", "herdr.json");
}

/** Path of `.specsfy/run/herdr.json`. */
export function stateFilePath(root: string): string {
  return join(root, ".specsfy", "run", "herdr.json");
}

/** Loads the layout; a missing file yields the default for the project. */
export async function readLayout(root: string): Promise<LoadedJson<HerdrLayout>> {
  const space = await projectName(root).catch(() => basename(root));
  const loaded = await readJsonFile<HerdrLayout>(layoutFilePath(root), HERDR_SCHEMA, () => ({ schema: HERDR_SCHEMA, space, tabs: defaultTabs() }));
  if (!Array.isArray(loaded.data.tabs) || !loaded.data.tabs.length) loaded.data.tabs = defaultTabs();
  if (!loaded.data.space) loaded.data.space = space;
  return loaded;
}

/** Surface from the environment. */
export function detectSurface(env: NodeJS.ProcessEnv = process.env): HerdrSurface {
  if (env.HC_TERMINAL_ID?.trim()) return "desktop";
  if (env.HERDR_ENV === "1") return "tui";
  return "none";
}

/** Text shown outside Herdr. */
export const OUTSIDE_MESSAGE = "Outside Herdr (no HC_TERMINAL_ID nor HERDR_ENV=1): nothing to open or read. Run this command from a Herdr terminal.";

interface Run {
  code: number;
  stdout: string;
  stderr: string;
}

/**
 * Executable of a Herdr command: `SPECSFY_HC_BIN` or `SPECSFY_HERDR_BIN`
 * when set, else the name resolved against the current PATH.
 */
export function herdrExecutable(name: "hc" | "herdr"): string {
  const configured = process.env[name === "hc" ? "SPECSFY_HC_BIN" : "SPECSFY_HERDR_BIN"]?.trim();
  return configured || Bun.which(name, { PATH: process.env.PATH ?? "" }) || name;
}

async function run(argv: string[], cwd?: string): Promise<Run> {
  try {
    const [head, ...rest] = argv;
    const executable = head === "hc" || head === "herdr" ? herdrExecutable(head) : head!;
    const child = Bun.spawn([executable, ...rest], { stdout: "pipe", stderr: "pipe", stdin: "ignore", cwd, env: { ...process.env } });
    const [stdout, stderr, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
    return { code, stdout, stderr };
  } catch (e) {
    return { code: 127, stdout: "", stderr: (e as Error).message };
  }
}

function parseJson(text: string): any {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Raw tabs read from Herdr: tab name mapped to its terminals. */
interface RawTabs {
  space: string | null;
  tabs: Map<string, TabTerminal[]>;
  error: string | null;
  /** TUI: workspace id used to create tabs. */
  workspace?: string | null;
}

/** Desktop: `hc ls --json`, grouped by the `where` label `space / tab`. */
async function readDesktop(space: string): Promise<RawTabs> {
  const own = process.env.HC_TERMINAL_ID?.trim();
  const listed = await run(["hc", "ls", "--json"]);
  if (listed.code !== 0) return { space: null, tabs: new Map(), error: listed.stderr.trim() || "hc ls failed" };
  const terminals: any[] = parseJson(listed.stdout)?.terminals ?? [];
  const mine = terminals.find((item) => item.address === own);
  const currentSpace = typeof mine?.where === "string" ? mine.where.split(" / ")[0] : null;
  const wanted = currentSpace ?? space;
  const tabs = new Map<string, TabTerminal[]>();
  for (const item of terminals) {
    if (typeof item.where !== "string") continue;
    const [itemSpace, tab] = item.where.split(" / ");
    if (itemSpace !== wanted || !tab) continue;
    const list = tabs.get(tab) ?? [];
    list.push({ id: String(item.address), name: item.name ?? null, agent: item.agent ?? null, status: item.status ?? item.state ?? null, cwd: item.cwd ?? null });
    tabs.set(tab, list);
  }
  return { space: wanted, tabs, error: null };
}

/** TUI: `herdr tab list` (JSON over the socket API) of the current workspace. */
async function readTui(): Promise<RawTabs> {
  const workspace = process.env.HERDR_WORKSPACE_ID?.trim() || null;
  const listed = await run(["herdr", "tab", "list", ...(workspace ? ["--workspace", workspace] : [])]);
  if (listed.code !== 0) return { space: null, tabs: new Map(), error: listed.stderr.trim() || "herdr tab list failed", workspace };
  const parsed = parseJson(listed.stdout);
  const list: any[] = Array.isArray(parsed) ? parsed : parsed?.result?.tabs ?? parsed?.tabs ?? [];
  const tabs = new Map<string, TabTerminal[]>();
  for (const tab of list) {
    const name = String(tab.label ?? tab.name ?? tab.title ?? "");
    if (!name) continue;
    const panes: any[] = tab.panes ?? [];
    tabs.set(name, panes.map((pane) => ({ id: String(pane.pane_id ?? pane.id ?? ""), name: pane.label ?? null, agent: pane.agent?.kind ?? pane.agent ?? null, status: pane.agent?.status ?? pane.status ?? null, cwd: pane.cwd ?? null })));
  }
  return { space: workspace, tabs, error: null, workspace };
}

async function readRaw(surface: HerdrSurface, space: string): Promise<RawTabs> {
  if (surface === "desktop") return readDesktop(space);
  if (surface === "tui") return readTui();
  return { space: null, tabs: new Map(), error: null };
}

function busy(terminals: TabTerminal[]): boolean {
  return terminals.some((item) => item.status === "working" || item.status === "blocked");
}

function stateFrom(layout: HerdrLayout, surface: HerdrSurface, raw: RawTabs): HerdrState {
  const names = new Set(layout.tabs.map((tab) => tab.name));
  return {
    schema: HERDR_STATE_SCHEMA,
    surface,
    space: raw.space ?? layout.space,
    syncedAt: nowIso(),
    tabs: layout.tabs.map((tab) => {
      const terminals = raw.tabs.get(tab.name) ?? [];
      return { name: tab.name, role: tab.role, present: raw.tabs.has(tab.name), busy: busy(terminals), terminals };
    }),
    extra: [...raw.tabs].filter(([name]) => !names.has(name)).map(([name, terminals]) => ({ name, role: null, present: true, busy: busy(terminals), terminals })),
    message: surface === "none" ? OUTSIDE_MESSAGE : raw.error,
  };
}

/** Result of `herdr layout`. */
export interface LayoutResult {
  file: string;
  exists: boolean;
  layout: HerdrLayout;
  surface: HerdrSurface;
  applied: boolean;
  opened: Array<{ name: string; ok: boolean; argv: string[]; message: string }>;
  message: string | null;
  /** `--apply` could not reach Herdr (outside it, or `hc`/`herdr` failed): the CLI exits with SERVER_UNAVAILABLE. */
  unavailable: boolean;
}

/**
 * Shows the layout; with `apply`, opens the tabs that are missing in the
 * current space and records `.specsfy/herdr.json` when it did not exist.
 * When `apply` cannot reach Herdr (outside it, or `hc`/`herdr` failed) the
 * layout file is still recorded, so the next run in Herdr uses it, and the
 * result is marked `unavailable` with the reason in `message`.
 */
export async function layoutCommand(root: string, options: { apply?: boolean } = {}): Promise<LayoutResult> {
  const loaded = await readLayout(root);
  const surface = detectSurface();
  const base = { file: loaded.path, exists: loaded.exists, layout: loaded.data, surface, applied: false, opened: [] as LayoutResult["opened"], unavailable: false };
  if (!options.apply) return { ...base, message: surface === "none" ? OUTSIDE_MESSAGE : null };
  const unavailable = async (reason: string): Promise<LayoutResult> => {
    if (!loaded.exists) await writeJsonFile(loaded);
    return { ...base, exists: true, unavailable: true, message: `${reason} The layout was recorded in ${loaded.path}; no tab was opened.` };
  };
  if (surface === "none") return unavailable(OUTSIDE_MESSAGE);
  const raw = await readRaw(surface, loaded.data.space);
  if (raw.error) return unavailable(`Herdr did not answer (${raw.error}).`);
  const opened: LayoutResult["opened"] = [];
  let desktopSpace: string | null = null;
  if (surface === "desktop") {
    const own = await run(["hc", "get", process.env.HC_TERMINAL_ID!.trim(), "--json"]);
    desktopSpace = parseJson(own.stdout)?.labels?.["herdr.space"] ?? null;
  }
  for (const tab of loaded.data.tabs) {
    if (raw.tabs.has(tab.name)) continue;
    const argv = surface === "desktop"
      ? ["hc", "run", "--bg", "--name", `${loaded.data.space}-${tab.name}`, "--cwd", root, ...(desktopSpace ? ["--label", `herdr.space=${desktopSpace}`] : []), "--label", `herdr.tab=tb${randomBytes(16).toString("hex")}`]
      : ["herdr", "tab", "create", ...(raw.workspace ? ["--workspace", raw.workspace] : []), "--cwd", root, "--label", tab.name, "--no-focus"];
    const result = await run(argv, root);
    opened.push({ name: tab.name, ok: result.code === 0, argv, message: (result.code === 0 ? result.stdout : result.stderr).trim().split("\n").slice(-2).join("\n") });
  }
  if (!loaded.exists) await writeJsonFile(loaded);
  return { ...base, exists: true, applied: true, opened, message: null };
}

/** Reads Herdr and writes `.specsfy/run/herdr.json`; outside Herdr writes nothing. */
export async function syncState(root: string): Promise<{ file: string; written: boolean; state: HerdrState }> {
  const layout = (await readLayout(root)).data;
  const surface = detectSurface();
  const raw = await readRaw(surface, layout.space);
  const state = stateFrom(layout, surface, raw);
  if (surface === "none" || raw.error) return { file: stateFilePath(root), written: false, state };
  const loaded = await readJsonFile<HerdrState>(stateFilePath(root), HERDR_STATE_SCHEMA, () => state);
  Object.assign(loaded.data, state);
  await writeJsonFile(loaded);
  return { file: stateFilePath(root), written: true, state };
}

/** Reads `.specsfy/run/herdr.json` without calling Herdr. */
export async function showState(root: string): Promise<{ file: string; exists: boolean; surface: HerdrSurface; state: HerdrState }> {
  const layout = (await readLayout(root)).data;
  const surface = detectSurface();
  const loaded = await readJsonFile<HerdrState>(stateFilePath(root), HERDR_STATE_SCHEMA, () => stateFrom(layout, surface, { space: null, tabs: new Map(), error: null }));
  // Without a recorded state nothing was synced: no sync time is made up.
  const state = loaded.exists ? loaded.data : { ...loaded.data, syncedAt: null };
  return { file: loaded.path, exists: loaded.exists, surface, state };
}
