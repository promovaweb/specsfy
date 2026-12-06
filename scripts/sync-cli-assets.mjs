#!/usr/bin/env node
/**
 * Copies the TUI prints of the Specsfy CLI into the user guide.
 *
 * The CLI lives in `promovaweb/specsfy-cli`, which renders the prints of every
 * TUI screen into its `docs/assets/showcase/` (`bun run showcase`). The guide
 * and the ebook of this repository show those prints, so this script mirrors
 * them into:
 *
 * - `docs/user/assets/showcase/<theme>-<screen>.png`, every print;
 * - `docs/user/assets/cli/`, four night prints under the names the CLI page
 *   of the guide and the website use (`cli-dash.png`, `cli-backlogs.png`,
 *   `cli-specs.png` and `cli-skills.png`).
 *
 * The CLI folder comes from `SPECSFY_CLI_DIR`, default `../specsfy-cli`
 * (sibling of this repository).
 *
 * Usage:
 *
 *   node scripts/sync-cli-assets.mjs          # copies, removes prints the CLI dropped
 *   node scripts/sync-cli-assets.mjs --check  # compares; exits 1 on drift
 *
 * Without the CLI folder, `--check` prints a warning and exits 0, so the
 * framework checks run on a machine that has only this repository.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, copyFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SHOWCASE = join(ROOT, "docs", "user", "assets", "showcase");
const PUBLISHED = join(ROOT, "docs", "user", "assets", "cli");

/** Night prints copied under the names the guide and the website use. */
export const PUBLISHED_COPIES = {
  "night-overview.png": "cli-dash.png",
  "night-backlog.png": "cli-backlogs.png",
  "night-specs.png": "cli-specs.png",
  "night-skills.png": "cli-skills.png",
};

/** Folder of the CLI repository: `SPECSFY_CLI_DIR` or `../specsfy-cli`. */
export function cliDirectory(env = process.env) {
  return resolve(ROOT, env.SPECSFY_CLI_DIR?.trim() || "../specsfy-cli");
}

/** Pairs `[source, target]` the guide must hold for the prints in `source`. */
export function plannedCopies(source) {
  const prints = readdirSync(source).filter((file) => file.endsWith(".png")).sort();
  const pairs = prints.map((file) => [join(source, file), join(SHOWCASE, file)]);
  for (const [print, copy] of Object.entries(PUBLISHED_COPIES)) {
    if (prints.includes(print)) pairs.push([join(source, print), join(PUBLISHED, copy)]);
  }
  return { prints, pairs };
}

function same(a, b) {
  return existsSync(b) && readFileSync(a).equals(readFileSync(b));
}

/** Runs the copy or the check; returns the exit code. */
export function syncCliAssets({ check = false, env = process.env, log = console.log, warn = console.error } = {}) {
  const cli = cliDirectory(env);
  const source = join(cli, "docs", "assets", "showcase");
  if (!existsSync(source)) {
    const message = `${relative(ROOT, source) || source} not found; set SPECSFY_CLI_DIR to a clone of promovaweb/specsfy-cli`;
    if (check) {
      warn(`! ${message}; skipping the comparison of the CLI prints`);
      return 0;
    }
    warn(`✗ ${message}`);
    return 1;
  }
  const { prints, pairs } = plannedCopies(source);
  const stale = readdirSync(SHOWCASE).filter((file) => file.endsWith(".png") && !prints.includes(file));
  const drift = pairs.filter(([from, to]) => !same(from, to)).map(([, to]) => to);
  if (check) {
    for (const path of [...drift, ...stale.map((file) => join(SHOWCASE, file))]) warn(`✗ ${relative(ROOT, path)} differs from ${relative(ROOT, source)}`);
    if (drift.length || stale.length) {
      warn("✗ run: npm run cli:assets");
      return 1;
    }
    log(`✓ docs/user/assets/ matches the CLI prints (${prints.length} screens)`);
    return 0;
  }
  mkdirSync(SHOWCASE, { recursive: true });
  mkdirSync(PUBLISHED, { recursive: true });
  for (const [from, to] of pairs) if (!same(from, to)) copyFileSync(from, to);
  for (const file of stale) rmSync(join(SHOWCASE, file));
  log(`✓ docs/user/assets/ updated from ${relative(ROOT, source)}: ${drift.length} copied, ${stale.length} removed`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(syncCliAssets({ check: process.argv.includes("--check") }));
}
