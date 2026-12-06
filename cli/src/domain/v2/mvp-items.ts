/**
 * Numbered MVP items (spec 0041).
 *
 * `MVP.md` numbers each feature as `MVP-001`, `MVP-002`… in a heading or a
 * list item. This module reads those numbers, matches them to the titles
 * produced by `milestones import-mvp` and records the link in the backlog
 * item (`| MVP | MVP-012 |` row) and in the `spec.json` of the created spec.
 * A project without `MVP.md` or without numbers simply has no MVP items.
 */
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { writeTextAtomic } from "../filesystem.ts";
import { readSpecFile, writeSpecFile } from "./spec-file.ts";

/** Pattern of an MVP item number. */
export const MVP_ID = /\bMVP-(\d{3,})\b/u;

/** One numbered feature of `MVP.md`. */
export interface MvpItem {
  id: string;
  title: string;
  /** 1-based line of `MVP.md`. */
  line: number;
}

/** Normalizes `mvp-12` or `MVP-012` to `MVP-012`; `null` when it is not an MVP number. */
export function normalizeMvpId(value: string): string | null {
  const match = /^\s*mvp-(\d+)\s*$/iu.exec(value);
  return match ? `MVP-${match[1]!.padStart(3, "0")}` : null;
}

/** Parses the numbered items of an `MVP.md` content, first occurrence of each number wins. */
export function parseMvpItems(content: string): MvpItem[] {
  const items: MvpItem[] = [];
  const seen = new Set<string>();
  for (const [index, raw] of content.split(/\r?\n/u).entries()) {
    const line = /^\s{0,3}(?:#{1,6}\s+|[-*+]\s+(?:\[[ xX]\]\s+)?|\d+[.)]\s+)(.*)$/u.exec(raw);
    if (!line) continue;
    const match = MVP_ID.exec(line[1]!);
    if (!match) continue;
    const id = `MVP-${match[1]!}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const title = line[1]!.replace(MVP_ID, "").replace(/^[\s:.\-–—|]+/u, "").replace(/[`*_]/gu, "").trim();
    items.push({ id, title: title || id, line: index + 1 });
  }
  return items;
}

/** Reads the numbered items of `<root>/MVP.md`; an absent file yields none. */
export async function readMvpItems(root: string): Promise<{ path: string; exists: boolean; items: MvpItem[] }> {
  const path = join(root, "MVP.md");
  try {
    return { path, exists: true, items: parseMvpItems(await readFile(path, "utf8")) };
  } catch (e) {
    if ((e as { code?: string }).code === "ENOENT") return { path, exists: false, items: [] };
    throw e;
  }
}

function comparable(value: string): string {
  return value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").replace(MVP_ID, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().toLowerCase();
}

/** MVP number of an imported title: the number written in it, otherwise the item of the same title. */
export function mvpIdForTitle(title: string, items: readonly MvpItem[]): string | null {
  const written = MVP_ID.exec(title);
  if (written) return `MVP-${written[1]!}`;
  const wanted = comparable(title);
  return items.find((item) => comparable(item.title) === wanted)?.id ?? null;
}

/** MVP numbers declared in a backlog item (`| MVP | MVP-001, MVP-002 |`). */
export function backlogMvpIds(content: string): string[] {
  const row = /^\|\s*MVP\s*\|\s*([^|]*?)\s*\|\s*$/imu.exec(content);
  if (!row) return [];
  return [...new Set(row[1]!.split(/[;,\s]+/u).map(normalizeMvpId).filter((id): id is string => Boolean(id)))];
}

/** Adds or replaces the `| MVP | … |` row of a backlog item, right after its Status row. */
export function setBacklogMvp(content: string, ids: readonly string[]): string {
  const value = ids.join(", ");
  if (/^\|\s*MVP\s*\|[^\n]*\|\s*$/imu.test(content)) return content.replace(/^(\|\s*MVP\s*\|\s*)([^|]*?)(\s*\|\s*)$/imu, (_row, before: string, _cell: string, after: string) => `${before}${value}${after}`);
  const status = /^\|\s*Status\s*\|[^\n]*\|\s*$/imu.exec(content);
  if (!status) return content;
  const end = status.index + status[0].length;
  return `${content.slice(0, end)}\n| MVP | ${value} |${content.slice(end)}`;
}

/** One link written by `linkImportedMvp`. */
export interface MvpLink {
  title: string;
  mvp: string | null;
  backlog: string | null;
  spec: string | null;
}

/**
 * Records the MVP number of each item created by `milestones import-mvp`:
 * the `| MVP |` row of the backlog item and `mvp` in the `spec.json` of the
 * Draft spec. Items whose title matches no numbered feature stay unlinked.
 */
export async function linkImportedMvp(root: string, created: ReadonlyArray<{ title?: unknown; backlog?: unknown; spec?: unknown }>): Promise<MvpLink[]> {
  const { items } = await readMvpItems(root);
  const links: MvpLink[] = [];
  for (const entry of created) {
    const title = String(entry.title ?? "");
    const backlog = typeof entry.backlog === "string" ? entry.backlog : null;
    const spec = typeof entry.spec === "string" ? entry.spec : null;
    const id = mvpIdForTitle(title, items);
    links.push({ title, mvp: id, backlog, spec });
    if (!id) continue;
    if (backlog) {
      const path = resolve(root, backlog);
      const content = await readFile(path, "utf8");
      const next = setBacklogMvp(content, [...new Set([...backlogMvpIds(content), id])]);
      if (next !== content) await writeTextAtomic(path, next);
    }
    if (spec) {
      const loaded = await readSpecFile(resolve(root, spec));
      loaded.data.mvp = [...new Set([...(Array.isArray(loaded.data.mvp) ? loaded.data.mvp : []), id])];
      await writeSpecFile(loaded);
    }
  }
  return links;
}
