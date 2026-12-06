/**
 * Root of the command registry.
 *
 * Imports each command from `commands/` and builds the tree. Groups that
 * several specs extend (`specs`, `inbox`, `backlog`, `skills`) are built
 * from arrays exported by the file of each spec, so one spec never edits
 * another spec's file. A group with no subcommands is left out. The order
 * defines the display order in `--help` and in the OpenCLI description.
 */
import { manifest } from "../app/manifest.ts";
import { aboutCommand } from "./commands/about.ts";
import { configCommand } from "./commands/config.ts";
import { credentialsCommand } from "./commands/credentials.ts";
import { mcpCommand } from "./commands/mcp.ts";
import { createSkillCommand } from "./commands/skill.ts";
import { tuiCommand } from "./commands/tui.ts";
import { doctorCommand } from "./commands/doctor.ts";
import { createCompletionCommand } from "./commands/completion.ts";
import {
  backlogReadCommands,
  inboxReadCommands,
  progressCommand,
  scriptsCommand,
  specsReadCommands,
  statusCommand,
} from "./commands/project.ts";
import { backlogWriteCommands, inboxWriteCommands, specsV2Commands, specsWriteCommands, tasksCommands, tasksV2Commands } from "./commands/lifecycle.ts";
import { projectV2Commands } from "./commands/project-v2.ts";
import { timeCommands, timesheetCommand } from "./commands/time.ts";
import { agentsCommands } from "./commands/agents.ts";
import { commentsCommands } from "./commands/comments.ts";
import { serveCommand, serversCommands } from "./commands/serve.ts";
import { gateCommands, gateTopLevelCommands, gateV2Commands } from "./commands/gates.ts";
import { feedbackCommands, mockupCommands } from "./commands/mockup.ts";
import { storybookCommands } from "./commands/storybook.ts";
import { contextCommands } from "./commands/context.ts";
import { testingTopLevelCommands } from "./commands/testing.ts";
import { milestonesCommands } from "./commands/milestones.ts";
import { projectDocsCommands } from "./commands/project-docs.ts";
import { frameworkTopLevelCommands, skillsCommands } from "./commands/framework.ts";
import { specialistSuggestCommand } from "./commands/specialists.ts";
import { changelogCommands, releaseCommands } from "./commands/changelog.ts";
import { timelineCommand, traceCommands } from "./commands/timeline.ts";
import { findingsCommands } from "./commands/findings.ts";
import { herdrCommands } from "./commands/herdr.ts";
import { hermesCommands } from "./commands/hermes.ts";
import { backendCommands, compareCommand } from "./commands/compare.ts";
import { migrateGroup } from "./commands/migrate.ts";
import type { Command } from "./registry.ts";

/**
 * Hidden top-level aliases for the commands the previous CLI exposed at the
 * root (`specsfy transition`, `effort`), so existing scripts keep working.
 * Help and OpenCLI show only the `specs` form. `migrate` became the group of
 * `migrate v2` (spec 0043) and still runs `specs migrate` without a subcommand.
 */
function legacyAliases(): Command[] {
  return specsWriteCommands
    .filter((command) => ["transition", "effort"].includes(command.name))
    .map((command) => ({ ...command, hidden: true }));
}

/** Group command, or nothing when no spec contributed subcommands. */
function group(name: string, description: string, subcommands: readonly Command[]): Command[] {
  return subcommands.length ? [{ name, description, subcommands }] : [];
}

export const root: Command = {
  name: manifest.bin,
  description: manifest.description,
  subcommands: [
    tuiCommand,
    statusCommand,
    ...group("specs", "Read and change specs: list, show, create, transition, effort, repair, rename, review.", [...specsReadCommands, ...specsWriteCommands, ...specsV2Commands]),
    ...group("tasks", "Next task, checklist items, status and flag of the tasks of a spec.", [...tasksCommands, ...tasksV2Commands]),
    ...group("comments", "Comments on specs and documents, with review tasks R in the spec.", commentsCommands),
    ...group("inbox", "Captures in specs/inbox/: list, capture and process.", [...inboxReadCommands, ...inboxWriteCommands]),
    ...group("backlog", "Backlog items in specs/backlog/.", [...backlogReadCommands, ...backlogWriteCommands]),
    progressCommand,
    ...group("project", "Flow, phase and stack of a v2 project (.specsfy/project.json).", projectV2Commands),
    ...group("time", "Time entries of tasks, stages and scopes.", timeCommands),
    timesheetCommand,
    ...group("agents", "Agent, model and effort by kind of work (.specsfy/agents.json).", agentsCommands),
    ...group("changelog", "Project changelog: .specsfy/changelog.json and the root CHANGELOG.md.", changelogCommands),
    ...group("release", "Versions of the project: plan, cut, list, show and target. Never pushes or publishes.", releaseCommands),
    timelineCommand,
    ...group("trace", "Chain of links MVP → backlog → spec → tasks → version.", traceCommands),
    ...group("hermes", "Hermes agents of the project: list, status, install, update and remove (spec 0042).", hermesCommands),
    ...group("findings", "Findings of the Hermes agents: list, show, add, run, approve, dismiss and resolve.", findingsCommands),
    ...group("herdr", "Herdr tabs of the project: layout, sync and show.", herdrCommands),
    serveCommand,
    ...group("servers", "Project servers (panel, mockup, storybook, app): list, start, stop, restart, logs.", serversCommands),
    ...legacyAliases(),
    migrateGroup(specsWriteCommands.find((command) => command.name === "migrate")!),
    ...group("mockup", "Mockup of the application: kit, routes, validation and approval (spec 0033).", mockupCommands),
    ...group("feedback", "Suggestions collected by the mockup bar, with review tasks R in the spec.", feedbackCommands),
    ...group("storybook", "Storybook of the components: setup, scan, scaffold and approval (spec 0034).", storybookCommands),
    ...group("backend", "Backend phase: the server contract fixed by the mockup (spec 0035).", backendCommands),
    compareCommand,
    ...group("gate", "Run one Specsfy gate on a spec. Exit code 10 means the gate found problems.", [...gateCommands, ...gateV2Commands]),
    ...gateTopLevelCommands,
    ...testingTopLevelCommands,
    ...group("context", "Project context files: setup, stack, rules, database, interface.", contextCommands),
    ...group("milestones", "Milestones of the project.", milestonesCommands),
    ...group("docs", "Project documentation generated from the specs.", projectDocsCommands),
    ...frameworkTopLevelCommands,
    ...group("skills", "Specsfy skills of the project: list, detect, install, remove, update, suggest.", [...skillsCommands, specialistSuggestCommand]),
    ...group("specialists", "Specialists for a spec.", [specialistSuggestCommand]),
    scriptsCommand,
    aboutCommand,
    configCommand,
    credentialsCommand,
    mcpCommand,
    createSkillCommand(() => root),
    doctorCommand,
    createCompletionCommand(() => root),
  ],
  examples: [
    `${manifest.bin}`,
    `${manifest.bin} status`,
    `${manifest.bin} specs list --json`,
    `${manifest.bin} progress --watch`,
    `${manifest.bin} mcp`,
    `${manifest.bin} --skill`,
  ],
};
