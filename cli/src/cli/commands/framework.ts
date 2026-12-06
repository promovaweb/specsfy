/**
 * Framework install and update commands (specs 0002 and 0011).
 *
 * Top level: `install`, `update` and `upgrade`. Group `skills`: `list`,
 * `detect`, `install`, `remove` and `update`. They keep parity with the
 * previous Node CLI on top of `src/domain/installer.ts`, `catalog.ts`,
 * `skill-lock.ts`, `prerequisites.ts`, `github.ts` and `updater.ts`.
 *
 * The framework repository comes from the `catalog.repository` setting and
 * the agent targets of `skills add` from `skills.agents`. An explicit
 * `--project` is used as given (an empty folder is a valid install target);
 * without it the nearest project above the current directory is used.
 *
 * The functions exported here are the single implementation: the MCP tools
 * in `src/mcp/tools/framework.ts` call them with the same arguments.
 */
import { migrationNotice } from "../../domain/v2/migrate-v1.ts";
import { existsSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { manifest } from "../../app/manifest.ts";
import { error } from "../../app/errors.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { settingFor } from "../../config/project-settings.ts";
import { resolveProject } from "../../core/project.ts";
import { projectOption } from "../../engine/script-command.ts";
import { Catalog, DEFAULT_REPOSITORY, type CatalogEntryValue } from "../../domain/catalog.ts";
import { DEFAULT_SKILL_AGENTS, FRAMEWORK_SKILLS, isSpecsfySkillName, normalizeAgents, planInSync, releaseRef, SkillInstaller, type UpdatePlan } from "../../domain/installer.ts";
import { assertPrerequisites, checkPrerequisites } from "../../domain/prerequisites.ts";
import { compareVersions, upgrade, type UpgradeResult } from "../../domain/updater.ts";
import { color } from "../format.ts";
import type { Command, Context } from "../registry.ts";
import { hermesOutdatedWarning } from "../../domain/v2/hermes.ts";
import { agyMcpNotice, type AgyMcpNotice } from "../../domain/agent-mcp.ts";

const bin = manifest.bin;

/**
 * Repository and agent targets. With a project root, the keys of
 * `<root>/.specsfy/settings.json` win over the user file.
 */
export function frameworkSettings(root?: string | null): { repository: string; agents: string } {
  const repository = String(settingFor("catalog.repository", root) ?? "").trim() || DEFAULT_REPOSITORY;
  const agents = String(settingFor("skills.agents", root) ?? "").trim() || DEFAULT_SKILL_AGENTS;
  return { repository, agents };
}

/**
 * Directory a framework command acts on: an explicit `--project` as given
 * (it must exist), otherwise the nearest project root or the current
 * directory.
 */
export function frameworkProject(option?: string | boolean): string {
  if (typeof option === "string" && option.trim() !== "") {
    const path = resolve(option);
    if (!existsSync(path) || !statSync(path).isDirectory()) throw error.notFound(`Project directory not found: ${path}`);
    return path;
  }
  return resolveProject();
}

/** Splits comma-separated values and removes blanks and duplicates. */
export function splitNames(value: unknown): string[] {
  const items = Array.isArray(value) ? value.map(String) : typeof value === "string" ? value.split(",") : [];
  return [...new Set(items.map((item) => item.trim()).filter(Boolean))];
}

/**
 * Installer bound to the settings. Skills come from the tag of this binary,
 * so they match its inventory; `latest` uses the default branch instead.
 */
async function installer(project: string, force: boolean, latest = false, mvpfy = true): Promise<SkillInstaller> {
  assertPrerequisites(await checkPrerequisites(project), ["git", "skills", "project"]);
  const { repository, agents } = frameworkSettings(project);
  return SkillInstaller.create(project, force, { repository, agents, ref: latest ? undefined : releaseRef(), mvpfy });
}

const rel = (project: string, paths: string[]) => paths.map((path) => relative(project, path) || ".");

/** Public shape of a catalog entry in `--json` and MCP. */
export interface CatalogItem {
  name: string;
  description: string;
  category: string;
  tags: string[];
  requires: string[];
}

const item = ({ name, description, category, tags, requires }: CatalogEntryValue): CatalogItem => ({ name, description, category, tags, requires });

/** Data of `install`. */
export interface InstallData {
  project: string;
  /** Files and skill folders written, relative to the project. */
  installed: string[];
  /** Framework skills that were already current. */
  skipped: string[];
  /** Specialists requested, detected and required, in install order. */
  specialists: string[];
  /** Specialists that entered only as a requirement of another one, with who required them. */
  required: Array<{ name: string; by: string[] }>;
  /** Advice about the global MCP file of agy when antigravity-cli is a target; null otherwise. */
  agy_mcp: AgyMcpNotice | null;
}

/**
 * The agy advice of a project when `antigravity-cli` is in `skills.agents`.
 * Only reads the global file of agy; never writes it.
 */
export async function agyNoticeFor(project: string): Promise<AgyMcpNotice | null> {
  return normalizeAgents(frameworkSettings(project).agents).includes("antigravity-cli") ? agyMcpNotice(project) : null;
}

/**
 * Specialists of `resolved` that nobody asked for (`names`): they entered as
 * a requirement, and `by` lists the specialists that require them.
 */
export function requiredOnly(names: readonly string[], resolved: ReadonlyArray<{ name: string; requires: readonly string[] }>): InstallData["required"] {
  return resolved.filter((entry) => !names.includes(entry.name))
    .map((entry) => ({ name: entry.name, by: resolved.filter((other) => other.requires.includes(entry.name)).map((other) => other.name) }));
}

/** Installs the framework and, optionally, specialists. */
export async function installFramework(
  projectOptionValue: string | boolean | undefined,
  options: { detected?: boolean; specialists?: string[]; force?: boolean; latest?: boolean; mvpfy?: boolean },
): Promise<InstallData> {
  const project = frameworkProject(projectOptionValue);
  const requested = splitNames(options.specialists ?? []);
  for (const name of requested) {
    if (!name.startsWith("specsfy-specialist-")) throw error.usage(`specialist skills must use the specsfy-specialist- prefix: ${name}`, { name });
  }
  const target = await installer(project, Boolean(options.force), Boolean(options.latest), options.mvpfy !== false);
  const changed = await target.installBase();
  let specialists: string[] = [];
  const required: InstallData["required"] = [];
  if (options.detected || requested.length) {
    const catalog = await Catalog.fetch(target.repository);
    const names = [...requested];
    if (options.detected) names.push(...(await catalog.detect(project)).map((entry) => entry.name));
    const resolved = catalog.resolve([...new Set(names)]);
    specialists = resolved.map((entry) => entry.name);
    required.push(...requiredOnly(names, resolved));
  }
  // Installed specialists whose Claude Code copy is missing or differs are refreshed too.
  const refresh = (await target.staleClaudeSpecialists()).filter((name) => !specialists.includes(name));
  if (specialists.length || refresh.length) changed.push(...(await target.installSpecialists([...specialists, ...refresh])));
  const installed = rel(project, changed);
  const skipped = FRAMEWORK_SKILLS.filter((name) => !installed.includes(join(".agents", "skills", name)) && !installed.includes(join(".claude", "skills", name)));
  return { project, installed, skipped, specialists, required, agy_mcp: await agyNoticeFor(project) };
}

/** Data of `update` and `skills update`. */
export interface UpdateData {
  project: string;
  /** True when only the plan was computed (`--check`). */
  check: boolean;
  /** True when the project matches the inventory and the source. */
  in_sync: boolean;
  /** Files and skill folders written or removed, relative to the project. */
  updated: string[];
  /** What separated the project from the inventory. */
  plan: UpdatePlan;
  /** Advice about the global MCP file of agy when antigravity-cli is a target and the project has the framework; null otherwise. */
  agy_mcp: AgyMcpNotice | null;
}

/**
 * Reconciles the project with the skills inventory: installs the framework
 * skills that are missing, updates the changed ones, removes renamed and
 * retired ones and updates the installed specialists.
 */
export async function updateFramework(
  projectOptionValue: string | boolean | undefined,
  options: { force?: boolean; check?: boolean; latest?: boolean; mvpfy?: boolean },
): Promise<UpdateData> {
  const project = frameworkProject(projectOptionValue);
  const target = await installer(project, Boolean(options.force), Boolean(options.latest), options.mvpfy !== false);
  const check = Boolean(options.check);
  const { plan, changed } = await target.reconcile(check);
  const relativeFiles = { ...plan, files: rel(project, plan.files) };
  const agy_mcp = plan.framework ? await agyNoticeFor(project) : null;
  return { project, check, in_sync: planInSync(plan), updated: rel(project, changed), plan: relativeFiles, agy_mcp };
}

/** Lists the specialist catalog. */
export async function listCatalog(): Promise<{ count: number; skills: CatalogItem[] }> {
  const skills = (await Catalog.fetch(frameworkSettings().repository)).entries.map(item);
  return { count: skills.length, skills };
}

/** Detects the specialists that match the project's technologies. */
export async function detectSpecialists(projectOptionValue?: string | boolean): Promise<{ project: string; count: number; skills: CatalogItem[] }> {
  const project = frameworkProject(projectOptionValue);
  const catalog = await Catalog.fetch(frameworkSettings(project).repository);
  const skills = (await catalog.detect(project)).map(item);
  return { project, count: skills.length, skills };
}

/** Installs specialists and their requirements. */
export async function installSpecialists(
  projectOptionValue: string | boolean | undefined,
  names: string[],
  options: { force?: boolean },
): Promise<{ project: string; installed: string[]; specialists: string[] }> {
  const project = frameworkProject(projectOptionValue);
  const requested = splitNames(names);
  if (!requested.length) throw error.usage("Provide at least one specialist name.");
  for (const name of requested) {
    if (!name.startsWith("specsfy-specialist-")) throw error.usage(`specialist skills must use the specsfy-specialist- prefix: ${name}`, { name });
  }
  const target = await installer(project, Boolean(options.force));
  const catalog = await Catalog.fetch(target.repository);
  const specialists = catalog.resolve(requested).map((entry) => entry.name);
  return { project, installed: rel(project, await target.installSpecialists(specialists)), specialists };
}

/** Removes Specsfy skills; names outside the Specsfy namespace are USAGE. */
export async function removeSkills(
  projectOptionValue: string | boolean | undefined,
  names: string[],
  options: { force?: boolean },
): Promise<{ project: string; removed: string[] }> {
  const project = frameworkProject(projectOptionValue);
  const requested = splitNames(names);
  if (!requested.length) throw error.usage("Provide at least one skill name.");
  const external = requested.filter((name) => !isSpecsfySkillName(name));
  if (external.length) throw error.usage(`not a Specsfy skill name: ${external.join(", ")}`, { names: external });
  const target = await installer(project, Boolean(options.force));
  return { project, removed: rel(project, await target.remove(requested)) };
}

/** Checks the latest release and, without `check`, replaces the binary. */
export async function upgradeBinary(check: boolean): Promise<UpgradeResult> {
  return upgrade(manifest.version, { check });
}

const checkOption = { name: "--check", description: "Only report what would change; exit code 10 when the project differs from the inventory." };
const latestOption = { name: "--latest", description: "Use the default branch of the framework repository instead of the tag of this binary." };
const noMvpfyOption = { name: "--no-mvpfy", description: "Do not install or update the pinned MVPfy skills that come with the framework (spec 0032)." };
const forceOption = { name: "--force", description: "Replace managed files and skills that have local changes." };

const pathsText = (paths: string[], empty: string) => () => (paths.length ? paths.join("\n") : empty);

const catalogText = (skills: CatalogItem[], empty: string) => () =>
  skills.length ? skills.map((skill) => `${skill.name.padEnd(44)} ${color.dim(skill.description)}`).join("\n") : empty;

const namesArgument = { name: "names", description: "Skill names.", required: true, variadic: true } as const;

const installCommand: Command = {
  name: "install",
  description: "Install the Specsfy framework in the project: base skills, .specsfy/ and the managed blocks of AGENTS.md and CLAUDE.md.",
  longDescription:
    "Idempotent: a second run changes nothing. Files under .specsfy/templates/custom/ are never touched, and managed files with local changes " +
    "stop the install unless --force is given. Skills are materialized with the official skills CLI, run on the Bun runtime embedded in the binary.",
  options: [
    { name: "--detected", description: "Also install the specialists detected from the project's files and dependencies." },
    { name: "--specialist", argument: { name: "name" }, description: "Specialist to install with its requirements. Comma-separated list." },
    latestOption,
    forceOption,
    noMvpfyOption,
    projectOption,
  ],
  exitCodes: [ExitCode.CREDENTIALS, ExitCode.NETWORK_OR_API, ExitCode.NOT_FOUND, ExitCode.PERMISSION],
  examples: [`${bin} install`, `${bin} install --detected --json`, `${bin} install --specialist specsfy-specialist-laravel --project ../app`],
  run: async (ctx: Context) => {
    const data = await installFramework(ctx.options.project, {
      detected: Boolean(ctx.options.detected),
      specialists: splitNames(ctx.options.specialist),
      force: Boolean(ctx.options.force),
      latest: Boolean(ctx.options.latest),
      mvpfy: ctx.options["no-mvpfy"] !== true,
    });
    if (data.agy_mcp) ctx.stderr(data.agy_mcp.message);
    for (const entry of data.required) ctx.stderr(`! ${entry.name} was installed as a requirement${entry.by.length ? ` of ${entry.by.join(", ")}` : ""}.`);
    return { data, text: pathsText(data.installed, "Specsfy is already installed and up to date.") };
  },
};

/** Human report of an update plan, one line per action. */
export function planText(data: UpdateData): string {
  const { plan } = data;
  if (!plan.framework && !plan.update.length && !plan.kept.length) {
    return plan.current.length ? "Specsfy skills are already up to date." : `No Specsfy framework in this project. Run "${bin} install".`;
  }
  const verb = data.check
    ? { install: "would install", update: "would update", rename: "would remove", retire: "would remove", file: "would write" }
    : { install: "installed", update: "updated", rename: "removed", retire: "removed", file: "wrote" };
  const lines = [
    ...plan.install.map((name) => `${verb.install}  ${name}`),
    ...plan.update.map((name) => `${verb.update}  ${name}`),
    ...plan.rename.map(({ from, to }) => `${verb.rename}  ${from} (replaced by ${to})`),
    ...plan.retire.map((name) => `${verb.retire}  ${name} (retired)`),
    ...plan.files.map((path) => `${verb.file}  ${path}`),
    ...plan.kept.map(({ name, reason }) => color.dim(`kept  ${name}: ${reason}`)),
  ];
  if (data.in_sync) lines.push(plan.kept.length ? "Nothing else to update." : "Specsfy skills are already up to date.");
  else if (data.check) lines.push(`Run "${bin} update" to apply.`);
  return lines.join("\n");
}


const updateRun = async (ctx: Context) => {
  const data = await updateFramework(ctx.options.project, {
    force: Boolean(ctx.options.force),
    check: Boolean(ctx.options.check),
    latest: Boolean(ctx.options.latest),
    mvpfy: ctx.options["no-mvpfy"] !== true,
  });
  // Spec 0042: installed Hermes profiles behind the framework are reported, never updated here.
  const hermes = await hermesOutdatedWarning(frameworkProject(ctx.options.project)).catch(() => null);
  if (hermes) ctx.stderr(hermes);
  if (data.agy_mcp) ctx.stderr(data.agy_mcp.message);
  // Spec 0043: update never migrates; it points a v1 project to migrate v2.
  const migration = await migrationNotice(frameworkProject(ctx.options.project)).catch(() => null);
  if (migration) ctx.stderr(migration.message);
  return { data: { ...data, migration }, text: planText(data), code: data.check && !data.in_sync ? ExitCode.GATE_FAILED : ExitCode.SUCCESS };
};

const updateLongDescription =
  "Reconciles the project with skills/inventory.json of the framework: installs the framework skills that are missing, updates the ones that changed, " +
  "removes renamed and retired skills and updates the installed specialists, through the official skills CLI. Skills come from the tag of this binary " +
  "(--latest uses the default branch). A skill with local changes is kept and reported unless --force is given. A project without the framework is left alone.";

const updateCommand: Command = {
  name: "update",
  description: "Bring the Specsfy skills of the project to the framework inventory: install missing, update changed, remove renamed and retired.",
  longDescription: updateLongDescription,
  options: [checkOption, latestOption, forceOption, noMvpfyOption, projectOption],
  exitCodes: [ExitCode.GATE_FAILED, ExitCode.NETWORK_OR_API, ExitCode.NOT_FOUND, ExitCode.PERMISSION],
  examples: [`${bin} update`, `${bin} update --check`, `${bin} update --force --json`],
  run: updateRun,
};

const upgradeCommand: Command = {
  name: "upgrade",
  description: "Upgrade the specsfy binary to the latest GitHub Release; --check only reports the versions.",
  longDescription:
    "A standalone binary downloads the executable of its platform, verifies SHA256SUMS and replaces itself. " +
    "When started by the npm wrapper @promovaweb/specsfy, npm updates the wrapper instead. Running from source refuses with USAGE.",
  options: [{ name: "--check", description: "Only compare the running version with the latest release." }],
  exitCodes: [ExitCode.NETWORK_OR_API, ExitCode.PERMISSION],
  examples: [`${bin} upgrade --check`, `${bin} upgrade`, `${bin} upgrade --check --json`],
  run: async (ctx: Context) => {
    const result = await upgradeBinary(Boolean(ctx.options.check));
    const data = { current: result.current, latest: result.latest, upgraded: result.upgraded };
    const base = result.upgraded
      ? `Upgraded ${bin} ${result.current} → ${result.latest}${result.method === "npm" ? " through npm" : result.path ? ` at ${result.path}` : ""}.`
      : compareVersions(result.latest, result.current) <= 0
        ? `${bin} ${result.current} is up to date.`
        : `${bin} ${result.latest} is available (running ${result.current}). Run "${bin} upgrade".`;
    // After replacing the binary the skills of each project may be behind.
    const text = result.upgraded ? `${base}\nRun "${bin} update" in each project to bring its skills to the new inventory.` : base;
    return { data, text };
  },
};

export const frameworkTopLevelCommands: Command[] = [installCommand, updateCommand, upgradeCommand];

const skillsList: Command = {
  name: "list",
  description: "List the specialist catalog of the framework repository.",
  exitCodes: [ExitCode.CREDENTIALS, ExitCode.NETWORK_OR_API],
  examples: [`${bin} skills list`, `${bin} skills list --json`],
  run: async () => {
    const data = await listCatalog();
    return { data, text: catalogText(data.skills, "The catalog is empty.") };
  },
};

const skillsDetect: Command = {
  name: "detect",
  description: "Detect the specialists that match the project's files and dependencies.",
  options: [projectOption],
  exitCodes: [ExitCode.CREDENTIALS, ExitCode.NETWORK_OR_API, ExitCode.NOT_FOUND],
  examples: [`${bin} skills detect`, `${bin} skills detect --project ../app --json`],
  run: async (ctx: Context) => {
    const data = await detectSpecialists(ctx.options.project);
    return { data, text: catalogText(data.skills, "No specialist matches this project.") };
  },
};

const skillsInstall: Command = {
  name: "install",
  description: "Install specialists from the catalog, with their requirements.",
  arguments: [namesArgument],
  options: [forceOption, projectOption],
  exitCodes: [ExitCode.CREDENTIALS, ExitCode.NETWORK_OR_API, ExitCode.NOT_FOUND, ExitCode.PERMISSION],
  examples: [`${bin} skills install specsfy-specialist-laravel`, `${bin} skills install specsfy-specialist-react specsfy-specialist-nextjs --json`],
  run: async (ctx: Context) => {
    const data = await installSpecialists(ctx.options.project, ctx.args, { force: Boolean(ctx.options.force) });
    return { data, text: pathsText(data.installed, `Already installed: ${data.specialists.join(", ")}.`) };
  },
};

const skillsRemove: Command = {
  name: "remove",
  description: "Remove Specsfy skills from the project; skills outside the Specsfy namespace are refused.",
  arguments: [namesArgument],
  options: [{ name: "--force", description: "Remove skills even when they have local changes." }, projectOption],
  exitCodes: [ExitCode.NOT_FOUND, ExitCode.PERMISSION],
  examples: [`${bin} skills remove specsfy-specialist-react`],
  run: async (ctx: Context) => {
    const data = await removeSkills(ctx.options.project, ctx.args, { force: Boolean(ctx.options.force) });
    return { data, text: pathsText(data.removed, "Nothing to remove.") };
  },
};

const skillsUpdate: Command = {
  name: "update",
  description: "Bring the Specsfy skills of the project to the framework inventory; same as the top-level update.",
  longDescription: updateLongDescription,
  options: [checkOption, latestOption, forceOption, projectOption],
  exitCodes: [ExitCode.GATE_FAILED, ExitCode.NETWORK_OR_API, ExitCode.NOT_FOUND, ExitCode.PERMISSION],
  examples: [`${bin} skills update`],
  run: updateRun,
};

export const skillsCommands: Command[] = [skillsList, skillsDetect, skillsInstall, skillsRemove, skillsUpdate];
