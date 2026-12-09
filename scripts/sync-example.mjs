#!/usr/bin/env node
/**
 * Brings the installed skills of `example/` to the working tree.
 *
 * `example/` is a consumer project kept in the framework repository. This
 * script runs the same reconciliation as `specsfy update --force` (agents
 * `universal`), but from the local `skills/` and `specialists/` folders
 * instead of a clone, so a change to a skill or to `skills/inventory.json`
 * reaches the example before it is committed. It is the Node port of the
 * `scripts/sync-example.ts` the CLI kept while it lived in this repository
 * (now `promovaweb/specsfy-cli`).
 *
 * What it reconciles, in this order:
 *
 * 1. framework files: `.specsfy/Spec.md`, `.specsfy/examples/Spec.md`,
 *    `Bug.md` and `DESIGNSYSTEM.MD`,
 *    `.specsfy/templates/*` and the Specsfy blocks of `AGENTS.md` and
 *    `CLAUDE.md`, recorded in `.specsfy/skills-lock.json`;
 * 2. framework skills (install, update, rename, retire) and the installed
 *    specialists, through the official skills CLI (`npx skills`), which also
 *    keeps `skills-lock.json`;
 * 3. the `specsfy` MCP entry of the four agents (`.mcp.json`,
 *    `.codex/config.toml`, `opencode.json`, `.agents/plugins/specsfy/`).
 *
 * Usage:
 *
 *   node scripts/sync-example.mjs          # writes
 *   node scripts/sync-example.mjs --check  # lists the drift and exits 1
 *
 * Environment:
 *
 * - `SPECSFY_SKILLS_CLI`: executable of the skills CLI; default
 *   `npx --yes skills@1.5.22`, the version the binary embeds.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { lstat, mkdir, readFile, readdir, readlink, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const SKILLS_CLI_VERSION = "1.5.22";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FRAMEWORK_START = "<!-- specsfy:framework:start -->";
const FRAMEWORK_END = "<!-- specsfy:framework:end -->";
const SPEC_PATH_TOKEN = "{{SPECSFY_SPEC_PATH}}";
const CONSUMER_SPEC_PATH = ".specsfy/Spec.md";
const CONSUMER_EXAMPLE_PATH = ".specsfy/examples/Spec.md";
const CONSUMER_BUG_EXAMPLE_PATH = ".specsfy/examples/Bug.md";
const CONSUMER_DESIGN_EXAMPLE_PATH = ".specsfy/examples/DESIGNSYSTEM.MD";
const CONSUMER_TEMPLATE_DIRECTORY = ".specsfy/templates";
const CONSUMER_CUSTOM_TEMPLATE_DIRECTORY = ".specsfy/templates/custom";
const FRAMEWORK_TEMPLATE_NAMES = [
  "Inbox.md",
  "Backlog.md",
  "Spec.md",
  "Tasks.md",
  "Project.md",
  "Stack.md",
  "Rules.md",
  "Database.md",
  "UserProfile.md",
  "Interface.md",
  "DESIGNSYSTEM.MD",
  "Bug.md",
];
const SPECIALIST_PREFIX = "specsfy-specialist-";
const MCP_SERVER = "specsfy";
const MCP_ARGS = ["mcp"];
const CODEX_TABLE = `mcp_servers.${MCP_SERVER}`;
const AGENT_MCP_FILES = [
  ".mcp.json",
  ".codex/config.toml",
  "opencode.json",
  ".agents/plugins/specsfy/mcp_config.json",
  ".agents/plugins/specsfy/plugin.json",
];

/** Exists as a regular file. */
async function isFile(path) {
  try {
    return (await lstat(path)).isFile();
  } catch {
    return false;
  }
}

/** Reads a text file or returns null when it is missing. */
async function readOptional(path) {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

/** Writes through a temporary file in the same folder. */
async function writeTextAtomic(path, content) {
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  await writeFile(temporary, content, "utf8");
  await rename(temporary, path);
}

function contentDigest(content) {
  return createHash("sha256").update(content).digest("hex");
}

function isGenerated(path) {
  const parts = path.split("/");
  const name = parts.at(-1) ?? "";
  return parts.includes("__pycache__") || name === ".DS_Store" || name.endsWith(".pyc") || name.endsWith(".pyo");
}

async function walkEntries(root) {
  const output = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    output.push(path);
    if (entry.isDirectory()) output.push(...(await walkEntries(path)));
  }
  return output.sort();
}

/** Same fingerprint the binary records in `.specsfy/skills-lock.json`. */
export async function skillDigest(path) {
  const digest = createHash("sha256");
  for (const entry of await walkEntries(path)) {
    const relativePath = relative(path, entry).split(sep).join("/");
    if (isGenerated(relativePath)) continue;
    digest.update(relativePath);
    digest.update("\0");
    const metadata = await lstat(entry);
    if (metadata.isSymbolicLink()) {
      digest.update("link:");
      digest.update((await readlink(entry)).split(sep).join("/"));
    } else if (metadata.isFile()) {
      digest.update((metadata.mode & 0o777).toString(8));
      digest.update(":");
      digest.update(await readFile(entry));
    } else {
      digest.update("dir");
    }
    digest.update("\0");
  }
  return digest.digest("hex");
}

async function readJsonFile(path) {
  return JSON.parse(await readFile(path, "utf8"));
}

/** Reads `skills/inventory.json` with the checks of the binary. */
async function readInventory(skillsDirectory) {
  const raw = await readJsonFile(join(skillsDirectory, "inventory.json"));
  if (raw.schema_version !== 1) throw new Error(`invalid skills inventory: unsupported schema_version ${raw.schema_version}`);
  return { skills: raw.skills ?? {}, renamed: raw.renamed ?? {}, retired: raw.retired ?? [] };
}

async function readInternalLock(project) {
  const path = join(project, ".specsfy", "skills-lock.json");
  if (!(await isFile(path))) return { schema_version: 1, skills: {} };
  const lock = await readJsonFile(path);
  if (!lock.skills || typeof lock.skills !== "object" || Array.isArray(lock.skills)) lock.skills = {};
  lock.schema_version ??= 1;
  return lock;
}

async function writeInternalLock(project, lock) {
  await writeTextAtomic(join(project, ".specsfy", "skills-lock.json"), `${JSON.stringify(lock, null, 2)}\n`);
}

async function installedSkillNames(project) {
  const path = join(project, "skills-lock.json");
  if (!(await isFile(path))) {
    await writeTextAtomic(path, `${JSON.stringify({ version: 1, skills: {} }, null, 2)}\n`);
  }
  const lock = await readJsonFile(path);
  return new Set(Object.keys(lock.skills ?? {}));
}

function managedBlock(content, path) {
  const starts = content.split(FRAMEWORK_START).length - 1;
  const ends = content.split(FRAMEWORK_END).length - 1;
  if (!starts && !ends) return undefined;
  if (starts !== 1 || ends !== 1) throw new Error(`malformed Specsfy block in ${path}`);
  const start = content.indexOf(FRAMEWORK_START);
  const end = content.indexOf(FRAMEWORK_END, start) + FRAMEWORK_END.length;
  return content.slice(start, end);
}

function appendBlock(content, block) {
  if (!content) return `${block}\n`;
  const separator = content.endsWith("\n\n") ? "" : content.endsWith("\n") ? "\n" : "\n\n";
  return `${content}${separator}${block}\n`;
}

/** Content a managed file must receive, or undefined when it is current (force mode). */
async function planManagedFile(path, expected) {
  const current = await readOptional(path);
  return current === expected ? undefined : expected;
}

/** Content a file with a managed block must receive, or undefined when current (force mode). */
async function planManagedBlock(path, expected) {
  const content = (await readOptional(path)) ?? "";
  const current = managedBlock(content, path);
  if (current === undefined) return appendBlock(content, expected);
  if (current === expected) return undefined;
  const start = content.indexOf(FRAMEWORK_START);
  const end = content.indexOf(FRAMEWORK_END, start) + FRAMEWORK_END.length;
  return content.slice(0, start) + expected + content.slice(end);
}

/** Plans or writes the framework files, as `installFrameworkFromCheckout`. */
async function syncFrameworkFiles(project, checkout, write) {
  const specContent = await readFile(join(checkout, "Spec.md"), "utf8");
  const exampleContent = await readFile(join(checkout, "examples", "Spec.md"), "utf8");
  const bugExampleContent = await readFile(join(checkout, "examples", "Bug.md"), "utf8");
  const designExampleContent = await readFile(join(checkout, "examples", "DESIGNSYSTEM.MD"), "utf8");
  const templates = {};
  for (const name of FRAMEWORK_TEMPLATE_NAMES) templates[name] = await readFile(join(checkout, "templates", name), "utf8");
  const sourceAgents = join(checkout, "AGENTS.md");
  const block = managedBlock(await readFile(sourceAgents, "utf8"), sourceAgents);
  if (block === undefined) throw new Error(`block ${FRAMEWORK_START} missing in ${sourceAgents}`);
  if (!block.includes(SPEC_PATH_TOKEN)) throw new Error(`token ${SPEC_PATH_TOKEN} missing in ${sourceAgents}`);
  const agentsBlock = block.replace(SPEC_PATH_TOKEN, CONSUMER_SPEC_PATH);
  const claudeBlock = `${FRAMEWORK_START}\n@${CONSUMER_SPEC_PATH}\n${FRAMEWORK_END}`;
  const plans = [
    [join(project, CONSUMER_SPEC_PATH), await planManagedFile(join(project, CONSUMER_SPEC_PATH), specContent)],
    [join(project, CONSUMER_EXAMPLE_PATH), await planManagedFile(join(project, CONSUMER_EXAMPLE_PATH), exampleContent)],
    [join(project, CONSUMER_BUG_EXAMPLE_PATH), await planManagedFile(join(project, CONSUMER_BUG_EXAMPLE_PATH), bugExampleContent)],
    [join(project, CONSUMER_DESIGN_EXAMPLE_PATH), await planManagedFile(join(project, CONSUMER_DESIGN_EXAMPLE_PATH), designExampleContent)],
    [join(project, "AGENTS.md"), await planManagedBlock(join(project, "AGENTS.md"), agentsBlock)],
    [join(project, "CLAUDE.md"), await planManagedBlock(join(project, "CLAUDE.md"), claudeBlock)],
  ];
  for (const name of FRAMEWORK_TEMPLATE_NAMES) {
    const target = join(project, CONSUMER_TEMPLATE_DIRECTORY, name);
    plans.push([target, await planManagedFile(target, templates[name])]);
  }
  const pending = plans.filter(([, content]) => content !== undefined);
  if (!write) return pending.map(([target]) => target);
  for (const [target, content] of pending) await writeTextAtomic(target, content);
  await mkdir(join(project, CONSUMER_CUSTOM_TEMPLATE_DIRECTORY), { recursive: true });
  const lock = await readInternalLock(project);
  const previous = lock.framework && typeof lock.framework === "object" ? lock.framework : {};
  const record = {
    source: "base",
    spec_sha256: contentDigest(specContent),
    template_sha256: contentDigest(templates["Spec.md"]),
    templates_sha256: Object.fromEntries(FRAMEWORK_TEMPLATE_NAMES.map((name) => [name, contentDigest(templates[name])])),
    example_sha256: contentDigest(exampleContent),
    bug_example_sha256: contentDigest(bugExampleContent),
    design_example_sha256: contentDigest(designExampleContent),
    agents_sha256: contentDigest(agentsBlock),
    claude_sha256: contentDigest(claudeBlock),
  };
  if (JSON.stringify(previous) !== JSON.stringify(record)) {
    lock.framework = record;
    await writeInternalLock(project, lock);
  }
  return pending.map(([target]) => target);
}

/** Compares the project with the inventory, as `planUpdate` in force mode. */
async function planUpdate(project, inventory, skillsDirectory, specialistsDirectory) {
  const plan = { framework: false, install: [], update: [], rename: [], retire: [], kept: [], current: [] };
  const registered = await installedSkillNames(project);
  const skillPath = (name) => join(project, ".agents", "skills", name);
  const present = (name) => registered.has(name) || existsSync(skillPath(name));
  const current = Object.keys(inventory.skills);
  for (const name of [...current, ...Object.keys(inventory.renamed), ...inventory.retired]) {
    if (present(name)) plan.framework = true;
  }
  const wanted = new Set();
  if (plan.framework) {
    for (const name of current) wanted.add(name);
    for (const [from, to] of Object.entries(inventory.renamed)) {
      if (!present(from)) continue;
      plan.rename.push({ from, to });
      wanted.add(to);
    }
    for (const name of inventory.retired) if (present(name)) plan.retire.push(name);
  }
  for (const name of [...registered].sort()) {
    if (name.startsWith(SPECIALIST_PREFIX) && !(name in inventory.renamed) && !inventory.retired.includes(name)) wanted.add(name);
  }
  for (const name of wanted) {
    const source = join(name.startsWith(SPECIALIST_PREFIX) ? specialistsDirectory : skillsDirectory, name);
    if (!(await isFile(join(source, "SKILL.md")))) {
      plan.kept.push({ name, reason: "not found in the framework source" });
      continue;
    }
    if (!existsSync(skillPath(name))) plan.install.push(name);
    else if ((await skillDigest(source)) === (await skillDigest(skillPath(name)))) plan.current.push(name);
    else plan.update.push(name);
  }
  return plan;
}

/** Command and leading arguments of the skills CLI. */
function skillsCommand() {
  const direct = process.env.SPECSFY_SKILLS_CLI?.trim();
  if (direct) return [resolve(direct)];
  return ["npx", "--yes", `skills@${SKILLS_CLI_VERSION}`];
}

function runSkills(project, args) {
  const [file, ...prefix] = skillsCommand();
  execFileSync(file, [...prefix, ...args], { cwd: project, stdio: ["ignore", "pipe", "pipe"], maxBuffer: 16 * 1024 * 1024 });
}

/** Installs skills from a local folder, as `installFromCheckout` with the `universal` agent. */
async function installSkills(project, checkout, names, sourceName) {
  if (!names.length) return [];
  runSkills(project, ["add", resolve(checkout), ...names.flatMap((name) => ["--skill", name]), "--agent", "universal", "--copy", "-y", "--full-depth"]);
  const lock = await readInternalLock(project);
  const now = new Date().toISOString();
  const changed = [];
  for (const name of names) {
    const target = join(project, ".agents", "skills", name);
    const digest = await skillDigest(join(checkout, name));
    if (!existsSync(target) || (await skillDigest(target)) !== digest) {
      throw new Error(`skills CLI did not materialize ${name} correctly at ${target}`);
    }
    const previous = lock.skills[name] ?? {};
    changed.push(target);
    if (previous.source === sourceName && previous.content_sha256 === digest) continue;
    const record = {
      source: sourceName,
      installed_at: typeof previous.installed_at === "string" ? previous.installed_at : now,
      content_sha256: digest,
    };
    if (Object.keys(previous).length) record.updated_at = now;
    lock.skills[name] = record;
  }
  await writeInternalLock(project, lock);
  return changed;
}

/** Removes renamed and retired skills, as `removeLegacyBase`. */
async function removeSkills(project, names) {
  if (!names.length) return [];
  const official = await installedSkillNames(project);
  const registered = names.filter((name) => official.has(name));
  if (registered.length) runSkills(project, ["remove", ...registered, "-y"]);
  const lock = await readInternalLock(project);
  const removed = [];
  for (const name of names) {
    const target = join(project, ".agents", "skills", name);
    if (existsSync(target)) {
      await rm(target, { recursive: true, force: true });
      removed.push(target);
    }
    delete lock.skills[name];
  }
  await writeInternalLock(project, lock);
  return removed;
}

function parseObject(text) {
  if (text === null || !text.trim()) return {};
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

function child(parent, key) {
  const value = parent[key];
  if (value && typeof value === "object" && !Array.isArray(value)) return value;
  parent[key] = {};
  return parent[key];
}

/** Command of the `specsfy` entry already in an agent file, or null. */
function existingCommand(path, text) {
  if (text === null) return null;
  if (path.endsWith("config.toml")) {
    let inside = false;
    for (const line of text.split(/\r?\n/u)) {
      const header = /^\s*\[\s*([^\]]+?)\s*\]\s*(?:#.*)?$/u.exec(line)?.[1]?.replace(/["']/gu, "");
      if (header !== undefined) inside = header === CODEX_TABLE;
      else if (inside) {
        const match = /^\s*command\s*=\s*["']([^"']+)["']/u.exec(line);
        if (match) return match[1].trim() || null;
      }
    }
    return null;
  }
  if (path.endsWith("plugin.json")) return null;
  const data = parseObject(text);
  const servers = data?.[path === "opencode.json" ? "mcp" : "mcpServers"];
  const entry = servers && typeof servers === "object" ? servers[MCP_SERVER] : undefined;
  const command = Array.isArray(entry?.command) ? entry.command[0] : entry?.command;
  return typeof command === "string" && command.trim() ? command.trim() : null;
}

function codexToml(text, command) {
  const block = [`[${CODEX_TABLE}]`, `command = "${command}"`, `args = [${MCP_ARGS.map((arg) => `"${arg}"`).join(", ")}]`];
  const lines = (text ?? "").replace(/\r\n/gu, "\n").split("\n");
  if (lines.at(-1) === "") lines.pop();
  const header = (line) => /^\s*\[\[?\s*([^\]]+?)\s*\]\]?\s*(?:#.*)?$/u.exec(line)?.[1]?.replace(/["']/gu, "") ?? null;
  const ours = (name) => name === CODEX_TABLE || name.startsWith(`${CODEX_TABLE}.`);
  const kept = [];
  let skipping = false;
  let insertAt = -1;
  for (const line of lines) {
    const name = header(line);
    if (name !== null) {
      if (ours(name)) {
        if (insertAt < 0) insertAt = kept.length;
        skipping = true;
        continue;
      }
      skipping = false;
    }
    if (!skipping) kept.push(line);
  }
  if (insertAt < 0) {
    while (kept.length && !kept.at(-1).trim()) kept.pop();
    return `${(kept.length ? [...kept, "", ...block] : block).join("\n")}\n`;
  }
  const after = kept.slice(insertAt);
  return `${[...kept.slice(0, insertAt), ...block, ...(after.length && after[0].trim() ? [""] : []), ...after].join("\n")}\n`;
}

function renderMcp(path, text, command) {
  if (path.endsWith("config.toml")) return codexToml(text, command);
  const data = parseObject(text);
  if (!data) return null;
  if (path.endsWith("plugin.json")) {
    data.name = MCP_SERVER;
    return `${JSON.stringify(data, null, 2)}\n`;
  }
  if (path === "opencode.json") {
    if (text === null || !text.trim()) data.$schema = "https://opencode.ai/config.json";
    const servers = child(data, "mcp");
    const extra = servers[MCP_SERVER] && typeof servers[MCP_SERVER] === "object" ? servers[MCP_SERVER] : {};
    servers[MCP_SERVER] = { ...extra, type: "local", command: [command, ...MCP_ARGS], enabled: extra.enabled ?? true };
    return `${JSON.stringify(data, null, 2)}\n`;
  }
  const servers = child(data, "mcpServers");
  const extra = servers[MCP_SERVER] && typeof servers[MCP_SERVER] === "object" ? servers[MCP_SERVER] : {};
  servers[MCP_SERVER] = { ...extra, command, args: [...MCP_ARGS] };
  return `${JSON.stringify(data, null, 2)}\n`;
}

/**
 * Plans or writes the `specsfy` MCP entry of the four agents. The command is
 * the project key `mcp.command` of `.specsfy/settings.json`, else the one the
 * file has, else the first one found in the other files, else `specsfy`.
 * The user settings file is not read, so the result does not depend on the
 * machine.
 */
async function syncAgentMcp(project, write) {
  const settings = parseObject(await readOptional(join(project, ".specsfy", "settings.json"))) ?? {};
  const configured = typeof settings.mcp?.command === "string" && settings.mcp.command.trim() ? settings.mcp.command.trim() : null;
  const texts = {};
  for (const path of AGENT_MCP_FILES) texts[path] = await readOptional(join(project, path));
  const fallback = configured
    ?? AGENT_MCP_FILES.filter((path) => path.endsWith(".json") && !path.endsWith("plugin.json")).map((path) => existingCommand(path, texts[path])).find(Boolean)
    ?? "specsfy";
  const changed = [];
  for (const path of AGENT_MCP_FILES) {
    const current = texts[path];
    const next = renderMcp(path, current, configured ?? existingCommand(path, current) ?? fallback);
    if (next === null || next === current) continue;
    changed.push(join(project, path));
    if (write) await writeTextAtomic(join(project, path), next);
  }
  return changed;
}

/** Reconciles `project` with the framework at `root`; with `check`, writes nothing. */
export async function syncExample(root = ROOT, project = join(root, "example"), check = false) {
  const skillsDirectory = join(root, "skills");
  const specialistsDirectory = join(root, "specialists");
  const inventory = await readInventory(skillsDirectory);
  const plan = await planUpdate(project, inventory, skillsDirectory, specialistsDirectory);
  const frameworkFiles = plan.framework ? await syncFrameworkFiles(project, skillsDirectory, false) : [];
  const agentMcp = plan.framework ? await syncAgentMcp(project, false) : [];
  const remove = [...plan.rename.map(({ from }) => from), ...plan.retire];
  const write = [...plan.install, ...plan.update];
  const drift = [
    ...frameworkFiles,
    ...agentMcp,
    ...[...write, ...remove].map((name) => join(project, ".agents", "skills", name)),
  ];
  if (check || !drift.length) return { plan, changed: check ? drift : [] };
  const changed = [];
  if (frameworkFiles.length) changed.push(...(await syncFrameworkFiles(project, skillsDirectory, true)));
  const base = write.filter((name) => !name.startsWith(SPECIALIST_PREFIX));
  const specialists = write.filter((name) => name.startsWith(SPECIALIST_PREFIX));
  changed.push(...(await installSkills(project, skillsDirectory, base, "base")));
  changed.push(...(await installSkills(project, specialistsDirectory, specialists, "specialists")));
  changed.push(...(await removeSkills(project, remove)));
  if (agentMcp.length) changed.push(...(await syncAgentMcp(project, true)));
  return { plan, changed };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const project = join(ROOT, "example");
  try {
    const { plan, changed } = await syncExample(ROOT, project, check);
    for (const path of changed) console.log(relative(project, path));
    for (const { name, reason } of plan.kept) console.log(`kept ${name}: ${reason}`);
    if (check && changed.length) {
      console.error(`✗ example/ differs from the inventory: ${changed.length} path(s); run: npm run example:sync`);
      process.exit(1);
    }
    console.log(check ? "✓ example/ matches the inventory" : `✓ example/ matches the inventory: ${changed.length} path(s) changed`);
  } catch (error) {
    console.error(`✗ ${error.message}`);
    process.exit(1);
  }
}

