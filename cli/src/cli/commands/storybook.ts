/**
 * Storybook commands (spec 0034): `storybook init|scan|scaffold|approve|
 * revoke` and the gate definition `gate storybook`.
 *
 * Native definitions shared with the MCP tools `storybook_scan`,
 * `storybook_scaffold`, `storybook_approve` and `gate_storybook`. The
 * approvals live in `.specsfy/storybook.json` with the hash of the
 * component and of the story; any change reopens them.
 */
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { approveComponent, initStorybook, revokeComponent, scaffoldComponent, scanStorybook, storybookGate, type ComponentView } from "../../domain/v2/storybook.ts";
import { toCommand, type NativeProjectCommandDef } from "../../engine/script-command.ts";

const bin = manifest.bin;

function componentLine(view: ComponentView): string {
  const stories = view.hasStory ? view.stories.join(",") || "(no stories)" : "(no story file)";
  const revoked = view.approval === "revoked" ? `\trevoked by ${view.revokedBy} at ${view.revokedAt}` : "";
  return `${view.component}\t${view.approval}\t${stories}${view.missing.length ? `\tmissing: ${view.missing.join(",")}` : ""}${revoked}`;
}

export const storybookInitDef: NativeProjectCommandDef = {
  name: "init",
  tool: "storybook_init",
  description: "Configure Storybook for React with Vite and Tailwind: .storybook/main.ts, preview.tsx and package.json.",
  longDescription: "Creates .storybook/main.ts and .storybook/preview.tsx (application CSS, light and dark themes) when missing and adds the Storybook packages and the storybook script to package.json. It does not install packages: run npm install. --dry-run shows the plan.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ name: "dry-run", kind: "flag", description: "Show the plan without writing anything." }],
  examples: [`${bin} storybook init --dry-run`, `${bin} storybook init`],
  async execute(project, values) {
    const data = await initStorybook(project, { dryRun: values["dry-run"] === true || values["dry-run"] === "true" });
    return {
      data: { ...data },
      text: () => [
        data.dryRun ? "Plan (dry run, nothing written):" : "Storybook configured:",
        ...data.files.map((file) => `  ${file.action}\t${file.path}`),
        ...data.dependencies.map((item) => `  add\t${item.name}@${item.version} (dev)`),
        ...data.scripts.map((item) => `  script\t${item.name}: ${item.command}`),
        ...(data.next.length ? [`Next: ${data.next.join(", then ")}`] : []),
      ].join("\n"),
    };
  },
};

export const storybookScanDef: NativeProjectCommandDef = {
  name: "scan",
  tool: "storybook_scan",
  description: "List the components of resources/js/components/ with their stories, missing stories and approval state.",
  longDescription: "Reads the story files by text analysis (export const X: Story), without running Storybook. approval is approved, stale (changed after the approval), pending or no-story.",
  effect: "read",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [],
  examples: [`${bin} storybook scan`, `${bin} storybook scan --json`],
  async execute(project) {
    const components = await scanStorybook(project);
    const count = (state: string) => components.filter((view) => view.approval === state).length;
    return {
      data: { count: components.length, approved: count("approved"), stale: count("stale"), pending: count("pending"), noStory: count("no-story"), components },
      text: () => (components.length ? components.map(componentLine).join("\n") : "No components in resources/js/components/."),
    };
  },
};

export const storybookScaffoldDef: NativeProjectCommandDef = {
  name: "scaffold",
  tool: "storybook_scaffold",
  description: "Create the initial story of a component next to it (<name>.stories.tsx).",
  longDescription: "One story per variant declared in the props (variant, size, tone) plus Empty, Loading and Error when the component shows those states. The implementation skill completes the args.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ name: "component", kind: "positional", required: true, description: "Component path, file name or name, such as customer-card or CustomerCard." }],
  examples: [`${bin} storybook scaffold customer-card`],
  async execute(project, values) {
    const data = await scaffoldComponent(project, String(values.component));
    return { data: { ...data }, text: () => `Created ${data.story}: ${data.stories.join(", ")}` };
  },
};

export const storybookApproveDef: NativeProjectCommandDef = {
  name: "approve",
  tool: "storybook_approve",
  description: "Approve the stories of a component; the hash of the component and of the story is recorded.",
  longDescription: "Refused without story or without the minimum stories. Any later change in the component or the story reopens the approval.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "component", kind: "positional", required: true, description: "Component path, file name or name." },
    { name: "spec", kind: "option", placeholder: "spec", description: "Spec that created or changed the component." },
    { name: "by", kind: "option", placeholder: "name", description: "Who approves. Defaults to the running agent." },
  ],
  examples: [`${bin} storybook approve customer-card --spec 0004 --by luiz`],
  async execute(project, values) {
    const view = await approveComponent(project, String(values.component), { by: values.by as string | undefined, spec: values.spec as string | undefined });
    return { data: { ...view }, text: () => componentLine(view) };
  },
};

export const storybookRevokeDef: NativeProjectCommandDef = {
  name: "revoke",
  tool: "storybook_revoke",
  description: "Revoke the approval of a component, asking for a new review; the state becomes revoked, with who and when.",
  longDescription: "storybook.json records revokedAt and revokedBy until a new approval; the API, the panel and the TUI show the revoked state and gate storybook fails on it.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "component", kind: "positional", required: true, description: "Component path, file name or name." },
    { name: "by", kind: "option", placeholder: "name", description: "Who revokes. Defaults to the running agent." },
  ],
  examples: [`${bin} storybook revoke customer-card`, `${bin} storybook revoke customer-card --by luiz`],
  async execute(project, values) {
    const view = await revokeComponent(project, String(values.component), { by: values.by as string | undefined });
    return { data: { ...view }, text: () => componentLine(view) };
  },
};

export const gateStorybookDef: NativeProjectCommandDef = {
  name: "storybook",
  tool: "gate_storybook",
  description: "Check that the components of a spec have a story, the minimum stories and a valid approval.",
  longDescription: "The components of the spec are the paths and names quoted in spec.md plus the approvals recorded for it. Runs always in the mockup-first flow; in classic only when the project has Storybook. Exit code 10 means the gate found problems.",
  effect: "read",
  exitCodes: [ExitCode.GATE_FAILED, ExitCode.NOT_FOUND],
  params: [{ name: "spec", kind: "spec", required: true, description: "Spec number, folder name, slug or path." }],
  examples: [`${bin} gate storybook 0004`, `${bin} gate storybook 0004 --json`],
  async execute(project, values) {
    const data = await storybookGate(project, String(values.spec));
    return {
      data: { ...data },
      code: data.ok ? ExitCode.SUCCESS : ExitCode.GATE_FAILED,
      text: () => [data.ok ? `✓ passed: ${data.message}` : `✗ failed: ${data.message}`, ...data.problems.map((problem) => `✗ ${problem.message}`)].join("\n"),
    };
  },
};

/** `storybook` subcommands, in display order. */
export const storybookDefs: readonly NativeProjectCommandDef[] = [storybookInitDef, storybookScanDef, storybookScaffoldDef, storybookApproveDef, storybookRevokeDef];
/** Definitions exposed as MCP tools (spec 0034 surface). */
export const storybookToolDefs: readonly NativeProjectCommandDef[] = [storybookScanDef, storybookScaffoldDef, storybookApproveDef, gateStorybookDef];
export const storybookCommands = storybookDefs.map(toCommand);
