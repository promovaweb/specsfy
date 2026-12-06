/**
 * Overview tab: the project at a glance.
 *
 * A dashboard of the specs: the overall progress bar, meters for specs,
 * gates, tasks and checklist items, a line of totals, a bar chart of specs
 * per state, passed gates by kind (definition, plan, delivery), the specs
 * with their three gates and their own progress bar (open ones first), the
 * backlog and inbox, next steps derived from the current state and the MCP
 * block an agent uses to connect. The project root is in the header. It redraws when the project store reloads, which
 * happens only when the project files change. `r` reloads on demand.
 *
 * With v2 data (spec 0037) a row appears between the progress and the specs:
 * `Project phase` (when `.specsfy/project.json` follows `mockup-first`)
 * draws the phase track with `◉` on the current phase (`you are here`) and
 * the conditions of the next one, and `In development` lists the tasks in
 * progress with the clock of the open time entry and the open comments and
 * review tasks of their spec. `Timeline` (spec 0041, when
 * `.specsfy/project.json` exists) sums up the timeline: the version in
 * preparation, a meter of done events against the whole timeline, the done,
 * in progress and ahead counters and the "you are here" line; below 170
 * columns a `mockup-first` project gets it as one line of the phase panel,
 * right after "You are here". Projects in
 * the classic flow without tasks in progress keep the Overview as before.
 *
 * A v1 project (specs without `spec.json` and no `.specsfy/project.json`)
 * gets a one-line band on top pointing to `migrate v2 --check` (spec 0043).
 */
import { BoxRenderable, TextRenderable, type Renderable } from "@opentui/core";
import { PHASES } from "../../domain/v2/project-file.ts";
import { formatClock, hasPhase, type ActiveWork, type TimelineDigest, type V2Snapshot } from "../v2.ts";
import { manifest } from "../../app/manifest.ts";
import type { ProjectOverview, SpecSummary } from "../../core/overview.ts";
import type { SpecFolder } from "../../domain/lifecycle.ts";
import { barCells, barChart, dim, heading, list, meter, panel, segments, spacer, fit, type Segment } from "../components.ts";
import { glyphs, type Theme } from "../theme.ts";
import type { Screen } from "../screen.ts";
import type { ProjectStore, StoreState } from "../store.ts";
import type { SpecFocus } from "./specs.ts";
import { FOLDER_ORDER, folderLabel, gateTone, replaceChildren, stateText } from "./shared.ts";
import type { CliRenderer, ColorInput } from "@opentui/core";

/** Next steps suggested from the project state, at most five. */
export function nextSteps(overview: ProjectOverview): string[] {
  const steps: string[] = [];
  const pendingInbox = overview.inbox.filter((item) => !item.processed).length;
  if (!overview.specs.length && !overview.backlog.length && !pendingInbox) {
    steps.push("Capture an idea with the specsfy-01-inbox skill");
    steps.push(`Or install the framework: ${manifest.bin} install`);
  }
  if (pendingInbox) steps.push(`Process ${pendingInbox} inbox capture(s) with the specsfy-02-backlog skill`);
  const openBacklog = overview.backlog.filter((item) => !/promoted|done|discarded/i.test(item.status)).length;
  if (openBacklog) steps.push(`Turn ${openBacklog} backlog item(s) into specs with the specsfy-03-specify skill`);
  for (const spec of overview.specs) {
    if (steps.length >= 5) break;
    if (spec.definition_gate !== "Passed") steps.push(`Validate ${spec.slug} with the specsfy-04-validate skill`);
    else if (spec.plan_gate !== "Passed") steps.push(`Plan the tasks of ${spec.slug} with the specsfy-05-tasks skill`);
    else if (spec.delivery_gate !== "Passed" || spec.pending_tasks > 0) steps.push(`Implement ${spec.slug} with the specsfy-06-implement skill`);
  }
  if (!steps.length) steps.push("Every spec has passed its gates. Capture the next idea with the specsfy-01-inbox skill");
  return steps.slice(0, 5);
}

/** Gate kinds of a spec, in lifecycle order. */
const GATES = [
  ["Definition", "definition_gate"],
  ["Plan", "plan_gate"],
  ["Delivery", "delivery_gate"],
] as const;

/** Color of a state in the charts. */
function stateColor(theme: Theme, folder: SpecFolder | "legacy"): ColorInput {
  switch (folder) {
    case "draft": return theme.textDim;
    case "defined": return theme.accentSecondary;
    case "planned": return theme.accentSecondary;
    case "in-progress": return theme.warn;
    case "review": return theme.accent;
    case "completed": return theme.ok;
    default: return theme.accent;
  }
}

function ratioColor(theme: Theme, value: number, total: number): ColorInput {
  if (!total) return theme.textDim;
  return value >= total ? theme.ok : theme.accent;
}

/** Sizes of the dashboard for one terminal size. */
export interface OverviewLayout {
  /** Width of the right column (states, gates, guide). */
  side: number;
  overallBar: number;
  meterBar: number;
  stateBar: number;
  gateBar: number;
  perSpecBar: number;
  slug: number;
  specBar: number;
  showSpecState: boolean;
  /** Backlog and guide row, hidden on short terminals (the Backlog tab has it). */
  showBottom: boolean;
}

/** Computes bar and column widths from the terminal size. */
export function overviewLayout(width: number, height: number): OverviewLayout {
  const side = width >= 110 ? 46 : 38;
  const sideInner = side - 4;
  const mainInner = Math.max(20, width - 2 - side - 4);
  const specBar = mainInner >= 80 ? 20 : 10;
  const showSpecState = mainInner >= 80;
  // Marker (2), gates (3+1), gaps, bar, percent, tasks and state columns.
  const fixed = 2 + 1 + 3 + 2 + specBar + 5 + 14 + (showSpecState ? 11 : 0);
  return {
    side,
    overallBar: Math.max(10, Math.min(52, mainInner - 11 - 6)),
    meterBar: Math.max(8, Math.min(40, mainInner - 11 - 2 - 9 - 5 - 4)),
    stateBar: Math.max(6, sideInner - 12 - 4 - 2),
    gateBar: Math.max(6, sideInner - 11 - 2 - 9 - 5 - 1),
    perSpecBar: Math.max(6, sideInner - 12 - 4 - 6 - 2),
    slug: Math.max(12, Math.min(36, mainInner - fixed)),
    specBar,
    showSpecState,
    showBottom: height >= 38,
  };
}

/** Mean progress of the specs, from 0 to 100; 0 without specs. */
export function overallPercent(overview: ProjectOverview): number {
  if (!overview.specs.length) return 0;
  const mean = overview.specs.reduce((sum, spec) => sum + Math.min(100, Math.max(0, spec.percent)), 0) / overview.specs.length;
  return mean >= 100 ? 100 : Math.floor(mean);
}

/** Overall progress, the four counters as meters and one line of totals. */
function progressPanel(renderer: CliRenderer, theme: Theme, overview: ProjectOverview, layout: OverviewLayout): Renderable[] {
  const s = overview.summary;
  const overall = overallPercent(overview);
  const { full, empty } = barCells(overall, 100, layout.overallBar);
  const pending = overview.inbox.filter((item) => !item.processed).length;
  const meterOptions = { labelWidth: 11, width: layout.meterBar, countWidth: 9 };
  const nodes: Renderable[] = [
    segments(renderer, [
      ["Overall    ", theme.textStrong],
      [full, overall >= 100 ? theme.ok : theme.accent],
      [empty, theme.textDim],
      [`  ${overall}%`, theme.textStrong],
    ]),
    spacer(renderer),
    meter(renderer, theme, { ...meterOptions, label: "Specs", value: s.completed_specs, total: s.total_specs, color: ratioColor(theme, s.completed_specs, s.total_specs) }),
    meter(renderer, theme, { ...meterOptions, label: "Gates", value: s.passed_gates, total: s.total_gates, color: ratioColor(theme, s.passed_gates, s.total_gates) }),
    meter(renderer, theme, { ...meterOptions, label: "Tasks", value: s.completed_tasks, total: s.total_tasks, color: ratioColor(theme, s.completed_tasks, s.total_tasks) }),
    meter(renderer, theme, { ...meterOptions, label: "Checklist", value: s.completed_task_items, total: s.total_task_items, color: ratioColor(theme, s.completed_task_items, s.total_task_items) }),
    spacer(renderer),
    segments(renderer, [
      [`${s.total_specs} specs`, theme.textStrong],
      [` ${glyphs.bullet} ${s.pending_tasks} pending tasks`, s.pending_tasks ? theme.warn : theme.textDim],
      [` ${glyphs.bullet} ${s.orphan_checklist_items} orphans`, s.orphan_checklist_items ? theme.warn : theme.textDim],
      [` ${glyphs.bullet} ${overview.backlog.length} backlog`, theme.textDim],
      [` ${glyphs.bullet} ${pending} inbox`, pending ? theme.warn : theme.textDim],
    ]),
  ];
  // Without the guide row, the first next step stays visible here.
  if (!layout.showBottom) {
    nodes.push(segments(renderer, [[`${glyphs.arrow} Next: `, theme.accent], [nextSteps(overview)[0] ?? "", theme.text]]));
  }
  return nodes;
}

/** Chart of specs per state, in lifecycle order. */
function statesPanel(renderer: CliRenderer, theme: Theme, overview: ProjectOverview, layout: OverviewLayout): Renderable[] {
  const items = FOLDER_ORDER
    .filter((folder) => folder !== "legacy" || overview.states.legacy > 0)
    .map((folder) => ({ label: folder === "legacy" ? "Legacy" : folderLabel(folder), value: overview.states[folder], color: stateColor(theme, folder) }));
  return [barChart(renderer, theme, items, { labelWidth: 11, width: layout.stateBar })];
}

/** Passed gates by kind, with the count of pending and failed gates. */
function gatesPanel(renderer: CliRenderer, theme: Theme, overview: ProjectOverview, layout: OverviewLayout): Renderable[] {
  const total = overview.specs.length;
  const nodes: Renderable[] = GATES.map(([label, key]) => {
    const passed = overview.specs.filter((spec) => /^(passed|approved)$/i.test(spec[key])).length;
    return meter(renderer, theme, { label, labelWidth: 11, value: passed, total, width: layout.gateBar, color: ratioColor(theme, passed, total) });
  });
  const values = overview.specs.flatMap((spec) => GATES.map(([, key]) => gateTone(theme, spec[key]).color));
  const count = (color: ColorInput) => values.filter((value) => value === color).length;
  nodes.push(spacer(renderer));
  nodes.push(segments(renderer, [
    [`${glyphs.ok} ${count(theme.ok)} passed`, theme.ok],
    [`  ${glyphs.warn} ${count(theme.warn)} pending`, count(theme.warn) ? theme.warn : theme.textDim],
    [`  ${glyphs.error} ${count(theme.error)} failed`, count(theme.error) ? theme.error : theme.textDim],
  ]));
  if (count(theme.textDim)) nodes.push(dim(renderer, theme, `${glyphs.pending} ${count(theme.textDim)} missing`));
  nodes.push(spacer(renderer));
  nodes.push(heading(renderer, theme, "Gates passed per spec"));
  const passedPerSpec = overview.specs.map((spec) => GATES.filter(([, key]) => /^(passed|approved)$/i.test(spec[key])).length);
  nodes.push(barChart(renderer, theme, [3, 2, 1, 0].map((passed) => ({
    label: `${passed}/3 gates`,
    value: passedPerSpec.filter((value) => value === passed).length,
    color: passed === 3 ? theme.ok : passed === 0 ? theme.error : theme.warn,
    suffix: passedPerSpec.filter((value) => value === passed).length === 1 ? " spec" : " specs",
  })), { labelWidth: 11, width: layout.perSpecBar }));
  return nodes;
}

/** Most specs that fit: open ones first, each with gates, bar and tasks. */
export const SPEC_ROWS = 12;

/** Specs in the order the Overview lists them: open ones first, at most SPEC_ROWS. */
export function overviewSpecs(overview: ProjectOverview): SpecSummary[] {
  const order = (spec: SpecSummary) => FOLDER_ORDER.indexOf(spec.folder);
  // A spec is done when it reached Completed (or, in the legacy layout
  // that has no state folders, when all its tasks are checked).
  const isDone = (spec: SpecSummary) => (spec.folder === "legacy" ? spec.percent >= 100 : spec.folder === "completed");
  const open = overview.specs.filter((spec) => !isDone(spec)).sort((a, b) => order(b) - order(a) || b.percent - a.percent);
  return [...open, ...overview.specs.filter(isDone)].slice(0, SPEC_ROWS);
}

function specsPanel(renderer: CliRenderer, theme: Theme, overview: ProjectOverview, layout: OverviewLayout, selected: number): Renderable[] {
  if (!overview.specs.length) return [dim(renderer, theme, "No specs yet. Capture an idea with the specsfy-01-inbox skill.")];
  const rows = overviewSpecs(overview);
  const nodes: Renderable[] = rows.map((spec, index) => {
    const { full, empty } = barCells(spec.percent, 100, layout.specBar);
    const gates: Segment[] = GATES.map(([, key]) => {
      const tone = gateTone(theme, spec[key]);
      return [tone.text.charAt(0), tone.color];
    });
    return segments(renderer, [
      [index === selected ? "> " : "  ", theme.accent],
      [fit(spec.slug, layout.slug), index === selected ? theme.accent : spec.percent >= 100 ? theme.text : theme.textStrong],
      [" ", theme.text],
      ...gates,
      ["  ", theme.text],
      [full, spec.percent >= 100 ? theme.ok : theme.accent],
      [empty, theme.textDim],
      [`${String(Math.round(spec.percent)).padStart(4)}%`, theme.textStrong],
      [`  ${spec.completed_tasks}/${spec.total_tasks} tasks`.padEnd(14), theme.text],
      [layout.showSpecState ? fit(spec.folder === "legacy" ? "Legacy" : folderLabel(spec.folder), 11) : "", stateColor(theme, spec.folder)],
    ]);
  });
  if (overview.specs.length > rows.length) nodes.push(dim(renderer, theme, `… and ${overview.specs.length - rows.length} more in the Specs tab`));
  return nodes;
}

function queuePanel(renderer: CliRenderer, theme: Theme, overview: ProjectOverview): Renderable[] {
  const pending = overview.inbox.filter((item) => !item.processed);
  const nodes: Renderable[] = [
    heading(renderer, theme, `Backlog · ${overview.backlog.length}`),
  ];
  if (overview.backlog.length) {
    nodes.push(list(renderer, theme, overview.backlog.slice(0, 5).map((item) => `${item.identifier}  ${item.title}  [${item.status}]`)));
    if (overview.backlog.length > 5) nodes.push(dim(renderer, theme, `… and ${overview.backlog.length - 5} more in the Backlog tab`));
  } else nodes.push(dim(renderer, theme, "No backlog items in specs/backlog/."));
  nodes.push(spacer(renderer));
  nodes.push(heading(renderer, theme, `Inbox · ${pending.length} pending of ${overview.inbox.length}`));
  if (pending.length) nodes.push(list(renderer, theme, pending.slice(0, 5).map((item) => `${item.name}  [${item.status}]`)));
  else nodes.push(dim(renderer, theme, "No pending captures in specs/inbox/."));
  return nodes;
}

function stepsPanel(renderer: CliRenderer, theme: Theme, overview: ProjectOverview): Renderable[] {
  return [
    heading(renderer, theme, "Next steps"),
    // Two steps and the MCP line fit the eight rows of the panel; more makes
    // the layout squeeze the first item to one line.
    list(renderer, theme, nextSteps(overview).slice(0, 2), glyphs.arrow),
    spacer(renderer),
    heading(renderer, theme, "For agents (MCP)"),
    dim(renderer, theme, `{ "command": "${manifest.bin}", "args": ["mcp"] }`),
  ];
}

/** Band of a v1 project (spec 0043): how many specs lack spec.json and the command that shows the plan. */
export function migrationLine(theme: Theme, migration: NonNullable<V2Snapshot["migration"]>, width: number): Segment[] {
  const command = `${manifest.bin} migrate v2 --check`;
  const lead = ` ${glyphs.warn} v1 project ${glyphs.bullet} ${migration.specs} spec${migration.specs === 1 ? "" : "s"} without spec.json ${glyphs.bullet} review the migration plan: `;
  return [[fit(lead, Math.max(0, width - command.length - 1)), theme.warn], [command, theme.textStrong]];
}

/** Phase track of a `mockup-first` project and the conditions of the next phase. */
export function phaseRows(renderer: CliRenderer, theme: Theme, v2: V2Snapshot): Renderable[] {
  if (!hasPhase(v2)) return [];
  const project = v2.project;
  const current = project.phase ? PHASES.indexOf(project.phase) : -1;
  const track: Segment[] = [];
  PHASES.forEach((phase, index) => {
    if (index) track.push([` ${glyphs.trail} `, theme.textDim]);
    const done = index < current;
    const here = index === current;
    track.push([`${here ? glyphs.here : done ? glyphs.ok : glyphs.pending} ${phase}`, here ? theme.accent : done ? theme.ok : theme.textDim]);
  });
  const nodes: Renderable[] = [segments(renderer, track)];
  const here: Segment = [`${glyphs.here} You are here: ${project.phase ?? "no phase yet"}`, theme.accent];
  if (!project.next.phase) nodes.push(segments(renderer, [here, [`  ${glyphs.ok} no phase after this one`, theme.ok]]));
  else {
    nodes.push(segments(renderer, [
      here,
      [`  ${glyphs.arrow} next: ${project.next.phase} `, theme.textStrong],
      [project.next.ready ? `${glyphs.ok} ready` : `${glyphs.warn} missing`, project.next.ready ? theme.ok : theme.warn],
    ]));
    for (const condition of project.next.conditions.slice(0, 2)) {
      nodes.push(segments(renderer, [[`${condition.ok ? glyphs.ok : glyphs.error} `, condition.ok ? theme.ok : theme.error], [condition.message, theme.text]]));
    }
  }
  return nodes;
}

/** One line of a task in progress: spec, task, clock, comments, reviews and flag or text. */
export function activeLine(work: ActiveWork, now: number = Date.now()): string {
  const counters = `${work.comments} comment${work.comments === 1 ? "" : "s"} ${glyphs.bullet} ${work.reviews} review${work.reviews === 1 ? "" : "s"}`;
  const tail = work.flag ? `${glyphs.flag} ${work.flag}` : work.text.replace(/^[TR]\d+\s*/u, "");
  const clock = work.since ? formatClock(work.since, now) : "clock off";
  return `${glyphs.running} ${work.spec} ${work.task} ${work.agent ?? ""}  ${glyphs.clock} ${clock}  ${counters}  ${tail}`;
}

/** Rows of the `In development` panel, at most `limit`. */
export function activeRows(renderer: CliRenderer, theme: Theme, v2: V2Snapshot, width: number, limit: number): Renderable[] {
  if (!v2.active.length) return [dim(renderer, theme, "No task in progress. tasks status <spec> <task> in_progress starts one and its clock.")];
  const now = Date.now();
  const nodes: Renderable[] = v2.active.slice(0, limit).map((work) => segments(renderer, [[fit(activeLine(work, now), width), work.flag ? theme.warn : theme.text]]));
  if (v2.active.length > limit) nodes.push(dim(renderer, theme, `… and ${v2.active.length - limit} more in the Specs tab`));
  return nodes;
}

/**
 * Rows of the `Timeline` panel (spec 0041): version in preparation, meter of
 * done events, the three zones with symbol, color and word, and "you are here".
 */
export function timelineRows(renderer: CliRenderer, theme: Theme, timeline: TimelineDigest, width: number): Renderable[] {
  const total = timeline.done + timeline.now + timeline.next;
  const version: Segment[] = timeline.version
    ? [
      ["Version ", theme.textDim],
      [timeline.version, theme.textStrong],
      [` ${glyphs.bullet} ${timeline.status === "unreleased" ? "suggested from the unreleased items" : "planned"}`, timeline.status === "unreleased" ? theme.warn : theme.accentSecondary],
      [timeline.target ? ` ${glyphs.bullet} target ${timeline.target}` : "", theme.textDim],
      [timeline.remaining ? ` ${glyphs.bullet} ${timeline.remaining.specs} specs, ${timeline.remaining.tasks} tasks open` : "", theme.textDim],
    ]
    : [["No version in preparation", theme.textDim], [` ${glyphs.bullet} release plan <version>`, theme.textDim]];
  const here: string[] = [];
  if (timeline.phase) here.push(`phase ${timeline.phase}`);
  if (timeline.milestone) here.push(`${timeline.milestone.id} ${timeline.milestone.done}/${timeline.milestone.specs} specs`);
  if (timeline.mvp.total) here.push(`MVP ${timeline.mvp.delivered}/${timeline.mvp.total}`);
  return [
    segments(renderer, version.map(([text, color]) => [text, color] as Segment)),
    meter(renderer, theme, { label: "Done", labelWidth: 6, value: timeline.done, total, width: Math.max(6, Math.min(30, width - 6 - 16)), color: ratioColor(theme, timeline.done, total) }),
    segments(renderer, [
      [`${glyphs.ok} ${timeline.done} done`, timeline.done ? theme.ok : theme.textDim],
      [`  ${glyphs.running} ${timeline.now} in progress`, timeline.now ? theme.warn : theme.textDim],
      [`  ${glyphs.pending} ${timeline.next} ahead`, timeline.next ? theme.accent : theme.textDim],
    ]),
    segments(renderer, [[fit(`${glyphs.here} You are here: ${here.length ? here.join(` ${glyphs.bullet} `) : "nothing recorded yet"}`, width), theme.accent]]),
  ];
}

/**
 * Narrowest terminal that shows the `Timeline` panel next to `Project
 * phase` and `In development`. Below it, a `mockup-first` project gets
 * `timelineLine` inside the phase panel; a project without the phase panel
 * keeps the `Timeline` panel beside `In development`.
 */
export const TIMELINE_PANEL_WIDTH = 170;

/** One-line digest of the timeline: version, then done, now and ahead. */
export function timelineLine(theme: Theme, timeline: TimelineDigest): Segment[] {
  // Fits the phase panel at 80 columns (about 40 cells).
  return [
    [`${glyphs.here} `, theme.accent],
    [timeline.version ? `v${timeline.version}  ` : "no version  ", timeline.version ? (timeline.status === "unreleased" ? theme.warn : theme.accentSecondary) : theme.textDim],
    [`${glyphs.ok}${timeline.done} done`, timeline.done ? theme.ok : theme.textDim],
    [`  ${glyphs.running}${timeline.now} now`, timeline.now ? theme.warn : theme.textDim],
    [`  ${glyphs.pending}${timeline.next} ahead`, timeline.next ? theme.accent : theme.textDim],
  ];
}

/** Creates the Overview screen bound to a project store. */
export function createOverviewScreen(store: ProjectStore, focus: SpecFocus = {}): Screen {
  let selected = 0;
  let current: SpecSummary[] = [];
  let redraw: () => void = () => {};
  let redrawActive: () => void = () => {};
  let clock: ReturnType<typeof setInterval> | undefined;
  return {
    id: "overview",
    title: "Overview",
    description: "Project progress, states, backlog and next steps",
    keys: [
      { key: "↑/↓", action: "spec" },
      { key: "Enter", action: "open" },
      { key: "r", action: "reload" },
    ],
    mount: ({ renderer, theme }) => {
      const rootBox = new BoxRenderable(renderer, { flexDirection: "column", flexGrow: 1 });
      const topRow = new BoxRenderable(renderer, { flexDirection: "row", flexShrink: 0 });
      const progress = panel(renderer, theme, { title: "Progress", flexGrow: 1, active: true });
      let layout = overviewLayout(renderer.width, renderer.height);
      const states = panel(renderer, theme, { title: "Specs by state", width: layout.side });
      topRow.add(progress);
      topRow.add(states);
      const middleRow = new BoxRenderable(renderer, { flexDirection: "row", flexGrow: 1 });
      const specs = panel(renderer, theme, { title: "Specs", flexGrow: 1 });
      const gates = panel(renderer, theme, { title: "Gates", width: layout.side });
      middleRow.add(specs);
      middleRow.add(gates);
      const bottomRow = new BoxRenderable(renderer, { flexDirection: "row", height: 10, flexShrink: 0 });
      const queue = panel(renderer, theme, { title: "Backlog and inbox", flexGrow: 1 });
      const steps = panel(renderer, theme, { title: "Guide", width: layout.side });
      bottomRow.add(queue);
      bottomRow.add(steps);
      // v2 row (spec 0037): project phase and tasks in development.
      const v2Row = new BoxRenderable(renderer, { flexDirection: "row", flexShrink: 0, visible: false });
      const phasePanel = panel(renderer, theme, { title: "Project phase", flexGrow: 1 });
      const activePanel = panel(renderer, theme, { title: "In development", flexGrow: 1 });
      const timelinePanel = panel(renderer, theme, { title: "Timeline", flexGrow: 1 });
      v2Row.add(phasePanel);
      v2Row.add(activePanel);
      v2Row.add(timelinePanel);
      // Spec 0043: one line on top while the project is still on v1.
      const migrationBand = new BoxRenderable(renderer, { flexDirection: "row", height: 1, flexShrink: 0, visible: false });
      rootBox.add(migrationBand);
      rootBox.add(topRow);
      rootBox.add(v2Row);
      rootBox.add(middleRow);
      rootBox.add(bottomRow);
      const drawV2 = (v2: V2Snapshot | undefined) => {
        const showPhase = hasPhase(v2);
        const showActive = Boolean(v2 && (v2.active.length || showPhase));
        const showTimeline = Boolean(v2?.timeline) && (renderer.width >= TIMELINE_PANEL_WIDTH || !showPhase);
        const inlineTimeline = Boolean(v2?.timeline) && !showTimeline;
        v2Row.visible = Boolean(v2) && (showPhase || showActive || showTimeline);
        if (!v2 || !v2Row.visible) return;
        const limit = renderer.height >= 40 ? 3 : 2;
        phasePanel.visible = showPhase;
        activePanel.visible = showActive;
        timelinePanel.visible = showTimeline;
        const phase = showPhase ? phaseRows(renderer, theme, v2) : [];
        // Spec 0041: below TIMELINE_PANEL_WIDTH the digest goes right after "You are here".
        if (inlineTimeline && v2.timeline) phase.splice(2, 0, segments(renderer, timelineLine(theme, v2.timeline)));
        replaceChildren(phasePanel, phase);
        activePanel.title = ` In development · ${v2.active.length} `;
        const panels = [showPhase, showActive, showTimeline].filter(Boolean).length;
        const width = Math.max(20, Math.floor(renderer.width / Math.max(1, panels)) - 6);
        replaceChildren(activePanel, activeRows(renderer, theme, v2, width, limit));
        replaceChildren(timelinePanel, v2.timeline ? timelineRows(renderer, theme, v2.timeline, width) : []);
        const lines = Math.max(phase.length, showTimeline ? 4 : 0, Math.min(v2.active.length, limit) + (v2.active.length > limit ? 1 : 0), 1);
        v2Row.height = Math.min(lines, Math.max(limit + 2, showTimeline ? 4 : 0)) + 2;
      };
      redrawActive = () => {
        const state = store.state();
        const v2 = state.status === "loading" ? undefined : state.snapshot?.v2;
        if (v2?.active.some((work) => work.since)) drawV2(v2);
      };

      for (const box of [progress, states, specs, gates, queue, steps, phasePanel, activePanel, timelinePanel]) box.overflow = "hidden";
      let last = store.state();
      const draw = (state: StoreState) => {
        last = state;
        layout = overviewLayout(renderer.width, renderer.height);
        for (const box of [states, gates, steps]) box.width = layout.side;
        bottomRow.visible = layout.showBottom;
        const snapshot = state.status === "loading" ? undefined : state.snapshot;
        const migration = snapshot?.v2?.migration ?? null;
        migrationBand.visible = Boolean(migration);
        replaceChildren(migrationBand, migration ? [segments(renderer, migrationLine(theme, migration, renderer.width - 2))] : []);
        drawV2(snapshot?.v2);
        // The v2 row takes the place of the backlog band below 50 lines: the
        // Backlog tab and the Home band keep that information one key away.
        if (v2Row.visible && renderer.height < 50) bottomRow.visible = false;
        if (!snapshot) {
          replaceChildren(progress, [stateText(renderer, theme, state)]);
          replaceChildren(states, []);
          replaceChildren(specs, []);
          replaceChildren(gates, []);
          replaceChildren(queue, []);
          replaceChildren(steps, []);
          return;
        }
        const overview = snapshot.overview;
        const nodes = progressPanel(renderer, theme, overview, layout);
        if (state.status === "error") nodes.push(stateText(renderer, theme, state));
        replaceChildren(progress, nodes);
        replaceChildren(states, statesPanel(renderer, theme, overview, layout));
        current = overviewSpecs(overview);
        selected = Math.max(0, Math.min(selected, current.length - 1));
        replaceChildren(specs, specsPanel(renderer, theme, overview, layout, selected));
        replaceChildren(gates, gatesPanel(renderer, theme, overview, layout));
        replaceChildren(queue, queuePanel(renderer, theme, overview));
        replaceChildren(steps, stepsPanel(renderer, theme, overview));
      };
      redraw = () => draw(last);
      draw(store.state());
      const unsubscribe = store.subscribe(draw);
      const onResize = () => draw(last);
      renderer.on("resize", onResize);
      renderer.once("destroy", () => {
        unsubscribe();
        renderer.off("resize", onResize);
        if (clock) clearInterval(clock);
        clock = undefined;
      });
      return rootBox;
    },
    // The clocks of the tasks in development tick only while the tab is visible.
    onEnter: () => {
      if (!clock) clock = setInterval(() => redrawActive(), 1000);
    },
    onLeave: () => {
      if (clock) clearInterval(clock);
      clock = undefined;
    },
    onKey: (name, ctx) => {
      switch (name) {
        case "up": case "k": selected = Math.max(0, selected - 1); redraw(); return true;
        case "down": case "j": selected = Math.min(Math.max(0, current.length - 1), selected + 1); redraw(); return true;
        case "return": case "enter": {
          const spec = current[selected];
          if (!spec) return true;
          focus.spec = spec.path;
          ctx.goTo("specs");
          return true;
        }
        case "r": void store.reload(); return true;
        default: return false;
      }
    },
  };
}
