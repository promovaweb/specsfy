/**
 * Shared JSON file helpers of the v2 project files (specs 0026 to 0029).
 *
 * Every v2 file carries `schema` as `<name>/<version>`, is written with
 * two-space indentation through a temporary file and `rename`, and keeps
 * unknown keys on rewrite because callers mutate the parsed object in place.
 * A file whose schema version is newer than the one this binary knows is
 * read as far as possible and flagged `readOnly`; writing it is refused.
 */
import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { error } from "../../app/errors.ts";
import { writeTextAtomic } from "../filesystem.ts";

/** A JSON document loaded from disk, with the facts needed to write it back. */
export interface LoadedJson<T> {
  path: string;
  data: T;
  /** `false` when the file did not exist and `data` holds the defaults. */
  exists: boolean;
  /** `true` when the schema version is newer than the known one. */
  readOnly: boolean;
}

/** Splits `specsfy.spec/1` into name and numeric version. */
export function parseSchema(value: unknown): { name: string; version: number } | null {
  if (typeof value !== "string") return null;
  const match = /^([a-z0-9.-]+)\/(\d+)$/iu.exec(value);
  return match ? { name: match[1]!, version: Number(match[2]) } : null;
}

/**
 * Reads a v2 JSON file. A missing file yields `defaults()`. Invalid JSON or a
 * value that is not an object is a USAGE error naming the file.
 */
export async function readJsonFile<T extends object>(path: string, schema: string, defaults: () => T): Promise<LoadedJson<T>> {
  let raw: string;
  try {
    raw = await readFile(path, "utf8");
  } catch (e) {
    if ((e as { code?: string }).code === "ENOENT") return { path, data: defaults(), exists: false, readOnly: false };
    throw e;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw error.usage(`${path} does not contain valid JSON.`, { path });
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw error.usage(`${path} must contain a JSON object.`, { path });
  const known = parseSchema(schema)!;
  const found = parseSchema((parsed as Record<string, unknown>).schema);
  const readOnly = Boolean(found && found.name === known.name && found.version > known.version);
  return { path, data: { ...defaults(), ...(parsed as T) }, exists: true, readOnly };
}

/** Writes a loaded document back atomically; refuses documents of a newer schema. */
export async function writeJsonFile<T extends object>(loaded: LoadedJson<T>): Promise<void> {
  if (loaded.readOnly) {
    throw error.usage(`${loaded.path} uses a newer schema than this binary knows; it is read but not rewritten. Update ${"specsfy"}.`, { path: loaded.path });
  }
  await writeTextAtomic(loaded.path, `${JSON.stringify(loaded.data, null, 2)}\n`);
  loaded.exists = true;
}

/** Current instant as ISO 8601 UTC without milliseconds. */
export function nowIso(now: Date = new Date()): string {
  return now.toISOString().replace(/\.\d{3}Z$/u, "Z");
}

/** Normalizes an ISO 8601 date-time to UTC without milliseconds; USAGE when invalid. */
export function toIso(value: string, name: string): string {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms) || !/^\d{4}-\d{2}-\d{2}T/u.test(value)) throw error.usage(`--${name} must be an ISO 8601 date-time, such as 2026-12-06T12:40:00Z; got "${value}".`);
  return nowIso(new Date(ms));
}

/**
 * Identifier such as `t-20261206-124000-a1`, from a prefix and an instant.
 * `taken` holds the identifiers already in use; the suffix is redrawn until
 * it is free.
 */
export function stampId(prefix: string, at: string = nowIso(), taken: ReadonlySet<string> = new Set()): string {
  const compact = at.replace(/[-:]/gu, "").replace("T", "-").replace(/Z$/u, "").slice(0, 15);
  for (;;) {
    const id = `${prefix}-${compact}-${randomBytes(1).toString("hex")}`;
    if (!taken.has(id)) return id;
  }
}
