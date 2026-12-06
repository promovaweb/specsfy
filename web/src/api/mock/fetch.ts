/**
 * Test helper: replaces `fetch` with the in-memory mock server, so screens
 * run against the same data as `bun run dev:mock` without a network.
 */
import { createMockServer, type MockServer } from "./server.ts";

export function installMockFetch(server: MockServer = createMockServer({ now: () => Date.parse("2026-12-06T15:00:00Z") })): MockServer {
  const fake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const method = init?.method ?? "GET";
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
    const result = server.handle(method, url, body);
    return new Response(JSON.stringify(result.body), { status: result.status, headers: { "Content-Type": "application/json" } });
  };
  globalThis.fetch = fake as typeof fetch;
  return server;
}
