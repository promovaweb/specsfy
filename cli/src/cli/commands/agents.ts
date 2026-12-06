/**
 * Agents by kind of work (spec 0029): `agents show|set|unset|override|resolve|init`.
 * Native definitions shared with the MCP tools `agents_show`, `agents_set`,
 * `agents_override` and `agents_resolve`. An unknown role exits with USAGE
 * (2) and lists the accepted roles.
 */
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { resolveSpecPath } from "../../core/project.ts";
import { initAgents, resolveAgent, ROLES, setOverride, setRole, showAgents, unsetRole } from "../../domain/v2/agents-file.ts";
import { toCommand, type NativeProjectCommandDef, type ScriptParam } from "../../engine/script-command.ts";
import { table } from "../format.ts";

const bin = manifest.bin;
const agentParam: ScriptParam = { name: "agent", kind: "option", placeholder: "agent", description: "Agent: claude-code, codex, antigravity-cli, opencode, or any name with --command." };
const modelParam: ScriptParam = { name: "model", kind: "option", placeholder: "model", description: "Model name, free text (not validated)." };
const effortParam: ScriptParam = { name: "effort", kind: "option", placeholder: "effort", description: "Reasoning effort, such as low, medium or high." };
const commandParam: ScriptParam = { name: "command", kind: "option", placeholder: "text", description: "Launch command, required for an agent outside the known list." };

export const agentsShowDef: NativeProjectCommandDef = {
  name: "show",
  tool: "agents_show",
  description: "List each role with agent, model, effort and launch command, plus the exceptions.",
  longDescription: "Without .specsfy/agents.json every role resolves to the agent running the binary (source current). Launch commands carry no permission flags.",
  effect: "read",
  exitCodes: [],
  params: [],
  examples: [`${bin} agents show`, `${bin} agents show --json`],
  async execute(project) {
    const data = await showAgents(project);
    return {
      data: { ...data },
      text: () => [
        table(data.roles.map((role): [string, string] => [role.role, `${role.agent}${role.model ? ` · ${role.model}` : ""}${role.effort ? ` · ${role.effort}` : ""}  ${role.command}  (${role.source})`])),
        ...data.overrides.map((item) => `override\t${item.spec}${item.task ? `/${item.task}` : ""}\t${item.role}\t${item.agent}${item.model ? ` · ${item.model}` : ""}`),
      ].join("\n"),
    };
  },
};

export const agentsSetDef: NativeProjectCommandDef = {
  name: "set",
  tool: "agents_set",
  description: "Assign an agent, model and effort to a role in .specsfy/agents.json.",
  effect: "write",
  exitCodes: [],
  params: [
    { name: "role", kind: "positional", required: true, values: ROLES, description: `Role: ${ROLES.join(", ")}.` },
    { ...agentParam, required: true },
    modelParam,
    effortParam,
    commandParam,
  ],
  examples: [`${bin} agents set code --agent claude-code --model claude-opus-5-5 --effort medium`, `${bin} agents set documentation --agent codex --model gpt-6-sol`],
  async execute(project, values) {
    const data = await setRole(project, values.role, values);
    return { data: { ...data }, text: `${data.role}\t${data.agent}\t${data.command}` };
  },
};

export const agentsUnsetDef: NativeProjectCommandDef = {
  name: "unset",
  tool: "agents_unset",
  description: "Remove the assignment of a role, which then resolves to the running agent.",
  effect: "write",
  exitCodes: [],
  params: [{ name: "role", kind: "positional", required: true, values: ROLES, description: `Role: ${ROLES.join(", ")}.` }],
  examples: [`${bin} agents unset review`],
  async execute(project, values) {
    const data = await unsetRole(project, values.role);
    return { data: { ...data }, text: `${data.role}\t${data.removed ? "removed" : "not set"}` };
  },
};

export const agentsOverrideDef: NativeProjectCommandDef = {
  name: "override",
  tool: "agents_override",
  description: "Record (or with --remove delete) the exception of a spec or task: role, agent and model.",
  longDescription: "A task exception wins over a spec exception, which wins over the role. A spec exception applies to the work of its --role in that spec.",
  effect: "write",
  exitCodes: [],
  params: [
    { name: "spec", kind: "spec", required: true, description: "Spec number, folder name or slug." },
    { name: "task", kind: "positional", description: "Task ID, such as T003. Omit for a spec exception." },
    { name: "role", kind: "option", values: ROLES, placeholder: "role", description: "Role of the work. Required unless --remove." },
    agentParam,
    modelParam,
    effortParam,
    commandParam,
    { name: "remove", kind: "flag", description: "Delete the exception of this spec or task." },
  ],
  examples: [`${bin} agents override 0007 T003 --role interface --agent antigravity-cli --model gemini-4-neon-high`, `${bin} agents override 0007 T003 --remove`],
  async execute(project, values) {
    const data = await setOverride(project, { ...values, spec: String(values.spec), task: values.task as string | undefined, remove: values.remove === true || values.remove === "true" });
    return { data: { ...data }, text: data.override ? `${data.spec}${data.task ? `/${data.task}` : ""}\t${data.override.role}\t${data.override.agent}` : `${data.spec}${data.task ? `/${data.task}` : ""}\t${data.removed ? "removed" : "no exception"}` };
  },
};

export const agentsResolveDef: NativeProjectCommandDef = {
  name: "resolve",
  tool: "agents_resolve",
  description: "Tell who should execute a spec or task: role, agent, model and launch command.",
  longDescription:
    "The task role comes from spec.json (tasks.<id>.role) or is deduced: interface phase or [UI] → interface, [TEST] → tests, [DOC] → documentation, R tasks → review, others → code. " +
    "Without a task the role is specification. The binary never starts the agent.",
  effect: "read",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "spec", kind: "spec", required: true, description: "Spec number, folder name, slug or path." },
    { name: "task", kind: "positional", description: "Task ID, such as T003." },
    { name: "role", kind: "option", values: ROLES, placeholder: "role", description: "Force the role instead of reading or deducing it." },
  ],
  examples: [`${bin} agents resolve 0007 T003`, `${bin} agents resolve 0007 --json`],
  async execute(project, values) {
    const specPath = await resolveSpecPath(project, String(values.spec));
    const data = await resolveAgent(project, { specPath, task: values.task as string | undefined, role: values.role });
    return { data: { ...data }, text: `${data.role}\t${data.agent}${data.model ? ` · ${data.model}` : ""}\t${data.command}\t(${data.source})` };
  },
};

export const agentsInitDef: NativeProjectCommandDef = {
  name: "init",
  tool: "agents_init",
  description: "Create .specsfy/agents.json with every role assigned to one agent (default: the running agent).",
  effect: "write",
  exitCodes: [],
  params: [agentParam, modelParam, effortParam, { name: "force", kind: "flag", description: "Overwrite roles already set." }],
  examples: [`${bin} agents init`, `${bin} agents init --agent claude-code --model claude-opus-5-5 --effort medium`],
  async execute(project, values) {
    const data = await initAgents(project, { ...values, force: values.force === true || values.force === "true" });
    return { data: { ...data }, text: `${data.file}\t${data.roles.length ? `set ${data.roles.join(", ")}` : "every role already set"}` };
  },
};

/** Definitions in display order. */
export const agentsDefs: readonly NativeProjectCommandDef[] = [agentsShowDef, agentsSetDef, agentsUnsetDef, agentsOverrideDef, agentsResolveDef, agentsInitDef];
/** Definitions exposed as MCP tools (spec 0029 surface). */
export const agentsToolDefs: readonly NativeProjectCommandDef[] = [agentsShowDef, agentsSetDef, agentsOverrideDef, agentsResolveDef];
export const agentsCommands = agentsDefs.map(toCommand);
