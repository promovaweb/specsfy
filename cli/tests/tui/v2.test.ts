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
    overview: () => ["Project phase", "◉ mockup", "You are here: mockup", "In development · 1", "0004 T004"],
  };

  for (const [width, height] of SIZES) {
    for (const id of Object.keys(wanted)) {
      test(`${id} at ${width}x${height}`, async () => {
        const services = fakeServices({ servers: async () => [stopped("panel", 47310), stopped("mockup", 47311), stopped("storybook", 47312), stopped("app", 47313)] });
        const tui = await mount({ project: project.path, initialTab: id, width, height, services });
        try {
          const texts = wanted[id]!(width);
          await tui.waitFor(texts[texts.length - 1]!);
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
