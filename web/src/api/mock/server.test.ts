import { describe, expect, it } from "vitest";
import { createMockServer } from "./server";

const NOW = Date.parse("2026-12-06T15:00:00Z");
const make = () => createMockServer({ now: () => NOW });
const ok = <T,>(response: { status: number; body: unknown }) => {
  expect(response.status).toBeLessThan(300);
  return (response.body as { ok: true; data: T }).data;
};

describe("mock server", () => {
  it("serves every GET route of the contract with an envelope", () => {
    const server = make();
    for (const path of ["/project", "/specs", "/specs/0004", "/backlog", "/inbox", "/milestones", "/tree", "/files?path=MVP.md", "/timesheet", "/time/gaps", "/agents", "/feedback", "/comments", "/changelog", "/releases", "/releases/0.2.0", "/timeline", "/trace", "/mockup/routes", "/storybook", "/servers", "/findings", "/hermes", "/backend/contract", "/compare", "/migration"]) {
      const response = server.handle("GET", `/api/v1${path}`);
      expect(response.status, path).toBe(200);
      expect((response.body as { ok: boolean }).ok, path).toBe(true);
    }
  });

  it("answers an unknown route with not_found", () => {
    const response = make().handle("GET", "/api/v1/nope");
    expect(response.status).toBe(404);
  });

  it("turns a new comment into a review task R and syncs its state", () => {
    const server = make();
    const events: string[] = [];
    server.subscribe((event) => events.push(event.type));
    const comment = ok<{ id: string; reviewTask: string | null }>(
      server.handle("POST", "/api/v1/comments", { spec: "0006", anchor: { type: "document", heading: null, task: null, quote: null, prefix: null, suffix: null }, text: "Falta o plano anual." }),
    );
    expect(comment.reviewTask).toMatch(/^R\d{3}$/);
    expect(events).toContain("comment.created");
    let spec = ok<{ reviewTasks: Array<{ id: string; status: string }>; markdown: string }>(server.handle("GET", "/api/v1/specs/0006"));
    const task = spec.reviewTasks.find((item) => item.id === comment.reviewTask)!;
    expect(task.status).toBe("open");
    expect(spec.markdown).toContain("15. Comentários e revisão");
    expect(spec.markdown).toContain(`[ ] ${comment.reviewTask}`);

    ok(server.handle("POST", `/api/v1/specs/0006/tasks/${comment.reviewTask}/status`, { status: "done" }));
    const after = ok<Array<{ id: string; status: string }>>(server.handle("GET", "/api/v1/comments?spec=0006")).find((item) => item.id === comment.id)!;
    expect(after.status).toBe("applied");

    ok(server.handle("PATCH", `/api/v1/comments/${comment.id}`, { status: "open" }));
    spec = ok(server.handle("GET", "/api/v1/specs/0006"));
    expect(spec.reviewTasks.find((item) => item.id === comment.reviewTask)!.status).toBe("open");
  });

  it("keeps the review total apart from the T tasks", () => {
    const summary = ok<{ specs: Array<{ id: string; tasks: { total: number }; review: { total: number } }> }>(make().handle("GET", "/api/v1/specs")).specs.find((spec) => spec.id === "0004")!;
    expect(summary.review.total).toBeGreaterThan(0);
    expect(summary.tasks.total).toBe(5);
  });

  it("rejects a write with an old etag and returns the disk version", () => {
    const server = make();
    const file = ok<{ etag: string; content: string }>(server.handle("GET", "/api/v1/files?path=MVP.md"));
    ok(server.handle("PUT", "/api/v1/files?path=MVP.md", { content: file.content + "\nnovo", etag: file.etag }));
    const conflict = server.handle("PUT", "/api/v1/files?path=MVP.md", { content: "outra", etag: file.etag });
    expect(conflict.status).toBe(409);
    const error = (conflict.body as unknown as { error: { code: string; details: { content: string } } }).error;
    expect(error.code).toBe("conflict");
    expect(error.details.content).toContain("novo");
  });

  it("refuses to write outside the editable roots", () => {
    const response = make().handle("PUT", "/api/v1/files?path=app/Models/User.php", { content: "x", etag: "W/\"0\"" });
    expect(response.status).toBe(403);
  });

  it("cuts a release from Não lançado and emits release.changed", () => {
    const server = make();
    const events: string[] = [];
    server.subscribe((event) => events.push(event.type));
    const before = ok<{ suggested: { version: string } | null; releases: Array<{ status: string; items: unknown[] }> }>(server.handle("GET", "/api/v1/releases"));
    expect(before.suggested?.version).toBe("0.3.0");
    const cut = ok<{ version: string; status: string; items: unknown[] }>(server.handle("POST", "/api/v1/releases/cut", { tag: true }));
    expect(cut.version).toBe("0.3.0");
    expect(cut.status).toBe("released");
    expect(cut.items.length).toBe(3);
    expect(events).toContain("release.changed");
    const after = ok<{ current: string; releases: Array<{ status: string; items: unknown[] }> }>(server.handle("GET", "/api/v1/releases"));
    expect(after.current).toBe("0.3.0");
    expect(after.releases.find((release) => release.status === "unreleased")?.items ?? []).toHaveLength(0);
  });

  it("never invents dates in the Pela frente zone", () => {
    const timeline = ok<{ events: Array<{ zone: string; at: string | null; type: string; target?: string | null }> }>(make().handle("GET", "/api/v1/timeline"));
    const next = timeline.events.filter((event) => event.zone === "next");
    expect(next.length).toBeGreaterThan(0);
    for (const event of next) if (event.at) expect(event.at.slice(0, 10)).toBe("2027-02-15");
  });

  it("splits the timesheet per local day and lists the open entries as gaps", () => {
    const server = make();
    const sheet = ok<{ timezone: string; groups: Array<{ key: string }> }>(server.handle("GET", "/api/v1/timesheet?group=day"));
    expect(sheet.timezone).toBe("America/Sao_Paulo");
    expect(sheet.groups.length).toBeGreaterThan(3);
    const gaps = ok<Array<{ spec: string; task: string }>>(server.handle("GET", "/api/v1/time/gaps"));
    expect(gaps.map((gap) => `${gap.spec} ${gap.task}`)).toEqual(expect.arrayContaining(["0003 T004", "0005 T002"]));
  });
});

describe("mock server: migration (spec 0043)", () => {
  it("reports a migrated project, and the files migrate v2 would write in a v1 project", () => {
    const server = make();
    const migrated = ok<{ needed: boolean; totals: Record<string, number>; command: string }>(server.handle("GET", "/api/v1/migration"));
    expect(migrated.needed).toBe(false);
    expect(migrated.totals.create).toBe(0);
    server.state.v1 = true;
    const v1 = ok<{ needed: boolean; totals: Record<string, number>; command: string; specs: Array<{ action: string }> }>(server.handle("GET", "/api/v1/migration"));
    expect(v1.needed).toBe(true);
    expect(v1.command).toBe("specsfy migrate v2 --check");
    expect(v1.specs.every((spec) => spec.action === "create")).toBe(true);
    expect(v1.totals.create).toBeGreaterThan(0);
  });
});

describe("mock server: Hermes agents and findings (spec 0042)", () => {
  it("lists findings with filters and the Hermes agents with their last run", () => {
    const server = make();
    const open = ok<{ items: Array<{ id: string; status: string }>; runs: unknown[]; open: number }>(server.handle("GET", "/api/v1/findings?status=open"));
    expect(open.open).toBe(3);
    expect(open.items.every((item) => item.status === "open")).toBe(true);
    const seguranca = ok<{ items: Array<{ agent: string }> }>(server.handle("GET", "/api/v1/findings?agent=seguranca"));
    expect(seguranca.items.every((item) => item.agent === "seguranca")).toBe(true);
    const hermes = ok<{ agents: Array<{ name: string; installed: boolean; outdated: boolean; checklists: Array<{ lastRun: { findings: number } | null }> }> }>(server.handle("GET", "/api/v1/hermes"));
    expect(hermes.agents.map((agent) => agent.name)).toEqual(["coder", "specs", "produto", "dados", "interface", "arquitetura", "seguranca"]);
    expect(hermes.agents.find((agent) => agent.name === "dados")).toMatchObject({ installed: true, outdated: true });
    expect(hermes.agents.find((agent) => agent.name === "seguranca")!.checklists[0]!.lastRun!.findings).toBe(2);
  });

  it("approves into an inbox capture or a spec comment and asks the reason to dismiss", () => {
    const server = make();
    const inbox = ok<{ status: string; outcome: { kind: string; ref: string } }>(server.handle("PATCH", "/api/v1/findings/a-0002", { status: "approved" }));
    expect(inbox).toMatchObject({ status: "approved", outcome: { kind: "inbox" } });
    expect(ok<Array<{ path: string }>>(server.handle("GET", "/api/v1/inbox")).map((item) => item.path)).toContain(inbox.outcome.ref);
    const comment = ok<{ outcome: { kind: string; ref: string; spec: string } }>(server.handle("PATCH", "/api/v1/findings/a-0003", { status: "approved" }));
    expect(comment.outcome).toMatchObject({ kind: "comment", spec: "0004" });
    expect(ok<Array<{ id: string; author: string }>>(server.handle("GET", "/api/v1/comments?spec=0004")).find((item) => item.id === comment.outcome.ref)?.author).toBe("hermes:seguranca");
    expect(server.handle("PATCH", "/api/v1/findings/a-0001", { status: "dismissed" }).status).toBe(400);
    expect(ok<{ resolution: string }>(server.handle("PATCH", "/api/v1/findings/a-0001", { status: "dismissed", resolution: "Já existe" })).resolution).toBe("Já existe");
  });
});

describe("mock server: server phase (spec 0035)", () => {
  it("serves the backend contract of every route or of one spec", () => {
    const server = make();
    const all = ok<{ routes: Array<{ path: string; props: Record<string, string[]>; actions: unknown[] }> }>(server.handle("GET", "/api/v1/backend/contract"));
    expect(all.routes.map((route) => route.path)).toEqual(["/schedule", "/customers", "/booking/clinica-sorriso", "/settings/reminders"]);
    const one = ok<{ spec: string; routes: Array<{ path: string; props: Record<string, string[]>; actions: unknown[] }> }>(server.handle("GET", "/api/v1/backend/contract?spec=3"));
    expect(one.spec).toBe("0003");
    expect(one.routes.map((route) => route.path)).toEqual(["/customers"]);
    expect(one.routes[0]!.props["customers[].id"]).toEqual(["number"]);
    expect(one.routes[0]!.actions).toHaveLength(1);
  });

  it("compares the routes, keeps the last result and lists the diverging keys", () => {
    const server = make();
    const events: string[] = [];
    server.subscribe((event) => events.push(event.type));
    const last = ok<{ routes: Array<{ path: string; status: string }>; updatedAt: string | null }>(server.handle("GET", "/api/v1/compare"));
    expect(last.routes.map((route) => [route.path, route.status])).toEqual([["/customers", "different"], ["/schedule", "match"]]);
    const result = ok<{ ok: boolean; counts: Record<string, number>; routes: Array<{ path: string; status: string; differences: Array<{ key: string; kind: string }>; reason: string | null }> }>(server.handle("POST", "/api/v1/compare", {}));
    expect(result.ok).toBe(false);
    expect(result.counts).toEqual({ match: 2, different: 1, skipped: 1, error: 0 });
    const customers = result.routes.find((route) => route.path === "/customers")!;
    expect(customers.differences.map((item) => `${item.kind} ${item.key}`)).toEqual(["missing filters", "type total"]);
    expect(result.routes.find((route) => route.path === "/booking/clinica-sorriso")!.reason).toContain("login");
    expect(events).toContain("files.changed");
    expect(ok<{ routes: unknown[]; counts: Record<string, number> }>(server.handle("GET", "/api/v1/compare")).counts).toEqual({ match: 2, different: 1, skipped: 1, error: 0 });
    const route = ok<{ routes: Array<{ path: string }> }>(server.handle("POST", "/api/v1/compare", { route: "/schedule" }));
    expect(route.routes.map((item) => item.path)).toEqual(["/schedule"]);
    expect(server.handle("POST", "/api/v1/compare", { route: "/nope" }).status).toBe(404);
  });
});
