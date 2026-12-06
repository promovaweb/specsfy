/**
 * Hermes agents of the project (spec 0042).
 *
 * The templates of `../hermes/` reach the binary through
 * `src/engine/hermes.gen.ts`. `renderDistribution` swaps the markers
 * `{{PROJECT_NAME}}`, `{{PROJECT_DIR}}`, `{{SPECSFY_BIN}}` and
 * `{{SPECSFY_VERSION}}`, merges the shared skills of `_shared/skills/` and
 * returns the files of one profile distribution. `writeDistribution`
 * materializes it in a temporary folder that `hermes profile install`
 * reads. Profiles are named `<project>-<agent>`.
 *
 * The Hermes executable is `SPECSFY_HERMES_BIN` or `hermes` on the PATH.
 * Nothing here installs Hermes; without it, the install plan reports the
 * official command and the caller changes nothing.
 *
 * `.specsfy/hermes.json` (versioned) records the agents chosen, the version
 * installed of each and the checklists linked.
 */
import { basename, dirname, join } from "node:path";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { error } from "../../app/errors.ts";
import { manifest } from "../../app/manifest.ts";
import { HERMES_FILES } from "../../engine/hermes.gen.ts";
import { nowIso, readJsonFile, writeJsonFile, type LoadedJson } from "./json-file.ts";
import { latestRuns, listFindings, type FindingRun } from "./findings.ts";

/** Schema of `.specsfy/hermes.json`. */
export const HERMES_SCHEMA = "specsfy.hermes/1";
/** The seven agents, in display order. */
export const HERMES_AGENTS = ["coder", "specs", "produto", "dados", "interface", "arquitetura", "seguranca"] as const;
export type HermesAgentName = (typeof HERMES_AGENTS)[number];
/** Official install command shown when Hermes is missing. */
export const HERMES_INSTALL_COMMAND = "curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash";
/** Markers every template may carry. */
export const HERMES_MARKERS = ["PROJECT_NAME", "PROJECT_DIR", "SPECSFY_BIN", "SPECSFY_VERSION"] as const;

/** One checklist of the catalog. */
export interface CatalogChecklist {
  id: string;
  job: string;
  name: string;
  schedule: string;
  skill: string;
  items: string[];
}

/** One agent of `hermes/agents.json`. */
export interface CatalogAgent {
  name: HermesAgentName;
  title: string;
  description: string;
  writes: boolean;
  checklists: CatalogChecklist[];
  skills: string[];
}

/** `hermes/agents.json`. */
export interface HermesCatalog {
  schema: string;
  hermes_requires: string;
  shared_skills: string[];
  agents: CatalogAgent[];
}

/** One installed agent in `.specsfy/hermes.json`. */
export interface InstalledAgent {
  profile: string;
  version: string;
  installedAt: string;
  updatedAt?: string;
  checklists: string[];
  [key: string]: unknown;
}

/** `.specsfy/hermes.json`. */
export interface HermesFile {
  schema: string;
  project: string | null;
  agents: Record<string, InstalledAgent>;
  [key: string]: unknown;
}

/** The embedded catalog. */
export function hermesCatalog(): HermesCatalog {
  const raw = HERMES_FILES["agents.json"];
  if (!raw) throw error.notFound("The embedded Hermes catalog (hermes/agents.json) is missing. Run: bun run embed:hermes");
  return JSON.parse(raw) as HermesCatalog;
}

/** Parses `--agents`; empty means all seven. USAGE on an unknown name. */
export function parseAgents(value: unknown): HermesAgentName[] {
  const list = Array.isArray(value) ? value.map(String) : typeof value === "string" ? value.split(",") : [];
  const names = list.map((item) => item.trim().toLowerCase()).filter(Boolean);
  if (!names.length) return [...HERMES_AGENTS];
  const unknown = names.filter((name) => !(HERMES_AGENTS as readonly string[]).includes(name));
  if (unknown.length) throw error.usage(`Unknown Hermes agent: ${unknown.join(", ")}. Known: ${HERMES_AGENTS.join(", ")}.`);
  return HERMES_AGENTS.filter((name) => names.includes(name));
}

/** Lowercase name with letters, digits and hyphens only. */
export function slugName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, 40)
    .replace(/-+$/u, "");
}

/**
 * Project name for the profiles: the `Nome`/`Name` row or the first heading
 * of `PROJECT.md`, else the folder name; always slugged.
 */
export async function projectName(root: string): Promise<string> {
  let content = "";
  try {
    content = await readFile(join(root, "PROJECT.md"), "utf8");
  } catch {
    // No PROJECT.md: the folder name decides.
  }
  const row = /^\|\s*(?:nome|name|projeto|project)\s*\|\s*([^|]+?)\s*\|/imu.exec(content)?.[1];
  const heading = /^#\s+(.+)$/mu.exec(content)?.[1]?.replace(/^(projeto|project)\s*[:\-]?\s*/iu, "");
  for (const candidate of [row, heading, basename(root)]) {
    const slug = candidate ? slugName(candidate) : "";
    if (slug) return slug;
  }
  return "projeto";
}

/** Profile name of an agent. */
export function profileName(project: string, agent: string): string {
  return `${project}-${agent}`;
}

/** Version of the framework the templates belong to. */
export function frameworkVersion(): string {
  return manifest.version;
}

/** Command the profiles use to reach the Specsfy binary. */
export function specsfyBinary(): string {
  if (process.env.SPECSFY_BIN?.trim()) return process.env.SPECSFY_BIN.trim();
  const exec = process.execPath;
  return /(^|[\\/])bun(\.exe)?$/u.test(exec) ? manifest.bin : exec;
}

/** Values of the markers for one project. */
export interface RenderValues {
  PROJECT_NAME: string;
  PROJECT_DIR: string;
  SPECSFY_BIN: string;
  SPECSFY_VERSION: string;
}

/** Marker values for a project root. */
export async function renderValues(root: string): Promise<RenderValues> {
  return { PROJECT_NAME: await projectName(root), PROJECT_DIR: root, SPECSFY_BIN: specsfyBinary(), SPECSFY_VERSION: frameworkVersion() };
}

/** Replaces the markers in one text. */
export function renderText(text: string, values: RenderValues): string {
  return text.replace(/\{\{(PROJECT_NAME|PROJECT_DIR|SPECSFY_BIN|SPECSFY_VERSION)\}\}/gu, (_, key: keyof RenderValues) => values[key]);
}

/**
 * Files of the distribution of one agent: its folder plus the shared skills,
 * markers replaced. A marker left over is an error, so a broken template
 * never reaches Hermes.
 */
export function renderDistribution(agent: HermesAgentName, values: RenderValues): Map<string, string> {
  const out = new Map<string, string>();
  const prefix = `${agent}/`;
  for (const [path, content] of Object.entries(HERMES_FILES)) {
    if (path.startsWith(prefix)) out.set(path.slice(prefix.length), renderText(content, values));
    else if (path.startsWith("_shared/")) out.set(path.slice("_shared/".length), renderText(content, values));
  }
  if (!out.has("distribution.yaml")) throw error.notFound(`No embedded template for the Hermes agent ${agent}.`);
  const left = [...out].filter(([, content]) => /\{\{[A-Z_]+\}\}/u.test(content)).map(([path]) => path);
  if (left.length) throw error.usage(`Unreplaced markers in the ${agent} distribution: ${left.join(", ")}`);
  return out;
}

/** Writes a rendered distribution under `parent/<profile>/` and returns the folder. */
export async function writeDistribution(parent: string, profile: string, files: Map<string, string>): Promise<string> {
  const folder = join(parent, profile);
  for (const [path, content] of files) {
    const target = join(folder, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
  }
  return folder;
}

/** A fresh temporary folder for distributions; `cleanup` removes it. */
export async function stagingFolder(): Promise<{ path: string; cleanup: () => Promise<void> }> {
  const path = await mkdtemp(join(tmpdir(), "specsfy-hermes-"));
  return { path, cleanup: () => rm(path, { recursive: true, force: true }) };
}

// --- Hermes executable -------------------------------------------------------

/** Hermes found on this machine, or not. */
export interface HermesInfo {
  available: boolean;
  bin: string | null;
  version: string | null;
}

/** Locates Hermes and reads `hermes --version`. */
export async function detectHermes(): Promise<HermesInfo> {
  const configured = process.env.SPECSFY_HERMES_BIN?.trim();
  const bin = configured || Bun.which("hermes", { PATH: process.env.PATH ?? "" });
  if (!bin) return { available: false, bin: null, version: null };
  const run = await runHermes(["--version"], bin);
  if (run.code !== 0) return { available: false, bin, version: null };
  return { available: true, bin, version: /v?(\d+\.\d+\.\d+)/u.exec(run.stdout)?.[1] ?? null };
}

/** Result of one Hermes call. */
export interface HermesRun {
  argv: string[];
  code: number;
  stdout: string;
  stderr: string;
}

/** Runs Hermes with arguments; never throws on a non-zero exit. */
export async function runHermes(args: string[], bin?: string | null): Promise<HermesRun> {
  const executable = bin || process.env.SPECSFY_HERMES_BIN?.trim() || Bun.which("hermes", { PATH: process.env.PATH ?? "" }) || "hermes";
  try {
    const child = Bun.spawn([executable, ...args], { stdout: "pipe", stderr: "pipe", stdin: "ignore", env: { ...process.env } });
    const [stdout, stderr, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
    return { argv: [executable, ...args], code, stdout, stderr };
  } catch (e) {
    return { argv: [executable, ...args], code: 127, stdout: "", stderr: (e as Error).message };
  }
}

/** `true` when `a >= b` for SemVer `x.y.z`. */
export function versionAtLeast(a: string, b: string): boolean {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i += 1) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) > (pb[i] ?? 0);
  }
  return true;
}

// --- .specsfy/hermes.json ----------------------------------------------------

/** Path of `.specsfy/hermes.json`. */
export function hermesFilePath(root: string): string {
  return join(root, ".specsfy", "hermes.json");
}

/** Loads `.specsfy/hermes.json`; a missing file yields no agents. */
export async function readHermesFile(root: string): Promise<LoadedJson<HermesFile>> {
  const loaded = await readJsonFile<HermesFile>(hermesFilePath(root), HERMES_SCHEMA, () => ({ schema: HERMES_SCHEMA, project: null, agents: {} }));
  if (!loaded.data.agents || typeof loaded.data.agents !== "object") loaded.data.agents = {};
  return loaded;
}

// --- Plan, install, update, remove ------------------------------------------

/** One profile of a plan. */
export interface PlanProfile {
  agent: HermesAgentName;
  profile: string;
  workdir: string;
  installed: boolean;
  installedVersion: string | null;
  checklists: Array<{ id: string; job: string; schedule: string; skill: string }>;
}

/** What `hermes install|update|remove` will do. */
export interface HermesPlan {
  action: "install" | "update" | "remove";
  project: string;
  root: string;
  version: string;
  hermes: HermesInfo;
  installCommand: string | null;
  profiles: PlanProfile[];
}

/** Builds the plan of an action for the chosen agents. */
export async function hermesPlan(root: string, action: HermesPlan["action"], agentsOption?: unknown): Promise<HermesPlan> {
  const catalog = hermesCatalog();
  const file = (await readHermesFile(root)).data;
  const project = await projectName(root);
  const chosen = action === "install" ? parseAgents(agentsOption) : parseAgents(agentsOption).filter((name) => agentsOption || file.agents[name]);
  const hermes = await detectHermes();
  return {
    action,
    project,
    root,
    version: frameworkVersion(),
    hermes,
    installCommand: hermes.available ? null : HERMES_INSTALL_COMMAND,
    profiles: chosen.map((agent) => {
      const entry = catalog.agents.find((item) => item.name === agent)!;
      const installed = file.agents[agent];
      return {
        agent,
        profile: installed?.profile ?? profileName(project, agent),
        workdir: root,
        installed: Boolean(installed),
        installedVersion: installed?.version ?? null,
        checklists: entry.checklists.map(({ id, job, schedule, skill }) => ({ id, job, schedule, skill })),
      };
    }),
  };
}

/** Outcome of one profile in an action. */
export interface ProfileOutcome {
  agent: HermesAgentName;
  profile: string;
  ok: boolean;
  argv: string[];
  message: string;
}

/** Result of `hermes install|update|remove`. */
export interface HermesActionResult {
  plan: HermesPlan;
  executed: boolean;
  outcomes: ProfileOutcome[];
  file: string;
}

/**
 * Installs (or, with `force`, refreshes) the profiles of the plan: each
 * distribution is rendered into a temporary folder and handed to
 * `hermes profile install <folder> --name <profile> --yes`. Without Hermes
 * nothing is written and `executed` is false.
 */
export async function installProfiles(root: string, plan: HermesPlan, options: { force?: boolean } = {}): Promise<HermesActionResult> {
  const file = hermesFilePath(root);
  if (!plan.hermes.available) return { plan, executed: false, outcomes: [], file };
  const values = await renderValues(root);
  const staging = await stagingFolder();
  const outcomes: ProfileOutcome[] = [];
  try {
    for (const profile of plan.profiles) {
      const folder = await writeDistribution(staging.path, profile.profile, renderDistribution(profile.agent, values));
      const args = ["profile", "install", folder, "--name", profile.profile, "--yes", ...(options.force || profile.installed ? ["--force"] : [])];
      const run = await runHermes(args, plan.hermes.bin);
      outcomes.push({ agent: profile.agent, profile: profile.profile, ok: run.code === 0, argv: run.argv, message: (run.code === 0 ? run.stdout : run.stderr || run.stdout).trim().split("\n").slice(-3).join("\n") });
    }
  } finally {
    await staging.cleanup();
  }
  const loaded = await readHermesFile(root);
  loaded.data.project = plan.project;
  const at = nowIso();
  for (const outcome of outcomes.filter((item) => item.ok)) {
    const profile = plan.profiles.find((item) => item.agent === outcome.agent)!;
    const previous = loaded.data.agents[outcome.agent];
    loaded.data.agents[outcome.agent] = {
      ...(previous ?? {}),
      profile: outcome.profile,
      version: plan.version,
      installedAt: previous?.installedAt ?? at,
      ...(previous ? { updatedAt: at } : {}),
      checklists: profile.checklists.map((item) => item.id),
    };
  }
  if (outcomes.some((item) => item.ok)) await writeJsonFile(loaded);
  return { plan, executed: true, outcomes, file };
}

/** Removes the profiles of the plan with `hermes profile delete <profile> --yes`. */
export async function removeProfiles(root: string, plan: HermesPlan): Promise<HermesActionResult> {
  const file = hermesFilePath(root);
  if (!plan.hermes.available) return { plan, executed: false, outcomes: [], file };
  const outcomes: ProfileOutcome[] = [];
  for (const profile of plan.profiles) {
    const run = await runHermes(["profile", "delete", profile.profile, "--yes"], plan.hermes.bin);
    outcomes.push({ agent: profile.agent, profile: profile.profile, ok: run.code === 0, argv: run.argv, message: (run.code === 0 ? run.stdout : run.stderr || run.stdout).trim().split("\n").slice(-3).join("\n") });
  }
  const loaded = await readHermesFile(root);
  let changed = false;
  for (const outcome of outcomes.filter((item) => item.ok)) {
    if (loaded.data.agents[outcome.agent]) {
      delete loaded.data.agents[outcome.agent];
      changed = true;
    }
  }
  if (changed) await writeJsonFile(loaded);
  return { plan, executed: true, outcomes, file };
}

// --- Status ------------------------------------------------------------------

/** Status of one checklist. */
export interface ChecklistStatus {
  id: string;
  name: string;
  schedule: string;
  lastRun: FindingRun | null;
}

/** Status of one agent. */
export interface AgentStatus {
  name: HermesAgentName;
  title: string;
  description: string;
  profile: string;
  installed: boolean;
  version: string | null;
  outdated: boolean;
  checklists: ChecklistStatus[];
  openFindings: number;
}

/** `hermes status` and `GET /hermes`. */
export interface HermesStatus {
  project: string;
  frameworkVersion: string;
  hermes: { available: boolean; version: string | null };
  file: string;
  agents: AgentStatus[];
}

/**
 * Every catalog agent with what `.specsfy/hermes.json` records and the
 * latest run of each checklist. `detect: false` skips calling Hermes (the
 * panel route uses it to stay fast).
 */
export async function hermesStatus(root: string, options: { detect?: boolean } = {}): Promise<HermesStatus> {
  const catalog = hermesCatalog();
  const file = (await readHermesFile(root)).data;
  const project = file.project ?? (await projectName(root));
  const runs = await latestRuns(root);
  const { items } = await listFindings(root, { status: "open" });
  const hermes = options.detect === false ? { available: false, version: null } : await detectHermes();
  const version = frameworkVersion();
  return {
    project,
    frameworkVersion: version,
    hermes: { available: hermes.available, version: hermes.version },
    file: hermesFilePath(root),
    agents: catalog.agents.map((agent) => {
      const installed = file.agents[agent.name];
      return {
        name: agent.name,
        title: agent.title,
        description: agent.description,
        profile: installed?.profile ?? profileName(project, agent.name),
        installed: Boolean(installed),
        version: installed?.version ?? null,
        outdated: Boolean(installed && !versionAtLeast(installed.version, version)),
        checklists: agent.checklists.map((checklist) => ({ id: checklist.id, name: checklist.name, schedule: checklist.schedule, lastRun: runs.get(`${agent.name}/${checklist.id}`) ?? null })),
        openFindings: items.filter((item) => item.agent === agent.name).length,
      };
    }),
  };
}

/**
 * Warning for `specsfy update`: installed profiles behind the framework
 * version, or `null`. It never updates by itself.
 */
export async function hermesOutdatedWarning(root: string): Promise<string | null> {
  const file = (await readHermesFile(root)).data;
  const version = frameworkVersion();
  const behind = Object.entries(file.agents).filter(([, entry]) => !versionAtLeast(entry.version, version)).map(([name, entry]) => `${entry.profile} (${entry.version})`);
  return behind.length ? `Hermes profiles behind ${version}: ${behind.join(", ")}. Run: ${manifest.bin} hermes update` : null;
}
