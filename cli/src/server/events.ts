/**
 * Real-time events of `specsfy serve` (spec 0030): file watcher, snapshot
 * diff and the Server-Sent Events hub.
 *
 * The watcher follows `specs/`, `.specsfy/`, `docs/` and the root Markdown
 * files, gathers the changed paths for a short debounce, and then compares a
 * snapshot of the project with the previous one. Changes made by the API,
 * the CLI, the MCP server or a person in an editor all produce the same
 * events, so the routes never emit by hand. `specsFingerprint` decides
 * whether the specs need a rescan.
 *
 * Event body: `{ type, at, payload }`; the SSE `event:` field repeats `type`.
 */
import { existsSync, watch, type FSWatcher } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { specsFingerprint, scanSpecs } from "../domain/progress.ts";
import { readSpecFile, specNumber, taskViews } from "../domain/v2/spec-file.ts";
import { readProjectFile } from "../domain/v2/project-file.ts";
import { collectEntries, targetKey } from "../domain/v2/time.ts";
import { listComments } from "../domain/v2/comments.ts";
import { readChangelog } from "../domain/v2/changelog.ts";
import { readFindings } from "../domain/v2/findings.ts";
import { folderOf } from "../core/overview.ts";
import { nowIso } from "../domain/v2/json-file.ts";
import { WRITABLE_ROOT_FILES, type EventPayloads, type EventType, type ServerEvent, type ServerName, type ServerState, type SpecState } from "./contract.ts";
import { feedbackItems } from "./views.ts";
import { runFilePath } from "./processes.ts";

/** Debounce of the watcher, in milliseconds. */
export const DEBOUNCE_MS = 150;

type Listener = (event: ServerEvent) => void;

/** Fan-out of events to the open SSE streams. */
export class EventHub {
  private listeners = new Set<Listener>();

  /** Subscribes; returns the unsubscribe function. */
  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Number of open streams. */
  get size(): number {
    return this.listeners.size;
  }

  /** Sends one event to every stream. */
  emit<K extends EventType>(type: K, payload: EventPayloads[K]): void {
    const event = { type, at: nowIso(), payload } as ServerEvent;
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch {
        // A broken stream is dropped by its own cancel handler.
      }
    }
  }

  /** SSE response bound to this hub, with a heartbeat comment every 15 seconds. */
  stream(signal?: AbortSignal): Response {
    const encoder = new TextEncoder();
    let unsubscribe = () => {};
    let heartbeat: ReturnType<typeof setInterval> | undefined;
    const body = new ReadableStream<Uint8Array>({
      start: (controller) => {
        const send = (text: string) => {
          try {
            controller.enqueue(encoder.encode(text));
          } catch {
            unsubscribe();
          }
        };
        send(`: connected ${nowIso()}\nretry: 2000\n\n`);
        unsubscribe = this.subscribe((event) => send(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`));
        heartbeat = setInterval(() => send(`: ping\n\n`), 15_000);
        signal?.addEventListener("abort", () => {
          unsubscribe();
          clearInterval(heartbeat);
          try {
            controller.close();
          } catch {
            // Already closed.
          }
        });
      },
      cancel: () => {
        unsubscribe();
        clearInterval(heartbeat);
      },
    });
    return new Response(body, {
      headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store", connection: "keep-alive", "x-accel-buffering": "no" },
    });
  }
}

interface SpecSnapshot {
  state: SpecState | "legacy";
  digest: string;
  tasks: Map<string, { status: string; flag: string | null; agent: string | null }>;
}

/** Snapshot of the parts of the project that produce typed events. */
export interface Snapshot {
  fingerprint: string;
  specs: Map<string, SpecSnapshot>;
  phase: string | null;
  time: Map<string, { key: string; open: boolean }>;
  comments: Map<string, { status: string; replies: number; spec: string | null; file: string | null; reviewTask: string | null }>;
  feedback: Map<string, { status: string; route: string; kind: string }>;
  servers: Map<string, { state: string; port: number | null }>;
  /** Releases of `.specsfy/changelog.json` by version (`unreleased` for the open block). */
  releases: Map<string, { version: string | null; status: string; items: number; digest: string }>;
  /** Findings of the Hermes agents (spec 0042), by id. */
  findings?: Map<string, { agent: string; severity: string; title: string; spec: string | null }>;
}

async function releasesSnapshot(root: string): Promise<Snapshot["releases"]> {
  const out: Snapshot["releases"] = new Map();
  try {
    for (const release of (await readChangelog(root)).data.releases) {
      out.set(release.version ?? "unreleased", { version: release.version, status: release.status, items: release.items.length, digest: String(Bun.hash(JSON.stringify(release))) });
    }
  } catch {
    // Unreadable changelog this round.
  }
  return out;
}

async function findingsSnapshot(root: string): Promise<NonNullable<Snapshot["findings"]>> {
  const out: NonNullable<Snapshot["findings"]> = new Map();
  try {
    for (const item of (await readFindings(root)).data.items) out.set(item.id, { agent: item.agent, severity: item.severity, title: item.title, spec: item.spec ?? null });
  } catch {
    // Unreadable findings this round.
  }
  return out;
}

async function specsSnapshot(root: string): Promise<Map<string, SpecSnapshot>> {
  const out = new Map<string, SpecSnapshot>();
  for (const spec of await scanSpecs(root)) {
    const file = (await readSpecFile(spec.path)).data;
    const tasks = new Map(taskViews(spec.content, file).map((view) => [view.id, { status: view.status, flag: view.flag, agent: view.agent }]));
    out.set(specNumber(spec.path), { state: folderOf(spec.path), digest: `${spec.content.length}:${Bun.hash(spec.content)}:${Bun.hash(JSON.stringify(file))}`, tasks });
  }
  return out;
}

async function serversSnapshot(root: string): Promise<Map<string, { state: string; port: number | null }>> {
  try {
    const data = JSON.parse(await readFile(runFilePath(root), "utf8")) as { servers?: Record<string, { state?: string; port?: number | null }> };
    return new Map(Object.entries(data.servers ?? {}).map(([name, entry]) => [name, { state: String(entry.state ?? "stopped"), port: entry.port ?? null }]));
  } catch {
    return new Map();
  }
}

/** Takes a full snapshot of the project. `previous` lets unchanged specs skip the rescan. */
export async function takeSnapshot(root: string, previous?: Snapshot): Promise<Snapshot> {
  const fingerprint = await specsFingerprint(root);
  const specs = previous && previous.fingerprint === fingerprint ? previous.specs : await specsSnapshot(root);
  let phase: string | null = null;
  try {
    phase = (await readProjectFile(root)).data.phase ?? null;
  } catch {
    phase = previous?.phase ?? null;
  }
  const time = new Map<string, { key: string; open: boolean }>();
  try {
    for (const item of await collectEntries(root)) time.set(item.entry.id, { key: targetKey(item.target), open: item.entry.end === null });
  } catch {
    // Unreadable time files keep the map empty for this round.
  }
  const comments: Snapshot["comments"] = new Map();
  try {
    for (const comment of await listComments(root)) {
      comments.set(comment.id, {
        status: comment.status,
        replies: comment.replies?.length ?? 0,
        spec: comment.target.kind === "spec" ? comment.target.spec : null,
        file: comment.target.kind === "file" ? comment.target.file : null,
        reviewTask: comment.reviewTask ?? null,
      });
    }
  } catch {
    // Comments unreadable this round.
  }
  const feedback = new Map((await feedbackItems(root)).map((item) => [item.id, { status: item.status, route: item.route, kind: item.kind }]));
  return { fingerprint, specs, phase, time, comments, feedback, servers: await serversSnapshot(root), releases: await releasesSnapshot(root), findings: await findingsSnapshot(root) };
}

/** Events produced by the difference between two snapshots, in emission order. */
export function diffSnapshots(before: Snapshot, after: Snapshot): ServerEvent[] {
  const at = nowIso();
  const out: ServerEvent[] = [];
  const push = <K extends EventType>(type: K, payload: EventPayloads[K]) => out.push({ type, at, payload } as ServerEvent);
  for (const [id, spec] of after.specs) {
    const old = before.specs.get(id);
    if (!old || old.state !== spec.state || old.digest !== spec.digest) {
      push("spec.changed", { spec: id, state: (spec.state === "legacy" ? "draft" : spec.state) as SpecState });
    }
    for (const [task, now] of spec.tasks) {
      const was = old?.tasks.get(task);
      if (was && (was.status !== now.status || was.flag !== now.flag)) push("task.status", { spec: id, task, status: now.status as EventPayloads["task.status"]["status"], flag: now.flag, agent: now.agent });
    }
  }
  if (before.phase !== after.phase) push("project.changed", { phase: after.phase as EventPayloads["project.changed"]["phase"] });
  for (const [id, entry] of after.time) {
    const old = before.time.get(id);
    if (!old || old.open !== entry.open) {
      const [spec, task] = entry.key.startsWith("scope:") ? [null, null] : entry.key.split("/");
      push("time.changed", { spec: spec ?? null, task: task && !task.startsWith("stage:") ? task : null, entry: id, open: entry.open });
    }
  }
  for (const [id, comment] of after.comments) {
    const old = before.comments.get(id);
    if (!old) push("comment.created", { id, spec: comment.spec, file: comment.file, reviewTask: comment.reviewTask });
    else if (old.status !== comment.status || old.replies !== comment.replies) {
      push("comment.changed", { id, spec: comment.spec, file: comment.file, status: comment.status as EventPayloads["comment.changed"]["status"], replies: comment.replies });
    }
  }
  for (const [id, item] of after.feedback) {
    const old = before.feedback.get(id);
    if (!old) push("feedback.created", { id, route: item.route, kind: item.kind as EventPayloads["feedback.created"]["kind"] });
    else if (old.status !== item.status) push("feedback.changed", { id, status: item.status as EventPayloads["feedback.changed"]["status"] });
  }
  for (const [key, release] of after.releases) {
    const old = before.releases?.get(key);
    if (!old || old.digest !== release.digest) push("release.changed", { version: release.version, status: release.status as EventPayloads["release.changed"]["status"] });
  }
  for (const [id, item] of after.findings ?? []) {
    if (before.findings && !before.findings.has(id)) push("finding.created", { id, agent: item.agent, severity: item.severity as EventPayloads["finding.created"]["severity"], title: item.title, spec: item.spec });
  }
  for (const [name, server] of after.servers) {
    const old = before.servers.get(name);
    if (!old || old.state !== server.state || old.port !== server.port) {
      push("servers.changed", { name: name as ServerName, state: server.state as ServerState, port: server.port });
    }
  }
  return out;
}

/** True when a project-relative path is followed by the watcher. */
export function isWatched(path: string): boolean {
  if (!path || path.includes("node_modules") || path.startsWith(".git/")) return false;
  if ((WRITABLE_ROOT_FILES as readonly string[]).includes(path)) return true;
  return path.startsWith("specs/") || path.startsWith(".specsfy/") || path.startsWith("docs/");
}

/** Running watcher; `close` stops it. */
export interface ProjectWatcher {
  close(): void;
  /** Forces a check now (used by tests and after the server writes). */
  flush(): Promise<void>;
}

/**
 * Watches the project and emits on `hub`. Uses `fs.watch` (recursive) on the
 * followed folders and the root; when a watch cannot be opened, a poll every
 * `pollMs` compares the snapshot instead.
 */
export async function watchProject(root: string, hub: EventHub, options: { pollMs?: number } = {}): Promise<ProjectWatcher> {
  let snapshot = await takeSnapshot(root);
  const pending = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | null = null;
  const watchers: FSWatcher[] = [];
  let poll: ReturnType<typeof setInterval> | undefined;

  const check = async () => {
    // Editor and atomic-write temporaries (no .md/.json extension and gone by now) are not reported.
    const paths = [...pending].filter((path) => !path.startsWith(".specsfy/run/") && !/\.tmp$/u.test(path) && (/\.(md|json)$/u.test(path) || existsSync(join(root, path))));
    pending.clear();
    const next = await takeSnapshot(root, snapshot);
    const events = diffSnapshots(snapshot, next);
    snapshot = next;
    if (paths.length) hub.emit("files.changed", { paths: paths.sort() });
    for (const event of events) hub.emit(event.type, event.payload as never);
  };
  const run = () => {
    running = (running ?? Promise.resolve()).then(check).catch(() => {}).finally(() => { running = null; });
    return running;
  };
  const queue = (path: string) => {
    pending.add(path);
    clearTimeout(timer);
    timer = setTimeout(() => { void run(); }, DEBOUNCE_MS);
  };
  const open = (directory: string, recursive: boolean, prefix: string) => {
    try {
      const watcher = watch(directory, { recursive }, (_event, name) => {
        if (!name) return;
        const path = (prefix ? `${prefix}/` : "") + String(name).split(sep).join("/");
        if (isWatched(path)) queue(path);
      });
      watcher.on("error", () => {});
      watchers.push(watcher);
      return true;
    } catch {
      return false;
    }
  };
  // A folder created after start is caught by the root watch on the next restart; the poll covers a missing watcher.
  let watching = open(root, false, "");
  for (const folder of ["specs", ".specsfy", "docs"]) {
    if (existsSync(join(root, folder))) watching = open(join(root, folder), true, folder) && watching;
  }
  if (!watching) {
    poll = setInterval(() => { void run(); }, options.pollMs ?? 1000);
  }
  return {
    close() {
      clearTimeout(timer);
      clearInterval(poll);
      for (const watcher of watchers) watcher.close();
    },
    async flush() {
      clearTimeout(timer);
      await run();
    },
  };
}

/** Relative path helper for callers that hold absolute paths. */
export function projectPath(root: string, absolute: string): string {
  return relative(root, absolute).split(sep).join("/");
}
