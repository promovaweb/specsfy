/**
 * Timeline and chain of links (spec 0041): the top-level `timeline` and
 * `trace map [--check]`. Native definitions shared with the MCP tools
 * `timeline` and `trace_map`. Both are computed from the project files on
 * every call; nothing is stored.
 */
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { buildTimeline, ZONES, type TimelineEvent } from "../../domain/v2/timeline.ts";
import { traceMap } from "../../domain/v2/trace-map.ts";
import { toCommand, type NativeProjectCommandDef } from "../../engine/script-command.ts";

const bin = manifest.bin;

function hours(seconds: number): string {
  return `${Math.floor(seconds / 3600)}h${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}`;
}

function eventLine(item: TimelineEvent): string {
  const when = item.at ? `${item.at.slice(0, 10)}${item.estimated ? "~" : " "}` : "".padEnd(11);
  const refs = [item.spec ? `spec ${item.spec}` : null, item.milestone, item.release ? `v${item.release}` : null, ...item.mvp].filter(Boolean).join(", ");
  const extra = [
    item.seconds ? hours(item.seconds) : null,
    item.remaining ? `${item.remaining.specs} specs, ${item.remaining.tasks} tasks left` : null,
    item.running ? "running" : null,
  ].filter(Boolean).join(" · ");
  return `  ${when} ${item.type.padEnd(17)} ${item.title}${refs ? `  (${refs})` : ""}${extra ? `  ${extra}` : ""}`;
}

export const timelineDef: NativeProjectCommandDef = {
  name: "timeline",
  tool: "timeline",
  description: "Timeline of the system: done, now and next, with MVP, milestones, specs, tasks and versions linked.",
  longDescription:
    "Computed from the files on every call. Dates marked ~ are estimated from Git for specs without history. " +
    "Nothing in next has a date unless a target was set with release target --date.",
  effect: "read",
  exitCodes: [],
  params: [
    { name: "zone", kind: "option", values: ZONES, placeholder: "zone", description: "Only one zone: done, now or next." },
    { name: "milestone", kind: "option", placeholder: "id", description: "Only events of this milestone, such as M01." },
    { name: "release", kind: "option", placeholder: "version", description: "Only events of this version." },
  ],
  examples: [`${bin} timeline`, `${bin} timeline --zone next --json`, `${bin} timeline --milestone M01`],
  async execute(project, values) {
    const data = await buildTimeline(project, values);
    const { summary } = data;
    return {
      data: { ...data },
      text: () => [
        "Done",
        ...(data.done.length ? data.done.map(eventLine) : ["  (nothing yet)"]),
        `── You are here${summary.phase ? ` · phase ${summary.phase}` : ""}${summary.mvp.percent !== null ? ` · MVP ${summary.mvp.percent}% (${summary.mvp.delivered}/${summary.mvp.total})` : ""}` +
          `${summary.milestone ? ` · ${summary.milestone.id} ${summary.milestone.done}/${summary.milestone.specs} specs` : ""}` +
          `${summary.next_release ? ` · next ${summary.next_release.version}${summary.next_release.target ? ` (${summary.next_release.target})` : ""}: ${summary.next_release.remaining.specs} specs, ${summary.next_release.remaining.tasks} tasks left` : ""}`,
        "Now",
        ...(data.now.length ? data.now.map(eventLine) : ["  (nothing in progress)"]),
        "Next",
        ...(data.next.length ? data.next.map(eventLine) : ["  (nothing planned)"]),
      ].join("\n"),
    };
  },
};

export const traceMapDef: NativeProjectCommandDef = {
  name: "map",
  tool: "trace_map",
  description: "Chain of links MVP item → backlog → spec → tasks → version, with the loose links.",
  longDescription:
    "Loose links: mvp.no_spec (numbered MVP item without spec), spec.no_milestone, spec.no_release (delivered spec without version) and release.no_spec; " +
    "the last two only when .specsfy/changelog.json exists. --check exits with code 10 when any loose link exists.",
  effect: "read",
  exitCodes: [ExitCode.GATE_FAILED],
  params: [{ name: "check", kind: "flag", description: "Exit with code 10 when there is a loose link." }],
  examples: [`${bin} trace map`, `${bin} trace map --check --json`],
  async execute(project, values) {
    const data = await traceMap(project);
    const check = values.check === true || values.check === "true";
    return {
      data: { ...data },
      code: check && !data.ok ? ExitCode.GATE_FAILED : ExitCode.SUCCESS,
      text: () => [
        ...(data.mvp.length ? ["MVP", ...data.mvp.map((item) => `  ${item.id}  ${item.title}  → ${item.specs.join(", ") || "no spec"}`)] : []),
        "Specs",
        ...data.specs.map((spec) => `  ${spec.spec}  ${spec.folder.padEnd(11)} ${spec.title}  [${spec.milestones.join(", ") || "no milestone"}]  ${spec.tasks.done}/${spec.tasks.total} tasks  ${spec.release ? `v${spec.release}` : ""}${spec.mvp.length ? `  ${spec.mvp.join(", ")}` : ""}`),
        ...(data.releases.some((release) => release.version) ? ["Versions", ...data.releases.filter((release) => release.version).map((release) => `  ${release.version}  ${release.status}  ${release.specs.join(", ") || "no spec"}`)] : []),
        data.ok ? "✓ No loose link." : `${check ? "✗" : "!"} ${data.problems.length} loose links:`,
        ...data.problems.map((problem) => `  ${problem.kind.padEnd(18)} ${problem.message}`),
      ].join("\n"),
    };
  },
};

/** Definitions exposed as MCP tools (spec 0041 surface). */
export const timelineToolDefs: readonly NativeProjectCommandDef[] = [timelineDef, traceMapDef];
export const timelineCommand = toCommand(timelineDef);
export const traceCommands = [toCommand(traceMapDef)];
