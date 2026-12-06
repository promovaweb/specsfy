/**
 * Project flow and phase commands (spec 0026): `project init`, `project show`
 * and `project phase`. Each one is a `NativeProjectCommandDef`, so the same
 * definition builds the CLI command and the MCP tool (`project_init`,
 * `project_show`, `project_phase`, registered in `src/mcp/tools/project-v2.ts`).
 * A phase change whose conditions fail exits with GATE_FAILED (10) unless
 * `--force --reason` records the exception.
 */
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { BACKENDS, changePhase, FLOWS, initProject, MVP_MODES, ORIGINS, PHASES, showProject, type ProjectView } from "../../domain/v2/project-file.ts";
import { toCommand, type NativeProjectCommandDef } from "../../engine/script-command.ts";
import { blocks, color, section, table } from "../format.ts";

const bin = manifest.bin;

/** Text rendering of `project show`. */
export function renderProject(view: ProjectView): string {
  const rows: Array<[string, string]> = [
    ["Name", view.name + (view.nameSource === "folder" ? " (folder name)" : "")],
    ["Flow", view.flow + (view.exists ? "" : " (no .specsfy/project.json)")],
    ["Phase", view.phase ?? "none"],
  ];
  if (view.exists) {
    rows.push(["Origin", view.origin ?? "not set"]);
    rows.push(["Stack", [view.stack.backend, view.stack.frontend, view.stack.styling].filter(Boolean).join(" · ") || "not set"]);
    if (view.stack.kits.length) rows.push(["Kits", view.stack.kits.join(", ")]);
    rows.push(["MVP", `${view.mvp.mode}${view.mvp.completedAt ? `, completed ${view.mvp.completedAt}` : ""}`]);
    rows.push(["Mockup", view.mockup.approvedAt ? `approved ${view.mockup.approvedAt}` : "not approved"]);
  }
  const parts = [`${color.strong("Project")} ${view.path}`, table(rows)];
  if (view.next.phase) {
    parts.push(section(`Next phase: ${view.next.phase}`) + "\n" + view.next.conditions.map((item) => `  ${item.ok ? "✓" : "✗"} ${item.message}`).join("\n"));
  } else if (view.flow === "classic") parts.push(color.dim("The classic flow has no phases: the v1 cycle applies."));
  return blocks(...parts);
}

export const projectInitDef: NativeProjectCommandDef = {
  name: "init",
  tool: "project_init",
  description: "Create .specsfy/project.json with the flow, origin and stack of the project.",
  longDescription:
    "The mockup-first flow starts in the mvp phase (or specification when --mvp skipped) with the Laravel, Inertia, React and Tailwind stack. " +
    "Refuses when the file already exists. Without the file the project runs the classic flow of v1.",
  effect: "write",
  exitCodes: [],
  params: [
    { name: "flow", kind: "option", values: FLOWS, placeholder: "flow", description: "classic or mockup-first (default mockup-first)." },
    { name: "backend", kind: "option", values: BACKENDS, placeholder: "stack", description: "Backend stack: laravel-php (default for mockup-first), laravel-go or laravel-rust." },
    { name: "origin", kind: "option", values: ORIGINS, placeholder: "origin", description: "new (default) or existing, for a system that already has code." },
    { name: "mvp", kind: "option", values: MVP_MODES, placeholder: "mode", description: "MVP stage: interview, code (from the existing code) or skipped." },
    { name: "name", kind: "option", placeholder: "name", description: "Display name of the project in the panel and in project show. Defaults to the folder name." },
  ],
  examples: [`${bin} project init --flow mockup-first --backend laravel-php`, `${bin} project init --origin existing --mvp code --json`, `${bin} project init --name "Clínica Bem-Estar"`],
  async execute(project, values) {
    const data = await initProject(project, values);
    return { data: { ...data }, text: `Created ${data.path}\tflow ${data.flow}\tphase ${data.phase ?? "none"}${data.name ? `\tname ${data.name}` : ""}` };
  },
};

export const projectShowDef: NativeProjectCommandDef = {
  name: "show",
  tool: "project_show",
  description: "Show the flow, phase and stack of the project and what is missing for the next phase.",
  effect: "read",
  exitCodes: [],
  params: [],
  examples: [`${bin} project show`, `${bin} project show --json`],
  async execute(project) {
    const data = await showProject(project);
    return { data: { ...data }, text: () => renderProject(data) };
  },
};

export const projectPhaseDef: NativeProjectCommandDef = {
  name: "phase",
  tool: "project_phase",
  description: "Move the project to a phase when its conditions pass; --force --reason records an exception.",
  longDescription:
    `Order: ${PHASES.join(" → ")}. One step forward is accepted when the conditions pass: MVP completed or skipped, a spec with the Definition Gate passed, ` +
    "the mockup approved (mockup.approvedAt), every spec complete. Any other move, or failing conditions, exits with code 10 unless --force is given with --reason; " +
    "the history records who moved, when and why.",
  effect: "write",
  exitCodes: [ExitCode.GATE_FAILED],
  params: [
    { name: "phase", kind: "positional", values: PHASES, required: true, description: "Destination phase." },
    { name: "force", kind: "flag", description: "Record the change even when the conditions fail. Requires --reason." },
    { name: "reason", kind: "option", placeholder: "text", description: "Motive of a forced change, written to the history." },
  ],
  examples: [`${bin} project phase specification`, `${bin} project phase backend --force --reason "Approved in the meeting"`],
  async execute(project, values) {
    const data = await changePhase(project, values.phase, { force: values.force === true || values.force === "true", reason: values.reason });
    return { data: { ...data }, text: `${data.from ?? "none"} → ${data.to}${data.forced ? " (forced)" : ""}` };
  },
};

/** Definitions shared with MCP, in registration order. */
export const projectV2Defs: readonly NativeProjectCommandDef[] = [projectShowDef, projectPhaseDef, projectInitDef];
export const projectV2Commands = projectV2Defs.map(toCommand);
