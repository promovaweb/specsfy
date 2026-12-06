/**
 * Rename of a spec folder (lote R): `specs rename <spec> <slug>`.
 *
 * Specs imported from `MVP.md` before the short titles carry long slugs
 * (`0001-mvp-001-a-recepcao-cadastra-um-paciente-com-nome-data-de`). The
 * number stays; only the slug after it changes. The rename:
 *
 * - moves `specs/<state>/<NNNN>-<old>/` to `specs/<state>/<NNNN>-<new>/`;
 * - moves the backlog item `specs/backlog/<NNNN>-<old>.md`, when it exists;
 * - replaces the old folder name with the new one, as a whole name, in the
 *   text files that cite it: everything under `specs/` (spec, backlog,
 *   milestones, inbox, research), `specs.md`, the JSON files of `.specsfy/`
 *   (except `.specsfy/run/`) and `mockup/routes.json`.
 *
 * `spec.json`, `time.json`, feedback, comments and routes refer to a spec by
 * its number, which does not change, so they need no rewrite; the text
 * replacement still covers any of them that cites the folder name. With
 * `dryRun`, nothing is written and the plan is returned.
 */
import { existsSync } from "node:fs";
import { readdir, readFile, rename, stat } from "node:fs/promises";
import { basename, dirname, join, relative } from "node:path";
import { error } from "../../app/errors.ts";
import { writeTextAtomic } from "../filesystem.ts";
import { resolveSpecPath } from "../spec-paths.ts";

/** Result of `specs rename`. */
export interface SpecRenameResult {
  from: string;
  to: string;
  state: string;
  folder: { from: string; to: string };
  backlog: { from: string; to: string } | null;
  updated: string[];
  dryRun: boolean;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const TEXT = /\.(md|json)$/u;

async function walk(root: string, dir: string, out: string[]): Promise<void> {
  let entries: import("node:fs").Dirent[];
  try {
    entries = await readdir(dir, { withFileTypes: true, encoding: "utf8" });
  } catch {
    return;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (relative(root, path) === join(".specsfy", "run") || entry.name === "node_modules" || entry.name === ".git") continue;
      await walk(root, path, out);
    } else if (entry.isFile() && TEXT.test(entry.name)) out.push(path);
  }
}

/** Text files that may cite a spec folder name. */
async function candidateFiles(root: string): Promise<string[]> {
  const files: string[] = [];
  await walk(root, join(root, "specs"), files);
  const specsDotFolder = join(root, ".specsfy");
  const dotFiles: string[] = [];
  await walk(root, specsDotFolder, dotFiles);
  files.push(...dotFiles.filter((path) => path.endsWith(".json")));
  for (const single of ["specs.md", join("mockup", "routes.json")]) if (existsSync(join(root, single))) files.push(join(root, single));
  return [...new Set(files)];
}

function escape(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

/**
 * Renames the slug of a spec, keeping its number. USAGE for an invalid or
 * unchanged slug, or when the destination folder or backlog item exists;
 * NOT_FOUND for an unknown spec.
 */
export async function renameSpec(project: string, spec: string, slug: string, options: { dryRun?: boolean } = {}): Promise<SpecRenameResult> {
  const wanted = slug.trim().replace(/^\d{4}-/u, "");
  if (!SLUG.test(wanted)) throw error.usage(`Invalid slug ${JSON.stringify(slug)}: use ASCII kebab-case, such as cadastro-de-pacientes.`);
  const specPath = await resolveSpecPath(project, spec);
  const folder = dirname(specPath);
  const from = basename(folder);
  const number = /^(\d{4})-/u.exec(from)?.[1];
  if (!number) throw error.usage(`Spec folder ${from} does not start with a four-digit number.`);
  const to = `${number}-${wanted}`;
  if (to === from) throw error.usage(`Spec ${from} already has the slug ${wanted}.`);
  const target = join(dirname(folder), to);
  if (existsSync(target)) throw error.usage(`Destination already exists: ${relative(project, target)}.`);
  const backlogFrom = join(project, "specs", "backlog", `${from}.md`);
  const backlogTo = join(project, "specs", "backlog", `${to}.md`);
  const hasBacklog = existsSync(backlogFrom);
  if (hasBacklog && existsSync(backlogTo)) throw error.usage(`Destination already exists: ${relative(project, backlogTo)}.`);

  const pattern = new RegExp(`(?<![A-Za-z0-9-])${escape(from)}(?![A-Za-z0-9-])`, "gu");
  const updated: Array<{ path: string; content: string }> = [];
  for (const file of await candidateFiles(project)) {
    if ((await stat(file)).size > 4_000_000) continue;
    const content = await readFile(file, "utf8");
    pattern.lastIndex = 0;
    if (!pattern.test(content)) continue;
    pattern.lastIndex = 0;
    updated.push({ path: file, content: content.replace(pattern, to) });
  }

  const moved = (path: string) => {
    if (path === folder || path.startsWith(`${folder}/`)) return join(target, path.slice(folder.length + 1));
    if (hasBacklog && path === backlogFrom) return backlogTo;
    return path;
  };
  const result: SpecRenameResult = {
    from,
    to,
    state: basename(dirname(folder)),
    folder: { from: relative(project, folder), to: relative(project, target) },
    backlog: hasBacklog ? { from: relative(project, backlogFrom), to: relative(project, backlogTo) } : null,
    updated: updated.map((item) => relative(project, moved(item.path))).sort(),
    dryRun: Boolean(options.dryRun),
  };
  if (options.dryRun) return result;

  await rename(folder, target);
  if (hasBacklog) await rename(backlogFrom, backlogTo);
  for (const item of updated) await writeTextAtomic(moved(item.path), item.content);
  return result;
}

/** Human-readable lines of a rename. */
export function renameText(result: SpecRenameResult): string {
  const lines = [`${result.dryRun ? "Would rename" : "Renamed"}\t${result.folder.from} → ${result.folder.to}`];
  if (result.backlog) lines.push(`Backlog\t${result.backlog.from} → ${result.backlog.to}`);
  for (const path of result.updated) lines.push(`Updated\t${path}`);
  return lines.join("\n");
}
