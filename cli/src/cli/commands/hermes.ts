/**
 * Hermes agents of the project (spec 0042):
 * `hermes list|status|install|update|remove`.
 *
 * `list` and `status` are native definitions; `status` is also the MCP tool
 * `hermes_status`. `install`, `update` and `remove` change profiles outside
 * the project (in `~/.hermes/`), so they are CLI only: they show the plan,
 * ask for confirmation (`--yes` skips it) and then call Hermes. Without
 * Hermes on the machine they print the official install command and exit
 * with zero, changing nothing.
 */
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { error } from "../../app/errors.ts";
import { resolveProject } from "../../core/project.ts";
import {
  HERMES_AGENTS,
  hermesCatalog,
  hermesPlan,
  hermesStatus,
  installProfiles,
  removeProfiles,
  type HermesActionResult,
  type HermesPlan,
} from "../../domain/v2/hermes.ts";
import { projectOption, toCommand, type NativeProjectCommandDef } from "../../engine/script-command.ts";
import { confirm } from "../input.ts";
import type { Command, Context, Result } from "../registry.ts";

const bin = manifest.bin;

/** Plan as text, shown before the confirmation. */
export function planText(plan: HermesPlan): string {
  const verb = plan.action === "install" ? "Install" : plan.action === "update" ? "Update" : "Remove";
  return [
    `${verb} Hermes profiles of ${plan.project} (framework ${plan.version})`,
    `Hermes\t${plan.hermes.available ? `${plan.hermes.version ?? "?"} (${plan.hermes.bin})` : "not found"}`,
    `Workdir\t${plan.root}`,
    ...plan.profiles.map((profile) => [
      `  ${profile.profile}${profile.installed ? ` (installed ${profile.installedVersion})` : ""}`,
      ...(plan.action === "remove" ? [] : profile.checklists.map((item) => `      cron ${item.job}\t${item.schedule}\t${item.skill}`)),
    ].join("\n")),
  ].join("\n");
}

function resultText(result: HermesActionResult): string {
  if (!result.executed) return `Hermes is not installed. Install it with:\n  ${result.plan.installCommand}\nNothing was changed.`;
  if (!result.outcomes.length) return "No profiles to change.";
  return [
    ...result.outcomes.map((item) => `${item.ok ? "✓" : "✗"} ${item.profile}${item.ok ? "" : `: ${item.message}`}`),
    `Recorded in ${result.file}.`,
    ...(result.plan.action === "remove" ? [] : ["Cron jobs arrive paused: hermes -p <profile> cron list, then cron resume <id>."]),
  ].join("\n");
}

function actionCommand(action: HermesPlan["action"], description: string, longDescription: string): Command {
  return {
    name: action,
    description,
    longDescription,
    options: [
      { name: "--agents", argument: { name: "list" }, description: `Agents to ${action}, comma-separated. Default: ${action === "install" ? "all seven" : "the installed ones"} (${HERMES_AGENTS.join(", ")}).` },
      { name: "--yes", aliases: ["-y"], description: "Skip the confirmation." },
      projectOption,
    ],
    exitCodes: [ExitCode.INTERRUPTED],
    interactive: true,
    examples: [`${bin} hermes ${action}`, `${bin} hermes ${action} --agents seguranca,specs --yes`],
    run: async (ctx: Context): Promise<Result> => {
      const root = resolveProject(ctx.options.project);
      const plan = await hermesPlan(root, action, ctx.options.agents);
      if (!plan.hermes.available) {
        const result: HermesActionResult = { plan, executed: false, outcomes: [], file: "" };
        return { data: { ...result }, text: () => resultText(result) };
      }
      if (!plan.profiles.length) {
        const result: HermesActionResult = { plan, executed: false, outcomes: [], file: "" };
        return { data: { ...result }, text: () => "No profiles to change." };
      }
      if (ctx.options.yes !== true) {
        ctx.stderr(planText(plan));
        if (!(await confirm("Proceed?", false))) throw error.interrupted("Operation cancelled. Pass --yes to confirm without a terminal.");
      }
      const result = action === "remove" ? await removeProfiles(root, plan) : await installProfiles(root, plan, { force: action === "update" });
      const failed = result.outcomes.some((item) => !item.ok);
      return { data: { ...result }, text: () => resultText(result), code: failed ? ExitCode.GENERIC_ERROR : undefined };
    },
  };
}

export const hermesListDef: NativeProjectCommandDef = {
  name: "list",
  tool: "hermes_list",
  description: "List the Hermes agents the framework ships, with their purpose, checklist and skills.",
  effect: "read",
  exitCodes: [],
  params: [],
  examples: [`${bin} hermes list`],
  async execute() {
    const catalog = hermesCatalog();
    return {
      data: { ...catalog },
      text: () => catalog.agents.map((agent) => `${agent.name}\t${agent.checklists.map((item) => `${item.id} ${item.schedule}`).join(", ")}\t${agent.description}`).join("\n"),
    };
  },
};

export const hermesStatusDef: NativeProjectCommandDef = {
  name: "status",
  tool: "hermes_status",
  description: "Show the Hermes profiles of the project: installed version, outdated flag, last run of each checklist and open findings.",
  longDescription: "Reads .specsfy/hermes.json and .specsfy/findings.json and asks Hermes for its version.",
  effect: "read",
  exitCodes: [],
  params: [],
  examples: [`${bin} hermes status`, `${bin} hermes status --json`],
  async execute(project) {
    const data = await hermesStatus(project);
    return {
      data: { ...data },
      text: () => [
        `Project\t${data.project}`,
        `Hermes\t${data.hermes.available ? data.hermes.version ?? "?" : "not found"}`,
        `Framework\t${data.frameworkVersion}`,
        "",
        ...data.agents.map((agent) => {
          const runs = agent.checklists.map((item) => `${item.id}: ${item.lastRun ? `${item.lastRun.at} (${item.lastRun.findings} findings)` : "never"}`).join(", ");
          const state = agent.installed ? `${agent.version}${agent.outdated ? " outdated" : ""}` : "not installed";
          return `${agent.profile}\t${state}\t${runs}\topen ${agent.openFindings}`;
        }),
      ].join("\n"),
    };
  },
};

/** `hermes` subcommands, in display order. */
export const hermesCommands: Command[] = [
  toCommand(hermesListDef),
  toCommand(hermesStatusDef),
  actionCommand("install", "Install the Hermes agents of the project as profiles <project>-<agent>, after showing the plan.", "Renders each distribution from the embedded templates in a temporary folder and runs hermes profile install <folder> --name <profile> --yes. Without Hermes it prints the official install command and changes nothing."),
  actionCommand("update", "Bring the installed Hermes profiles to the framework version, keeping memory and user data.", "Reinstalls each distribution with hermes profile install --force, which preserves memories, sessions, .env and the cron paused state."),
  actionCommand("remove", "Remove Hermes profiles of the project with hermes profile delete, after confirmation.", "Deletes the profile with its memory and sessions; .specsfy/findings.json stays."),
];

/** Definitions exposed as MCP tools (spec 0042 surface). */
export const hermesToolDefs: readonly NativeProjectCommandDef[] = [hermesStatusDef];
