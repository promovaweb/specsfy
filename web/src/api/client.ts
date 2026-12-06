/**
 * Typed client of the Specsfy local API (`/api/v1`).
 *
 * Every function returns the `data` of the success envelope and throws
 * `ApiRequestError` with the failure envelope otherwise. Signatures come
 * from the `Routes` table of `contract.ts`.
 */
import {
  API_BASE,
  type ApiError,
  type Envelope,
  type RouteKey,
  type RouteQueries,
  type Routes,
} from "./contract.ts";

/** Error thrown for a failure envelope or a network failure. */
export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly error: ApiError,
  ) {
    super(error.message);
    this.name = "ApiRequestError";
  }
  get code() {
    return this.error.code;
  }
}

type Params<K extends RouteKey> = K extends `${string}:${string}` ? Record<string, string> : undefined;
type Query<K extends RouteKey> = K extends keyof RouteQueries ? RouteQueries[K] : undefined;

export interface RequestOptions<K extends RouteKey> {
  params?: Params<K>;
  query?: Query<K>;
  body?: Routes[K]["body"];
  signal?: AbortSignal;
}

/** Builds the URL of a route key, filling `:params` and the query string. */
export function routeUrl(key: RouteKey, params?: Record<string, string>, query?: Record<string, unknown>): string {
  const path = key.slice(key.indexOf(" ") + 1).replace(/:(\w+)/g, (_, name: string) => {
    const value = params?.[name];
    if (value === undefined) throw new Error(`Missing route param ${name} for ${key}`);
    return encodeURIComponent(value);
  });
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(query ?? {})) if (value !== undefined && value !== null && value !== "") search.set(name, String(value));
  const qs = search.toString();
  return `${API_BASE}${path}${qs ? `?${qs}` : ""}`;
}

/** Calls one route of the contract. */
export async function request<K extends RouteKey>(key: K, options: RequestOptions<K> = {}): Promise<Routes[K]["data"]> {
  const method = key.slice(0, key.indexOf(" "));
  const url = routeUrl(key, options.params as Record<string, string> | undefined, options.query as Record<string, unknown> | undefined);
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: options.body !== undefined ? { "Content-Type": "application/json", Accept: "application/json" } : { Accept: "application/json" },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (error) {
    throw new ApiRequestError(0, { code: "server_unavailable", message: "Sem conexão com o servidor do Specsfy. Confira se o specsfy serve está rodando." });
  }
  let envelope: Envelope<Routes[K]["data"]>;
  try {
    envelope = (await response.json()) as Envelope<Routes[K]["data"]>;
  } catch {
    throw new ApiRequestError(response.status, { code: "internal", message: `Resposta inválida do servidor (${response.status}).` });
  }
  if (!envelope.ok) throw new ApiRequestError(response.status, envelope.error);
  return envelope.data;
}

/** Convenience wrappers used by the screens. */
export const api = {
  project: () => request("GET /project"),
  changePhase: (body: Routes["POST /project/phase"]["body"]) => request("POST /project/phase", { body }),
  specs: () => request("GET /specs"),
  spec: (id: string) => request("GET /specs/:id", { params: { id } }),
  taskStatus: (id: string, task: string, body: Routes["POST /specs/:id/tasks/:task/status"]["body"]) => request("POST /specs/:id/tasks/:task/status", { params: { id, task }, body }),
  taskFlag: (id: string, task: string, text: string | null) => request("POST /specs/:id/tasks/:task/flag", { params: { id, task }, body: { text } }),
  transition: (id: string, to: Routes["POST /specs/:id/transition"]["body"]["to"]) => request("POST /specs/:id/transition", { params: { id }, body: { to } }),
  backlog: () => request("GET /backlog"),
  inbox: () => request("GET /inbox"),
  capture: (body: Routes["POST /inbox"]["body"]) => request("POST /inbox", { body }),
  milestones: () => request("GET /milestones"),
  file: (path: string) => request("GET /files", { query: { path } }),
  writeFile: (path: string, body: Routes["PUT /files"]["body"]) => request("PUT /files", { query: { path }, body }),
  tree: () => request("GET /tree"),
  timesheet: (query: RouteQueries["GET /timesheet"]) => request("GET /timesheet", { query }),
  gaps: () => request("GET /time/gaps"),
  fixTime: (body: Routes["POST /time/fix"]["body"]) => request("POST /time/fix", { body }),
  addTime: (body: Routes["POST /time/add"]["body"]) => request("POST /time/add", { body }),
  agents: () => request("GET /agents"),
  saveAgents: (body: Routes["PUT /agents"]["body"]) => request("PUT /agents", { body }),
  feedback: (query: RouteQueries["GET /feedback"] = {}) => request("GET /feedback", { query }),
  createFeedback: (body: Routes["POST /feedback"]["body"]) => request("POST /feedback", { body }),
  patchFeedback: (id: string, body: Routes["PATCH /feedback/:id"]["body"]) => request("PATCH /feedback/:id", { params: { id }, body }),
  comments: (query: RouteQueries["GET /comments"] = {}) => request("GET /comments", { query }),
  createComment: (body: Routes["POST /comments"]["body"]) => request("POST /comments", { body }),
  replyComment: (id: string, body: Routes["POST /comments/:id/replies"]["body"]) => request("POST /comments/:id/replies", { params: { id }, body }),
  patchComment: (id: string, body: Routes["PATCH /comments/:id"]["body"]) => request("PATCH /comments/:id", { params: { id }, body }),
  changelog: () => request("GET /changelog"),
  releases: () => request("GET /releases"),
  release: (version: string) => request("GET /releases/:version", { params: { version } }),
  cutRelease: (body: Routes["POST /releases/cut"]["body"]) => request("POST /releases/cut", { body }),
  timeline: (query: RouteQueries["GET /timeline"] = {}) => request("GET /timeline", { query }),
  trace: () => request("GET /trace"),
  mockupRoutes: () => request("GET /mockup/routes"),
  storybook: () => request("GET /storybook"),
  approveStory: (body: Routes["POST /storybook/approve"]["body"]) => request("POST /storybook/approve", { body }),
  servers: () => request("GET /servers"),
  startServer: (name: string) => request("POST /servers/:name/start", { params: { name } }),
  stopServer: (name: string) => request("POST /servers/:name/stop", { params: { name } }),
  findings: (query: RouteQueries["GET /findings"] = {}) => request("GET /findings", { query }),
  patchFinding: (id: string, body: Routes["PATCH /findings/:id"]["body"]) => request("PATCH /findings/:id", { params: { id }, body }),
  hermes: () => request("GET /hermes"),
  migration: () => request("GET /migration"),
  backendContract: (spec?: string) => request("GET /backend/contract", { query: spec ? { spec } : {} }),
  lastCompare: () => request("GET /compare"),
  compare: (body: Routes["POST /compare"]["body"] = {}) => request("POST /compare", { body }),
};

/** Query keys, shared with `EVENT_INVALIDATES`. */
export const keys = {
  project: ["project"] as const,
  specs: ["specs"] as const,
  spec: (id: string) => ["spec", id] as const,
  backlog: ["backlog"] as const,
  inbox: ["inbox"] as const,
  milestones: ["milestones"] as const,
  tree: ["tree"] as const,
  file: (path: string) => ["files", path] as const,
  timesheet: (query: object) => ["timesheet", query] as const,
  gaps: ["gaps"] as const,
  agents: ["agents"] as const,
  feedback: (query: object = {}) => ["feedback", query] as const,
  comments: (query: object = {}) => ["comments", query] as const,
  changelog: ["changelog"] as const,
  releases: ["releases"] as const,
  release: (version: string) => ["release", version] as const,
  timeline: (query: object = {}) => ["timeline", query] as const,
  trace: ["trace"] as const,
  mockupRoutes: ["mockup-routes"] as const,
  storybook: ["storybook"] as const,
  servers: ["servers"] as const,
  findings: (query: object = {}) => ["findings", query] as const,
  hermes: ["hermes"] as const,
  migration: ["migration"] as const,
  backendContract: (spec?: string) => ["backend-contract", spec ?? null] as const,
  compare: ["compare"] as const,
};
