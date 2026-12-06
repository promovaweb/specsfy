/**
 * Ports and processes of `specsfy serve` (spec 0030): a busy port moves to
 * the next free one and the state records it; Specsfy stops only what it
 * opened; `.specsfy/run/` goes to `.gitignore`; the CLI and the MCP tools
 * share the definitions.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { createServer, type Server } from "node:net";
import { join } from "node:path";
import { isolate, json, makeProject, text } from "./helpers.ts";
import { findFreePort, serverUrls } from "../../src/server/ports.ts";
import { serverLogs, serversStatus, startServer, stopServer } from "../../src/server/processes.ts";
import { CLI_DIR, cliEnv } from "../lifecycle/helpers.ts";

let project: ReturnType<typeof makeProject>;
let restore: () => void;
let blocker: Server;
let busy: number;

function listen(port: number): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen({ port, host: "0.0.0.0" }, () => resolve(server));
  });
}

beforeAll(async () => {
  project = makeProject();
  restore = isolate(project.home);
  process.env.SPECSFY_TAILSCALE = "0";
  busy = await findFreePort(46310);
  blocker = await listen(busy);
});

afterAll(async () => {
  await stopServer(project.root, "storybook").catch(() => {});
  blocker.close();
  restore();
  delete process.env.SPECSFY_TAILSCALE;
  project.cleanup();
});

describe("serve: ports and processes", () => {
  test("busy port: findFreePort picks the next one", async () => {
    expect(await findFreePort(busy)).toBe(busy + 1);
    expect(serverUrls(4310, "127.0.0.1")).toEqual(["http://localhost:4310"]);
  });

  test("a port used by another process shows as external and is never stopped", async () => {
    writeFileSync(join(project.root, ".specsfy", "servers.json"), JSON.stringify({ schema: "specsfy.servers/1", host: "0.0.0.0", servers: { mockup: { port: busy } } }));
    const status = (await serversStatus(project.root)).servers.find((server) => server.name === "mockup")!;
    expect(status).toMatchObject({ state: "external", managed: false, port: busy });
    const stopped = await stopServer(project.root, "mockup");
    expect(stopped.stopped).toBe(false);
  });

  test("start on a busy preferred port records the next port, then stop", async () => {
    const script = `Bun.serve({ port: Number(process.env.PORT), hostname: "0.0.0.0", fetch: () => new Response("ok") }); console.log("listening " + process.env.PORT);`;
    writeFileSync(join(project.root, "story.ts"), script);
    writeFileSync(join(project.root, ".specsfy", "servers.json"), JSON.stringify({
      schema: "specsfy.servers/1", host: "0.0.0.0", custom: true,
      servers: { storybook: { port: busy, command: `${process.execPath} run story.ts` } },
    }));
    const status = await startServer(project.root, "storybook", { waitMs: 10_000 });
    expect(status).toMatchObject({ state: "running", managed: true, port: busy + 1 });
    expect(status.message).toContain(`Port ${busy} was busy`);
    const run = json(join(project.root, ".specsfy", "run", "servers.json"));
    expect(run.servers.storybook).toMatchObject({ port: busy + 1, managed: true, state: "running" });
    expect(text(join(project.root, ".gitignore"))).toContain(".specsfy/run/");
    expect(json(join(project.root, ".specsfy", "servers.json")).custom).toBe(true);
    expect(await (await fetch(`http://127.0.0.1:${busy + 1}/`)).text()).toBe("ok");
    expect((await serverLogs(project.root, "storybook")).lines.join("\n")).toContain(`listening ${busy + 1}`);
    const stopped = await stopServer(project.root, "storybook");
    // The preferred port is still held by the blocker, so the server now reads as external there.
    expect(stopped).toMatchObject({ stopped: true, managed: false, pid: null });
    expect(await findFreePort(busy + 1)).toBe(busy + 1);
  });

  test("a server without a command exits with SERVER_UNAVAILABLE", async () => {
    await expect(startServer(project.root, "mockup")).rejects.toMatchObject({ code: 11 });
  });

  test("CLI servers list --json and serve status share the definition", async () => {
    for (const args of [["servers", "list"], ["serve", "status"]]) {
      const proc = Bun.spawn(["bun", "run", join(CLI_DIR, "src/main.ts"), ...args, "--project", project.root, "--json"], { cwd: CLI_DIR, env: { ...cliEnv(project.home), SPECSFY_TAILSCALE: "0" }, stdout: "pipe", stderr: "pipe" });
      const out = JSON.parse(await new Response(proc.stdout).text());
      expect(await proc.exited).toBe(0);
      expect(out.data.servers).toHaveLength(4);
    }
  });
});
