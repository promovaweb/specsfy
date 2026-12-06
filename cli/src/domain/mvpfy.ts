/**
 * MVPfy release required by the Specsfy framework (spec 0032).
 *
 * The MVPfy (`promovaweb/mvpfy`) conducts the business conversation of the
 * MVP stage: problem, audience, product, SaaS model, pricing and technology.
 * Only its skills are installed, pinned to `MVPFY_TAG`, in the same way the
 * installer handles the Designfy skills; MVPfy has no required binary.
 * `install --no-mvpfy` and `update --no-mvpfy` skip it.
 *
 * `mvpfyStatus` is the read-only view used by `doctor --project`.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Public Git repository of the MVPfy skills. */
export const MVPFY_REPOSITORY = "https://github.com/promovaweb/mvpfy.git";
/** Release tag the framework is pinned to. */
export const MVPFY_TAG = "v0.7.6";
/** Lock source recorded for every MVPfy skill (`mvpfy@<tag>`). */
export const MVPFY_SOURCE = `mvpfy@${MVPFY_TAG}`;
/** Skills of the pinned release, from `skills/` of the repository. */
export const MVPFY_SKILLS = [
  "mvpfy",
  "mvpfy-audience",
  "mvpfy-brand",
  "mvpfy-context",
  "mvpfy-document",
  "mvpfy-market",
  "mvpfy-marketing",
  "mvpfy-migrate",
  "mvpfy-pricing",
  "mvpfy-problem",
  "mvpfy-product",
  "mvpfy-progress",
  "mvpfy-saas",
  "mvpfy-setup",
  "mvpfy-technology",
] as const;

/** Presence of the MVPfy skills in a project. */
export interface MvpfyStatus {
  tag: string;
  /** Skills recorded with the pinned source and present on disk. */
  installed: string[];
  /** Skills missing on disk or recorded with another source. */
  missing: string[];
  /** Skills recorded with an older or different MVPfy source. */
  outdated: string[];
}

/** Path of one MVPfy skill folder in the project. */
export function mvpfySkillPath(project: string, name: string): string {
  return join(project, ".agents", "skills", name);
}

/**
 * Reads the installer lock (`.specsfy/skills-lock.json`, where each skill
 * records its source such as `mvpfy@v0.7.6`) and the skill folders to tell
 * which MVPfy skills are installed at the pinned tag. A skill present on disk
 * without a lock entry counts as installed. Never writes.
 */
export async function mvpfyStatus(project: string): Promise<MvpfyStatus> {
  const status: MvpfyStatus = { tag: MVPFY_TAG, installed: [], missing: [], outdated: [] };
  let skills: Record<string, { source?: unknown }> = {};
  try {
    const lock = JSON.parse(readFileSync(join(project, ".specsfy", "skills-lock.json"), "utf8")) as { skills?: unknown };
    if (lock.skills && typeof lock.skills === "object" && !Array.isArray(lock.skills)) skills = lock.skills as Record<string, { source?: unknown }>;
  } catch {
    skills = {};
  }
  for (const name of MVPFY_SKILLS) {
    const present = existsSync(join(mvpfySkillPath(project, name), "SKILL.md"));
    const source = typeof skills[name]?.source === "string" ? String(skills[name]!.source) : null;
    if (!present) status.missing.push(name);
    else if (source && source !== MVPFY_SOURCE && /^mvpfy@/u.test(source)) status.outdated.push(name);
    else status.installed.push(name);
  }
  return status;
}
