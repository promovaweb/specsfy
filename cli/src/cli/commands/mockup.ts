/**
 * Mockup commands (spec 0033): `mockup init|routes|check|approve`,
 * `feedback list|show|add|set` and the gate definition `gate mockup`.
 *
 * Native definitions shared with the MCP tools `mockup_routes`,
 * `mockup_check`, `mockup_approve`, `feedback_list`, `feedback_set` and
 * `gate_mockup`. `mockup init` writes the server kit and the missing
 * project files; it never installs packages nor starts a server.
 */
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { error } from "../../app/errors.ts";
import { addFeedback, FEEDBACK_KINDS, FEEDBACK_STATUSES, listFeedback, setFeedback, showFeedback, VIEWPORTS, type FeedbackInput, type LocatedFeedback } from "../../domain/v2/feedback.ts";
import { approveMockup, checkRoutes, initMockup, mockupGate, readRoutes, specOfRoute } from "../../domain/v2/mockup.ts";
import { resolveSpecPath } from "../../core/project.ts";
import { specNumber } from "../../domain/v2/spec-file.ts";
import { toCommand, type NativeProjectCommandDef } from "../../engine/script-command.ts";

const bin = manifest.bin;

function feedbackLine(item: LocatedFeedback): string {
  const where = item.target?.component ?? item.target?.selector ?? "";
  return `${item.id}\t${item.spec ?? "-"}\t${item.status}\t${item.route ?? ""}\t${item.viewport?.name ?? ""}\t${item.kind}\t${where}\t${item.text}`;
}

export const mockupInitDef: NativeProjectCommandDef = {
  name: "init",
  tool: "mockup_init",
  description: "Create the mockup kit, the mockup/ folder and the missing Inertia files of resources/js/.",
  longDescription:
    "Writes the mockup server in .specsfy/run/mockup/ (Vite configuration, Inertia protocol middleware, origin plugin, floating bar and frames; rewritten on every run), " +
    "creates mockup/routes.json, mockup/shared.ts and the first route when missing, resources/js/app.tsx and resources/css/app.css when missing, and adds the missing dependencies to package.json. " +
    "It does not install packages nor start a server: run npm install, then specsfy serve. --dry-run shows the plan without writing.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ name: "dry-run", kind: "flag", description: "Show the plan without writing anything." }],
  examples: [`${bin} mockup init --dry-run`, `${bin} mockup init --json`],
  async execute(project, values) {
    const data = await initMockup(project, { dryRun: values["dry-run"] === true || values["dry-run"] === "true" });
    return {
      data: { ...data },
      text: () => [
        data.dryRun ? "Plan (dry run, nothing written):" : "Mockup kit written:",
        ...data.files.map((file) => `  ${file.action}\t${file.path}`),
        ...(data.dependencies.length ? ["package.json:", ...data.dependencies.map((item) => `  add\t${item.name}@${item.version}${item.dev ? " (dev)" : ""}`)] : []),
        `Server: ${data.serverCommand.join(" ")}`,
        `Next: ${data.next.join(", then ")}`,
      ].join("\n"),
    };
  },
};

export const mockupRoutesDef: NativeProjectCommandDef = {
  name: "routes",
  tool: "mockup_routes",
  description: "List the routes of mockup/routes.json with page, data, variants, spec and actions.",
  effect: "read",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ name: "spec", kind: "spec", description: "Only the routes of this spec." }],
  examples: [`${bin} mockup routes`, `${bin} mockup routes 0004 --json`],
  async execute(project, values) {
    const file = await readRoutes(project);
    const only = values.spec ? specNumber(await resolveSpecPath(project, String(values.spec))).replace(/^0+/u, "") : null;
    const routes = file.routes.filter((route) => !only || String(route.spec ?? "").replace(/^0+/u, "") === only);
    return {
      data: { seed: file.seed ?? null, count: routes.length, routes },
      text: () => routes.length
        ? routes.map((route) => `${route.path}\t${route.page}\t${route.data}\t${(route.variants ?? []).join(",")}\t${route.spec ?? "-"}\t${(route.actions ?? []).map((action) => `${action.method.toUpperCase()} ${action.path}`).join(", ")}`).join("\n")
        : "No routes.",
    };
  },
};

export const mockupCheckDef: NativeProjectCommandDef = {
  name: "check",
  tool: "mockup_check",
  description: "Validate mockup/routes.json: schema, seed, pages, data functions, variants, specs and actions.",
  longDescription: "Reads the files without running Vite. Errors exit with code 10; warnings (route without spec, unknown spec) do not fail.",
  effect: "read",
  exitCodes: [ExitCode.GATE_FAILED, ExitCode.NOT_FOUND],
  params: [],
  examples: [`${bin} mockup check`, `${bin} mockup check --json`],
  async execute(project) {
    const data = await checkRoutes(project);
    return {
      data: { ...data },
      code: data.ok ? ExitCode.SUCCESS : ExitCode.GATE_FAILED,
      text: () => [
        data.ok ? `✓ ${data.routes} route(s) valid` : `✗ mockup/routes.json has errors`,
        ...data.issues.map((issue) => `${issue.level === "error" ? "✗" : "!"} ${issue.route ?? "routes.json"} ${issue.field}: ${issue.message}`),
      ].join("\n"),
    };
  },
};

export const mockupApproveDef: NativeProjectCommandDef = {
  name: "approve",
  tool: "mockup_approve",
  description: "Record the approval of the mockup, or of one round with --spec, in .specsfy/project.json (mockup.approvedAt, rounds and specs).",
  longDescription: "Refused (exit 10) while a suggestion is open or planned, an interface task is open or a component lacks an approved story. With --spec only the suggestions, interface tasks and components of those specs count, so a later round does not block this one; the approved specs go to mockup.specs and the round to mockup.rounds. In the mockup phase the approval moves the project to backend.",
  effect: "write",
  exitCodes: [ExitCode.GATE_FAILED],
  params: [
    { name: "by", kind: "option", placeholder: "name", description: "Who approves. Defaults to the running agent." },
    { name: "note", kind: "option", placeholder: "text", description: "Note recorded with the approval." },
    { name: "spec", kind: "option", placeholder: "specs", description: "Specs of the round, separated by commas (0001,0002). Without it the whole mockup is checked." },
  ],
  examples: [`${bin} mockup approve --by luiz --note "Aprovado na reunião"`, `${bin} mockup approve --spec 0001,0002,0003 --by luiz --note "Rodada 1"`],
  async execute(project, values) {
    const specs = typeof values.spec === "string" ? [values.spec] : Array.isArray(values.spec) ? values.spec.map(String) : [];
    const data = await approveMockup(project, { by: values.by as string | undefined, note: values.note as string | undefined, specs });
    return { data: { ...data }, text: () => `Mockup approved at ${data.approvedAt} by ${data.approvedBy}${data.specs.length ? ` (specs ${data.specs.join(", ")})` : ""}.${data.phase === "backend" ? " Phase: backend." : ""}` };
  },
};

export const gateMockupDef: NativeProjectCommandDef = {
  name: "mockup",
  tool: "gate_mockup",
  description: "Check that every screen of a spec has a mockup route, data and the variants default, empty and error.",
  longDescription: "Reads mockup/routes.json: the routes whose spec is the given one must point to an existing page and data function and declare default, empty and error. Exit code 10 means the gate found problems.",
  effect: "read",
  exitCodes: [ExitCode.GATE_FAILED, ExitCode.NOT_FOUND],
  params: [{ name: "spec", kind: "spec", required: true, description: "Spec number, folder name, slug or path." }],
  examples: [`${bin} gate mockup 0004`, `${bin} gate mockup 0004 --json`],
  async execute(project, values) {
    const data = await mockupGate(project, String(values.spec));
    return {
      data: { ...data },
      code: data.ok ? ExitCode.SUCCESS : ExitCode.GATE_FAILED,
      text: () => [data.ok ? `✓ passed (${data.routes.length} route(s))` : "✗ failed", ...data.problems.map((problem) => `✗ ${problem}`)].join("\n"),
    };
  },
};

export const feedbackListDef: NativeProjectCommandDef = {
  name: "list",
  tool: "feedback_list",
  description: "List the mockup suggestions of the project, of a spec, of a route or in a state.",
  effect: "read",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "spec", kind: "spec", description: "Only the suggestions of this spec." },
    { name: "status", kind: "option", values: FEEDBACK_STATUSES, placeholder: "status", description: "Only suggestions in this state." },
    { name: "route", kind: "option", placeholder: "path", description: "Only suggestions of this route, as declared in mockup/routes.json." },
  ],
  examples: [`${bin} feedback list`, `${bin} feedback list 0004 --status open --json`],
  async execute(project, values) {
    const items = await listFeedback(project, { spec: values.spec as string | undefined, status: values.status as string | undefined, route: values.route as string | undefined });
    return { data: { count: items.length, items }, text: () => (items.length ? items.map(feedbackLine).join("\n") : "No suggestions.") };
  },
};

export const feedbackShowDef: NativeProjectCommandDef = {
  name: "show",
  tool: "feedback_show",
  description: "Show one mockup suggestion with its route, resolution, element and review task.",
  effect: "read",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ name: "id", kind: "positional", required: true, description: "Suggestion ID, such as f-20261206-131500-k3." }],
  examples: [`${bin} feedback show f-20261206-131500-k3`],
  async execute(project, values) {
    const item = await showFeedback(project, String(values.id));
    return {
      data: { ...item },
      text: () => [
        feedbackLine(item),
        `File\t${item.file}`,
        ...(item.target?.file ? [`Element\t${item.target.component ?? ""} ${item.target.file} ${item.target.selector ?? ""}`] : []),
        ...(item.reviewTask ? [`Review task\t${item.reviewTask}`] : []),
        ...(item.task ? [`Solved by\t${item.task}`] : []),
        ...(item.resolution ? [`Resolution\t${item.resolution}`] : []),
      ].join("\n"),
    };
  },
};

export const feedbackAddDef: NativeProjectCommandDef = {
  name: "add",
  tool: "feedback_add",
  description: "Record a mockup suggestion; the floating bar calls it, and so can a person or agent.",
  longDescription:
    "The spec comes from --spec or from the route in mockup/routes.json. With a spec the suggestion goes to its feedback.json and gets the review task R<n> in Comentários e revisão; without one it goes to .specsfy/feedback.json. " +
    "--payload takes the JSON sent by the bar (variant, viewport, target, url); the explicit options win.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "route", kind: "option", required: true, placeholder: "path", description: "Route of the page, as declared in mockup/routes.json, such as /customers." },
    { name: "text", kind: "option", required: true, placeholder: "text", description: "What should change." },
    { name: "kind", kind: "option", values: FEEDBACK_KINDS, placeholder: "kind", description: "Kind of change. Default: other." },
    { name: "spec", kind: "option", placeholder: "spec", description: "Spec owning the route, when it differs from mockup/routes.json." },
    { name: "variant", kind: "option", placeholder: "name", description: "Data variant shown when the suggestion was made." },
    { name: "viewport", kind: "option", placeholder: "name", description: "Frame resolution: full-hd, notebook, tablet, foldable-open, foldable-closed or phone." },
    { name: "payload", kind: "option", placeholder: "json", description: "JSON of the bar with variant, viewport, target and url." },
    { name: "author", kind: "option", placeholder: "name", description: "Author name. Defaults to the running agent or comments.author." },
  ],
  examples: [`${bin} feedback add --route /customers --kind spacing --text "Os cartões estão colados na borda no celular." --viewport phone`],
  async execute(project, values) {
    let payload: Partial<FeedbackInput> = {};
    if (values.payload) {
      try {
        payload = JSON.parse(String(values.payload)) as Partial<FeedbackInput>;
      } catch {
        throw error.usage("--payload must be JSON.");
      }
    }
    const viewport = values.viewport ? VIEWPORTS.find((item) => item.name === values.viewport) : null;
    if (values.viewport && !viewport) throw error.usage(`Invalid viewport: ${String(values.viewport)}. Accepted: ${VIEWPORTS.map((item) => item.name).join(", ")}.`);
    const input: FeedbackInput = {
      ...payload,
      route: String(values.route),
      text: String(values.text),
      kind: (values.kind as string | undefined) ?? payload.kind,
      spec: (values.spec as string | undefined) ?? payload.spec ?? null,
      variant: (values.variant as string | undefined) ?? payload.variant ?? null,
      viewport: viewport ? { name: viewport.name, width: viewport.width, height: viewport.height } : payload.viewport ?? null,
      author: values.author as string | undefined,
    };
    const item = await addFeedback(project, input, (route) => specOfRoute(project, route));
    return { data: { ...item }, text: () => `${feedbackLine(item)}${item.review_task ? `\nReview task\t${item.review_task}` : ""}` };
  },
};

export const feedbackSetDef: NativeProjectCommandDef = {
  name: "set",
  tool: "feedback_set",
  description: "Change the state of a mockup suggestion; its review task follows.",
  longDescription: "open ↔ [ ], planned ↔ [~], applied ↔ [x], dismissed ↔ [x] with (descartado: motivo). applied and dismissed require --resolution; --task records the task that solved it.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "id", kind: "positional", required: true, description: "Suggestion ID." },
    { name: "status", kind: "option", values: FEEDBACK_STATUSES, placeholder: "status", description: "New state." },
    { name: "resolution", kind: "option", placeholder: "text", description: "Summary of the change (applied) or the reason (dismissed)." },
    { name: "task", kind: "option", placeholder: "id", description: "Task that solved the suggestion, such as T004." },
  ],
  examples: [`${bin} feedback set f-20261206-131500-k3 --status planned`, `${bin} feedback set f-20261206-131500-k3 --status applied --task T004 --resolution "Padding de 16px no celular"`],
  async execute(project, values) {
    const item = await setFeedback(project, String(values.id), values as never);
    return { data: { ...item }, text: () => feedbackLine(item) };
  },
};

/** `mockup` subcommands, in display order. */
export const mockupDefs: readonly NativeProjectCommandDef[] = [mockupInitDef, mockupRoutesDef, mockupCheckDef, mockupApproveDef];
/** `feedback` subcommands, in display order. */
export const feedbackDefs: readonly NativeProjectCommandDef[] = [feedbackListDef, feedbackShowDef, feedbackAddDef, feedbackSetDef];
/** Definitions exposed as MCP tools (spec 0033 surface). */
export const mockupToolDefs: readonly NativeProjectCommandDef[] = [mockupRoutesDef, mockupCheckDef, mockupApproveDef, gateMockupDef, feedbackListDef, feedbackSetDef];
export const mockupCommands = mockupDefs.map(toCommand);
export const feedbackCommands = feedbackDefs.map(toCommand);
