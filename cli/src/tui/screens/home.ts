/**
 * Home tab (spec 0037): the menu of the TUI, one card per module.
 *
 * Each card has the key that opens the module (`1` to `9` and `0`, or none
 * beyond the tenth tab), the module title in the border and a live summary
 * of the module read from the project store: progress, specs and tasks in
 * progress, backlog and inbox, gates, skills, time of today and of the week,
 * agent roles and running servers. Above the cards, a band shows the next
 * step computed from the state and `Space` opens the module where it is
 * solved. Arrows and `hjkl` walk the grid, `Enter` or a click opens the
 * card. The grid has 2, 3 or 4 columns by width; below 32 lines the cards
 * shrink to one line of summary. `Backspace` brings any tab back here.
 */
import { BoxRenderable, ScrollBoxRenderable, type CliRenderer } from "@opentui/core";
import { barCells, segments, type Segment } from "../components.ts";
import { glyphs, type Theme } from "../theme.ts";
import type { Screen } from "../screen.ts";
import type { ProjectSnapshot, ProjectStore } from "../store.ts";
import { formatDuration, hasPhase } from "../v2.ts";
import { nextSteps, overallPercent } from "./overview.ts";
import { replaceChildren } from "./shared.ts";
import { manifest } from "../../app/manifest.ts";

/** One module shown as a card. */
export interface HomeModule {
  id: string;
  title: string;
  description: string;
  /** Digit that opens it from any tab (`1`…`9`, `0`), or empty. */
  key: string;
}

/** Recommended action and the tab where it is solved. */
export interface NextStep {
  text: string;
  target: string;
}

/** Columns of the card grid for a terminal width. */
export function homeColumns(width: number): number {
  if (width >= 130) return 4;
  if (width >= 100) return 3;
  return 2;
}

/** Next step from the project state: phase, open time entries, suggestions, then the spec cycle. */
export function homeNextStep(snapshot: ProjectSnapshot | undefined): NextStep {
  if (!snapshot) return { text: "Reading the project…", target: "overview" };
  const v2 = snapshot.v2;
  if (hasPhase(v2) && v2.project.next.phase && !v2.project.next.ready) {
    const missing = v2.project.next.conditions.find((condition) => !condition.ok);
    return { text: `Phase ${v2.project.phase ?? "-"} ${glyphs.arrow} ${v2.project.next.phase}: ${missing?.message ?? "conditions pending"}`, target: "overview" };
  }
  if (v2?.time.open) return { text: `Close ${v2.time.open} open time entr${v2.time.open === 1 ? "y" : "ies"} with the suggested end`, target: "time" };
  if (v2 && v2.feedback.open) return { text: `Review ${v2.feedback.open} open mockup suggestion(s) in the mockup`, target: "servers" };
  const step = nextSteps(snapshot.overview)[0] ?? "";
  const target = /inbox|backlog/iu.test(step) ? "backlog" : /Validate|Plan|Implement/u.test(step) ? "specs" : "overview";
  return { text: step, target };
}

/** Summary lines of one module card. */
export function cardLines(theme: Theme, id: string, snapshot: ProjectSnapshot | undefined, width: number): Segment[][] {
  if (!snapshot) return [[["Loading…", theme.textDim]]];
  const overview = snapshot.overview;
  const s = overview.summary;
  const v2 = snapshot.v2;
  const dim = (text: string): Segment => [text, theme.textDim];
  switch (id) {
    case "overview": {
      const percent = overallPercent(overview);
      const { full, empty } = barCells(percent, 100, Math.max(6, width - 12));
      const lines: Segment[][] = [[[full, percent >= 100 ? theme.ok : theme.accent], [empty, theme.textDim], [` ${percent}%`, theme.textStrong]]];
      lines.push([[`${s.total_specs} specs `, theme.text], dim(`${glyphs.bullet} ${s.completed_specs} complete`)]);
      if (hasPhase(v2)) lines.push([[`${glyphs.here} ${v2.project.phase ?? "no phase"}`, theme.accent], dim(v2.project.next.phase ? ` ${glyphs.arrow} ${v2.project.next.phase}` : "")]);
      return lines;
    }
    case "specs": {
      const active = v2?.active.length ?? 0;
      const flagged = v2 ? Object.values(v2.specs).reduce((sum, item) => sum + item.flagged, 0) : 0;
      return [
        [[`${overview.specs.length} specs `, theme.text], dim(`${glyphs.bullet} ${s.pending_tasks} pending tasks`)],
        [[`${glyphs.running} ${active} in progress`, active ? theme.warn : theme.textDim], flagged ? [`  ${glyphs.flag} ${flagged} flagged`, theme.warn] : dim("")],
      ];
    }
    case "backlog": {
      const pending = overview.inbox.filter((item) => !item.processed).length;
      return [[[`${overview.backlog.length} backlog items`, theme.text]], [[`${pending ? glyphs.warn : glyphs.ok} ${pending} inbox pending`, pending ? theme.warn : theme.textDim]]];
    }
    case "milestones": return [[dim("Delivery groups of specs")], [dim("specs/milestones/")]];
    case "context": return [[dim("PROJECT.md, STACK.md, RULES.md")], [dim("and the other context docs")]];
    case "gates": return [[[`${glyphs.ok} ${s.passed_gates}/${s.total_gates} gates passed`, s.total_gates && s.passed_gates >= s.total_gates ? theme.ok : theme.text]], [dim("Run the gates of a spec")]];
    case "tests": return [[dim("Run the project test suite")], [dim("with the test database guard")]];
    case "skills": return [[[`${glyphs.active} ${snapshot.installed.size} installed`, snapshot.installed.size ? theme.ok : theme.textDim]], [dim("Framework and specialists")]];
    case "about": return [[dim(`${manifest.title} v${manifest.version}`)], [dim("Doctor and credits")]];
    case "time": {
      if (!v2) return [[dim("Timesheet of the project")]];
      return [
        [["Today ", theme.textDim], [formatDuration(v2.time.todaySeconds), theme.textStrong], ["  Week ", theme.textDim], [formatDuration(v2.time.weekSeconds), theme.textStrong]],
        [["Project ", theme.textDim], [formatDuration(v2.time.projectSeconds), theme.accent], v2.time.open ? [`  ${glyphs.warn} ${v2.time.open} open`, theme.warn] : dim("")],
      ];
    }
    case "agents": {
      if (!v2) return [[dim("Roles and exceptions")]];
      return [
        [[`${v2.agents.assigned}/${v2.agents.roles || 7} roles set`, v2.agents.assigned ? theme.text : theme.textDim]],
        [dim(`${v2.agents.overrides} exception(s)${v2.agents.exists ? "" : " · no agents.json"}`)],
      ];
    }
    case "servers": {
      if (!v2?.servers) return [[dim("Panel, mockup, Storybook, app")]];
      const running = v2.servers.filter((server) => server.state === "running" || server.state === "starting").length;
      const suggestions = v2.feedback.open + v2.feedback.planned;
      return [
        [[`${glyphs.active} ${running} running`, running ? theme.ok : theme.textDim], dim(`  ${glyphs.pending} ${v2.servers.length - running} stopped`)],
        [suggestions ? [`${glyphs.warn} ${suggestions} mockup suggestion(s)`, theme.warn] : dim("No mockup suggestion open")],
      ];
    }
    default: return [];
  }
}

/** Creates the Home screen over the given modules. */
export function createHomeScreen(store: ProjectStore, modules: () => readonly HomeModule[]): Screen {
  let selected = 0;
  let redraw: () => void = () => {};
  let openSelected: (id?: string) => void = () => {};
  let columns = 2;
  const snapshot = () => {
    const state = store.state();
    return state.status === "loading" ? undefined : state.snapshot;
  };
  return {
    id: "home",
    title: "Home",
    description: "Menu of the modules with a live summary and the next step",
    ownsArrows: true,
    inTabBar: false,
    keys: [
      { key: "←↑↓→", action: "card" },
      { key: "Enter", action: "open" },
      { key: "Space", action: "next step" },
    ],
    mount: (ctx) => {
      const { renderer, theme } = ctx;
      const root = new BoxRenderable(renderer, { flexDirection: "column", flexGrow: 1 });
      const band = new BoxRenderable(renderer, { height: 1, flexShrink: 0, flexDirection: "row", paddingLeft: 1, backgroundColor: theme.surfaceHigh });
      const grid = new ScrollBoxRenderable(renderer, { flexGrow: 1, minHeight: 0, scrollY: true, scrollX: false, contentOptions: { flexDirection: "column" } });
      root.add(band);
      root.add(grid);
      let shown: BoxRenderable[] = [];
      openSelected = (id) => {
        const target = id ?? modules()[selected]?.id;
        if (target) ctx.goTo(target);
      };

      const card = (renderer: CliRenderer, module: HomeModule, index: number, width: number, height: number): BoxRenderable => {
        const active = index === selected;
        const box = new BoxRenderable(renderer, {
          width,
          height,
          flexShrink: 0,
          flexDirection: "column",
          borderStyle: "rounded",
          borderColor: active ? theme.borderActive : theme.border,
          title: ` ${module.key ? `${module.key} ${glyphs.bullet} ` : ""}${module.title} `,
          titleColor: active ? theme.accent : theme.textDim,
          backgroundColor: active ? theme.surfaceHigh : theme.surface,
          paddingLeft: 1,
          paddingRight: 1,
          overflow: "hidden",
        });
        const lines = cardLines(theme, module.id, snapshot(), width - 4).slice(0, height - 2);
        for (const line of lines) box.add(segments(renderer, line));
        box.onMouseDown = () => {
          selected = index;
          openSelected(module.id);
        };
        return box;
      };

      redraw = () => {
        const list = modules();
        selected = Math.max(0, Math.min(selected, list.length - 1));
        columns = homeColumns(renderer.width);
        // Cards grow up to six lines when the grid has room; below that they
        // shrink to one line of summary (three with the border).
        const rowsNeeded = Math.ceil(list.length / columns);
        const room = Math.floor((renderer.height - 7) / Math.max(1, rowsNeeded));
        const height = Math.max(3, Math.min(6, room));
        const width = Math.floor((renderer.width - 2 - (columns - 1)) / columns);
        const step = homeNextStep(snapshot());
        const target = list.find((module) => module.id === step.target);
        replaceChildren(band, [segments(renderer, [
          [`${glyphs.arrow} Next: `, theme.accent],
          [step.text, theme.textStrong],
          [target ? `   Space opens ${target.title}` : "", theme.textDim],
        ])]);
        const rows: BoxRenderable[] = [];
        for (let start = 0; start < list.length; start += columns) {
          const row = new BoxRenderable(renderer, { flexDirection: "row", gap: 1, flexShrink: 0, height });
          list.slice(start, start + columns).forEach((module, offset) => row.add(card(renderer, module, start + offset, width, height)));
          rows.push(row);
        }
        for (const row of shown) { grid.remove(row); row.destroyRecursively(); }
        shown = rows;
        for (const row of rows) grid.add(row);
        const current = rows[Math.floor(selected / columns)];
        if (current) grid.scrollChildIntoView(current);
      };
      redraw();
      const unsubscribe = store.subscribe(() => redraw());
      const onResize = () => redraw();
      renderer.on("resize", onResize);
      renderer.once("destroy", () => { unsubscribe(); renderer.off("resize", onResize); });
      return root;
    },
    onEnter: () => redraw(),
    onKey: (name) => {
      const count = modules().length;
      const move = (delta: number) => {
        const next = selected + delta;
        if (next < 0 || next >= count) return;
        selected = next;
        redraw();
      };
      switch (name) {
        case "left": case "h": move(-1); return true;
        case "right": case "l": move(1); return true;
        case "up": case "k": move(-columns); return true;
        case "down": case "j": move(columns); return true;
        case "return": case "enter": openSelected(); return true;
        case "space": openSelected(homeNextStep(snapshot()).target); return true;
        default: return false;
      }
    },
  };
}
