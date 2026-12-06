/**
 * Backend stacks of the server phase (spec 0035): how the application of a
 * `laravel-php`, `laravel-go` or `laravel-rust` project is served, where its
 * Inertia pages live, which adapter it uses and how its tests run.
 *
 * The source is the `v2` field of the stack specialist in
 * `specialists/catalog.json` (embedded in the binary), over the built-in
 * `STACK_DEFAULTS`. This module has no dependency on the server layer, so
 * `server/processes.ts` (the `serve` default command of the `app` server)
 * and `domain/v2/backend.ts` (the contract and `compare`) both read it.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Catalog, type CatalogEntryValue } from "../catalog.ts";

/** What the binary knows of each backend stack (spec 0035, `v2` of the specialist catalog). */
export interface StackInfo {
  /** Command that serves the application; `{host}` and `{port}` are replaced. */
  command: string;
  /** Folder of the Inertia pages. */
  pages: string;
  /** Server adapter of Inertia. */
  adapter: string;
  /** Command of the server tests. */
  test: string;
  /**
   * Props the Inertia adapter of the stack adds to every response (the
   * `head` of Laravel for Go and Laravel for Rust). `compare` leaves them
   * out of the comparison and lists them as ignored.
   */
  adapterProps: string[];
}

/** Defaults by `stack.backend`, used when the catalog entry has no `v2` field. */
export const STACK_DEFAULTS: Readonly<Record<string, StackInfo>> = {
  "laravel-php": { command: "php artisan serve --host={host} --port={port}", pages: "resources/js/pages", adapter: "inertiajs/inertia-laravel", test: "php artisan test", adapterProps: [] },
  "laravel-go": { command: "go run .", pages: "resources/js/pages", adapter: "Inertia adapter of Laravel for Go", test: "go test ./...", adapterProps: ["head"] },
  "laravel-rust": { command: "cargo run", pages: "resources/js/pages", adapter: "Inertia adapter of Laravel for Rust", test: "cargo test", adapterProps: ["head"] },
};

/**
 * Reads the optional `v2` field of a specialist catalog entry
 * (`{ server, pages, adapter, test, adapterProps }`) over the defaults of
 * the stack. Unknown or missing values keep the default; an empty
 * `adapterProps` list is kept (no adapter prop is ignored).
 */
export function stackFromCatalog(backend: string, entry?: { v2?: unknown } | null): StackInfo | null {
  const base = STACK_DEFAULTS[backend];
  if (!base) return null;
  const v2 = entry?.v2 && typeof entry.v2 === "object" ? entry.v2 as Record<string, unknown> : {};
  const text = (value: unknown, fallback: string) => (typeof value === "string" && value.trim() ? value.trim() : fallback);
  const adapterProps = Array.isArray(v2.adapterProps) && v2.adapterProps.every((item) => typeof item === "string")
    ? (v2.adapterProps as string[]).map((item) => item.trim()).filter(Boolean)
    : base.adapterProps;
  return { command: text(v2.server ?? v2.command, base.command), pages: text(v2.pages, base.pages), adapter: text(v2.adapter, base.adapter), test: text(v2.test, base.test), adapterProps };
}

/** Catalog entry whose `v2.backend` is `backend`, from the given or the embedded catalog. */
export function stackEntry(backend: string, catalog: Catalog = Catalog.embedded()): CatalogEntryValue | null {
  return catalog.entries.find((entry) => entry.v2?.backend === backend) ?? null;
}

/** Stack of a backend: the `v2` of its catalog entry over the defaults; `null` for an unknown backend. */
export function stackInfo(backend: string, catalog?: Catalog): StackInfo | null {
  return stackFromCatalog(backend, stackEntry(backend, catalog));
}

/**
 * Backend of a project, read synchronously: `stack.backend` of
 * `.specsfy/project.json`, else the markers of the stack (`artisan`,
 * `go.mod` requiring `go.laravel.com`, `Cargo.toml` depending on
 * `laravel-rust`). `null` when none applies.
 */
export function projectBackend(root: string): string | null {
  try {
    const data = JSON.parse(readFileSync(join(root, ".specsfy", "project.json"), "utf8")) as { stack?: { backend?: unknown } };
    const backend = data.stack?.backend;
    if (typeof backend === "string" && STACK_DEFAULTS[backend]) return backend;
  } catch {
    // No project.json, or not JSON: fall back to the markers.
  }
  if (existsSync(join(root, "artisan"))) return "laravel-php";
  const contains = (file: string, text: string) => {
    try {
      return readFileSync(join(root, file), "utf8").includes(text);
    } catch {
      return false;
    }
  };
  if (contains("go.mod", "go.laravel.com")) return "laravel-go";
  if (contains("Cargo.toml", "laravel-rust")) return "laravel-rust";
  return null;
}
