/**
 * Smoke test of the compiled binary, the last step of `bun run validate`.
 *
 * `bun test` runs the TypeScript sources; the binary is bundled by
 * `bun build --compile` and can behave differently (the 0.32.0 release
 * started with `invalid skills inventory: not an object` only once
 * compiled). This script runs `dist/<bin>` itself, with no network:
 *
 * - `--version` prints the version of package.json;
 * - `--skill tui` prints the embedded documentation;
 * - `mcp --list` lists the tools;
 * - `doctor --json` answers with the checks (exit 0 or 3);
 * - `install` materializes the framework in a temporary project from this
 *   repository and the Designfy and MVPfy test fixtures through the embedded `skills` CLI,
 *   in `.agents/skills/` and in the Claude Code copy under `.claude/skills/`;
 * - `update --check` then reports the project in sync with the inventory;
 * - `serve --only panel` on a high port answers `/api/v1/project` and
 *   serves the `index.html` of the panel embedded in `web.gen.ts`.
 *
 * Usage: bun run smoke (after bun run build).
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { manifest } from "../src/app/manifest.ts";
import { DESIGNFY_SKILLS } from "../src/domain/designfy.ts";
import { MVPFY_SKILLS } from "../src/domain/mvpfy.ts";
import { prepareDesignfyFixture } from "../tests/designfy-fixture.ts";

const CLI = resolve(import.meta.dir, "..");
const REPOSITORY = resolve(CLI, "..");
const binary = join(CLI, "dist", process.platform === "win32" ? `${manifest.bin}.exe` : manifest.bin);

if (!existsSync(binary)) {
  console.error(`${binary} not found. Run: bun run build`);
  process.exit(1);
}

const root = mkdtempSync(join(tmpdir(), "specsfy-smoke-"));
const home = join(root, "home");
const project = join(root, "project");
let designfyEnv: Record<string, string>;
mkdirSync(home);
mkdirSync(project);
writeFileSync(join(home, "settings.json"), JSON.stringify({ catalog: { repository: REPOSITORY }, update: { check: false } }));

/**
 * Starts `serve --only panel` on a high port, waits for `/api/v1/project`,
 * fetches the root and stops the server. `SPECSFY_WEB_DIST` points to a
 * missing folder so the embedded panel is the one served.
 */
async function serveCheck(): Promise<{ api: boolean; page: boolean; detail: string }> {
  const port = 47000 + Math.floor(Math.random() * 2000);
  const child = Bun.spawn([binary, "serve", "--only", "panel", "--host", "127.0.0.1", "--port", String(port), "--no-open", "--project", project], {
    cwd: root,
    env: { ...process.env, [`${manifest.envPrefix}_HOME`]: home, NO_COLOR: "1", SPECSFY_TAILSCALE: "0", SPECSFY_WEB_DIST: join(root, "no-web-dist") },
    stdout: "pipe",
    stderr: "pipe",
  });
  let output = "";
  const decoder = new TextDecoder();
  void (async () => {
    for await (const chunk of child.stdout) output += decoder.decode(chunk);
  })();
  try {
    const deadline = Date.now() + 15000;
    let base: string | null = null;
    while (!base && Date.now() < deadline) {
      base = output.match(/http:\/\/(?:localhost|127\.0\.0\.1):(\d+)/u)?.[0] ?? null;
      if (!base) await Bun.sleep(100);
    }
    if (!base) return { api: false, page: false, detail: `serve did not print its address:\n${output}` };
    base = base.replace("localhost", "127.0.0.1");
    let api = false;
    let body = "";
    while (!api && Date.now() < deadline) {
      try {
        const response = await fetch(`${base}/api/v1/project`);
        body = await response.text();
        api = response.ok && JSON.parse(body).ok === true;
      } catch {
        await Bun.sleep(150);
      }
    }
    const page = await fetch(`${base}/`).then((response) => response.text()).catch(() => "");
    return { api, page: page.includes("<div id=\"root\"") && !page.includes("não foi compilado"), detail: `${body.slice(0, 300)}\n${page.slice(0, 300)}` };
  } finally {
    child.kill("SIGTERM");
    await Promise.race([child.exited, Bun.sleep(3000)]);
    if (child.exitCode === null) child.kill("SIGKILL");
  }
}

/** Runs the binary and returns exit code and output. */
function run(args: string[]): { code: number; stdout: string; stderr: string } {
  const result = Bun.spawnSync([binary, ...args], {
    cwd: root,
    env: {
      ...process.env,
      [`${manifest.envPrefix}_HOME`]: home,
      ...designfyEnv,
      NO_COLOR: "1",
    },
    stdout: "pipe",
    stderr: "pipe",
  });
  return { code: result.exitCode ?? 1, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

const failures: string[] = [];
/** Records one check; prints ✓ or ✗ with the output on failure. */
function check(name: string, ok: boolean, detail: () => string): void {
  if (ok) console.log(`✓ ${name}`);
  else {
    failures.push(name);
    console.error(`✗ ${name}\n${detail()}`);
  }
}

try {
  designfyEnv = prepareDesignfyFixture(root, home);
  const version = run(["--version"]);
  check("--version", version.code === 0 && version.stdout.includes(manifest.version), () => version.stdout + version.stderr);

  const skill = run(["--skill", "tui"]);
  check("--skill tui", skill.code === 0 && skill.stdout.includes("TUI"), () => skill.stderr);

  const tools = run(["mcp", "--list"]);
  check("mcp --list", tools.code === 0 && tools.stdout.includes("framework_update"), () => tools.stdout + tools.stderr);

  const doctor = run(["doctor", "--json"]);
  check("doctor --json", [0, 3].includes(doctor.code) && doctor.stdout.includes('"checks"'), () => doctor.stdout + doctor.stderr);

  const install = run(["install", "--latest", "--project", project, "--json"]);
  check("install Specsfy, Designfy and MVPfy together", install.code === 0 &&
    ["specsfy-setup", ...DESIGNFY_SKILLS, ...MVPFY_SKILLS].every((name) => existsSync(join(project, ".agents", "skills", name, "SKILL.md"))),
  () => install.stdout + install.stderr);
  // Spec 0025: the default agents include Claude Code, which reads .claude/skills/.
  check("install also writes the Claude Code copy", existsSync(join(project, ".claude", "skills", "specsfy-setup", "SKILL.md")),
    () => install.stdout + install.stderr);
  // Spec 0026: install registers the Specsfy MCP server for the four agents.
  check("install writes the MCP entry of the four agents",
    [".mcp.json", ".codex/config.toml", "opencode.json", ".agents/plugins/specsfy/mcp_config.json"].every((file) => existsSync(join(project, file)) && readFileSync(join(project, file), "utf8").includes("specsfy")),
    () => install.stdout + install.stderr);

  const update = run(["update", "--check", "--latest", "--project", project, "--json"]);
  check("update --check after install", update.code === 0 && update.stdout.includes('"in_sync": true'), () => update.stdout + update.stderr);

  const served = await serveCheck();
  check("serve answers /api/v1/project", served.api, () => served.detail);
  check("serve delivers the embedded panel", served.page, () => served.detail);
} finally {
  rmSync(root, { recursive: true, force: true });
}

if (failures.length) {
  console.error(`The compiled binary failed ${failures.length} smoke check(s).`);
  process.exit(1);
}
console.log(`✓ dist/${manifest.bin} passed the smoke test`);
