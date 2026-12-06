/**
 * Tab layout of the project in Herdr (spec 0042): `herdr layout|sync|show`.
 * Native definitions shared with the MCP tools `herdr_layout` (show only;
 * opening tabs stays a CLI action) and `herdr_state` (the same as
 * `herdr sync`: reads Herdr, records and returns the state). Outside Herdr
 * the commands explain it and exit with zero, except `herdr layout --apply`,
 * which records the layout file, warns and exits with SERVER_UNAVAILABLE.
 */
import { ExitCode } from "../../app/exit-codes.ts";
import { manifest } from "../../app/manifest.ts";
import { layoutCommand, showState, syncState, type HerdrState } from "../../domain/v2/herdr-layout.ts";
import { toCommand, type NativeProjectCommandDef } from "../../engine/script-command.ts";

const bin = manifest.bin;

function stateText(state: HerdrState): string {
  const rows = [...state.tabs, ...state.extra].map((tab) => {
    const mark = tab.present ? (tab.busy ? "● busy" : "○ free") : "· missing";
    const who = tab.terminals.map((item) => `${item.id}${item.agent ? ` ${item.agent}` : ""}${item.status ? ` (${item.status})` : ""}`).join(", ");
    return `${tab.name}\t${mark}\t${who || "-"}`;
  });
  return [`Surface\t${state.surface}`, `Space\t${state.space}`, ...(state.syncedAt ? [`Synced\t${state.syncedAt}`] : []), ...(state.message ? [state.message] : []), "", ...rows].join("\n");
}

export const herdrLayoutDef: NativeProjectCommandDef = {
  name: "layout",
  tool: "herdr_layout",
  description: "Show the suggested Herdr tabs of the project; --apply opens the missing ones without closing or moving yours.",
  longDescription: "The layout lives in .specsfy/herdr.json (default: orquestrador, codigo, interface, specs, servidores, hermes). --apply records the file when missing. Without --apply, outside Herdr it explains and exits with zero; --apply outside Herdr, or when hc/herdr does not answer, still records the file, warns and exits with 11 (SERVER_UNAVAILABLE).",
  effect: "read",
  exitCodes: [ExitCode.SERVER_UNAVAILABLE],
  params: [{ name: "apply", kind: "flag", description: "Open the tabs that are missing in the current space." }],
  examples: [`${bin} herdr layout`, `${bin} herdr layout --apply`],
  async execute(project, values) {
    const data = await layoutCommand(project, { apply: values.apply === true });
    return {
      data: { ...data },
      ...(data.unavailable ? { code: ExitCode.SERVER_UNAVAILABLE, warning: `! ${data.message}` } : {}),
      text: () => [
        `Layout\t${data.file}${data.exists ? "" : " (default, not written)"}`,
        `Space\t${data.layout.space}`,
        `Surface\t${data.surface}`,
        ...data.layout.tabs.map((tab) => `  ${tab.name}\t${tab.role ?? "-"}\t${tab.purpose}`),
        ...(data.applied ? ["", data.opened.length ? data.opened.map((item) => `${item.ok ? "✓" : "✗"} ${item.name}${item.ok ? "" : `: ${item.message}`}`).join("\n") : "Every tab is already open."] : []),
        ...(data.message && !data.unavailable ? ["", data.message] : []),
      ].join("\n"),
    };
  },
};

export const herdrSyncDef: NativeProjectCommandDef = {
  name: "sync",
  tool: "herdr_state",
  description: "Read the tabs of the project space from Herdr and record them in .specsfy/run/herdr.json.",
  longDescription: "Uses hc ls on herdr-core (Desktop) and herdr tab list on the TUI. The Hermes agents run it before acting. Outside Herdr nothing is written.",
  effect: "write",
  exitCodes: [],
  params: [],
  examples: [`${bin} herdr sync --json`],
  async execute(project) {
    const data = await syncState(project);
    return { data: { ...data }, text: () => `${data.written ? `✓ ${data.file}` : "Not written."}\n${stateText(data.state)}` };
  },
};

export const herdrShowDef: NativeProjectCommandDef = {
  name: "show",
  tool: "herdr_show",
  description: "Show the recorded state of the Herdr tabs (.specsfy/run/herdr.json): who is in each tab and whether it is busy.",
  effect: "read",
  exitCodes: [],
  params: [],
  examples: [`${bin} herdr show --json`],
  async execute(project) {
    const data = await showState(project);
    return { data: { ...data }, text: () => `${data.exists ? data.file : "No state recorded yet: run herdr sync from a Herdr terminal."}\n${stateText(data.state)}` };
  },
};

/** `herdr` subcommands, in display order. */
export const herdrDefs: readonly NativeProjectCommandDef[] = [herdrLayoutDef, herdrSyncDef, herdrShowDef];

/** MCP tools: `herdr_layout` never opens tabs (the flag is CLI only). */
export const herdrToolDefs: readonly NativeProjectCommandDef[] = [{ ...herdrLayoutDef, params: [] }, herdrSyncDef];
export const herdrCommands = herdrDefs.map(toCommand);
