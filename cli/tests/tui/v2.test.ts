/**
 * Spec 0037: the TUI as the short version of the web panel.
 *
 * Renders the Home, Time, Agents and Servers modules, the Overview phase and
 * the Specs task panel at every reference size of TUI.md over a copy of the
 * showcase project (mockup-first, with agents, servers, suggestions and
 * time entries), and exercises the writes: task status and flag, closing an
 * open time entry with the suggested end, editing a role, starting and
 * stopping a server through fake services, and the navigation keys `0`,
 * `Backspace` and the Home cards.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { formatClock, formatDuration, hasPhase, loadV2 } from "../../src/tui/v2.ts";
import { buildTimeline } from "../../src/domain/v2/timeline.ts";
import { addComment, setComment, specTarget } from "../../src/domain/v2/comments.ts";
import { homeColumns, homeNextStep } from "../../src/tui/screens/home.ts";
import { taskLine } from "../../src/tui/screens/specs.ts";
import { tailnetUrl } from "../../src/tui/screens/servers.ts";
import { parseEnd } from "../../src/tui/screens/time.ts";
import { tabKey } from "../../src/tui/screens/index.ts";
import type { ServerStatus } from "../../src/server/contract.ts";
import { EXAMPLE, fakeServices, isolateHome, mount } from "./helpers.ts";

const SHOWCASE = resolve(import.meta.dir, "../fixtures/showcase-project");
const SIZES: [number, number][] = [[80, 24], [100, 30], [130, 40], [200, 60]];

let restoreHome: () => void;
beforeAll(() => { restoreHome = isolateHome(); });
afterAll(() => restoreHome());

/** Copy of the showcase project in a temporary folder. */
function showcaseCopy(): { path: string; cleanup: () => void } {
  const path = mkdtempSync(join(tmpdir(), "specsfy-tui-v2-"));
  cpSync(SHOWCASE, path, { recursive: true });
  return { path, cleanup: () => rmSync(path, { recursive: true, force: true }) };
}

function stopped(name: ServerStatus["name"], port: number): ServerStatus {
  return { name, state: "stopped", managed: false, pid: null, port: null, preferredPort: port, urls: [], startedAt: null, command: null, message: null } as unknown as ServerStatus;
}

describe("read model and helpers", () => {
  test("durations, clocks, columns and tab digits", () => {
    expect(formatDuration(0)).toBe("0m");
    expect(formatDuration(45 * 60)).toBe("45m");
    expect(formatDuration(3 * 3600 + 5 * 60)).toBe("3h05");
    expect(formatClock(null)).toBe("--:--:--");
    expect(formatClock("2026-12-06T10:00:00Z", Date.parse("2026-12-06T10:12:04Z"))).toBe("00:12:04");
    expect([homeColumns(80), homeColumns(100), homeColumns(130), homeColumns(200)]).toEqual([2, 3, 4, 4]);
    expect([tabKey(0), tabKey(8), tabKey(9), tabKey(10)]).toEqual(["1", "9", "0", ""]);
  });

  test("the showcase project is mockup-first; example/ stays classic", async () => {
    const showcase = await loadV2(SHOWCASE);
    expect(hasPhase(showcase)).toBe(true);
    expect(showcase.project?.phase).toBe("mockup");
    expect(showcase.active.map((work) => `${work.spec} ${work.task}`)).toEqual(["0004 T004"]);
    expect(showcase.feedback.open).toBe(2);
    expect(showcase.agents.assigned).toBe(7);
    const classic = await loadV2(EXAMPLE);
    expect(hasPhase(classic)).toBe(false);
    expect(classic.active).toEqual([]);
    expect(classic.timeline).toBeNull();
  });

  test("timeline digest (spec 0041): version in preparation, the three zones and you are here", async () => {
    const { timeline } = await loadV2(SHOWCASE);
    expect(timeline).toMatchObject({ version: "1.0.0", status: "planned", target: "2026-12-20", remaining: { specs: 3, tasks: 4 }, phase: "mockup", milestone: { id: "M01", specs: 5, done: 2 } });
    const full = await buildTimeline(SHOWCASE);
    expect([timeline!.done, timeline!.now, timeline!.next]).toEqual([full.done.length, full.now.length, full.next.length]);
    expect(timeline!.done).toBeGreaterThan(0);
    expect(timeline!.next).toBeGreaterThan(0);
  });

  test("a v2 project without the phase panel shows the Timeline panel beside In development", async () => {
    const copy = showcaseCopy();
    try {
      const file = join(copy.path, ".specsfy", "project.json");
      writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), flow: "classic" }, null, 2));
      const tui = await mount({ project: copy.path, initialTab: "overview", width: 100, height: 30 });
      try {
        await tui.waitFor("Version 1.0.0");
        const frame = tui.frame();
        expect(frame).toContain("Timeline");
        expect(frame).toContain("In development · 1");
        expect(frame).not.toContain("Project phase");
      } finally {
        await tui.close();
      }
    } finally {
      copy.cleanup();
    }
  });

  test("comment count (spec 0039): open and planned comments of the spec reach the read model and the Overview", async () => {
    const copy = showcaseCopy();
    try {
      const before = await loadV2(copy.path);
      const work = before.active[0]!;
      const baseline = before.specs[work.specPath]!.comments;
      expect(work.comments).toBe(baseline);
      const target = specTarget(work.specPath);
      const add = async (text: string) => (await addComment(copy.path, target, { text, author: "luiz" })).id;
      await add("Aberto.");
      await setComment(copy.path, await add("Planejado."), { status: "planned" });
      await setComment(copy.path, await add("Aplicado."), { status: "applied", resolution: "feito" });
      await setComment(copy.path, await add("Descartado."), { status: "dismissed", resolution: "fora do escopo" });
      const after = await loadV2(copy.path);
      expect(after.specs[work.specPath]!.comments).toBe(baseline + 2);
      expect(after.active[0]!.comments).toBe(baseline + 2);
      const tui = await mount({ project: copy.path, initialTab: "overview", width: 200, height: 60 });
      try {
        await tui.waitFor(`${baseline + 2} comments`);
        expect(tui.frame()).toContain(`${work.spec} ${work.task}`);
      } finally {
        await tui.close();
      }
    } finally {
      copy.cleanup();
    }
  });

  test("a classic project without the v2 files keeps the Overview without the timeline", async () => {
    const tui = await mount({ project: EXAMPLE, initialTab: "overview", width: 130, height: 40 });
    try {
      await tui.waitFor("Progress");
      const frame = tui.frame();
      expect(frame).not.toContain("Timeline");
      expect(frame).not.toContain("You are here");
    } finally {
      await tui.close();
    }
  });

  test("task line: four statuses, clock only in progress, flag replaces the text", () => {
    const base = { id: "T001", text: "T001 [TEST] Write the scenario", since: null, seconds: 0 } as never;
    const now = Date.parse("2026-12-06T10:01:00Z");
    expect(taskLine({ ...(base as object), status: "open" } as never, false, 60, now)).toContain("○ T001 open");
    expect(taskLine({ ...(base as object), status: "done" } as never, false, 60, now)).toContain("✓ T001 done");
    expect(taskLine({ ...(base as object), status: "error", flag: "seed missing" } as never, true, 60, now)).toContain("> ✗ T001 error       ⚑ seed missing");
    expect(taskLine({ ...(base as object), status: "in_progress", since: "2026-12-06T10:00:00Z" } as never, false, 60, now)).toContain("◷ 00:01:00");
  });

  test("tailnet address and typed ends", () => {
    const server = { urls: ["http://localhost:4310", "http://192.168.0.5:4310", "http://100.101.2.3:4310"] } as ServerStatus;
    expect(tailnetUrl(server)).toBe("http://100.101.2.3:4310");
    expect(tailnetUrl({ urls: ["http://box.tail1234.ts.net:4310/"] } as ServerStatus)).toBe("http://box.tail1234.ts.net:4310/");
    expect(tailnetUrl({ urls: ["http://localhost:4310"] } as ServerStatus)).toBeUndefined();
    expect(parseEnd("nonsense")).toBeNull();
    expect(parseEnd("25:00")).toBeNull();
    expect(parseEnd("09:30", new Date(2026, 11, 6, 15, 0))).toBe(new Date(2026, 11, 6, 9, 30).toISOString().replace(/\.\d{3}Z$/u, "Z"));
    expect(parseEnd("2026-12-06T12:30:00.000Z")).toBe("2026-12-06T12:30:00Z");
  });

  test("next step: the phase comes first, then the spec cycle", async () => {
    const v2 = await loadV2(SHOWCASE);
    const step = homeNextStep({ overview: { specs: [], backlog: [], inbox: [], summary: {} } as never, installed: new Set(), lockError: null, v2, loadedAt: 0 } as never);
    expect(step.text).toContain("mockup → backend");
    expect(step.target).toBe("overview");
  });
});

describe("frames at the reference sizes", () => {
  let project: ReturnType<typeof showcaseCopy>;
  beforeAll(() => { project = showcaseCopy(); });
  afterAll(() => project.cleanup());

  const wanted: Record<string, (width: number) => string[]> = {
    home: () => ["1 • Overview", "0 • Time", "Agents", "Servers", "Next: Phase mockup → backend"],
    time: () => ["Totals", "16h30", "By agent", "codex", "Open entries · 0"],
    agents: () => ["Roles · 7/7 set", "orchestrator", "Exceptions · 1"],
    servers: () => ["Reviews waiting", "Servers · 0/4 running", "Panel", "2 open"],
    overview: (width) => ["Project phase", "◉ mockup", "You are here: mockup", "In development · 1", ...(width >= 170 ? ["Timeline", "Version 1.0.0 • planned", "◉ You are here: phase mockup", "7 ahead"] : ["◉ v1.0.0  ✓8 done  …4 now  ○7 ahead"]), "0004 T004"],
  };

  for (const [width, height] of SIZES) {
    for (const id of Object.keys(wanted)) {
      test(`${id} at ${width}x${height}`, async () => {
        const services = fakeServices({ servers: async () => [stopped("panel", 47310), stopped("mockup", 47311), stopped("storybook", 47312), stopped("app", 47313)] });
        const tui = await mount({ project: project.path, initialTab: id, width, height, services });
        try {
          const texts = wanted[id]!(width);
          // The screen and the header phase load separately: wait for both.
          for (const text of texts) await tui.waitFor(text);
          await tui.waitFor("◉ mockup → backend");
          const frame = tui.frame();
          for (const text of texts) expect(frame).toContain(text);
          expect(frame).toContain("◉ mockup → backend");
          expect(frame).toContain("q  quit");
          const lines = frame.split("\n").filter((line) => line.length);
          expect(lines.length).toBeLessThanOrEqual(height);
          for (const line of lines) expect([...line].length).toBeLessThanOrEqual(width);
        } finally {
          await tui.close();
        }
      });
    }
  }
});

describe("navigation", () => {
  test("0 opens Time, Backspace returns Home and a card opens its module", async () => {
    const project = showcaseCopy();
    const tui = await mount({ project: project.path, width: 140, height: 40 });
    try {
      await tui.waitFor("Progress");
      await tui.press("0");
      let frame = await tui.waitFor("⌫ Home");
      expect(frame).toContain("› Time");
      await tui.press("BACKSPACE");
      frame = await tui.waitFor("0 • Time");
      expect(frame).toContain("› Home");
      for (let index = 0; index < 11; index += 1) await tui.press("l");
      await tui.press("RETURN");
      frame = await tui.waitFor("Reviews waiting");
      expect(frame).toContain("› Servers");
      await tui.press("1");
      await tui.waitFor("Specs by state");
    } finally {
      await tui.close();
      project.cleanup();
    }
  });
});

describe("writes", () => {
  test("s sets the task status after the plan; f flags it", async () => {
    const project = showcaseCopy();
    const tui = await mount({ project: project.path, initialTab: "specs", width: 140, height: 40 });
    const jsonPath = join(project.path, "specs/in-progress/0004-cupons-de-desconto/spec.json");
    try {
      await tui.waitFor("Tasks");
      await tui.press("/");
      for (const key of "0004") await tui.press(key);
      await tui.press("RETURN");
      let frame = await tui.waitFor("> … T004 in progress");
      expect(frame).toContain("⚑ aguardando a regra");
      await tui.press("s");
      await tui.waitFor("Status of T004: 1 open   2 in progress   3 done   4 error");
      await tui.press("3");
      await tui.waitFor("Set T004 of 0004-cupons-de-desconto to done");
      await tui.press("y");
      frame = await tui.waitFor("T004: in progress → done");
      expect(JSON.parse(readFileSync(jsonPath, "utf8")).tasks.T004.status).toBe("done");
      expect(readFileSync(join(project.path, "specs/in-progress/0004-cupons-de-desconto/spec.md"), "utf8")).toMatch(/- \[x\] T004/u);
      await tui.waitFor("✓ T004 done");
      await tui.press("f");
      for (const key of "-") await tui.press(key);
      await tui.press("RETURN");
      await tui.waitFor("Clear the flag of T004");
      await tui.press("y");
      await tui.waitFor("flag cleared");
      expect(JSON.parse(readFileSync(jsonPath, "utf8")).tasks.T004.flag ?? null).toBeNull();
    } finally {
      await tui.close();
      project.cleanup();
    }
  });

  test("Enter closes an open time entry with the suggested end", async () => {
    const project = showcaseCopy();
    const jsonPath = join(project.path, "specs/in-progress/0005-avaliacoes-de-produtos/spec.json");
    const spec = JSON.parse(readFileSync(jsonPath, "utf8"));
    spec.tasks.T001.time.push({ id: "t-open-1", start: "2026-11-21T09:00:00Z", end: null, agent: "codex", model: null, role: "tests", source: "recorded", note: null });
    writeFileSync(jsonPath, JSON.stringify(spec, null, 2));
    const tui = await mount({ project: project.path, initialTab: "time", width: 140, height: 40 });
    try {
      await tui.waitFor("Open entries · 1");
      await tui.press("RETURN");
      await tui.waitFor("Close 0005/T001 t-open-1 at");
      await tui.press("y");
      await tui.waitFor("Open entries · 0");
      const entry = JSON.parse(readFileSync(jsonPath, "utf8")).tasks.T001.time.find((item: { id: string }) => item.id === "t-open-1");
      expect(entry.end).not.toBeNull();
      expect(entry.source).toBe("suggested");
    } finally {
      await tui.close();
      project.cleanup();
    }
  });

  test("Enter edits a role: agent, model, effort and the plan", async () => {
    const project = showcaseCopy();
    const tui = await mount({ project: project.path, initialTab: "agents", width: 140, height: 40 });
    try {
      await tui.waitFor("Roles · 7/7 set");
      await tui.press("RETURN");
      await tui.waitFor("Agent for orchestrator: 1");
      await tui.press("2");
      for (const key of "gpt-6-astra") await tui.press(key);
      await tui.press("RETURN");
      for (const key of "high") await tui.press(key);
      await tui.press("RETURN");
      await tui.waitFor("Set orchestrator to codex · gpt-6-astra · high");
      await tui.press("y");
      await tui.waitFor("orchestrator: codex · gpt-6-astra · high");
      const roles = JSON.parse(readFileSync(join(project.path, ".specsfy/agents.json"), "utf8")).roles;
      expect(roles.orchestrator).toMatchObject({ agent: "codex", model: "gpt-6-astra", effort: "high" });
    } finally {
      await tui.close();
      project.cleanup();
    }
  });

  test("Enter starts and stops a server after the plan; o opens it", async () => {
    const project = showcaseCopy();
    const calls: string[] = [];
    let state: ServerStatus = stopped("mockup", 47311);
    state = { ...state, command: "bun run mockup/server.ts --port {port}" } as ServerStatus;
    const services = fakeServices({
      servers: async () => [stopped("panel", 47310), state, stopped("storybook", 47312), stopped("app", 47313)],
      startServer: async (_project, name) => {
        calls.push(`start ${name}`);
        state = { ...state, state: "running", managed: true, pid: 4242, port: 47311, urls: ["http://localhost:47311", "http://100.101.2.3:47311"] } as ServerStatus;
        return state;
      },
      stopServer: async (_project, name) => {
        calls.push(`stop ${name}`);
        state = { ...state, state: "stopped", managed: false, pid: null, port: null, urls: [] } as ServerStatus;
        return { ...state, stopped: true };
      },
      openUrl: async (url) => { calls.push(`open ${url}`); },
    });
    const tui = await mount({ project: project.path, initialTab: "servers", width: 140, height: 40, services });
    try {
      await tui.waitFor("Servers · 0/4 running");
      await tui.press("j");
      await tui.waitFor("Server   Mockup");
      await tui.press("RETURN");
      await tui.waitFor("Start Mockup on port 47311");
      expect(calls).toEqual([]);
      await tui.press("y");
      await tui.waitFor("Mockup running at http://localhost:47311");
      await tui.waitFor("Servers · 1/4 running");
      await tui.press("o");
      await tui.waitFor("Opened http://localhost:47311");
      await tui.press("RETURN");
      await tui.waitFor("Stop Mockup (PID 4242");
      await tui.press("y");
      await tui.waitFor("Mockup stopped");
      expect(calls).toEqual(["start mockup", "open http://localhost:47311", "stop mockup"]);
    } finally {
      await tui.close();
      project.cleanup();
    }
  });
});

describe("showcase without port probe (spec 0043, extra item)", () => {
  test("the Servers frame is the same with the mockup port taken or free", async () => {
    const { serversStatus } = await import("../../src/server/processes.ts");
    const { withoutPortProbe } = await import("../../src/tui/services.ts");
    const project = showcaseCopy();
    const probe = Bun.listen({ hostname: "0.0.0.0", port: 0, socket: { data() {} } });
    const port = probe.port;
    probe.stop(true);
    const file = join(project.path, ".specsfy/servers.json");
    const servers = JSON.parse(readFileSync(file, "utf8"));
    servers.servers.mockup.port = port;
    writeFileSync(file, JSON.stringify(servers, null, 2));
    const frame = async () => {
      const tui = await mount({ project: project.path, initialTab: "servers", width: 140, height: 40, services: withoutPortProbe(fakeServices()) });
      try {
        return await tui.waitFor(/mockup → backend[^]*Mockup suggestions[^]*Mockup\s+stopped\s+:\d+/u);
      } finally {
        await tui.close();
      }
    };
    let busy: { stop: (closeActiveConnections?: boolean) => void } | undefined;
    try {
      const free = await frame();
      busy = Bun.listen({ hostname: "0.0.0.0", port, socket: { data() {} } });
      expect((await serversStatus(project.path)).servers.find((item) => item.name === "mockup")!.state).toBe("external");
      expect((await serversStatus(project.path, undefined, { probe: false })).servers.find((item) => item.name === "mockup")!.state).toBe("stopped");
      const taken = await frame();
      expect(taken).toBe(free);
      expect(taken).not.toMatch(/Mockup\s+external/u);
    } finally {
      busy?.stop(true);
      project.cleanup();
    }
  });
});

describe("migration notice on the Overview (spec 0043)", () => {
  test("a v1 project shows the band with migrate v2 --check; a migrated one does not", async () => {
    const path = mkdtempSync(join(tmpdir(), "specsfy-tui-v1-"));
    const { mkdirSync } = await import("node:fs");
    mkdirSync(join(path, "specs", "draft", "0001-pedidos"), { recursive: true });
    writeFileSync(join(path, "specs", "draft", "0001-pedidos", "spec.md"), "# 0001 Pedidos\n\n| Campo | Valor |\n| --- | --- |\n| Status | Draft |\n\n### 14. Tarefas\n\n- [ ] T001 [CODE] Criar — Depends: none\n");
    try {
      const v2 = await loadV2(path, Date.now(), { probePorts: false });
      expect(v2.migration?.specs).toBe(1);
      const tui = await mount({ project: path, initialTab: "overview", width: 140, height: 40 });
      try {
        const frame = await tui.waitFor("migrate v2 --check");
        expect(frame).toContain("! v1 project • 1 spec without spec.json");
      } finally {
        await tui.close();
      }
      mkdirSync(join(path, ".specsfy"), { recursive: true });
      writeFileSync(join(path, ".specsfy", "project.json"), JSON.stringify({ schema: "specsfy.project/1", flow: "classic" }));
      expect((await loadV2(path, Date.now(), { probePorts: false })).migration).toBeNull();
    } finally {
      rmSync(path, { recursive: true, force: true });
    }
  });
});
