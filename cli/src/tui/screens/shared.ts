/**
 * Helpers shared by the Specsfy screens: swapping a panel's content after a
 * reload, naming gate and spec states with a color and a word, and the
 * empty and loading texts every screen shows the same way.
 */
import { TextRenderable, type BoxRenderable, type CliRenderer, type ColorInput, type Renderable } from "@opentui/core";
import type { SpecFolder } from "../../domain/lifecycle.ts";
import { SPEC_FOLDERS } from "../../domain/lifecycle.ts";
import type { SpecSummary } from "../../core/overview.ts";
import type { StoreState } from "../store.ts";
import { glyphs, type Theme } from "../theme.ts";
import type { ServerState } from "../../server/contract.ts";

/** Removes every child of `box` and adds `nodes`, destroying the old ones. */
export function replaceChildren(box: BoxRenderable, nodes: Renderable[]): void {
  for (const child of box.getChildren()) {
    box.remove(child);
    child.destroyRecursively();
  }
  for (const node of nodes) box.add(node);
}

/** Glyph, word and color of a gate value such as `Passed` or `Pending`. */
export function gateTone(theme: Theme, value: string): { text: string; color: ColorInput } {
  const normalized = value.trim().toLowerCase();
  if (normalized === "passed" || normalized === "approved") return { text: `${glyphs.ok} ${value}`, color: theme.ok };
  if (normalized === "failed" || normalized === "rejected" || normalized === "blocked") return { text: `${glyphs.error} ${value}`, color: theme.error };
  if (normalized === "missing" || normalized === "unknown") return { text: `${glyphs.pending} ${value}`, color: theme.textDim };
  return { text: `${glyphs.warn} ${value}`, color: theme.warn };
}

/** Human label of a state folder. */
export function folderLabel(folder: SpecFolder | "legacy"): string {
  if (folder === "legacy") return "Legacy (specs/specs)";
  if (folder === "in-progress") return "In progress";
  return folder.charAt(0).toUpperCase() + folder.slice(1);
}

/** State folders in lifecycle order, followed by `legacy`. */
export const FOLDER_ORDER: ReadonlyArray<SpecFolder | "legacy"> = [...SPEC_FOLDERS, "legacy"];

/** Groups specs by folder in lifecycle order, skipping empty folders. */
export function specsByFolder(specs: SpecSummary[]): Array<{ folder: SpecFolder | "legacy"; specs: SpecSummary[] }> {
  return FOLDER_ORDER.map((folder) => ({ folder, specs: specs.filter((spec) => spec.folder === folder) })).filter((group) => group.specs.length > 0);
}

/** One-line text of a store state that has no snapshot yet. */
export function stateText(renderer: CliRenderer, theme: Theme, state: StoreState): TextRenderable {
  if (state.status === "loading") return new TextRenderable(renderer, { content: "Loading project…", fg: theme.textDim });
  if (state.status === "error") return new TextRenderable(renderer, { content: `Unable to load the project: ${state.message}`, fg: theme.error, wrapMode: "word" });
  return new TextRenderable(renderer, { content: "Ready", fg: theme.ok });
}

/** Status line text for the top of a screen. */
export function storeStatus(state: StoreState): string {
  if (state.status === "loading") return "Loading…";
  if (state.status === "error") return `Error: ${state.message}`;
  return `Updated ${state.snapshot.loadedAt.toLocaleTimeString()}`;
}

/** Glyph, word and color of a task status (spec 0037): the four statuses of `[ ]`, `[~]`, `[x]` and `[!]`. */
export function taskTone(theme: Theme, status: string): { glyph: string; word: string; color: ColorInput } {
  const symbol = taskSymbol(status);
  switch (status) {
    case "in_progress": return { ...symbol, color: theme.warn };
    case "done": return { ...symbol, color: theme.ok };
    case "error": return { ...symbol, color: theme.error };
    default: return { ...symbol, color: theme.textDim };
  }
}

/** Glyph and word of a task status, without color. */
export function taskSymbol(status: string): { glyph: string; word: string } {
  switch (status) {
    case "in_progress": return { glyph: glyphs.running, word: "in progress" };
    case "done": return { glyph: glyphs.ok, word: "done" };
    case "error": return { glyph: glyphs.error, word: "error" };
    default: return { glyph: glyphs.pending, word: "open" };
  }
}

/** Glyph, word and color of a server state. */
export function serverTone(theme: Theme, state: ServerState): { glyph: string; word: string; color: ColorInput } {
  switch (state) {
    case "running": return { glyph: glyphs.active, word: "running", color: theme.ok };
    case "starting": return { glyph: glyphs.running, word: "starting", color: theme.warn };
    case "error": return { glyph: glyphs.error, word: "error", color: theme.error };
    case "external": return { glyph: glyphs.external, word: "external", color: theme.accentSecondary };
    default: return { glyph: glyphs.pending, word: "stopped", color: theme.textDim };
  }
}

/** Color of the n-th agent in stacked bars, cycling through the theme roles. */
export function seriesColor(theme: Theme, index: number): ColorInput {
  const colors = [theme.accent, theme.accentSecondary, theme.ok, theme.warn, theme.error, theme.textStrong];
  return colors[index % colors.length]!;
}
