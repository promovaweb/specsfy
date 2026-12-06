/**
 * Time tab (spec 0037): the timesheet of the project in short.
 *
 * Totals of today, of the week and of the project; recorded time per agent;
 * one stacked bar per day (the most recent days with entries) with the
 * share of each agent; and the open entries with the end suggested by
 * `time gaps` (next commit, last file change, next entry, capped by
 * `time.maxEntryHours`). `Enter` accepts the suggestion and `e` types
 * another end; both show the plan in the confirmation bar and write through
 * `time fix`. Data comes from `timesheet` and `timeGaps` of
 * `src/domain/v2/time.ts`, reloaded when the project store changes.
 */
import { BoxRenderable, type CliRenderer, type Renderable } from "@opentui/core";
import { actionBar, barCells, dim, keyValueTable, panel, segments, selectList, spacer, fit, listWidth, type Segment, type SelectItem } from "../components.ts";
import { isoWeek, localDay } from "../../domain/v2/time.ts";
import { glyphs, type Theme } from "../theme.ts";
import type { Screen, ScreenContext } from "../screen.ts";
import type { ProjectStore } from "../store.ts";
import { errorMessage } from "../store.ts";
import type { TimeData } from "../services.ts";
import { formatClock, formatDuration } from "../v2.ts";
import { replaceChildren, seriesColor } from "./shared.ts";

/** Days shown in the bar chart: the most recent days that have closed entries. */
export const TIME_DAYS = 7;

/** Totals of today, the week and the project from a timesheet grouped by day. */
export function timeTotals(data: TimeData, now: number = Date.now()): { today: number; week: number; project: number } {
  const today = localDay(now, data.sheet.timezone);
  const week = isoWeek(today);
  let todaySeconds = 0;
  let weekSeconds = 0;
  for (const group of data.sheet.groups) {
    if (group.key === today) todaySeconds += group.seconds;
    if (isoWeek(group.key) === week) weekSeconds += group.seconds;
  }
  return { today: todaySeconds, week: weekSeconds, project: data.sheet.totals.seconds };
}

/** Parses a typed end: `HH:MM` (today, local time) or an ISO date-time. */
export function parseEnd(text: string, now: Date = new Date()): string | null {
  const clock = /^(\d{1,2}):(\d{2})$/u.exec(text.trim());
  if (clock) {
    const hours = Number(clock[1]);
    const minutes = Number(clock[2]);
    if (hours > 23 || minutes > 59) return null;
    const date = new Date(now);
    date.setHours(hours, minutes, 0, 0);
    return date.toISOString().replace(/\.\d{3}Z$/u, "Z");
  }
  const ms = Date.parse(text.trim());
  return Number.isFinite(ms) ? new Date(ms).toISOString().replace(/\.\d{3}Z$/u, "Z") : null;
}

/** Local `HH:MM` of an ISO instant. */
function hhmm(iso: string): string {
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) ? `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}` : "--:--";
}

const BASIS: Record<string, string> = { "git-commit": "next commit", "file-mtime": "last file change", "next-entry": "next entry", "max-hours": "max hours" };

function totalsPanel(renderer: CliRenderer, theme: Theme, data: TimeData): Renderable[] {
  const totals = timeTotals(data);
  return [
    keyValueTable(renderer, theme, [
      ["Today", formatDuration(totals.today), theme.textStrong],
      ["This week", formatDuration(totals.week), theme.textStrong],
      ["Project", formatDuration(totals.project), theme.accent],
      ["Entries", `${data.sheet.totals.entries} closed ${glyphs.bullet} ${data.sheet.open.length} open`, data.sheet.open.length ? theme.warn : theme.text],
      ["Overlap", data.sheet.totals.overlap_seconds ? `${formatDuration(data.sheet.totals.overlap_seconds)} counted once` : "none", theme.textDim],
    ]),
  ];
}

function agentsPanel(renderer: CliRenderer, theme: Theme, data: TimeData, agents: string[], width: number): Renderable[] {
  if (!agents.length) return [dim(renderer, theme, "No closed entry yet. The clock starts with tasks status in_progress.")];
  const max = Math.max(1, ...agents.map((agent) => data.sheet.totals.agents[agent] ?? 0));
  return agents.map((agent, index) => {
    const seconds = data.sheet.totals.agents[agent] ?? 0;
    const { full, empty } = barCells(seconds, max, width);
    return segments(renderer, [[fit(agent, 14), theme.text], [" ", theme.text], [full, seriesColor(theme, index)], [empty, theme.textDim], [` ${formatDuration(seconds).padStart(6)}`, theme.textStrong]]);
  });
}

function daysPanel(renderer: CliRenderer, theme: Theme, data: TimeData, agents: string[], width: number): Renderable[] {
  const days = data.sheet.groups.slice(-TIME_DAYS);
  if (!days.length) return [dim(renderer, theme, "No recorded day yet. Closed entries appear here, one bar per day.")];
  const max = Math.max(1, ...days.map((day) => day.seconds));
  const nodes: Renderable[] = days.map((day) => {
    const parts: Segment[] = [[`${day.key.slice(5)} `, theme.text]];
    let used = 0;
    agents.forEach((agent, index) => {
      const cells = Math.round(((day.agents[agent] ?? 0) / max) * width);
      const take = Math.min(cells, width - used);
      if (take > 0) parts.push([glyphs.barFull.repeat(take), seriesColor(theme, index)]);
      used += Math.max(0, take);
    });
    parts.push([glyphs.barEmpty.repeat(Math.max(0, width - used)), theme.textDim]);
    parts.push([` ${formatDuration(day.seconds).padStart(6)}`, theme.textStrong]);
    return segments(renderer, parts);
  });
  nodes.push(spacer(renderer));
  nodes.push(segments(renderer, agents.flatMap((agent, index): Segment[] => [[`${glyphs.barFull} `, seriesColor(theme, index)], [`${agent}  `, theme.textDim]])));
  return nodes;
}

/** Creates the Time screen. */
export function createTimeScreen(store: ProjectStore): Screen {
  let data: TimeData | undefined;
  let failure: string | undefined;
  let list: ReturnType<typeof selectList> | undefined;
  let actions: ReturnType<typeof actionBar> | undefined;
  let redraw: () => void = () => {};
  let load: () => void = () => {};
  let generation = 0;

  const selectedGap = () => data?.gaps.find((gap) => gap.entry.id === list?.selected()?.id);

  const run = (label: string, work: () => Promise<string>) => {
    actions?.message(`${label}…`);
    work().then(
      (done) => { actions?.message(done, "ok"); void store.reload(); load(); },
      (error) => actions?.message(errorMessage(error).split("\n")[0] ?? "Failed.", "error"),
    );
  };
  const accept = () => {
    const gap = selectedGap();
    if (!gap) { actions?.message("No open entry selected."); return; }
    const end = gap.suggestion.end;
    actions?.ask(`Close ${gap.entry.key} ${gap.entry.id} at ${hhmm(end)} (${BASIS[gap.suggestion.basis] ?? gap.suggestion.basis}; time fix --source suggested)`, () =>
      run("Closing", async () => {
        await store.services.fixTimeEntry(store.project, gap.entry.key, gap.entry.id, end, "suggested");
        return `${gap.entry.key}: closed at ${hhmm(end)}`;
      }));
  };
  const adjust = (ctx: ScreenContext) => {
    const gap = selectedGap();
    if (!gap) { actions?.message("No open entry selected."); return; }
    ctx.prompt(`End of ${gap.entry.key} (HH:MM or ISO)`, (text) => {
      const end = parseEnd(text);
      if (!end) { actions?.message(`Not a time: "${text}". Use HH:MM or an ISO date-time.`, "error"); return; }
      actions?.ask(`Close ${gap.entry.key} ${gap.entry.id} at ${hhmm(end)} (time fix --source manual)`, () =>
        run("Closing", async () => {
          await store.services.fixTimeEntry(store.project, gap.entry.key, gap.entry.id, end, "manual");
          return `${gap.entry.key}: closed at ${hhmm(end)}`;
        }));
    });
  };

  return {
    id: "time",
    title: "Time",
    description: "Timesheet: today, week, project, days by agent and open entries",
    inTabBar: false,
    keys: [
      { key: "↑/↓", action: "entry" },
      { key: "Enter", action: "accept" },
      { key: "e", action: "end" },
      { key: "r", action: "reload" },
    ],
    mount: ({ renderer, theme }) => {
      const screenBox = new BoxRenderable(renderer, { flexDirection: "column", flexGrow: 1 });
      const top = new BoxRenderable(renderer, { flexDirection: "row", flexShrink: 0 });
      const totals = panel(renderer, theme, { title: "Totals", width: 36, active: true });
      const agents = panel(renderer, theme, { title: "By agent", flexGrow: 1 });
      top.add(totals);
      top.add(agents);
      const bottom = new BoxRenderable(renderer, { flexDirection: "row", flexGrow: 1 });
      const days = panel(renderer, theme, { title: "Recent days", flexGrow: 1 });
      list = selectList(renderer, theme, { title: "Open entries", emptyText: "No open entry: nothing to close.", width: listWidth(renderer, 60), onChange: () => redraw() });
      bottom.add(days);
      bottom.add(list.box);
      actions = actionBar(renderer, theme);
      const suggestion = new BoxRenderable(renderer, { height: 1, flexShrink: 0, flexDirection: "row", paddingLeft: 1 });
      screenBox.add(top);
      screenBox.add(bottom);
      screenBox.add(suggestion);
      screenBox.add(actions.box);
      for (const box of [totals, agents, days]) box.overflow = "hidden";

      redraw = () => {
        const barWidth = Math.max(8, Math.min(40, renderer.width - 36 - listWidth(renderer, 60) - 24));
        if (!data) {
          const text = failure ? `Unable to read the timesheet: ${failure}. Press r to retry.` : "Loading the timesheet…";
          replaceChildren(totals, [dim(renderer, theme, text)]);
          replaceChildren(agents, []);
          replaceChildren(days, []);
          replaceChildren(suggestion, []);
          return;
        }
        const names = Object.keys(data.sheet.totals.agents);
        replaceChildren(totals, totalsPanel(renderer, theme, data));
        replaceChildren(agents, agentsPanel(renderer, theme, data, names, Math.max(8, renderer.width - 36 - 32)));
        replaceChildren(days, daysPanel(renderer, theme, data, names, barWidth));
        const gap = selectedGap();
        replaceChildren(suggestion, gap
          ? [segments(renderer, [
            [`${glyphs.arrow} `, theme.accent],
            [`${gap.entry.key} `, theme.textStrong],
            [`open since ${hhmm(gap.entry.start)} (${formatClock(gap.entry.start)}) ${glyphs.bullet} suggested end ${hhmm(gap.suggestion.end)} from ${BASIS[gap.suggestion.basis] ?? gap.suggestion.basis}${gap.suggestion.capped ? " (capped)" : ""}`, theme.text],
          ])]
          : [dim(renderer, theme, data.gaps.length ? "" : "Every entry is closed.")]);
      };
      const fill = (next: TimeData) => {
        data = next;
        failure = undefined;
        const items: SelectItem[] = next.gaps.map((gap) => ({
          id: gap.entry.id,
          label: `${glyphs.running} ${fit(gap.entry.key, 16)} ${fit(gap.entry.agent, 12)} ${hhmm(gap.entry.start)} ${glyphs.arrow} ${hhmm(gap.suggestion.end)}`,
          color: theme.warn,
        }));
        list?.setItems(items);
        if (list) list.box.title = ` Open entries · ${next.gaps.length} `;
        redraw();
      };
      load = () => {
        const mine = ++generation;
        store.services.timeData(store.project).then(
          (next) => { if (mine === generation) fill(next); },
          (error) => { if (mine === generation) { failure = errorMessage(error); data = undefined; redraw(); } },
        );
      };
      redraw();
      const unsubscribe = store.subscribe(() => load());
      const onResize = () => redraw();
      renderer.on("resize", onResize);
      renderer.once("destroy", () => { unsubscribe(); renderer.off("resize", onResize); generation += 1; list = undefined; actions = undefined; });
      return screenBox;
    },
    onEnter: () => load(),
    onKey: (name, ctx) => {
      if (actions?.handleKey(name)) return true;
      switch (name) {
        case "up": case "k": list?.move(-1); return true;
        case "down": case "j": list?.move(1); return true;
        case "return": case "enter": accept(); return true;
        case "e": adjust(ctx); return true;
        case "r": load(); return true;
        default: return false;
      }
    },
  };
}

