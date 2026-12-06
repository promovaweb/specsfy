/**
 * Herdr tab layout (spec 0042): default layout, `layout --apply` outside
 * Herdr or with `hc` missing (warning, exit 11, layout file recorded), and on herdr-core with a fake `hc` on
 * the PATH: missing tabs opened without touching the person's tabs, state
 * recorded by `sync` and read back by `show`.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defaultTabs, detectSurface, layoutCommand, layoutFilePath, showState, stateFilePath, syncState } from "../../src/domain/v2/herdr-layout.ts";
import { CLI_DIR, cliEnv } from "../lifecycle/helpers.ts";
import { isolate, json, makeProject } from "./helpers.ts";

let project: ReturnType<typeof makeProject>;
let restore: () => void;
const saved = { hc: process.env.HC_TERMINAL_ID, herdr: process.env.HERDR_ENV, path: process.env.PATH, hcBin: process.env.SPECSFY_HC_BIN, herdrBin: process.env.SPECSFY_HERDR_BIN };

beforeEach(() => {
  project = makeProject();
  restore = isolate(project.home);
  delete process.env.HC_TERMINAL_ID;
  delete process.env.HERDR_ENV;
  // Never reach the real Herdr of the machine.
  process.env.SPECSFY_HC_BIN = join(project.home, "no-hc");
  process.env.SPECSFY_HERDR_BIN = join(project.home, "no-herdr");
});
afterEach(() => {
  restore();
  project.cleanup();
  for (const [key, value] of [["HC_TERMINAL_ID", saved.hc], ["HERDR_ENV", saved.herdr], ["PATH", saved.path], ["SPECSFY_HC_BIN", saved.hcBin], ["SPECSFY_HERDR_BIN", saved.herdrBin]] as const) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

/** Fake `hc`: `ls --json` lists the space `project` with tabs codigo (busy) and notas; `run` is logged. */
function fakeHc(dir: string): string {
  mkdirSync(dir, { recursive: true });
  const log = join(dir, "hc.log");
  const terminals = [
    { address: "t1", agent: "claude-code", cwd: project.root, state: "live", status: "done", where: "project / orquestrador" },
    { address: "t2", agent: "codex", cwd: project.root, state: "live", status: "working", where: "project / codigo" },
    { address: "t3", agent: "zsh", cwd: project.root, state: "live", where: "project / notas" },
    { address: "t9", agent: "zsh", cwd: "/tmp", state: "live", where: "outro / codigo" },
  ];
  writeFileSync(join(dir, "ls.json"), JSON.stringify({ terminals }));
  writeFileSync(join(dir, "hc"), `#!/bin/sh
echo "$@" >> "${log}"
case "$1" in
  ls) cat "${join(dir, "ls.json")}" ;;
  get) echo '{"labels":{"herdr.space":"sp0123"}}' ;;
  run) echo '{"address":"t5"}' ;;
esac
exit 0
`);
  chmodSync(join(dir, "hc"), 0o755);
  return log;
}

describe("herdr: outside Herdr", () => {
  test("the default layout has the six tabs of the spec", async () => {
    expect(detectSurface({})).toBe("none");
    expect(detectSurface({ HC_TERMINAL_ID: "t1" })).toBe("desktop");
    expect(detectSurface({ HERDR_ENV: "1" })).toBe("tui");
    const shown = await layoutCommand(project.root);
    expect(shown.layout.tabs.map((tab) => tab.name)).toEqual(["orquestrador", "codigo", "interface", "specs", "servidores", "hermes"]);
    expect(shown.layout.tabs).toEqual(defaultTabs());
    expect(shown.exists).toBe(false);
  });

  test("layout --apply outside Herdr warns, exits 11 and records the layout; sync writes nothing; show has no sync time", async () => {
    const env = { ...cliEnv(project.home), SPECSFY_HC_BIN: join(project.home, "no-hc"), SPECSFY_HERDR_BIN: join(project.home, "no-herdr") } as Record<string, string>;
    delete env.HC_TERMINAL_ID;
    delete env.HERDR_ENV;
    const proc = Bun.spawn(["bun", "run", join(CLI_DIR, "src/main.ts"), "herdr", "layout", "--apply", "--project", project.root], { cwd: CLI_DIR, env, stdout: "pipe", stderr: "pipe" });
    const stderr = await new Response(proc.stderr).text();
    expect(await proc.exited).toBe(11);
    expect(stderr).toContain("Outside Herdr");
    expect(stderr).toContain("layout was recorded");
    expect(existsSync(layoutFilePath(project.root))).toBe(true);
    const show = Bun.spawn(["bun", "run", join(CLI_DIR, "src/main.ts"), "herdr", "show", "--project", project.root], { cwd: CLI_DIR, env, stdout: "pipe", stderr: "pipe" });
    const shown = await new Response(show.stdout).text();
    expect(await show.exited).toBe(0);
    expect(shown).toContain("No state recorded yet");
    expect(shown).not.toContain("Synced");
    const synced = await syncState(project.root);
    expect(synced).toMatchObject({ written: false, state: { surface: "none" } });
    expect(existsSync(stateFilePath(project.root))).toBe(false);
  });
});

describe("herdr: herdr-core with a fake hc", () => {
  test("apply opens only the missing tabs; sync records who is in each tab", async () => {
    const dir = join(project.home, "fake-bin");
    const log = fakeHc(dir);
    process.env.SPECSFY_HC_BIN = join(dir, "hc");
    process.env.HC_TERMINAL_ID = "t1";

    const applied = await layoutCommand(project.root, { apply: true });
    expect(applied.applied).toBe(true);
    expect(applied.opened.map((item) => item.name)).toEqual(["interface", "specs", "servidores", "hermes"]);
    expect(applied.opened.every((item) => item.ok)).toBe(true);
    const calls = readFileSync(log, "utf8");
    expect(calls).toMatch(/run --bg --name project-interface --cwd \S+ --label herdr.space=sp0123 --label herdr.tab=tb[0-9a-f]{32}/u);
    expect(calls).not.toMatch(/kill|rm |close/u);
    expect(json(layoutFilePath(project.root)).schema).toBe("specsfy.herdr/1");

    const synced = await syncState(project.root);
    expect(synced.written).toBe(true);
    const codigo = synced.state.tabs.find((tab) => tab.name === "codigo")!;
    expect(codigo).toMatchObject({ present: true, busy: true });
    expect(codigo.terminals.map((item) => item.id)).toEqual(["t2"]);
    expect(synced.state.tabs.find((tab) => tab.name === "specs")).toMatchObject({ present: false });
    expect(synced.state.extra.map((tab) => tab.name)).toEqual(["notas"]);
    const shown = await showState(project.root);
    expect(shown).toMatchObject({ exists: true, surface: "desktop" });
    expect(shown.state.tabs.find((tab) => tab.name === "orquestrador")!.terminals[0]!.agent).toBe("claude-code");
  });
});

describe("herdr: herdr-core without hc", () => {
  test("apply with a missing hc records the layout and reports Herdr as unavailable", async () => {
    process.env.SPECSFY_HC_BIN = join(project.home, "no-hc");
    process.env.HC_TERMINAL_ID = "t1";
    const applied = await layoutCommand(project.root, { apply: true });
    expect(applied).toMatchObject({ surface: "desktop", unavailable: true, applied: false, exists: true });
    expect(applied.message).toContain("Herdr did not answer");
    expect(existsSync(layoutFilePath(project.root))).toBe(true);
  });
});
