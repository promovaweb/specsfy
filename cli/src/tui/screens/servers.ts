/**
 * Servers tab (spec 0037): the panel, mockup, Storybook and application
 * servers, controlled from the TUI.
 *
 * The list shows each server with state (symbol, color and word), port and
 * first address; the detail shows PID, start, every address (localhost, LAN
 * and tailnet), command, message and log. A band on top counts the open
 * mockup suggestions and the Storybook components waiting for approval.
 *
 * `Enter` starts a stopped server or stops one Specsfy opened, after the
 * plan (command, port, log, or the PID that receives SIGTERM) is confirmed;
 * `o` opens the first address in the browser and `c` copies the tailnet
 * address with OSC 52. The state comes from `serversStatus` of
 * `src/server/processes.ts`, which reads `.specsfy/run/servers.json`, so a
 * server opened by `serve` in another terminal shows up too; the tab polls
 * it every two seconds while visible.
 */
import { BoxRenderable, type CliRenderer, type Renderable } from "@opentui/core";
import { actionBar, dim, keyValueTable, panel, segments, selectList, fit, listWidth, type Segment, type SelectItem } from "../components.ts";
import { glyphs, type Theme } from "../theme.ts";
import type { Screen, ScreenContext } from "../screen.ts";
import type { ProjectStore } from "../store.ts";
import { errorMessage } from "../store.ts";
import type { ServerName, ServerStatus } from "../../server/contract.ts";
import { replaceChildren, serverTone } from "./shared.ts";

/** Polling interval of the server states while the tab is visible, in ms. */
export const SERVERS_POLL_MS = 2000;

const LABELS: Record<ServerName, string> = { panel: "Panel", mockup: "Mockup", storybook: "Storybook", app: "Application" };

/** Tailnet address of a server: the URL on a `*.ts.net` name or a 100.64.0.0/10 IP. */
export function tailnetUrl(status: ServerStatus): string | undefined {
  return status.urls.find((url) => /\.ts\.net[:/]/u.test(url) || /^https?:\/\/100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./u.test(url));
}

/** List rows of the servers. */
export function serverItems(theme: Theme, servers: ServerStatus[]): SelectItem[] {
  return servers.map((server) => {
    const tone = serverTone(theme, server.state);
    const port = server.port ?? server.preferredPort;
    return {
      id: server.name,
      label: `${tone.glyph} ${fit(LABELS[server.name], 12)} ${fit(tone.word, 9)} :${String(port).padEnd(6)} ${server.urls[0] ?? "-"}`,
      color: tone.color,
    };
  });
}

function detailRows(renderer: CliRenderer, theme: Theme, server: ServerStatus): Renderable[] {
  const tone = serverTone(theme, server.state);
  return [
    keyValueTable(renderer, theme, [
      ["Server", LABELS[server.name], theme.textStrong],
      ["State", `${tone.glyph} ${tone.word}${server.managed ? " (opened by Specsfy)" : ""}`, tone.color],
      ["Port", server.port ? `${server.port}${server.port !== server.preferredPort ? ` (preferred ${server.preferredPort})` : ""}` : `${server.preferredPort} (preferred)`],
      ["PID", server.pid ? String(server.pid) : "-"],
      ["Started", server.startedAt ? new Date(server.startedAt).toLocaleString() : "-"],
      server.name === "panel"
        ? ["Command", server.command ?? "this binary: serve --only panel", theme.text]
        : ["Command", server.command ?? `none: set servers.${server.name}.command in .specsfy/servers.json`, server.command ? theme.text : theme.warn],
      ["Log", `.specsfy/run/logs/${server.name}.log`, theme.textDim],
    ]),
    ...(server.urls.length
      ? [dim(renderer, theme, "Addresses"), ...server.urls.map((url) => segments(renderer, [[`  ${url === tailnetUrl(server) ? glyphs.external : glyphs.arrow} `, theme.accent], [url, theme.accentSecondary]]))]
      : [dim(renderer, theme, "No address: the server is not running.")]),
    ...(server.message ? [segments(renderer, [[`${glyphs.warn} `, theme.warn], [server.message, theme.text]])] : []),
  ];
}

/** Line of counters: open mockup suggestions and Storybook approvals. */
function countersLine(renderer: CliRenderer, theme: Theme, store: ProjectStore): Renderable {
  const state = store.state();
  const v2 = state.status === "loading" ? undefined : state.snapshot?.v2;
  if (!v2) return dim(renderer, theme, "Loading the mockup and Storybook counters…");
  const parts: Segment[] = [];
  const open = v2.feedback.open + v2.feedback.planned;
  parts.push(["Mockup suggestions ", theme.textDim]);
  parts.push(open ? [`${glyphs.warn} ${v2.feedback.open} open ${glyphs.bullet} ${v2.feedback.planned} planned`, theme.warn] : [`${glyphs.ok} none open`, theme.ok]);
  parts.push(["    Storybook ", theme.textDim]);
  if (!v2.storybook) parts.push([`${glyphs.pending} not set up`, theme.textDim]);
  else {
    const waiting = v2.storybook.pending + v2.storybook.stale + v2.storybook.revoked;
    parts.push(waiting
      ? [`${glyphs.warn} ${v2.storybook.pending} pending ${glyphs.bullet} ${v2.storybook.stale} stale${v2.storybook.revoked ? ` ${glyphs.bullet} ${v2.storybook.revoked} revoked` : ""}`, theme.warn]
      : [`${glyphs.ok} ${v2.storybook.approved}/${v2.storybook.total} approved`, theme.ok]);
  }
  return segments(renderer, parts);
}

/** Creates the Servers screen. */
export function createServersScreen(store: ProjectStore): Screen {
  let servers: ServerStatus[] | undefined;
  let failure: string | undefined;
  let serverList: ReturnType<typeof selectList> | undefined;
  let actions: ReturnType<typeof actionBar> | undefined;
  let load: () => void = () => {};
  let timer: ReturnType<typeof setInterval> | undefined;
  let busy = false;
  let generation = 0;

  const selected = () => servers?.find((server) => server.name === serverList?.selected()?.id);
  const toggle = () => {
    const server = selected();
    if (!server || busy) return;
    const label = LABELS[server.name];
    if (server.state === "external") {
      actions?.message(`${label}: ${server.message ?? "a process Specsfy did not open uses the port"}. Specsfy does not stop it.`);
      return;
    }
    if (server.managed && (server.state === "running" || server.state === "starting")) {
      actions?.ask(`Stop ${label} (PID ${server.pid}, SIGTERM to its process group)`, () => {
        busy = true;
        actions?.message(`Stopping ${label}…`);
        store.services.stopServer(store.project, server.name).then(
          (result) => { busy = false; actions?.message(result.stopped ? `${label} stopped` : result.message ?? `${label} was not running`, result.stopped ? "ok" : "info"); load(); },
          (error) => { busy = false; actions?.message(errorMessage(error).split("\n")[0] ?? "Failed.", "error"); load(); },
        );
      });
      return;
    }
    if (!server.command && server.name !== "panel") {
      actions?.message(`${label} has no command. Set servers.${server.name}.command in .specsfy/servers.json.`, "error");
      return;
    }
    const plan = server.name === "panel" ? "this binary with serve --only panel" : server.command;
    actions?.ask(`Start ${label} on port ${server.preferredPort} with ${plan} (log .specsfy/run/logs/${server.name}.log)`, () => {
      busy = true;
      actions?.message(`Starting ${label}: waiting for port ${server.preferredPort}…`);
      store.services.startServer(store.project, server.name).then(
        (result) => { busy = false; actions?.message(`${label} ${result.state} at ${result.urls[0] ?? `port ${result.port}`}`, "ok"); load(); },
        (error) => { busy = false; actions?.message(errorMessage(error).split("\n")[0] ?? "Failed.", "error"); load(); },
      );
    });
  };
  const open = () => {
    const server = selected();
    const url = server?.urls[0];
    if (!server || !url) { actions?.message(`${server ? LABELS[server.name] : "Server"} is not running: start it with Enter.`); return; }
    store.services.openUrl(url).then(
      () => actions?.message(`Opened ${url}`, "ok"),
      (error) => actions?.message(`Unable to open the browser (${errorMessage(error)}). Address: ${url}`, "error"),
    );
  };
  const copy = (ctx: ScreenContext) => {
    const server = selected();
    if (!server) return;
    const url = tailnetUrl(server);
    if (!url) { actions?.message(server.urls.length ? "No tailnet address: Tailscale is not running on this machine." : `${LABELS[server.name]} is not running.`); return; }
    const copied = ctx.renderer.copyToClipboardOSC52(url);
    actions?.message(copied ? `Copied ${url}` : `This terminal does not accept OSC 52. Address: ${url}`, copied ? "ok" : "info");
  };

  return {
    id: "servers",
    title: "Servers",
    description: "Panel, mockup, Storybook and application: start, stop and open",
    inTabBar: false,
    keys: [
      { key: "↑/↓", action: "server" },
      { key: "Enter", action: "start/stop" },
      { key: "o", action: "open" },
      { key: "c", action: "copy tailnet" },
      { key: "r", action: "refresh" },
    ],
    mount: ({ renderer, theme }) => {
      const screenBox = new BoxRenderable(renderer, { flexDirection: "column", flexGrow: 1 });
      const counters = panel(renderer, theme, { title: "Reviews waiting" });
      counters.flexShrink = 0;
      const row = new BoxRenderable(renderer, { flexDirection: "row", flexGrow: 1 });
      const detail = panel(renderer, theme, { title: "Server", flexGrow: 1 });
      detail.overflow = "hidden";
      const showDetail = () => {
        const server = selected();
        if (!servers) {
          replaceChildren(detail, [dim(renderer, theme, failure ? `Unable to read the servers: ${failure}. Press r to retry.` : "Reading .specsfy/run/servers.json…")]);
          return;
        }
        replaceChildren(detail, server ? detailRows(renderer, theme, server) : [dim(renderer, theme, "No server selected.")]);
      };
      serverList = selectList(renderer, theme, { title: "Servers", emptyText: "No servers", active: true, width: listWidth(renderer, 70), onChange: () => showDetail() });
      actions = actionBar(renderer, theme);
      row.add(serverList.box);
      row.add(detail);
      screenBox.add(counters);
      screenBox.add(row);
      screenBox.add(actions.box);
      const drawCounters = () => replaceChildren(counters, [countersLine(renderer, theme, store)]);
      load = () => {
        const mine = ++generation;
        store.services.servers(store.project).then(
          (next) => {
            if (mine !== generation) return;
            servers = next;
            failure = undefined;
            serverList?.setItems(serverItems(theme, next));
            const running = next.filter((server) => server.state === "running" || server.state === "starting").length;
            if (serverList) serverList.box.title = ` Servers · ${running}/${next.length} running `;
            showDetail();
          },
          (error) => { if (mine === generation) { failure = errorMessage(error); servers = undefined; showDetail(); } },
        );
      };
      showDetail();
      drawCounters();
      const unsubscribe = store.subscribe(() => drawCounters());
      renderer.once("destroy", () => {
        unsubscribe();
        generation += 1;
        if (timer) clearInterval(timer);
        timer = undefined;
        serverList = undefined;
        actions = undefined;
      });
      return screenBox;
    },
    onEnter: () => {
      load();
      if (!timer) timer = setInterval(() => { if (!busy) load(); }, SERVERS_POLL_MS);
    },
    onLeave: () => {
      if (timer) clearInterval(timer);
      timer = undefined;
    },
    onKey: (name, ctx) => {
      if (actions?.handleKey(name)) return true;
      switch (name) {
        case "up": case "k": serverList?.move(-1); return true;
        case "down": case "j": serverList?.move(1); return true;
        case "return": case "enter": toggle(); return true;
        case "o": open(); return true;
        case "c": copy(ctx); return true;
        case "r": load(); return true;
        default: return false;
      }
    },
  };
}
