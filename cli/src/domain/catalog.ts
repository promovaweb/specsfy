/**
 * Specialist catalog and detection of the project's technologies.
 *
 * The catalog is `specialists/catalog.json` of the framework repository
 * (setting `catalog.repository`). For GitHub repositories it is read through
 * the contents API with the token of `github.ts`; for any other Git URL it
 * comes from a shallow clone. `SPECSFY_SPECIALISTS_CATALOG` points to a local
 * file and skips the network. Failures are `AppError` with the exit code of
 * their family (USAGE, NOT_FOUND, CREDENTIALS, NETWORK_OR_API).
 */

import { execFile, spawnSync } from "node:child_process";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { promisify } from "node:util";
import embeddedCatalog from "../../../specialists/catalog.json";
import { AppError, error as appError } from "../app/errors.ts";
import { ExitCode } from "../app/exit-codes.ts";
import { apiHeaders } from "./github.ts";
import { isFile, pathExists, resolvePath } from "./filesystem.ts";

const execFileAsync = promisify(execFile);

/** Default framework repository, same as the `catalog.repository` setting default. */
export const DEFAULT_REPOSITORY = "https://github.com/promovaweb/specsfy";

/** Path of the catalog inside the framework repository. */
export const CATALOG_PATH = "specialists/catalog.json";

export const DEFAULT_CATALOG_URL = catalogApiUrl(DEFAULT_REPOSITORY)!;

/** Optional specialization within a catalog entry. */
export interface CatalogMode {
  name: string;
  title: string;
  absorbs?: string;
}

/** Signal that can be detected from keywords in a spec. */
export interface CatalogTrigger {
  signal: string;
  mode?: string;
  keywords: string[];
}

/**
 * Server-phase metadata of a stack specialist (spec 0035): the
 * `stack.backend` it serves, the command that serves the application
 * (`{host}` and `{port}` are replaced), the Inertia pages folder, the
 * Inertia adapter and the test command.
 */
export interface CatalogV2 {
  backend: string;
  server?: string;
  pages?: string;
  adapter?: string;
  test?: string;
  /** Props the Inertia adapter adds to every response, left out of `compare`. */
  adapterProps?: string[];
}

/** Normalized entry of the specialist catalog. */
export interface CatalogEntryValue {
  name: string;
  description: string;
  category: string;
  tags: string[];
  stack: boolean;
  aliases: string[];
  files: string[];
  dependencies: string[];
  images: string[];
  requires: string[];
  modes: CatalogMode[];
  triggers: CatalogTrigger[];
  /** Server-phase metadata; `null` for specialists that are not a backend stack. */
  v2: CatalogV2 | null;
}

interface CatalogPayload {
  schema_version: number;
  skills: Array<{
    name: string;
    description: string;
    category: string;
    tags?: string[];
    stack?: boolean;
    aliases?: string[];
    requires?: string[];
    modes?: CatalogMode[];
    triggers?: CatalogTrigger[];
    detect?: { files?: string[]; dependencies?: string[]; images?: string[] };
    v2?: CatalogV2;
  }>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isMarkerList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((marker) => typeof marker === "string" && marker.trim().length > 0);
}

/**
 * GitHub contents API URL of the catalog for a GitHub repository URL
 * (`https://github.com/<owner>/<repo>[.git]`), or undefined for other hosts.
 */
export function catalogApiUrl(repository: string): string | undefined {
  const match = /^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(repository.trim());
  if (!match) return undefined;
  return `https://api.github.com/repos/${match[1]}/${match[2]}/contents/${CATALOG_PATH}?ref=main`;
}

/** Validated catalog with dependency resolution between specialists. */
export class Catalog {
  readonly entries: CatalogEntryValue[];
  readonly #byName: Map<string, CatalogEntryValue>;

  constructor(entries: CatalogEntryValue[]) {
    this.entries = [...entries].sort((left, right) =>
      left.name.localeCompare(right.name),
    );
    this.#byName = new Map(entries.map((entry) => [entry.name, entry]));
  }

  /** Builds the catalog from the public JSON schema. */
  static fromPayload(payload: unknown): Catalog {
    if (
      !payload ||
      typeof payload !== "object" ||
      (payload as Partial<CatalogPayload>).schema_version !== 1 ||
      !Array.isArray((payload as Partial<CatalogPayload>).skills)
    ) {
      throw new AppError(ExitCode.NETWORK_OR_API, "unsupported catalog version");
    }
    const source = payload as CatalogPayload;
    return new Catalog(source.skills.map((value) => {
      const detect = value.detect;
      if (detect !== undefined && (!isRecord(detect) || [detect.files, detect.dependencies, detect.images]
        .some((markers) => markers !== undefined && !isMarkerList(markers)))) {
        throw new AppError(ExitCode.NETWORK_OR_API, `invalid detect in specialist catalog: ${value.name}`);
      }
      if ((value.stack !== undefined && typeof value.stack !== "boolean") ||
        (value.aliases !== undefined && !isMarkerList(value.aliases))) {
        throw new AppError(ExitCode.NETWORK_OR_API, `invalid stack metadata in specialist catalog: ${value.name}`);
      }
      const v2 = value.v2;
      if (v2 !== undefined && (!isRecord(v2) || typeof v2.backend !== "string" || !v2.backend.trim() ||
        (["server", "pages", "adapter", "test"] as const).some((key) => v2[key] !== undefined && typeof v2[key] !== "string") ||
        (v2.adapterProps !== undefined && !isMarkerList(v2.adapterProps)))) {
        throw new AppError(ExitCode.NETWORK_OR_API, `invalid v2 in specialist catalog: ${value.name}`);
      }
      const modes = value.modes ?? [];
      const triggers = value.triggers ?? [];
      if (!Array.isArray(modes) || !modes.every((mode) =>
        mode && typeof mode.name === "string" && typeof mode.title === "string" &&
        (mode.absorbs === undefined || typeof mode.absorbs === "string")
      )) throw new AppError(ExitCode.NETWORK_OR_API, `invalid modes in specialist catalog: ${value.name}`);
      if (!Array.isArray(triggers) || !triggers.every((trigger) =>
        trigger && typeof trigger.signal === "string" &&
        (trigger.mode === undefined || typeof trigger.mode === "string") &&
        Array.isArray(trigger.keywords) && trigger.keywords.every((keyword: unknown) => typeof keyword === "string")
      )) throw new AppError(ExitCode.NETWORK_OR_API, `invalid triggers in specialist catalog: ${value.name}`);
      return {
        name: value.name,
        description: value.description,
        category: value.category,
        tags: value.tags ?? [],
        stack: value.stack ?? false,
        aliases: value.aliases ?? [],
        files: detect?.files ?? [],
        dependencies: detect?.dependencies ?? [],
        images: detect?.images ?? [],
        requires: value.requires ?? [],
        modes,
        triggers,
        v2: v2 ?? null,
      };
    }));
  }

  /** Loads the spec-analysis catalog, using the bundled default offline. */
  static async forSpecAnalysis(repository = DEFAULT_REPOSITORY): Promise<Catalog> {
    if (process.env.SPECSFY_SPECIALISTS_CATALOG || repository !== DEFAULT_REPOSITORY) {
      return Catalog.fetch(repository);
    }
    return Catalog.embedded();
  }

  /** Loads the catalog shipped with this version of the binary. */
  static embedded(): Catalog {
    return Catalog.fromPayload(embeddedCatalog);
  }

  /** Reads the catalog from a local file. */
  static async fromPath(path: string): Promise<Catalog> {
    let text: string;
    try {
      text = await readFile(resolvePath(path), "utf8");
    } catch {
      throw appError.notFound(`catalog file not found: ${path}`);
    }
    return Catalog.fromPayload(JSON.parse(text));
  }

  /**
   * Fetches the catalog of a framework repository, or reads the file named
   * by SPECSFY_SPECIALISTS_CATALOG.
   */
  static async fetch(repository = DEFAULT_REPOSITORY): Promise<Catalog> {
    const override = process.env.SPECSFY_SPECIALISTS_CATALOG;
    if (override) return Catalog.fromPath(override);
    const url = catalogApiUrl(repository);
    if (!url) return Catalog.fromClone(repository);
    let response: Response;
    try {
      response = await fetch(url, {
        headers: await apiHeaders("specsfy-cli", "application/vnd.github.raw+json"),
        signal: AbortSignal.timeout(20_000),
      });
    } catch (e) {
      throw appError.network(`could not reach the specialist catalog: ${e instanceof Error ? e.message : String(e)}`);
    }
    if (!response.ok) {
      if ([401, 403, 404].includes(response.status)) {
        throw appError.credentials(
          "specialist catalog unavailable; save a GitHub token with " +
            "`specsfy credentials set github.token`, set GH_TOKEN or run `gh auth login`",
          { status: response.status },
        );
      }
      throw appError.network(`catalog request failed: HTTP ${response.status}`, { status: response.status });
    }
    return Catalog.fromPayload((await response.json()) as unknown);
  }

  /** Reads the catalog from a shallow clone of a non-GitHub repository. */
  static async fromClone(repository: string): Promise<Catalog> {
    const temporary = await mkdtemp(join(tmpdir(), "specsfy-catalog-"));
    try {
      try {
        await execFileAsync("git", ["clone", "--depth", "1", repository, join(temporary, "checkout")]);
      } catch (e) {
        const detail = String((e as { stderr?: unknown }).stderr ?? "").trim();
        throw appError.network(`could not clone ${repository}${detail ? `: ${detail}` : ""}`);
      }
      return await Catalog.fromPath(join(temporary, "checkout", CATALOG_PATH));
    } finally {
      await rm(temporary, { recursive: true, force: true });
    }
  }

  /** Requires an existing skill in the specialist namespace. */
  require(name: string): CatalogEntryValue {
    if (!name.startsWith("specsfy-specialist-")) {
      throw appError.usage(
        `specialist skills must use the specsfy-specialist- prefix: ${name}`,
        { name },
      );
    }
    const entry = this.#byName.get(name);
    if (!entry) throw appError.notFound(`skill not found in the catalog: ${name}`, { name });
    return entry;
  }

  /** Resolves requirements in topological order and rejects cycles. */
  resolve(names: string[]): CatalogEntryValue[] {
    const resolved: CatalogEntryValue[] = [];
    const completed = new Set<string>();
    const active = new Set<string>();
    const visit = (name: string): void => {
      if (completed.has(name)) return;
      if (active.has(name)) {
        throw new AppError(ExitCode.GENERIC_ERROR, `circular dependency between specialists: ${name}`);
      }
      const entry = this.require(name);
      active.add(name);
      for (const required of entry.requires) visit(required);
      active.delete(name);
      completed.add(name);
      resolved.push(entry);
    };
    for (const name of names) visit(name);
    return resolved;
  }

  /** Detects technologies at the root and in subprojects, honoring Git ignores. */
  async detect(project: string): Promise<CatalogEntryValue[]> {
    const root = resolvePath(project);
    const { roots, composeFiles } = await detectionSources(root, this.entries.some((entry) => entry.images.length > 0));
    const [dependencyLists, imageLists] = await Promise.all([
      Promise.all(roots.map(readDependencies)),
      Promise.all(composeFiles.map(readImages)),
    ]);
    const dependencies = new Set(dependencyLists.flat());
    const images = new Set(imageLists.flat());
    const detected: CatalogEntryValue[] = [];
    for (const entry of this.entries) {
      const matches = await Promise.all(
        roots.flatMap((directory) => entry.files.map((marker) => pathExists(join(directory, marker)))),
      );
      if (
        matches.some(Boolean) ||
        entry.dependencies.some((dependency) => dependencies.has(dependency)) ||
        entry.images.some((image) => images.has(imageRepository(image)))
      ) {
        detected.push(entry);
      }
    }
    return detected;
  }
}

/** Collects dependency names from the manifests at one project root. */
async function readDependencies(project: string): Promise<string[]> {
  const nativeDependencies = await Promise.all([readGoDependencies(project), readCargoDependencies(project)]);
  const dependencies = nativeDependencies.flat();
  for (const filename of ["package.json", "composer.json"]) {
    const path = join(project, filename);
    if (!(await isFile(path))) continue;
    let payload: unknown;
    try {
      payload = JSON.parse(await readFile(path, "utf8"));
    } catch {
      continue;
    }
    if (!isRecord(payload)) continue;
    for (const key of [
      "dependencies",
      "devDependencies",
      "require",
      "require-dev",
      "peerDependencies",
    ]) {
      const value = payload[key];
      if (isRecord(value)) dependencies.push(...Object.keys(value));
    }
  }
  return dependencies;
}

/** Reads Go module paths from single-line and grouped require directives. */
export async function readGoDependencies(project: string): Promise<string[]> {
  const source = await readFile(join(project, "go.mod"), "utf8").catch(() => "");
  const dependencies: string[] = [];
  let grouped = false;
  for (const raw of source.split(/\r?\n/u)) {
    const line = raw.replace(/\/\/.*$/u, "").trim();
    if (line === ")") {
      grouped = false;
      continue;
    }
    if (/^require\s+\($/u.test(line)) {
      grouped = true;
      continue;
    }
    const directive = grouped ? line : /^require\s+(.+)$/u.exec(line)?.[1];
    const dependency = directive && /^("[^"]+"|\S+)\s+\S+$/u.exec(directive)?.[1];
    if (dependency) dependencies.push(dependency.replace(/^"|"$/gu, ""));
  }
  return dependencies;
}

async function readCargoManifest(project: string): Promise<Record<string, unknown>> {
  try {
    const payload: unknown = Bun.TOML.parse(await readFile(join(project, "Cargo.toml"), "utf8"));
    return isRecord(payload) ? payload : {};
  } catch {
    return {};
  }
}

/** Reads Cargo dependency keys, optionally including shared workspace declarations. */
export async function readCargoDependencies(project: string, includeWorkspace = true): Promise<string[]> {
  const payload = await readCargoManifest(project);
  const workspace = includeWorkspace && isRecord(payload.workspace) ? payload.workspace.dependencies : undefined;
  return [payload.dependencies, payload["dev-dependencies"], payload["build-dependencies"], workspace]
    .flatMap((section) => isRecord(section) ? Object.keys(section) : []);
}

/** Reads the explicit Cargo workspace member paths and patterns at this root. */
export async function readCargoWorkspaceMembers(project: string): Promise<string[]> {
  const { workspace } = await readCargoManifest(project);
  if (!isRecord(workspace) || !Array.isArray(workspace.members)) return [];
  return workspace.members.filter((member): member is string => typeof member === "string");
}

function hasDatabaseFeature(dependency: unknown): boolean {
  return isRecord(dependency) && Array.isArray(dependency.features) &&
    dependency.features.some((feature) => typeof feature === "string" && feature.startsWith("database-"));
}

/** Checks features on the Laravel runtime dependency and on its inherited declaration. */
export async function cargoEnablesLaravelDatabase(project: string): Promise<boolean> {
  const manifest = await readCargoManifest(project);
  const dependency = isRecord(manifest.dependencies) ? manifest.dependencies["laravel-rust"] : undefined;
  if (hasDatabaseFeature(dependency)) return true;
  if (!isRecord(dependency) || dependency.workspace !== true) return false;

  const explicit = isRecord(manifest.package) && typeof manifest.package.workspace === "string"
    ? resolve(project, manifest.package.workspace)
    : undefined;
  for (let directory = explicit ?? project;;) {
    const { workspace } = await readCargoManifest(directory);
    if (isRecord(workspace)) {
      return isRecord(workspace.dependencies) && hasDatabaseFeature(workspace.dependencies["laravel-rust"]);
    }
    const parent = dirname(directory);
    if (explicit || directory === parent) return false;
    directory = parent;
  }
}

function imageRepository(image: string): string {
  return image.trim().replace(/^docker\.io\//u, "").replace(/[:@][^/]*$/u, "");
}

async function readImages(path: string): Promise<string[]> {
  const text = await readFile(path, "utf8");
  let payload: unknown;
  try {
    payload = Bun.YAML.parse(text);
  } catch {
    return [];
  }
  if (!isRecord(payload) || !isRecord(payload.services)) return [];
  return Object.values(payload.services).flatMap((service) =>
    isRecord(service) && typeof service.image === "string" ? [imageRepository(service.image)] : [],
  );
}

/** Visits subprojects without following symlinks, skill installs or dependencies. */
async function detectionSources(project: string, includeCompose: boolean) {
  const roots: string[] = [project];
  const composeFiles: string[] = [];
  const ignored = new Set([".git", ".agents", ".claude", ".specify", ".venv", "venv", "node_modules", "vendor", "dist", "build", "coverage", "__pycache__"]);
  const visit = async (directory: string): Promise<void> => {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (includeCompose && entry.isFile() && /^(?:docker-)?compose.*\.ya?ml$/u.test(entry.name)) {
        composeFiles.push(join(directory, entry.name));
      }
      if (!entry.isDirectory() || ignored.has(entry.name) || entry.name.startsWith("venv_")) continue;
      const child = join(directory, entry.name);
      if (spawnSync("git", ["check-ignore", "--quiet", "--", child], { cwd: directory }).status === 0) continue;
      roots.push(child);
      await visit(child);
    }
  };
  await visit(project);
  return { roots, composeFiles };
}
