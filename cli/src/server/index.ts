/**
 * Local server of a Specsfy project (spec 0030): `Bun.serve` with the panel,
 * the `/api/v1` API and the Server-Sent Events, on `0.0.0.0` by default and
 * without authentication (local network and tailnet use).
 *
 * `startPanelServer` is the reusable core (tests start it on port 0);
 * `runServe` is the foreground `specsfy serve`: it picks the port, records
 * the panel in `.specsfy/run/servers.json`, starts the mockup and Storybook
 * when configured, prints the addresses and stops what it opened on Ctrl+C.
 */
import { spawn } from "node:child_process";
import { getPath, readSettings } from "../config/settings.ts";
import { createRouter } from "./router.ts";
import { apiRoutes } from "./api.ts";
import { EventHub, watchProject, type ProjectWatcher } from "./events.ts";
import { resolvePanelSource, servePanel, type PanelSource } from "./static.ts";
import { autoStartNames, preference, readServersFile, recordServer, serveHost, shutdownSync, startServer } from "./processes.ts";
import { findFreePort, serverUrls } from "./ports.ts";
import type { ServerName } from "./contract.ts";

/** Running panel server. */
export interface PanelServer {
  server: ReturnType<typeof Bun.serve>;
  hub: EventHub;
  watcher: ProjectWatcher | null;
  source: PanelSource;
  port: number;
  host: string;
  /** Stops the HTTP server and the watcher. */
  stop(): Promise<void>;
}

/** Options of `startPanelServer`. */
export interface PanelOptions {
  host?: string;
  /** `0` asks the system for a free port. */
  port?: number;
  /** Disable the file watcher (tests that only call routes). */
  watch?: boolean;
  source?: PanelSource;
}

/** Starts the HTTP server of a project and its watcher. */
export async function startPanelServer(root: string, options: PanelOptions = {}): Promise<PanelServer> {
  const hub = new EventHub();
  const api = createRouter(apiRoutes, root, hub);
  const source = options.source ?? (await resolvePanelSource());
  const host = options.host ?? "0.0.0.0";
  const server = Bun.serve({
    hostname: host,
    port: options.port ?? 4310,
    idleTimeout: 0,
    async fetch(request) {
      const response = await api(request);
      if (response) return response;
      return servePanel(source, request);
    },
  });
  const watcher = options.watch === false ? null : await watchProject(root, hub);
  return {
    server,
    hub,
    watcher,
    source,
    port: server.port ?? options.port ?? 0,
    host,
    async stop() {
      watcher?.close();
      server.stop(true);
    },
  };
}

function watcherClose(panel: PanelServer): void {
  try {
    panel.watcher?.close();
  } catch {
    // Already closed.
  }
}

/** Options of `runServe` (the `serve` command). */
export interface ServeOptions {
  host?: string;
  port?: number;
  /** `panel` starts only the panel; `all` (default) also the mockup and Storybook. */
  only?: "panel" | "all";
  open?: boolean;
  stderr: (text: string) => void;
  stdout: (text: string) => void;
  json: boolean;
}

function openBrowser(url: string): void {
  const command = process.platform === "darwin" ? "open" : process.platform === "win32" ? "cmd" : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
  try {
    spawn(command, args, { detached: true, stdio: "ignore" }).unref();
  } catch {
    // No browser launcher: the address is printed anyway.
  }
}

/** Foreground `specsfy serve`; resolves only when the process is stopped. */
export async function runServe(root: string, options: ServeOptions): Promise<never> {
  const file = (await readServersFile(root)).data;
  const host = serveHost(file, options.host, root);
  const preferred = options.port ?? preference(file, "panel").port;
  const port = await findFreePort(preferred, host);
  if (port !== preferred) options.stderr(`Port ${preferred} is busy; the panel uses ${port}.`);
  const panel = await startPanelServer(root, { host, port });
  await recordServer(root, "panel", { port, pid: process.pid, startedAt: new Date().toISOString().replace(/\.\d{3}Z$/u, "Z"), state: "running", command: "specsfy serve", managed: true, message: port !== preferred ? `Port ${preferred} was busy; using ${port}.` : null, log: null });
  const started: ServerName[] = [];
  if (options.only !== "panel") {
    for (const name of await autoStartNames(root)) {
      try {
        const status = await startServer(root, name, { host });
        started.push(name);
        options.stderr(`${name}: ${status.urls[0] ?? `port ${status.port}`}${status.message ? ` (${status.message})` : ""}`);
      } catch (e) {
        options.stderr(`${name}: not started (${e instanceof Error ? e.message : String(e)})`);
      }
    }
  }
  const urls = serverUrls(port, host);
  if (options.json) {
    options.stdout(JSON.stringify({ ok: true, command: "specsfy serve", data: { host, port, urls, panel: panel.source.kind, started } }));
  } else {
    options.stdout([
      `Specsfy panel running (${panel.source.kind === "none" ? "API only, panel not built" : `panel from ${panel.source.kind}`})`,
      ...urls.map((url) => `  ${url}`),
      `No authentication: use it on your machine, local network or tailnet only. Ctrl+C stops.`,
    ].join("\n"));
  }
  const open = options.open ?? getPath(readSettings(), "serve.openBrowser") === true;
  if (open) openBrowser(urls[0]!);
  // The entry point exits on SIGINT right away, so the cleanup runs in the
  // synchronous `exit` event: children opened here get SIGTERM and the state
  // file marks them and the panel stopped. SIGTERM is turned into an exit.
  process.once("exit", () => {
    watcherClose(panel);
    shutdownSync(root, started);
  });
  process.once("SIGTERM", () => process.exit(0));
  return new Promise<never>(() => {});
}
