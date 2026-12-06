/**
 * `migrate v2` (spec 0043): moves a v1 project to v2 with one command.
 *
 * The native definition is shared with the MCP tool `migrate_v2`. In the
 * CLI the command shows the plan and asks for confirmation; `--yes` skips
 * it and `--check` only prints the plan, exiting 10 when something would
 * change. The tool writes only with `yes: true`; with `check: true` it
 * reads. The `migrate` group keeps the hidden v1 alias: without a
 * subcommand it runs `specs migrate`, as before.
 */
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { error } from "../../app/errors.ts";
import { resolveProject } from "../../core/project.ts";
import { applyMigration, planMigration, publicPlan, type MigrationItem, type MigrationPlan } from "../../domain/v2/migrate-v1.ts";
import { FLOWS } from "../../domain/v2/project-file.ts";
import { projectOption, toCommand, type NativeProjectCommandDef } from "../../engine/script-command.ts";
import { confirm } from "../input.ts";
import type { Command, Context, Result } from "../registry.ts";

const bin = manifest.bin;

function line(entry: MigrationItem, extra = ""): string {
  return `  ${entry.action.padEnd(8)} ${entry.path.padEnd(52)} ${entry.reason}${extra}`;
}

/** Text of a migration plan, as `migrate v2` prints it. */
export function migrationPlanText(plan: Omit<MigrationPlan, "writes">): string {
  const lines = [`Migration of ${plan.root} to v2 (${plan.flow} flow)`, "", "Project and agents"];
  lines.push(line(plan.project), line(plan.agents));
  lines.push("", `Specs (${plan.specs.length})`);
  if (!plan.specs.length) lines.push("  (no spec)");
  for (const spec of plan.specs) {
    const facts = [
      `${spec.tasks.done}/${spec.tasks.total} done`,
      spec.milestones.length ? spec.milestones.join(",") : null,
      spec.mvp.length ? spec.mvp.join(",") : null,
      spec.release ? `v${spec.release}` : null,
      spec.time ? `${spec.time} suggested time` : null,
      spec.phases ? "phases block" : null,
    ].filter(Boolean).join("; ");
    lines.push(line(spec, ` (${facts})`));
  }
  lines.push("", "Changelog and versions", line(plan.changelog));
  for (const link of plan.releases) lines.push(line({ action: link.action, path: `spec ${link.spec}${link.version ? ` → v${link.version}` : ""}`, reason: link.reason }));
  lines.push("", "MCP of the four agents", ...plan.mcp.map((entry) => line(entry)));
  if (plan.skills.length) {
    lines.push("", "Skills (the migrator does not install skills)");
    for (const entry of plan.skills) lines.push(`  missing  ${entry.folder}: ${entry.missing.length} (${entry.missing.slice(0, 4).join(", ")}${entry.missing.length > 4 ? ", …" : ""}); run "${entry.command}"`);
  }
  if (plan.warnings.length) lines.push("", "Warnings", ...plan.warnings.map((warning) => `  ! ${warning}`));
  lines.push("", `${plan.totals.create} to create, ${plan.totals.update} to update, ${plan.totals.current} current, ${plan.totals.skip} skipped.`);
  lines.push(plan.needed ? "Nothing is deleted; spec.md stays as it is." : "The project is already migrated.");
  return lines.join("\n");
}

function flag(value: unknown): boolean {
  return value === true || value === "true";
}

export const migrateV2Def: NativeProjectCommandDef = {
  name: "v2",
  tool: "migrate_v2",
  description: "Migrate a v1 project to v2: project.json, agents.json, spec.json of every spec, changelog, versions and the MCP of the four agents.",
  longDescription:
    "Shows the plan and asks for confirmation; --yes skips it. Without a terminal and without --yes it prints the plan and exits with 2, asking for --yes or --check. --check only shows the plan and exits with 10 when something would change, 0 when the project is migrated. " +
    "It runs as many times as needed: a second run changes nothing. Nothing is deleted and spec.md is not rewritten, except for the phases block of open specs in the mockup-first flow. " +
    "A failure restores every file the run wrote. The MCP tool writes only with yes: true; with check: true it only reads.",
  effect: "write",
  exitCodes: [ExitCode.GATE_FAILED, ExitCode.NOT_FOUND, ExitCode.USAGE, ExitCode.INTERRUPTED],
  params: [
    { name: "flow", kind: "option", values: FLOWS, placeholder: "flow", description: "Flow of the new .specsfy/project.json (default classic). A project.json already present keeps its flow." },
    { name: "time-from-git", kind: "flag", description: "Suggest one time entry per completed task from the Git commits (source suggested)." },
    { name: "check", kind: "flag", description: "Only show the plan; exit 10 when something would change." },
    { name: "yes", kind: "flag", description: "Apply without asking. Required by the MCP tool to write." },
  ],
  examples: [`${bin} migrate v2 --check`, `${bin} migrate v2 --yes`, `${bin} migrate v2 --flow mockup-first --time-from-git --yes`],
  async execute(project, values) {
    const options = { flow: values.flow, timeFromGit: flag(values["time-from-git"]) };
    const plan = await planMigration(project, options);
    if (flag(values.check) || !flag(values.yes)) {
      const data = { ...publicPlan(plan), applied: false, written: [] as string[] };
      return { data, text: () => migrationPlanText(plan), code: flag(values.check) && plan.needed ? ExitCode.GATE_FAILED : ExitCode.SUCCESS };
    }
    const result = await applyMigration(plan);
    const after = await planMigration(project, { flow: plan.flow, timeFromGit: options.timeFromGit });
    return {
      data: { ...publicPlan(plan), applied: result.applied, written: result.written, remaining: after.needed },
      text: () => result.applied
        ? [migrationPlanText(plan), "", `Migrated: ${result.written.length} file(s) written.`, after.needed ? `Something is still pending; run "${bin} migrate v2 --check".` : `Check with "${bin} migrate v2 --check" (exit 0).`].join("\n")
        : migrationPlanText(plan),
    };
  },
};

const base = toCommand(migrateV2Def);

/** `migrate v2` with the confirmation of the CLI. */
export const migrateV2Command: Command = {
  ...base,
  interactive: true,
  run: async (ctx: Context): Promise<Result> => {
    if (ctx.options.check === true || ctx.options.yes === true) return base.run!(ctx);
    const project = resolveProject(ctx.options.project);
    const plan = await planMigration(project, { flow: ctx.options.flow, timeFromGit: ctx.options["time-from-git"] === true });
    if (!plan.needed) return { data: { ...publicPlan(plan), applied: false, written: [] }, text: () => migrationPlanText(plan) };
    ctx.stderr(migrationPlanText(plan));
    if (!process.stdin.isTTY) {
      throw error.usage(`No terminal to confirm the migration. Pass --yes to apply it ("${bin} migrate v2 --yes") or --check to only see the plan.`, { needed: true, totals: plan.totals });
    }
    if (!(await confirm("Apply the migration?", false))) throw error.interrupted("Migration cancelled. Pass --yes to confirm without a terminal, or --check to only see the plan.");
    return base.run!({ ...ctx, options: { ...ctx.options, yes: true } });
  },
};

/**
 * The `migrate` group. With `v2` it migrates the project; without a
 * subcommand it keeps the v1 alias of `specs migrate` (`legacy`).
 */
export function migrateGroup(legacy: Command): Command {
  return {
    name: "migrate",
    description: "Migrate the project: v2 moves a v1 project to v2 (without a subcommand, the v1 alias of specs migrate).",
    longDescription: legacy.description,
    options: [projectOption],
    subcommands: [migrateV2Command],
    examples: [`${bin} migrate v2 --check`, `${bin} migrate v2 --yes`],
    run: legacy.run,
  };
}

/** Definitions shared with the MCP tools. */
export const migrateToolDefs: readonly NativeProjectCommandDef[] = [migrateV2Def];
