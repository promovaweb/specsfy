/**
 * Vite plugin that serves the mock API in `vite --mode mock`.
 *
 * - `/api/v1/*`: every route of the contract, from `server.ts`;
 * - `/api/v1/events`: Server-Sent Events, with a `tick()` every 6 seconds
 *   (`SPECSFY_MOCK_TICK_MS` changes it; `0` turns the simulation off);
 * - `/__mock/mockup/*`, `/__mock/app/*`, `/__mock/storybook/*`: small HTML
 *   pages that stand in for the mockup, the Laravel app and Storybook in the
 *   panel frames.
 */
import type { Plugin } from "vite";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createMockServer } from "./server.ts";
import { renderFakePage } from "./pages.ts";

async function readBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  if (!chunks.length) return undefined;
  const text = Buffer.concat(chunks).toString("utf8");
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export function mockApiPlugin(): Plugin {
  const mock = createMockServer();
  const tickMs = Number(process.env.SPECSFY_MOCK_TICK_MS ?? 6000);
  let timer: ReturnType<typeof setInterval> | null = null;
  return {
    name: "specsfy-mock-api",
    configureServer(server) {
      if (tickMs > 0) timer = setInterval(() => mock.tick(), tickMs);
      server.httpServer?.on("close", () => timer && clearInterval(timer));
      server.middlewares.use(async (request: IncomingMessage, response: ServerResponse, next: () => void) => {
        const url = request.url ?? "/";
        if (url.startsWith("/__mock/")) {
          const html = renderFakePage(url);
          if (!html) return next();
          response.setHeader("Content-Type", "text/html; charset=utf-8");
          response.end(html);
          return;
        }
        if (!url.startsWith("/api/v1")) return next();
        if (url.startsWith("/api/v1/events")) {
          response.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
          response.write(": specsfy mock events\n\n");
          const unsubscribe = mock.subscribe((event) => response.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`));
          const ping = setInterval(() => response.write(": ping\n\n"), 15000);
          request.on("close", () => {
            unsubscribe();
            clearInterval(ping);
          });
          return;
        }
        if (url.startsWith("/api/v1/__reset")) {
          mock.reset();
          response.end("{}");
          return;
        }
        const body = request.method === "GET" ? undefined : await readBody(request);
        const result = mock.handle(request.method ?? "GET", url, body);
        response.statusCode = result.status;
        response.setHeader("Content-Type", "application/json; charset=utf-8");
        response.end(JSON.stringify(result.body));
      });
    },
  };
}
