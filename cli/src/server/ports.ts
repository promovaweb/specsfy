/**
 * Ports and addresses of `specsfy serve` (spec 0030).
 *
 * `findFreePort` probes the preferred port and the next ones on the given
 * host and returns the first that accepts a listener; a busy port is never
 * freed by killing its owner. `serverUrls` lists the addresses printed by
 * `serve` and returned by `GET /servers`: `localhost`, the LAN IPv4 and, when
 * the `tailscale` CLI exists on the machine, the tailnet name and IPv4.
 */
import { createServer } from "node:net";
import { networkInterfaces } from "node:os";
import { AppError } from "../app/errors.ts";
import { ExitCode } from "../app/exit-codes.ts";

/** How many ports after the preferred one are probed. */
export const PORT_ATTEMPTS = 50;

/** `true` when a listener can bind `port` on `host` right now. */
export function isPortFree(port: number, host = "0.0.0.0"): Promise<boolean> {
  return new Promise((resolve) => {
    const probe = createServer();
    probe.unref();
    probe.once("error", () => resolve(false));
    probe.listen({ port, host, exclusive: true }, () => probe.close(() => resolve(true)));
  });
}

/**
 * First free port from `preferred` up to `preferred + attempts - 1`. Exits
 * with SERVER_UNAVAILABLE when none is free.
 */
export async function findFreePort(preferred: number, host = "0.0.0.0", attempts = PORT_ATTEMPTS): Promise<number> {
  if (!Number.isInteger(preferred) || preferred < 1 || preferred > 65535) {
    throw new AppError(ExitCode.USAGE, `Invalid port: ${preferred}. Use a number from 1 to 65535.`);
  }
  for (let port = preferred; port < Math.min(preferred + attempts, 65536); port += 1) {
    if (await isPortFree(port, host)) return port;
  }
  throw new AppError(ExitCode.SERVER_UNAVAILABLE, `No free port from ${preferred} to ${preferred + attempts - 1} on ${host}.`, { preferred, host });
}

/** First non-internal IPv4 address of the machine, or `null`. */
export function lanAddress(): string | null {
  for (const list of Object.values(networkInterfaces())) {
    for (const item of list ?? []) {
      if (item.family === "IPv4" && !item.internal && !item.address.startsWith("100.")) return item.address;
    }
  }
  return null;
}

/** Tailnet identity of this machine. */
export interface TailnetInfo {
  name: string | null;
  ip: string | null;
}

let tailnetCache: TailnetInfo | null | undefined;

/**
 * Tailnet name (`host.tailnet.ts.net`) and IPv4 from `tailscale status
 * --json`, or `null` when the CLI is missing, stopped or slow. Cached for the
 * process; `SPECSFY_TAILSCALE=0` disables the lookup (tests).
 */
export function tailnet(): TailnetInfo | null {
  if (tailnetCache !== undefined) return tailnetCache;
  tailnetCache = null;
  if (process.env.SPECSFY_TAILSCALE === "0" || !Bun.which("tailscale")) return null;
  try {
    const run = Bun.spawnSync(["tailscale", "status", "--json"], { stdout: "pipe", stderr: "ignore", timeout: 2000 });
    if (run.exitCode !== 0) return null;
    const status = JSON.parse(run.stdout.toString()) as { Self?: { DNSName?: string; TailscaleIPs?: string[] } };
    const name = status.Self?.DNSName?.replace(/\.$/u, "") || null;
    const ip = status.Self?.TailscaleIPs?.find((value) => value.includes(".")) ?? null;
    tailnetCache = name || ip ? { name, ip } : null;
  } catch {
    tailnetCache = null;
  }
  return tailnetCache;
}

/**
 * Addresses of a server on `port`. A loopback host yields only `localhost`;
 * `0.0.0.0` adds the LAN IP and the tailnet name; any other host is listed
 * as given.
 */
export function serverUrls(port: number, host = "0.0.0.0"): string[] {
  const urls = [`http://localhost:${port}`];
  if (host === "127.0.0.1" || host === "localhost" || host === "::1") return urls;
  if (host !== "0.0.0.0" && host !== "::") return [...urls, `http://${host}:${port}`];
  const lan = lanAddress();
  if (lan) urls.push(`http://${lan}:${port}`);
  const net = tailnet();
  if (net?.name) urls.push(`http://${net.name}:${port}`);
  else if (net?.ip) urls.push(`http://${net.ip}:${port}`);
  return urls;
}
