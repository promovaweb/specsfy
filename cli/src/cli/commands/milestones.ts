/**
 * Milestone commands (spec 0007).
 *
 * `milestones sync` is native: it rebuilds the derived blocks of
 * `specs/milestones/<ID>.md` and `specs.md` from the specs and backlog items
 * (`src/domain/milestones.ts`). `milestones import-mvp` passes the project
 * root to `importar_mvp.mjs`, which turns the development themes of
 * `MVP.md` into backlog items, Draft specs and milestone M01. When `MVP.md` numbers its features
 * (`MVP-001`…), the native step after the script records each number in the
 * backlog item and in the `spec.json` of the created spec (spec 0041) and
 * returns the links in `data.mvp_links`.
 *
 * Spec 0032: when `MVP.md` has the structured format of `specsfy-00-mvp`
 * (`Funcionalidades` with `MVP-NNN`, `Mapa de telas`, `Mapa de entidades`,
 * `Padrões adotados`), the import is native (`src/domain/v2/mvp-import.ts`):
 * `existente` features create no backlog nor spec, `[negócio]` items stay in
 * `MVP.md` and, in the `mockup-first` flow, each spec separates the interface
 * phase from the server phase. Any other `MVP.md` keeps the script.
 */
import { relative } from "node:path";
import { manifest } from "../../app/manifest.ts";
import { resolveProject } from "../../core/project.ts";
import { syncMilestones } from "../../domain/milestones.ts";
import { linkImportedMvp } from "../../domain/v2/mvp-items.ts";
import { importStructuredMvp, isStructuredMvp, readMvpSource } from "../../domain/v2/mvp-import.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { executeScriptCommand, projectOption, renderScriptText, toCommand, type NativeProjectCommandDef, type ScriptCommandDef } from "../../engine/script-command.ts";
import type { Command } from "../registry.ts";

const bin = manifest.bin;

/** v1 import by the embedded script, used when `MVP.md` is not structured. */
export const milestonesImportMvpScriptDef: ScriptCommandDef = {
  name: "import-mvp",
  tool: "milestones_import_mvp",
  description: "Import the development requirements of MVP.md as backlog items, Draft specs and milestone M01.",
  longDescription:
    "Reads MVP.md from the project or its Git superproject. Business context stays in MVP.md; gaps stay pending and no gate is passed. " +
    "Returns the milestone path and the created items.",
  script: "specsfy-milestones/scripts/importar_mvp.mjs",
  project: "root-flag",
  effect: "write",
  params: [],
  examples: [`${bin} milestones import-mvp --json`],
  async augment(project, _values, data) {
    const items = (data.result as { items?: unknown } | null)?.items;
    if (!data.ok || !Array.isArray(items)) return null;
    (data as typeof data & { mvp_links?: unknown }).mvp_links = await linkImportedMvp(project, items as Array<Record<string, unknown>>);
    return null;
  },
};

/**
 * `milestones import-mvp`: native import of a structured `MVP.md`, otherwise
 * the v1 script with the same data shape (`script`, `exitCode`, `result`,
 * `mvp_links`). The structured path adds `data.mvp_import` with the skipped
 * features, the business items, the counts and whether phases were split.
 */
export const milestonesImportMvpDef: NativeProjectCommandDef = {
  name: "import-mvp",
  tool: "milestones_import_mvp",
  description: milestonesImportMvpScriptDef.description,
  longDescription:
    milestonesImportMvpScriptDef.longDescription +
    " A structured MVP.md (Funcionalidades with MVP-NNN, Mapa de telas, Mapa de entidades, Padrões adotados) is imported natively: " +
    "existente features create no backlog nor spec, [negócio] items stay in MVP.md, and in the mockup-first flow each spec separates the interface phase from the server phase.",
  params: [],
  effect: "write",
  examples: milestonesImportMvpScriptDef.examples,
  exitCodes: [ExitCode.NOT_FOUND],
  async execute(project, values) {
    const found = await readMvpSource(project);
    if (found && isStructuredMvp(found.content)) {
      const result = await importStructuredMvp(project, found);
      const links = result.items.map((item) => ({ title: item.title, mvp: item.mvp, backlog: item.backlog, spec: item.spec }));
      const data = {
        project,
        script: "native:mvp-import",
        exitCode: 0,
        ok: true,
        result: { milestone: result.milestone, items: result.items },
        stderr: "",
        mvp_links: links,
        mvp_import: { source: result.source, flow: result.flow, phases: result.phases, skipped: result.skipped, business: result.business, counts: result.counts },
      };
      const text = () => [
        `Milestone ${result.milestone} created from ${result.source}.`,
        ...result.items.map((item) => `+ ${item.mvp}  ${item.spec}${item.screens.length ? `  (${item.screens.join(", ")})` : ""}`),
        ...result.skipped.map((item) => `- ${item.mvp ?? item.title}  ${item.reason}`),
        result.business.length ? `${result.business.length} business item(s) kept only in MVP.md.` : "",
        result.phases ? "mockup-first: interface and server phases split in each spec." : "",
      ].filter(Boolean).join("\n");
      return { data, text, code: ExitCode.SUCCESS };
    }
    const { data, run, code } = await executeScriptCommand(milestonesImportMvpScriptDef, values, project);
    return { data: data as unknown as Record<string, unknown>, text: () => renderScriptText(milestonesImportMvpScriptDef, run, data.policy), code };
  },
};

/** Milestone sync with paths relative to the project, shared with MCP. */
export async function milestonesSync(project: string) {
  const result = await syncMilestones(project);
  return {
    index_path: relative(project, result.index_path),
    count: result.milestones.length,
    milestones: result.milestones.map((milestone) => ({ ...milestone, path: relative(project, milestone.path) })),
  };
}

const milestonesSyncCommand: Command = {
  name: "sync",
  description: "Rebuild the progress of specs/milestones/ and the index in specs.md from the specs and backlog.",
  longDescription: "Only the delimited derived blocks are rewritten; human content outside them is kept. A milestone cited by a spec but missing gets a skeleton.",
  options: [projectOption],
  examples: [`${bin} milestones sync`, `${bin} milestones sync --json`],
  run: async (ctx) => {
    const data = await milestonesSync(resolveProject(ctx.options.project));
    return {
      data,
      text: () => (data.count
        ? data.milestones.map((m) => `${m.id.padEnd(12)} ${m.completed_specs}/${m.total_specs} specs (${m.percent}%)  backlog ${m.backlog_items}`).join("\n")
        : `No milestone linked yet. Index updated: ${data.index_path}`),
    };
  },
};

export const milestonesCommands: Command[] = [milestonesSyncCommand, toCommand(milestonesImportMvpDef)];
