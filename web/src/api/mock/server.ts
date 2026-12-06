/**
 * Mock implementation of every `/api/v1` route and of the event stream.
 *
 * Pure TypeScript: it runs inside the Vite dev server (`vite-plugin.ts`) and
 * inside Vitest (`fetch.ts`). Mutations change the in-memory state and emit
 * the same events the real server will emit. `tick()` simulates agents at
 * work: a running clock, a task changing status, a new suggestion, a reply.
 */
import {
  API_BASE,
  CHANGE_TYPES,
  COMMENT_STATUSES,
  FINDING_STATUSES,
  HERMES_AGENTS,
  FLAG_MAX_LENGTH,
  ROLES,
  SPEC_STATES,
  TASK_MARKERS,
  TASK_STATUSES,
  isWritablePath,
  type ActiveTask,
  type AgentsView,
  type ApiError,
  type ChangeType,
  type Comment,
  type CommentCreateRequest,
  type CommentPatchRequest,
  type CommentReplyRequest,
  type Envelope,
  type EventPayloads,
  type EventType,
  type Feedback,
  type FeedbackCreateRequest,
  type FeedbackPatchRequest,
  type FileContent,
  type FileWriteRequest,
  type Finding,
  type FindingPatchRequest,
  type FindingsView,
  type HermesView,
  type MigrationEntry,
  type MigrationSpecEntry,
  type MigrationView,
  type CompareLastView,
  type CompareRequest,
  type CompareResultView,
  type CompareStatus,
  type PropDifference,
  type RouteComparison,
  type Shape,
  type Milestone,
  type PhaseChangeRequest,
  type ProjectSummary,
  type ReleaseCutRequest,
  type ReleaseView,
  type ReleasesView,
  type ReviewTask,
  type ServerEvent,
  type ServerName,
  type SpecDetail,
  type SpecState,
  type SpecSummary,
  type Task,
  type TaskStatus,
  type TaskTotals,
  type TimeAddRequest,
  type TimeEntry,
  type TimeFixRequest,
  type TimeGap,
  type Timeline,
  type TimelineEvent,
  type TimelineLane,
  type Timesheet,
  type TimesheetEntry,
  type TimesheetGroupBy,
  type TraceMap,
  type TreeNode,
} from "../contract.ts";
import { createState, type MockReviewTask, type MockSpec, type MockState, type MockTask } from "./data.ts";

/** Response produced by the mock for one request. */
export interface MockResponse {
  status: number;
  body: Envelope<unknown>;
}

export type MockListener = (event: ServerEvent) => void;

/** Fixed timezone of the sample project (no daylight saving since 2019). */
export const MOCK_TIMEZONE = "America/Sao_Paulo";
const TZ_OFFSET_MS = -3 * 3600_000;
const DAY = 86_400_000;

class HttpError extends Error {
  constructor(
    public status: number,
    public error: ApiError,
  ) {
    super(error.message);
  }
}

const fail = (status: number, code: ApiError["code"], message: string, details?: Record<string, unknown>): never => {
  throw new HttpError(status, { code, message, ...(details ? { details } : {}) });
};

/** Deterministic short hash used for etags. */
export function hashText(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `W/"${(4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16)}"`;
}

/** Local day key (`YYYY-MM-DD`) of an instant in the project timezone. */
export function localDay(ms: number): string {
  return new Date(ms + TZ_OFFSET_MS).toISOString().slice(0, 10);
}

/** Start of the local day containing `ms`, as a UTC instant. */
function localDayStart(ms: number): number {
  const shifted = ms + TZ_OFFSET_MS;
  return shifted - (((shifted % DAY) + DAY) % DAY) - TZ_OFFSET_MS;
}

export interface MockServerOptions {
  /** Clock source; tests pass a fixed one. */
  now?: () => number;
}

/** Creates a mock server with its own state. */
export function createMockServer(options: MockServerOptions = {}) {
  const clock = options.now ?? (() => Date.now());
  let state: MockState = createState(clock());
  const listeners = new Set<MockListener>();
  let tickCount = 0;

  const now = () => clock();
  const iso = (ms: number = now()) => new Date(ms).toISOString();

  function emit<K extends EventType>(type: K, payload: EventPayloads[K]): void {
    const event = { type, at: iso(), payload } as ServerEvent;
    for (const listener of listeners) listener(event);
  }

  /* ------------------------------ derived data ----------------------------- */

  const entrySeconds = (entry: TimeEntry) => Math.max(0, ((entry.end ? Date.parse(entry.end) : now()) - Date.parse(entry.start)) / 1000);
  const sumSeconds = (entries: TimeEntry[]) => Math.round(entries.reduce((total, entry) => total + entrySeconds(entry), 0));

  const totals = (tasks: Array<{ status: TaskStatus }>): TaskTotals => {
    const result: TaskTotals = { open: 0, in_progress: 0, done: 0, error: 0, total: tasks.length };
    for (const task of tasks) result[task.status] += 1;
    return result;
  };

  const specPath = (spec: MockSpec) => `specs/${spec.state}/${spec.slug}/spec.md`;

  const resolveAgent = (spec: MockSpec, task: MockTask): string | null => {
    const override = state.agents.overrides.find((item) => item.spec === spec.id && item.task === task.id) ?? state.agents.overrides.find((item) => item.spec === spec.id && item.task === null && item.role === task.role);
    return override?.agent ?? state.agents.roles[task.role]?.agent ?? null;
  };

  const toTask = (spec: MockSpec, task: MockTask): Task => ({
    id: task.id,
    text: task.text,
    status: task.status,
    flag: task.flag,
    role: task.role,
    agent: resolveAgent(spec, task),
    updatedAt: task.updatedAt,
    items: task.items,
    time: task.time,
    seconds: sumSeconds(task.time),
  });

  const sourceStatus = (task: MockReviewTask): Comment["status"] => {
    if (task.source.type === "comment") {
      const id = task.source.id;
      return state.comments.find((comment) => comment.id === id)?.status ?? "open";
    }
    const id = task.source.id;
    return state.feedback.find((item) => item.id === id)?.status ?? "open";
  };

  const toReviewTask = (spec: MockSpec, task: MockReviewTask): ReviewTask => {
    const status = sourceStatus(task);
    let dismissedReason: string | null = null;
    if (status === "dismissed") {
      const id = task.source.id;
      dismissedReason = (task.source.type === "comment" ? state.comments.find((item) => item.id === id)?.resolution : state.feedback.find((item) => item.id === id)?.resolution) ?? null;
    }
    return { ...toTask(spec, task), source: task.source, sourceStatus: status, dismissedReason };
  };

  const specSeconds = (spec: MockSpec) =>
    sumSeconds([...spec.tasks.flatMap((task) => task.time), ...spec.reviewTasks.flatMap((task) => task.time), ...Object.values(spec.stages).flat()]);

  const toSummary = (spec: MockSpec): SpecSummary => {
    const items = spec.tasks.flatMap((task) => task.items);
    const taskTotals = totals(spec.tasks);
    const gatesPassed = Object.values(spec.gates).filter((gate) => gate === "Passed").length;
    const percent = spec.state === "completed" ? 100 : taskTotals.total ? Math.round(((taskTotals.done + gatesPassed / 3) / (taskTotals.total + 1)) * 100) : Math.round((gatesPassed / 3) * 40);
    return {
      id: spec.id,
      slug: spec.slug,
      title: spec.title,
      state: spec.state,
      path: specPath(spec),
      milestones: spec.milestones,
      gates: spec.gates,
      tasks: taskTotals,
      review: totals(spec.reviewTasks.map((task) => ({ status: task.status }))),
      openComments: state.comments.filter((comment) => comment.spec === spec.id && (comment.status === "open" || comment.status === "planned")).length,
      items: { done: items.filter((item) => item.checked).length, total: items.length },
      percent,
      seconds: specSeconds(spec),
      activeTask: spec.tasks.find((task) => task.status === "in_progress")?.id ?? null,
      flagged: spec.tasks.filter((task) => task.flag).length,
      updatedAt: spec.updatedAt,
    };
  };

  const markdownOverrides = new Map<string, string>();

  const renderMarkdown = (spec: MockSpec): string => {
    const override = markdownOverrides.get(spec.id);
    if (override !== undefined) return override;
    const line = (task: MockTask | MockReviewTask, review = false) => {
      const marker = TASK_MARKERS[task.status];
      let text = `- ${marker} ${task.id} ${task.text}`;
      if (review) {
        const status = sourceStatus(task as MockReviewTask);
        if (status === "dismissed") {
          const id = (task as MockReviewTask).source.id;
          const reason = state.comments.find((item) => item.id === id)?.resolution ?? state.feedback.find((item) => item.id === id)?.resolution;
          text += ` (descartado: ${reason ?? "sem motivo"})`;
        }
      }
      const items = task.items.map((item) => `  - [${item.checked ? "x" : " "}] ${item.text.replace(/^(\w+):/, "**$1**:")}`);
      return [text, ...items].join("\n");
    };
    const status = { draft: "Draft", defined: "Defined", planned: "Planned", "in-progress": "In Progress", review: "Review", completed: "Completed" }[spec.state];
    return [
      `# Especificação integrada: ${spec.title}`,
      "",
      "| Campo | Valor |",
      "| --- | --- |",
      "| Formato | Specsfy/2.0 |",
      `| ID | SPEC-${spec.id} |`,
      `| Slug | ${spec.slug} |`,
      `| Status | ${status} |`,
      `| Definition Gate | ${spec.gates.definition} |`,
      `| Plan Gate | ${spec.gates.plan} |`,
      `| Delivery Gate | ${spec.gates.delivery} |`,
      `| Milestones | ${spec.milestones.join(", ") || "—"} |`,
      `| MVP | ${spec.mvp.join(", ") || "—"} |`,
      `| Atualizada em | ${spec.updatedAt.slice(0, 10)} |`,
      "",
      "## Ato I — Definir",
      "",
      "### 1. Problema e resultado",
      "",
      `**Problema.** ${spec.problem}`,
      "",
      `**Resultado desejado.** ${spec.result}`,
      "",
      "### 2. Escopo e atores",
      "",
      spec.id === "0003" ? "Inclui a importação de planilha CSV. Fica de fora a sincronização com agendas externas." : `Inclui ${spec.interface.map((item) => item.toLowerCase()).join(", ")}.`,
      "",
      "| Ator | Papel |",
      "| --- | --- |",
      "| Dona da clínica | configura e acompanha |",
      "| Recepção | opera a agenda no dia a dia |",
      "| Cliente | marca, confirma e cancela |",
      "",
      "### 3. Histórias de usuário",
      "",
      ...spec.stories.map((story) => `- ${story}`),
      "",
      "### 4. Cenários BDD de aceite",
      "",
      ...(spec.scenarios.length
        ? spec.scenarios.flatMap((scenario) => [`#### ${scenario.id} — ${scenario.title}`, "", "```gherkin", `Dado ${scenario.given}`, `Quando ${scenario.when}`, `Então ${scenario.then}`, "```", ""])
        : ["Ainda sem cenários: rode a skill `specsfy-03-specify`.", ""]),
      "### 5. Regras de negócio",
      "",
      ...(spec.rules.length ? spec.rules.map((rule) => `- ${rule}`) : ["- Nenhuma regra registrada."]),
      "",
      "### 6. Interface",
      "",
      ...spec.interface.map((item) => `- ${item}`),
      "",
      "## Ato III — Entregar",
      "",
      "### 13. Gates",
      "",
      `- **Definição**: ${spec.gates.definition}`,
      `- **Plano**: ${spec.gates.plan}`,
      `- **Entrega**: ${spec.gates.delivery}`,
      "",
      "### 14. Tarefas",
      "",
      ...(spec.tasks.length ? spec.tasks.map((task) => line(task) + "\n") : ["Sem tarefas: rode a skill `specsfy-05-tasks`.", ""]),
      "### 15. Comentários e revisão",
      "",
      ...(spec.reviewTasks.length ? spec.reviewTasks.map((task) => line(task, true)) : ["Nenhum comentário ou sugestão."]),
      "",
    ].join("\n");
  };

  const nextStates = (from: SpecState): SpecState[] => {
    const index = SPEC_STATES.indexOf(from);
    return SPEC_STATES.filter((_, candidate) => candidate === index + 1 || (from === "review" && candidate === index - 1));
  };

  const toDetail = (spec: MockSpec): SpecDetail => {
    const markdown = renderMarkdown(spec);
    return {
      ...toSummary(spec),
      markdown,
      etag: hashText(markdown),
      taskList: spec.tasks.map((task) => toTask(spec, task)),
      reviewTasks: spec.reviewTasks.map((task) => toReviewTask(spec, task)),
      stages: {
        specify: { time: spec.stages.specify, seconds: sumSeconds(spec.stages.specify) },
        validate: { time: spec.stages.validate, seconds: sumSeconds(spec.stages.validate) },
        tasks: { time: spec.stages.tasks, seconds: sumSeconds(spec.stages.tasks) },
      },
      reviews: spec.reviews,
      nextStates: nextStates(spec.state),
    };
  };

  const findSpec = (id: string): MockSpec => state.specs.find((spec) => spec.id === id || spec.slug === id) ?? fail(404, "not_found", `Spec ${id} não encontrada.`);

  const findAnyTask = (spec: MockSpec, id: string): MockTask | MockReviewTask =>
    spec.tasks.find((task) => task.id === id) ?? spec.reviewTasks.find((task) => task.id === id) ?? fail(404, "not_found", `Tarefa ${id} não encontrada na spec ${spec.id}.`);

  /* --------------------------------- time --------------------------------- */

  interface Located {
    entry: TimeEntry;
    spec: string | null;
    task: string | null;
    stage: TimesheetEntry["stage"];
    scope: TimesheetEntry["scope"];
    status?: TaskStatus;
  }

  const allEntries = (): Located[] => {
    const list: Located[] = [];
    for (const spec of state.specs) {
      for (const task of [...spec.tasks, ...spec.reviewTasks]) for (const entry of task.time) list.push({ entry, spec: spec.id, task: task.id, stage: null, scope: null, status: task.status });
      for (const [stage, entries] of Object.entries(spec.stages)) for (const entry of entries) list.push({ entry, spec: spec.id, task: null, stage: stage as TimesheetEntry["stage"], scope: null });
    }
    for (const entry of state.projectTime) list.push({ entry, spec: null, task: null, stage: null, scope: entry.scope });
    return list;
  };

  const isGap = (item: Located) => item.entry.end === null && (item.status !== "in_progress" || Date.parse(item.entry.start) < now() - 8 * 3600_000);

  const timesheet = (query: Record<string, string>): Timesheet => {
    const group = (query.group as TimesheetGroupBy) || "day";
    const to = query.to || localDay(now());
    const from = query.from || localDay(now() - 13 * DAY);
    const rangeStart = Date.parse(`${from}T00:00:00Z`) - TZ_OFFSET_MS;
    const rangeEnd = Date.parse(`${to}T00:00:00Z`) - TZ_OFFSET_MS + DAY;
    const located = allEntries().filter((item) => !isGap(item));
    const byAgent = new Map<string, Array<[number, number]>>();
    for (const item of located) {
      const start = Date.parse(item.entry.start);
      const end = item.entry.end ? Date.parse(item.entry.end) : now();
      const list = byAgent.get(item.entry.agent) ?? [];
      list.push([start, end]);
      byAgent.set(item.entry.agent, list);
    }
    const overlaps = (agent: string, start: number, end: number) => (byAgent.get(agent) ?? []).filter(([s, e]) => s < end && e > start).length > 1;
    const pieces: Array<{ day: string; seconds: number; item: Located }> = [];
    const entries: TimesheetEntry[] = [];
    for (const item of located) {
      const start = Math.max(Date.parse(item.entry.start), rangeStart);
      const end = Math.min(item.entry.end ? Date.parse(item.entry.end) : now(), rangeEnd);
      if (end <= start) continue;
      let cursor = start;
      let seconds = 0;
      while (cursor < end) {
        const next = Math.min(localDayStart(cursor) + DAY, end);
        pieces.push({ day: localDay(cursor), seconds: (next - cursor) / 1000, item });
        seconds += (next - cursor) / 1000;
        cursor = next;
      }
      entries.push({ ...item.entry, spec: item.spec, task: item.task, stage: item.stage, scope: item.scope, seconds: Math.round(seconds), overlap: overlaps(item.entry.agent, Date.parse(item.entry.start), item.entry.end ? Date.parse(item.entry.end) : now()) });
    }
    const union = (intervals: Array<[number, number]>) => {
      const sorted = intervals.map(([s, e]) => [Math.max(s, rangeStart), Math.min(e, rangeEnd)] as [number, number]).filter(([s, e]) => e > s).sort((a, b) => a[0] - b[0]);
      let total = 0;
      let current: [number, number] | null = null;
      for (const interval of sorted) {
        if (!current || interval[0] > current[1]) {
          if (current) total += current[1] - current[0];
          current = [...interval];
        } else current[1] = Math.max(current[1], interval[1]);
      }
      if (current) total += current[1] - current[0];
      return Math.round(total / 1000);
    };
    const totalsByAgent: Record<string, number> = {};
    for (const [agent, intervals] of byAgent) {
      const seconds = union(intervals);
      if (seconds) totalsByAgent[agent] = seconds;
    }
    const byRole: Record<string, number> = {};
    for (const piece of pieces) {
      const role = piece.item.entry.role ?? "sem papel";
      byRole[role] = (byRole[role] ?? 0) + piece.seconds;
    }
    const groupKey = (piece: { day: string; item: Located }): [string, string] => {
      switch (group) {
        case "week": {
          const date = new Date(`${piece.day}T00:00:00Z`);
          const weekday = (date.getUTCDay() + 6) % 7;
          const monday = new Date(date.getTime() - weekday * DAY).toISOString().slice(0, 10);
          return [monday, `Semana de ${monday.slice(8, 10)}/${monday.slice(5, 7)}`];
        }
        case "spec": {
          const spec = piece.item.spec ? state.specs.find((candidate) => candidate.id === piece.item.spec) : null;
          return spec ? [spec.id, `${spec.id} ${spec.title}`] : ["project", `Projeto (${piece.item.scope ?? "geral"})`];
        }
        case "task":
          return piece.item.spec ? [`${piece.item.spec}/${piece.item.task ?? piece.item.stage}`, `${piece.item.spec} ${piece.item.task ?? `etapa ${piece.item.stage}`}`] : [`project/${piece.item.scope}`, `Projeto · ${piece.item.scope}`];
        case "agent":
          return [piece.item.entry.agent, piece.item.entry.agent];
        case "role":
          return [piece.item.entry.role ?? "none", piece.item.entry.role ?? "sem papel"];
        default:
          return [piece.day, piece.day];
      }
    };
    const groups = new Map<string, { key: string; label: string; seconds: number; entries: Set<string>; byAgent: Record<string, number> }>();
    if (group === "day") {
      for (let cursor = rangeStart; cursor < rangeEnd; cursor += DAY) {
        const day = localDay(cursor + 1000);
        groups.set(day, { key: day, label: day, seconds: 0, entries: new Set(), byAgent: {} });
      }
    }
    for (const piece of pieces) {
      const [key, label] = groupKey(piece);
      const current = groups.get(key) ?? { key, label, seconds: 0, entries: new Set<string>(), byAgent: {} };
      current.seconds += piece.seconds;
      current.entries.add(piece.item.entry.id);
      current.byAgent[piece.item.entry.agent] = Math.round((current.byAgent[piece.item.entry.agent] ?? 0) + piece.seconds);
      groups.set(key, current);
    }
    const open = entries.filter((entry) => entry.end === null);
    return {
      range: { from, to },
      timezone: MOCK_TIMEZONE,
      group,
      totals: {
        seconds: Object.values(totalsByAgent).reduce((a, b) => a + b, 0),
        entries: entries.length,
        byAgent: totalsByAgent,
        byRole: Object.fromEntries(Object.entries(byRole).map(([key, value]) => [key, Math.round(value)])),
      },
      groups: [...groups.values()]
        .map((item) => ({ key: item.key, seconds: Math.round(item.seconds), entries: item.entries.size, byAgent: item.byAgent }))
        .sort((a, b) => (group === "day" || group === "week" ? a.key.localeCompare(b.key) : b.seconds - a.seconds)),
      entries: entries.sort((a, b) => b.start.localeCompare(a.start)),
      open,
    };
  };

  const gaps = (): TimeGap[] =>
    allEntries()
      .filter(isGap)
      .map((item) => {
        const start = Date.parse(item.entry.start);
        const commit = item.task === "T002";
        const end = Math.min(start + (commit ? 1.4 : 0.9) * 3600_000, start + 8 * 3600_000, now());
        return {
          spec: item.spec,
          task: item.task,
          stage: item.stage,
          scope: item.scope,
          entry: item.entry,
          suggestion: commit
            ? { end: iso(end), source: "git-commit" as const, capped: false }
            : { end: iso(end), source: "file-mtime" as const, capped: false },
        };
      });

  const locateEntry = (spec: string | null, task: string | null, entryId: string): { list: TimeEntry[]; index: number; item: Located } => {
    for (const item of allEntries()) {
      if (item.entry.id !== entryId) continue;
      if (spec && item.spec !== spec) continue;
      if (task && item.task !== task) continue;
      const owner = item.spec ? findSpec(item.spec) : null;
      const list = owner ? (item.task ? findAnyTask(owner, item.task).time : owner.stages[item.stage!]) : state.projectTime;
      return { list, index: list.findIndex((entry) => entry.id === entryId), item };
    }
    return fail(404, "not_found", `Entrada ${entryId} não encontrada.`);
  };

  const toSheetEntry = (item: Located, entry: TimeEntry): TimesheetEntry => ({ ...entry, spec: item.spec, task: item.task, stage: item.stage, scope: item.scope, seconds: Math.round(entrySeconds(entry)), overlap: false });

  /* -------------------------------- project ------------------------------- */

  const active = (): ActiveTask[] =>
    state.specs.flatMap((spec) =>
      [...spec.tasks, ...spec.reviewTasks]
        .filter((task) => task.status === "in_progress")
        .map((task) => {
          const entry = [...task.time].reverse().find((item) => item.end === null);
          return entry ? { spec: spec.id, specTitle: spec.title, task: task.id, text: task.text, flag: task.flag, entry } : null;
        })
        .filter((item): item is ActiveTask => item !== null),
    );

  const projectSummary = (): ProjectSummary => {
    const specs = Object.fromEntries(SPEC_STATES.map((stateName) => [stateName, state.specs.filter((spec) => spec.state === stateName).length])) as Record<SpecState, number>;
    const allTasks = state.specs.flatMap((spec) => spec.tasks);
    const allReview = state.specs.flatMap((spec) => spec.reviewTasks);
    const openFeedback = state.feedback.filter((item) => item.status === "open").length;
    const plannedFeedback = state.feedback.filter((item) => item.status === "planned").length;
    const interfaceOpen = state.specs.flatMap((spec) => spec.tasks).filter((task) => task.role === "interface" && task.status !== "done").length;
    const storiesPending = state.storybook.filter((item) => item.state !== "approved").length;
    const sheet = timesheet({});
    const today = sheet.groups.find((group) => group.key === localDay(now()))?.seconds ?? 0;
    const weekStart = localDay(now() - ((new Date(now() + TZ_OFFSET_MS).getUTCDay() + 6) % 7) * DAY);
    const week = sheet.groups.filter((group) => group.key >= weekStart).reduce((total, group) => total + group.seconds, 0);
    const done = allTasks.filter((task) => task.status === "done").length;
    const phase = state.project.phase;
    const order = ["mvp", "specification", "mockup", "backend", "delivered"] as const;
    const nextPhase = order[order.indexOf(phase) + 1] ?? null;
    return {
      // `name` of project.json wins; the folder name is the fallback, as in the CLI.
      name: state.project.name?.trim() || "agenda-clara",
      root: "/home/luiz/projetos/agenda-clara",
      version: "2.0.0-dev.3",
      file: state.project,
      flow: state.project.flow,
      phase,
      nextPhase,
      requirements:
        phase === "mockup"
          ? [
              { id: "no-open-suggestions", label: "No mockup suggestion open or planned.", met: openFeedback + plannedFeedback === 0, count: openFeedback + plannedFeedback },
              { id: "interface-tasks-done", label: "Interface tasks closed.", met: interfaceOpen === 0, count: interfaceOpen },
              { id: "stories-approved", label: "Every component has an approved story.", met: storiesPending === 0, count: storiesPending },
              { id: "mockup-approved", label: "The mockup has no recorded approval (mockup.approvedAt).", met: Boolean(state.project.mockup.approvedAt), count: null },
            ]
          : [],
      progress: { specs, tasks: totals(allTasks), percent: allTasks.length ? Math.round((done / allTasks.length) * 100) : 0 },
      active: active(),
      time: { todaySeconds: today, weekSeconds: week },
      feedback: { open: openFeedback, planned: plannedFeedback },
      comments: {
        open: state.comments.filter((item) => item.status === "open").length,
        planned: state.comments.filter((item) => item.status === "planned").length,
        detached: state.comments.filter((item) => item.detached).length,
      },
      review: totals(allReview),
    };
  };

  /* --------------------------------- files -------------------------------- */

  const specFiles = () =>
    state.specs.flatMap((spec) => {
      const base = `specs/${spec.state}/${spec.slug}`;
      return [`${base}/spec.md`, `${base}/spec.json`, ...(state.feedback.some((item) => item.spec === spec.id) ? [`${base}/feedback.json`] : [])];
    });

  const allPaths = () => [...Object.keys(state.files), ...specFiles()].sort();

  const specJson = (spec: MockSpec) =>
    JSON.stringify(
      {
        schema: "specsfy.spec/1",
        spec: spec.id,
        release: spec.release,
        mvp: spec.mvp,
        tasks: Object.fromEntries([...spec.tasks, ...spec.reviewTasks].map((task) => [task.id, { status: task.status, flag: task.flag, role: task.role, updatedAt: task.updatedAt, time: task.time }])),
        stages: Object.fromEntries(Object.entries(spec.stages).map(([key, time]) => [key, { time }])),
        reviews: spec.reviews,
        comments: state.comments.filter((comment) => comment.spec === spec.id).map(({ spec: _s, file: _f, ...comment }) => comment),
        history: spec.history,
      },
      null,
      2,
    ) + "\n";

  const readFile = (path: string): FileContent => {
    if (!path) fail(400, "invalid_input", "Informe o caminho do arquivo.");
    if (!isWritablePath(path)) fail(403, "forbidden_path", `Caminho fora da área editável: ${path}`, { path });
    const kind = path.endsWith(".json") ? "json" : "markdown";
    const match = /^specs\/[^/]+\/([^/]+)\/(spec\.md|spec\.json|feedback\.json)$/.exec(path);
    if (match) {
      const spec = state.specs.find((candidate) => candidate.slug === match[1]) ?? fail(404, "not_found", `Arquivo não encontrado: ${path}`);
      const content = match[2] === "spec.md" ? renderMarkdown(spec) : match[2] === "spec.json" ? specJson(spec) : JSON.stringify({ schema: "specsfy.feedback/1", items: state.feedback.filter((item) => item.spec === spec.id) }, null, 2) + "\n";
      return { path, kind, content, etag: hashText(content), modifiedAt: spec.updatedAt };
    }
    const file = state.files[path] ?? fail(404, "not_found", `Arquivo não encontrado: ${path}`);
    return { path, kind, content: file.content, etag: hashText(file.content), modifiedAt: file.modifiedAt };
  };

  const writeFile = (path: string, body: FileWriteRequest): FileContent => {
    if (!isWritablePath(path)) fail(403, "forbidden_path", `Caminho fora da área editável: ${path}`, { path });
    if (typeof body?.content !== "string" || typeof body?.etag !== "string") fail(400, "invalid_input", "Envie content e etag.");
    let current: FileContent | null = null;
    try {
      current = readFile(path);
    } catch (error) {
      if (!(error instanceof HttpError) || error.status !== 404) throw error;
    }
    if (current && current.etag !== body.etag) {
      fail(409, "conflict", "O arquivo mudou no disco desde a leitura.", { path, etag: current.etag, content: current.content, modifiedAt: current.modifiedAt });
    }
    if (path.endsWith(".json")) {
      try {
        JSON.parse(body.content);
      } catch {
        fail(400, "invalid_input", "JSON inválido: o arquivo não foi gravado.");
      }
    }
    const match = /^specs\/[^/]+\/([^/]+)\/spec\.md$/.exec(path);
    if (match) {
      const spec = state.specs.find((candidate) => candidate.slug === match[1])!;
      markdownOverrides.set(spec.id, body.content);
      spec.updatedAt = iso();
    } else if (/^specs\/[^/]+\/[^/]+\/(spec|feedback)\.json$/.test(path)) {
      fail(400, "invalid_input", "No painel de exemplo, spec.json e feedback.json são só leitura.");
    } else {
      state.files[path] = { content: body.content, modifiedAt: iso() };
    }
    emit("files.changed", { paths: [path] });
    return readFile(path);
  };

  const tree = (): TreeNode[] => {
    const root: TreeNode[] = [];
    for (const path of allPaths()) {
      const parts = path.split("/");
      let level = root;
      parts.forEach((part, index) => {
        const nodePath = parts.slice(0, index + 1).join("/");
        let node = level.find((item) => item.name === part);
        if (!node) {
          node = index === parts.length - 1 ? { name: part, path: nodePath, type: "file", kind: part.endsWith(".json") ? "json" : "markdown" } : { name: part, path: nodePath, type: "dir", children: [] };
          level.push(node);
        }
        level = node.children ?? [];
      });
    }
    const sort = (nodes: TreeNode[]): TreeNode[] =>
      nodes.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "dir" ? -1 : 1)).map((node) => (node.children ? { ...node, children: sort(node.children) } : node));
    return sort(root);
  };

  /* ------------------------------- comments ------------------------------- */

  const syncReviewFromSource = (specId: string | null, sourceId: string, status: Comment["status"]) => {
    if (!specId) return;
    const spec = state.specs.find((item) => item.id === specId);
    const task = spec?.reviewTasks.find((item) => item.source.id === sourceId);
    if (!spec || !task) return;
    const next: TaskStatus = status === "open" ? "open" : status === "planned" ? "in_progress" : "done";
    if (task.status === next) return;
    applyTaskStatus(spec, task, next, null, false);
  };

  const addReviewTask = (spec: MockSpec, source: MockReviewTask["source"], text: string, role: MockReviewTask["role"]): MockReviewTask => {
    const next = spec.reviewTasks.reduce((max, task) => Math.max(max, Number(task.id.slice(1))), 0) + 1;
    const task: MockReviewTask = { id: `R${String(next).padStart(3, "0")}`, text, status: "open", flag: null, role, updatedAt: iso(), items: [], time: [], source };
    spec.reviewTasks.push(task);
    markdownOverrides.delete(spec.id);
    return task;
  };

  const createComment = (body: CommentCreateRequest): Comment => {
    if (!body?.text?.trim()) fail(400, "invalid_input", "Escreva o comentário.");
    if (!body.spec === !body.file) fail(400, "invalid_input", "Informe spec ou file, e só um dos dois.");
    const spec = body.spec ? findSpec(body.spec) : null;
    if (body.file && !isWritablePath(body.file)) fail(403, "forbidden_path", `Caminho fora da área editável: ${body.file}`);
    state.counter += 1;
    const comment: Comment = {
      id: `c-${iso().replace(/[-:]/g, "").slice(0, 15).replace("T", "-")}-${state.counter.toString(36)}`,
      createdAt: iso(),
      author: body.author ?? "luiz",
      anchor: body.anchor ?? { type: "document", heading: null, task: null, quote: null, prefix: null, suffix: null },
      text: body.text.trim(),
      status: "open",
      detached: false,
      replies: [],
      resolution: null,
      spec: spec?.id ?? null,
      file: body.file ?? null,
      reviewTask: null,
    };
    state.comments.push(comment);
    if (spec) {
      const task = addReviewTask(spec, { type: "comment", id: comment.id }, `[comentário ${comment.id}] ${comment.text}`, "specification");
      comment.reviewTask = task.id;
      spec.updatedAt = iso();
    }
    emit("comment.created", { id: comment.id, spec: comment.spec, file: comment.file, reviewTask: comment.reviewTask });
    return comment;
  };

  const findComment = (id: string) => state.comments.find((comment) => comment.id === id) ?? fail(404, "not_found", `Comentário ${id} não encontrado.`);

  const replyComment = (id: string, body: CommentReplyRequest): Comment => {
    const comment = findComment(id);
    if (!body?.text?.trim()) fail(400, "invalid_input", "Escreva a resposta.");
    comment.replies.push({ at: iso(), author: body.author ?? "luiz", text: body.text.trim() });
    emit("comment.changed", { id, spec: comment.spec, file: comment.file, status: comment.status, replies: comment.replies.length });
    return comment;
  };

  const patchComment = (id: string, body: CommentPatchRequest): Comment => {
    const comment = findComment(id);
    if (body.status && !(COMMENT_STATUSES as readonly string[]).includes(body.status)) fail(400, "invalid_input", `Estado inválido. Aceitos: ${COMMENT_STATUSES.join(", ")}.`);
    if (body.status === "dismissed" && !(body.resolution ?? comment.resolution)) fail(400, "invalid_input", "Descartar pede o motivo.");
    if (body.text !== undefined) comment.text = body.text;
    if (body.resolution !== undefined) comment.resolution = body.resolution;
    if (body.status) {
      comment.status = body.status;
      if (body.status === "open") comment.resolution = body.resolution ?? null;
      syncReviewFromSource(comment.spec, comment.id, comment.status);
    }
    emit("comment.changed", { id, spec: comment.spec, file: comment.file, status: comment.status, replies: comment.replies.length });
    return comment;
  };

  /* ---------------------------- task mutations ---------------------------- */

  function applyTaskStatus(spec: MockSpec, task: MockTask | MockReviewTask, status: TaskStatus, agent: string | null, track = true) {
    const at = iso();
    const open = task.time.find((entry) => entry.end === null);
    if (track && status === "in_progress" && !open) {
      state.counter += 1;
      const who = agent ?? resolveAgent(spec, task) ?? "human";
      task.time.push({ id: `t-${at.replace(/[-:]/g, "").slice(0, 15).replace("T", "-")}-${state.counter.toString(36)}`, start: at, end: null, agent: who, model: null, role: task.role, source: "recorded", note: null });
    }
    if (track && (status === "done" || status === "error") && open) open.end = at;
    task.status = status;
    task.updatedAt = at;
    if (status === "done") task.items = task.items.map((item) => ({ ...item, checked: true }));
    spec.updatedAt = at;
    markdownOverrides.delete(spec.id);
    emit("task.status", { spec: spec.id, task: task.id, status, flag: task.flag, agent });
    if (track) emit("time.changed", { spec: spec.id, task: task.id, entry: task.time.at(-1)?.id ?? "", open: status === "in_progress" });
  }

  const setTaskStatus = (specId: string, taskId: string, body: { status: TaskStatus; flag?: string; agent?: string; noTime?: boolean }): Task => {
    const spec = findSpec(specId);
    const task = findAnyTask(spec, taskId);
    if (!(TASK_STATUSES as readonly string[]).includes(body?.status)) fail(400, "invalid_input", `Status inválido. Aceitos: ${TASK_STATUSES.join(", ")}.`);
    if (body.flag !== undefined) task.flag = body.flag.slice(0, FLAG_MAX_LENGTH) || null;
    if (body.status === "error" && !task.flag) fail(400, "invalid_input", "Status com erro exige uma flag explicando o problema.", { field: "flag" });
    applyTaskStatus(spec, task, body.status, body.agent ?? null, !body.noTime);
    if ("source" in task) {
      const source = task.source;
      const next: Comment["status"] = body.status === "open" || body.status === "error" ? "open" : body.status === "in_progress" ? "planned" : "applied";
      if (source.type === "comment") {
        const comment = state.comments.find((item) => item.id === source.id);
        if (comment && comment.status !== next && !(comment.status === "dismissed" && next === "applied")) {
          comment.status = next;
          emit("comment.changed", { id: comment.id, spec: comment.spec, file: comment.file, status: next, replies: comment.replies.length });
        }
      } else {
        const item = state.feedback.find((entry) => entry.id === source.id);
        if (item && item.status !== next && !(item.status === "dismissed" && next === "applied")) {
          item.status = next;
          emit("feedback.changed", { id: item.id, status: next });
        }
      }
    }
    return "source" in task ? toReviewTask(spec, task as MockReviewTask) : toTask(spec, task);
  };

  const setTaskFlag = (specId: string, taskId: string, text: string | null): Task => {
    const spec = findSpec(specId);
    const task = findAnyTask(spec, taskId);
    if (text !== null && typeof text !== "string") fail(400, "invalid_input", "Envie text ou null.");
    if (text && text.length > FLAG_MAX_LENGTH) fail(400, "invalid_input", `A flag aceita até ${FLAG_MAX_LENGTH} caracteres.`);
    if (!text && task.status === "error") fail(400, "invalid_input", "Tarefa com erro precisa de flag.");
    task.flag = text || null;
    task.updatedAt = iso();
    spec.updatedAt = iso();
    emit("task.status", { spec: spec.id, task: task.id, status: task.status, flag: task.flag, agent: null });
    return "source" in task ? toReviewTask(spec, task as MockReviewTask) : toTask(spec, task);
  };

  /* --------------------------------- feedback ------------------------------ */

  const createFeedback = (body: FeedbackCreateRequest): Feedback => {
    if (!body?.text?.trim() || !body.route) fail(400, "invalid_input", "Informe rota e texto da sugestão.");
    state.counter += 1;
    const item: Feedback = { ...body, id: `f-${iso().replace(/[-:]/g, "").slice(0, 15).replace("T", "-")}-${state.counter.toString(36)}`, createdAt: iso(), status: "open", task: null, resolution: null };
    state.feedback.unshift(item);
    const spec = item.spec ? state.specs.find((candidate) => candidate.id === item.spec) : null;
    if (spec) addReviewTask(spec, { type: "feedback", id: item.id, route: item.route }, `[sugestão ${item.id}] ${item.route} · ${item.text}`, "interface");
    emit("feedback.created", { id: item.id, route: item.route, kind: item.kind });
    return item;
  };

  const patchFeedback = (id: string, body: FeedbackPatchRequest): Feedback => {
    const item = state.feedback.find((entry) => entry.id === id) ?? fail(404, "not_found", `Sugestão ${id} não encontrada.`);
    if (body.status === "dismissed" && !(body.resolution ?? item.resolution)) fail(400, "invalid_input", "Descartar pede o motivo.");
    Object.assign(item, Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined)));
    if (body.status) syncReviewFromSource(item.spec, item.id, item.status);
    emit("feedback.changed", { id, status: item.status });
    return item;
  };

  /* ------------------------------- releases ------------------------------- */

  const releaseView = (release: MockState["changelog"]["releases"][number]): ReleaseView => {
    const ids = new Set(release.items.map((item) => item.spec).filter((id): id is string => Boolean(id)));
    if (release.status !== "released") for (const milestone of release.milestones) for (const id of state.milestones.find((item) => item.id === milestone)?.specs ?? []) ids.add(id);
    const specs = [...ids].sort().map((id) => {
      const spec = state.specs.find((candidate) => candidate.id === id);
      return { id, title: spec?.title ?? id, state: spec?.state ?? ("draft" as SpecState), seconds: spec ? specSeconds(spec) : 0 };
    });
    const byType = Object.fromEntries(CHANGE_TYPES.map((type) => [type, release.items.filter((item) => item.type === type).length])) as Record<ChangeType, number>;
    return { ...release, specs, seconds: specs.reduce((total, spec) => total + spec.seconds, 0), byType };
  };

  const currentVersion = () => state.changelog.releases.filter((release) => release.status === "released").map((release) => release.version!).sort(compareSemver).at(-1) ?? null;

  const suggestion = (): ReleasesView["suggested"] => {
    const unreleased = state.changelog.releases.find((release) => release.status === "unreleased");
    if (!unreleased?.items.length) return null;
    const [major, minor, patch] = (currentVersion() ?? "0.0.0").split(".").map(Number) as [number, number, number];
    const removed = unreleased.items.find((item) => item.type === "removed");
    if (removed) return { version: `${major}.${minor + 1}.0`, bump: "minor", reason: `removed item (${removed.id}); mark it --breaking for major`, cause: "removed", item: removed.id };
    const added = unreleased.items.find((item) => item.type === "added");
    if (added) return { version: `${major}.${minor + 1}.0`, bump: "minor", reason: `added item (${added.id})`, cause: "added", item: added.id };
    return { version: `${major}.${minor}.${patch + 1}`, bump: "patch", reason: "only changed, fixed or security items", cause: "patch", item: null };
  };

  const releasesView = (): ReleasesView => ({
    current: currentVersion(),
    suggested: suggestion(),
    versionFile: state.changelog.versionFile,
    inSync: true,
    releases: state.changelog.releases.map(releaseView),
  });

  const cutRelease = (body: ReleaseCutRequest): ReleaseView => {
    const unreleased = state.changelog.releases.find((release) => release.status === "unreleased");
    if (!unreleased?.items.length) fail(412, "precondition_failed", "Não há itens em Não lançado para cortar uma versão.");
    const version = body.version ?? suggestion()!.version;
    if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) fail(400, "invalid_input", `Versão inválida: ${version}. Use SemVer, como 0.3.0.`);
    if (state.changelog.releases.some((release) => release.version === version && release.status === "released")) fail(409, "conflict", `A versão ${version} já foi lançada.`);
    const planned = state.changelog.releases.find((release) => release.version === version && release.status === "planned");
    const target = planned ?? { version, status: "released" as const, date: null, target: null, summary: null, milestones: [], items: [] };
    Object.assign(target, { status: "released", date: localDay(now()), tag: body.tag ? `v${version}` : null, summary: body.summary ?? target.summary, items: [...unreleased!.items] });
    unreleased!.items = [];
    if (!planned) state.changelog.releases.splice(state.changelog.releases.indexOf(unreleased!) + 1, 0, target);
    for (const item of target.items) {
      const spec = state.specs.find((candidate) => candidate.id === item.spec);
      if (spec) spec.release = version;
    }
    emit("release.changed", { version, status: "released" });
    return releaseView(target);
  };

  /* ------------------------------ timeline ------------------------------- */

  const timeline = (query: Record<string, string>): Timeline => {
    const events: TimelineEvent[] = [];
    let order = 0;
    const push = (event: Omit<TimelineEvent, "id" | "order" | "mvp" | "estimated" | "remaining" | "seconds" | "task" | "spec" | "milestone" | "release"> & Partial<TimelineEvent>) =>
      events.push({ id: `${event.type}:${order}`, order: order++, mvp: [], estimated: false, remaining: null, seconds: null, task: null, spec: null, milestone: null, release: null, ...event });
    for (const release of state.changelog.releases.filter((item) => item.status === "released"))
      push({ zone: "done", type: "release", at: `${release.date}T18:00:00.000Z`, title: `Versão ${release.version}${release.summary ? `: ${release.summary}` : ""}`, release: release.version, seconds: releaseView(release).seconds });
    for (const change of state.project.history) push({ zone: "done", type: "phase", at: change.at, title: `Fase ${change.from ?? "início"} → ${change.to}` });
    if (state.project.mockup.approvedAt) push({ zone: "done", type: "mockup.approved", at: state.project.mockup.approvedAt, title: `Mockup aprovado por ${state.project.mockup.approvedBy}` });
    for (const spec of state.specs) {
      for (const change of spec.history.slice(1)) {
        const delivered = change.to === "completed";
        push({ zone: "done", type: delivered ? "spec.delivered" : "spec.state", at: change.at, title: delivered ? spec.title : `${spec.title}: ${change.from} → ${change.to}`, spec: spec.id, milestone: spec.milestones[0] ?? null, release: spec.release, mvp: spec.mvp, seconds: delivered ? specSeconds(spec) : null, estimated: Boolean(change.estimated) });
      }
      for (const task of spec.tasks.filter((item) => item.status === "done"))
        push({ zone: "done", type: "task.done", at: task.updatedAt, title: `${task.id} ${task.text.replace(/^(\[[^\]]+\]\s*)+/, "")}`, spec: spec.id, task: task.id, milestone: spec.milestones[0] ?? null, seconds: sumSeconds(task.time) });
      if (spec.state === "in-progress" || spec.state === "review") {
        const pending = spec.tasks.filter((task) => task.status !== "done").length;
        push({ zone: "now", type: "spec.active", at: spec.history.at(-1)?.at ?? null, title: spec.title, spec: spec.id, milestone: spec.milestones[0] ?? null, mvp: spec.mvp, seconds: specSeconds(spec), remaining: { specs: 1, tasks: pending } });
      }
      for (const task of spec.tasks.filter((item) => item.status === "in_progress" || item.status === "error"))
        push({ zone: "now", type: "task.active", at: task.time.find((entry) => entry.end === null)?.start ?? task.updatedAt, title: `${task.id} ${task.text.replace(/^(\[[^\]]+\]\s*)+/, "")}`, spec: spec.id, task: task.id, milestone: spec.milestones[0] ?? null, seconds: sumSeconds(task.time) });
      for (const task of spec.reviewTasks.filter((item) => item.status !== "done"))
        push({ zone: "now", type: "review.open", at: task.updatedAt, title: `${task.id} ${task.text.replace(/^\[[^\]]+\]\s*/, "")}`, spec: spec.id, task: task.id });
    }
    push({ zone: "now", type: "phase", at: state.project.history.at(-1)?.at ?? null, title: `Fase atual: ${state.project.phase}` });
    // Next: milestone order, no invented dates.
    const milestoneOrder = state.milestones.map((item) => item.id);
    const nextSpecs = state.specs.filter((spec) => ["draft", "defined", "planned"].includes(spec.state)).sort((a, b) => milestoneOrder.indexOf(a.milestones[0] ?? "") - milestoneOrder.indexOf(b.milestones[0] ?? ""));
    for (const spec of nextSpecs)
      push({ zone: "next", type: "spec.planned", at: null, title: spec.title, spec: spec.id, milestone: spec.milestones[0] ?? null, mvp: spec.mvp, remaining: { specs: 1, tasks: spec.tasks.filter((task) => task.status !== "done").length } });
    for (const item of state.backlog) push({ zone: "next", type: "backlog", at: null, title: item.title, milestone: item.milestone, remaining: { specs: 1, tasks: 0 } });
    for (const milestone of state.milestones) {
      const specs = state.specs.filter((spec) => milestone.specs.includes(spec.id));
      if (specs.every((spec) => ["draft", "defined", "planned"].includes(spec.state)))
        push({ zone: "next", type: "milestone.planned", at: milestone.due ? `${milestone.due}T12:00:00.000Z` : null, title: `${milestone.id} ${milestone.title}`, milestone: milestone.id, remaining: { specs: specs.length, tasks: specs.reduce((total, spec) => total + spec.tasks.filter((task) => task.status !== "done").length, 0) } });
    }
    for (const item of state.mvpItems.filter((entry) => !entry.spec)) push({ zone: "next", type: "mvp.pending", at: null, title: `${item.id} ${item.title}`, mvp: [item.id] });
    for (const release of state.changelog.releases.filter((item) => item.status === "planned")) {
      const view = releaseView(release);
      const pending = view.specs.filter((spec) => spec.state !== "completed");
      const tasks = pending.reduce((total, spec) => total + (state.specs.find((candidate) => candidate.id === spec.id)?.tasks.filter((task) => task.status !== "done").length ?? 0), 0);
      push({ zone: "next", type: "release.planned", at: release.target ? `${release.target}T12:00:00.000Z` : null, title: `Versão ${release.version}${release.summary ? `: ${release.summary}` : ""}`, release: release.version, milestone: release.milestones[0] ?? null, remaining: { specs: pending.length, tasks } });
    }

    const filtered = events.filter(
      (event) =>
        (!query.zone || event.zone === query.zone) &&
        (!query.milestone || event.milestone === query.milestone) &&
        (!query.release || event.release === query.release) &&
        (!query.spec || event.spec === query.spec) &&
        (!query.type || event.type === query.type),
    );
    const zoneOrder = { done: 0, now: 1, next: 2 } as const;
    filtered.sort((a, b) => zoneOrder[a.zone] - zoneOrder[b.zone] || (a.zone === "next" ? a.order - b.order : (a.at ?? "").localeCompare(b.at ?? "")));

    const specPercent = (spec: MockSpec) => toSummary(spec).percent;
    const lanes: TimelineLane[] = [
      ...state.milestones.map((milestone): TimelineLane => {
        const specs = state.specs.filter((spec) => milestone.specs.includes(spec.id));
        const completed = specs.filter((spec) => spec.state === "completed").length;
        const started = specs.some((spec) => !["draft", "defined", "planned"].includes(spec.state));
        const zone = completed === specs.length ? "done" : started ? "now" : "next";
        return {
          kind: "milestone",
          id: milestone.id,
          title: milestone.title,
          zone,
          date: milestone.due,
          dateKind: milestone.due ? "target" : null,
          percent: specs.length ? Math.round(specs.reduce((total, spec) => total + specPercent(spec), 0) / specs.length) : 0,
          specs: specs.map((spec) => ({ id: spec.id, title: spec.title, state: spec.state, percent: specPercent(spec), release: spec.release })),
          remaining: { specs: specs.length - completed, tasks: specs.reduce((total, spec) => total + spec.tasks.filter((task) => task.status !== "done").length, 0) },
        };
      }),
      ...state.changelog.releases
        .filter((release) => release.version)
        .map((release): TimelineLane => {
          const view = releaseView(release);
          const pending = view.specs.filter((spec) => spec.state !== "completed");
          return {
            kind: "release",
            id: release.version!,
            title: release.summary ?? `Versão ${release.version}`,
            zone: release.status === "released" ? "done" : "next",
            date: release.status === "released" ? release.date : release.target,
            dateKind: release.status === "released" ? "released" : release.target ? "target" : null,
            percent: view.specs.length ? Math.round(((view.specs.length - pending.length) / view.specs.length) * 100) : release.status === "released" ? 100 : 0,
            specs: view.specs.map((spec) => ({ id: spec.id, title: spec.title, state: spec.state, percent: state.specs.find((candidate) => candidate.id === spec.id) ? specPercent(state.specs.find((candidate) => candidate.id === spec.id)!) : 0, release: release.version })),
            remaining: { specs: pending.length, tasks: pending.reduce((total, spec) => total + (state.specs.find((candidate) => candidate.id === spec.id)?.tasks.filter((task) => task.status !== "done").length ?? 0), 0) },
          };
        })
        .sort((a, b) => compareSemver(a.id, b.id)),
    ];

    const delivered = state.mvpItems.filter((item) => item.spec && state.specs.find((spec) => spec.id === item.spec)?.state === "completed").length;
    const currentMilestone = lanes.find((lane) => lane.kind === "milestone" && lane.zone === "now") ?? lanes.find((lane) => lane.kind === "milestone" && lane.zone === "next") ?? null;
    const unreleased = state.changelog.releases.find((release) => release.status === "unreleased");
    const nextPlanned = state.changelog.releases.filter((release) => release.status === "planned").sort((a, b) => compareSemver(a.version!, b.version!))[0] ?? null;
    const nextLane = nextPlanned ? lanes.find((lane) => lane.kind === "release" && lane.id === nextPlanned.version) : null;
    return {
      here: {
        phase: state.project.phase,
        mvpPercent: Math.round((delivered / state.mvpItems.length) * 100),
        mvp: { delivered, total: state.mvpItems.length },
        milestone: currentMilestone ? { id: currentMilestone.id, title: currentMilestone.title, percent: currentMilestone.percent } : null,
        nextRelease: nextPlanned
          ? { version: nextPlanned.version, target: nextPlanned.target, remaining: nextLane?.remaining ?? { specs: 0, tasks: 0 }, items: unreleased?.items.length ?? 0 }
          : unreleased
            ? { version: suggestion()?.version ?? null, target: null, remaining: { specs: 0, tasks: 0 }, items: unreleased.items.length }
            : null,
      },
      events: filtered,
      lanes,
    };
  };

  const trace = (): TraceMap => {
    const chains: TraceMap["chains"] = state.mvpItems.map((item) => {
      const spec = item.spec ? state.specs.find((candidate) => candidate.id === item.spec) ?? null : null;
      const backlog = state.backlog.find((entry) => entry.content.includes(item.id));
      return {
        mvp: { id: item.id, title: item.title },
        backlog: backlog?.identifier ?? null,
        spec: spec ? { id: spec.id, title: spec.title, state: spec.state } : null,
        tasks: spec ? totals(spec.tasks) : null,
        release: spec?.release ?? null,
        milestone: spec?.milestones[0] ?? backlog?.milestone ?? null,
      };
    });
    const issues: TraceMap["issues"] = [];
    for (const chain of chains) if (!chain.spec) issues.push({ type: "mvp-without-spec", ref: chain.mvp!.id, message: `${chain.mvp!.id} ainda não tem spec${chain.backlog ? ` (backlog ${chain.backlog})` : ""}.` });
    for (const spec of state.specs) {
      if (!spec.milestones.length) issues.push({ type: "spec-without-milestone", ref: spec.id, message: `Spec ${spec.id} sem milestone.` });
      if (spec.state === "completed" && !spec.release) issues.push({ type: "delivered-without-release", ref: spec.id, message: `Spec ${spec.id} entregue sem versão.` });
    }
    for (const release of state.changelog.releases.filter((item) => item.status === "released" && !item.items.some((entry) => entry.spec)))
      issues.push({ type: "release-without-spec", ref: release.version!, message: `Versão ${release.version} sem spec vinculada.` });
    return { chains, issues };
  };

  /* -------------------------------- routes -------------------------------- */

  const milestones = (): Milestone[] =>
    state.milestones.map((milestone) => {
      const specs = state.specs.filter((spec) => milestone.specs.includes(spec.id));
      const completed = specs.filter((spec) => spec.state === "completed").length;
      return {
        id: milestone.id,
        title: milestone.title,
        path: `specs/milestones/${milestone.id}.md`,
        due: milestone.due,
        total_specs: specs.length,
        completed_specs: completed,
        backlog_items: state.backlog.filter((item) => item.milestone === milestone.id).length,
        percent: specs.length ? Math.round(specs.reduce((total, spec) => total + toSummary(spec).percent, 0) / specs.length) : 0,
        specs: specs.map((spec) => ({ id: spec.id, title: spec.title, state: spec.state })),
      };
    });

  const agentsView = (): AgentsView => {
    const commands = Object.fromEntries(
      ROLES.map((role) => {
        const item = state.agents.roles[role];
        const command =
          item.command ??
          (item.agent === "claude-code"
            ? `claude --model ${item.model ?? "<modelo>"}${item.effort ? ` --effort ${item.effort}` : ""}`
            : item.agent === "codex"
              ? `codex -m ${item.model ?? "<modelo>"}${item.effort ? ` -c model_reasoning_effort=${item.effort}` : ""}`
              : item.agent === "antigravity-cli"
                ? `agy --model ${item.model ?? "<modelo>"}`
                : item.agent === "opencode"
                  ? "opencode"
                  : "(defina command)");
        return [role, command];
      }),
    ) as AgentsView["commands"];
    return { file: state.agents, exists: state.agentsExists, commands };
  };

  const serverAction = (name: string, action: "start" | "stop") => {
    const server = state.servers.find((item) => item.name === name) ?? fail(404, "not_found", `Servidor ${name} desconhecido.`);
    if (name === "panel" && action === "stop") fail(412, "precondition_failed", "O painel não para por ele mesmo: use specsfy serve stop no terminal.");
    if (action === "start") {
      if (server.state === "running") return server;
      Object.assign(server, { state: "running", port: server.preferredPort, pid: 49000 + Math.floor(Math.random() * 900), startedAt: iso(), message: null });
    } else {
      if (!server.managed) fail(412, "precondition_failed", "O Specsfy não encerra processo que não abriu.");
      Object.assign(server, { state: "stopped", port: null, pid: null, startedAt: null });
    }
    emit("servers.changed", { name: server.name as ServerName, state: server.state, port: server.port });
    return server;
  };

  type Handler = (params: Record<string, string>, query: Record<string, string>, body: any) => unknown;
  const table: Array<[string, RegExp, string[], Handler]> = [];
  const route = (method: string, pattern: string, handler: Handler) => {
    const names: string[] = [];
    const regex = new RegExp(`^${pattern.replace(/:(\w+)/g, (_, name) => (names.push(name), "([^/]+)"))}$`);
    table.push([method, regex, names, handler]);
  };

  route("GET", "/project", () => projectSummary());
  route("POST", "/project/phase", (_, __, body: PhaseChangeRequest) => {
    const summary = projectSummary();
    if (body?.phase !== summary.nextPhase && !body?.force) fail(412, "precondition_failed", `A próxima fase é ${summary.nextPhase}.`);
    const missing = summary.requirements.filter((item) => !item.met);
    if (missing.length && !body.force) fail(412, "precondition_failed", `Faltam condições: ${missing.map((item) => item.label).join("; ")}.`, { requirements: missing });
    if (body.force && !body.reason) fail(400, "invalid_input", "Forçar a fase pede o motivo.");
    state.project.history.push({ at: iso(), from: state.project.phase, to: body.phase, by: "luiz", forced: Boolean(body.force && missing.length), reason: body.reason ?? null });
    state.project.phase = body.phase;
    emit("project.changed", { phase: body.phase });
    return projectSummary();
  });
  route("GET", "/specs", () => {
    const specs = state.specs.map(toSummary);
    return {
      specs,
      totals: {
        byState: Object.fromEntries(SPEC_STATES.map((name) => [name, specs.filter((spec) => spec.state === name).length])),
        tasks: totals(state.specs.flatMap((spec) => spec.tasks)),
        seconds: specs.reduce((total, spec) => total + spec.seconds, 0),
      },
    };
  });
  route("GET", "/specs/:id", ({ id }) => toDetail(findSpec(id!)));
  route("POST", "/specs/:id/tasks/:task/status", ({ id, task }, _, body) => setTaskStatus(id!, task!, body));
  route("POST", "/specs/:id/tasks/:task/flag", ({ id, task }, _, body) => setTaskFlag(id!, task!, body?.text ?? null));
  route("POST", "/specs/:id/transition", ({ id }, _, body) => {
    const spec = findSpec(id!);
    const allowed = nextStates(spec.state);
    if (!allowed.includes(body?.to)) fail(400, "invalid_input", `Transição inválida: ${spec.state} para ${body?.to}.`, { accepted: allowed });
    spec.history.push({ at: iso(), from: spec.state, to: body.to, by: "luiz" });
    spec.state = body.to;
    spec.updatedAt = iso();
    emit("spec.changed", { spec: spec.id, state: spec.state });
    return toSummary(spec);
  });
  route("GET", "/backlog", () => state.backlog);
  route("GET", "/inbox", () => state.inbox);
  route("POST", "/inbox", (_, __, body) => {
    if (!body?.title?.trim()) fail(400, "invalid_input", "Dê um título à captura.");
    const slug = String(body.title).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const stampValue = new Date(now() + TZ_OFFSET_MS).toISOString().replace(/[-:]/g, "").slice(0, 15).replace("T", "-").replace(/^(\d{4})(\d{2})(\d{2})/, "$1-$2-$3-");
    const name = `${stampValue}-${slug}.md`.replace("--", "-");
    const capture = { name, path: `specs/inbox/${name}`, status: "Capturada", processed: false, capturedAt: iso(), content: String(body.text ?? "") };
    state.inbox.unshift(capture);
    state.files[capture.path] = { content: `# ${body.title}\n\n| Campo | Valor |\n| --- | --- |\n| Status | Capturada |\n\n${capture.content}\n`, modifiedAt: iso() };
    emit("files.changed", { paths: [capture.path] });
    return capture;
  });
  route("GET", "/milestones", () => milestones());
  route("GET", "/files", (_, query) => readFile(query.path ?? ""));
  route("PUT", "/files", (_, query, body) => writeFile(query.path ?? "", body));
  route("GET", "/tree", () => tree());
  route("GET", "/timesheet", (_, query) => timesheet(query));
  route("GET", "/time/gaps", () => gaps());
  route("POST", "/time/fix", (_, __, body: TimeFixRequest) => {
    const { list, index, item } = locateEntry(body?.spec ?? null, body?.task ?? null, body?.entry);
    const entry = list[index]!;
    if (Date.parse(body.end) <= Date.parse(entry.start)) fail(400, "invalid_input", "O fim precisa ser depois do início.");
    entry.end = body.end;
    entry.source = body.source === "manual" ? "manual" : "suggested";
    emit("time.changed", { spec: item.spec, task: item.task, entry: entry.id, open: false });
    return toSheetEntry(item, entry);
  });
  route("POST", "/time/add", (_, __, body: TimeAddRequest) => {
    if (!body?.start || !body?.end || Date.parse(body.end) <= Date.parse(body.start)) fail(400, "invalid_input", "Informe início e fim, com o fim depois do início.");
    state.counter += 1;
    const entry: TimeEntry = { id: `t-${body.start.replace(/[-:]/g, "").slice(0, 15).replace("T", "-")}-m${state.counter}`, start: body.start, end: body.end, agent: body.agent || "human", model: body.model ?? null, role: body.role ?? null, source: "manual", note: body.note ?? null };
    let located: Located;
    if (body.spec) {
      const spec = findSpec(body.spec);
      if (body.task) findAnyTask(spec, body.task).time.push(entry);
      else spec.stages[body.stage ?? "specify"].push(entry);
      located = { entry, spec: spec.id, task: body.task ?? null, stage: body.task ? null : (body.stage ?? "specify"), scope: null };
    } else {
      state.projectTime.push({ ...entry, scope: body.scope ?? "project" });
      located = { entry, spec: null, task: null, stage: null, scope: body.scope ?? "project" };
    }
    emit("time.changed", { spec: located.spec, task: located.task, entry: entry.id, open: false });
    return toSheetEntry(located, entry);
  });
  route("GET", "/agents", () => agentsView());
  route("PUT", "/agents", (_, __, body) => {
    for (const role of Object.keys(body?.roles ?? {})) if (!(ROLES as readonly string[]).includes(role)) fail(400, "invalid_input", `Papel desconhecido: ${role}. Aceitos: ${ROLES.join(", ")}.`);
    for (const role of ROLES) if (!body?.roles?.[role]?.agent) fail(400, "invalid_input", `O papel ${role} precisa de um agente.`);
    state.agents = { schema: "specsfy.agents/1", roles: body.roles, overrides: body.overrides ?? [] };
    state.agentsExists = true;
    state.files[".specsfy/agents.json"] = { content: JSON.stringify(state.agents, null, 2) + "\n", modifiedAt: iso() };
    emit("files.changed", { paths: [".specsfy/agents.json"] });
    return agentsView();
  });
  route("GET", "/feedback", (_, query) => state.feedback.filter((item) => (!query.status || item.status === query.status) && (!query.route || item.route === query.route) && (!query.spec || item.spec === query.spec)));
  route("POST", "/feedback", (_, __, body) => createFeedback(body));
  route("PATCH", "/feedback/:id", ({ id }, _, body) => patchFeedback(id!, body ?? {}));
  route("GET", "/comments", (_, query) =>
    state.comments
      .filter((comment) => (!query.spec || comment.spec === query.spec) && (!query.file || comment.file === query.file))
      .filter((comment) => !query.status || (query.status === "detached" ? comment.detached : comment.status === query.status))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );
  route("POST", "/comments", (_, __, body) => createComment(body));
  route("POST", "/comments/:id/replies", ({ id }, _, body) => replyComment(id!, body));
  route("PATCH", "/comments/:id", ({ id }, _, body) => patchComment(id!, body ?? {}));
  route("GET", "/changelog", () => state.changelog);
  route("GET", "/releases", () => releasesView());
  route("GET", "/releases/:version", ({ version }) => {
    const key = decodeURIComponent(version!);
    const release = state.changelog.releases.find((item) => (key === "unreleased" ? item.status === "unreleased" : item.version === key)) ?? fail(404, "not_found", `Versão ${key} não encontrada.`);
    return releaseView(release);
  });
  route("POST", "/releases/cut", (_, __, body) => cutRelease(body ?? {}));
  route("GET", "/timeline", (_, query) => timeline(query));
  route("GET", "/trace", () => trace());
  route("GET", "/mockup/routes", () => state.routes);

  /* ------------------------- server phase (0035) --------------------------- */

  const countOf = (routes: RouteComparison[]): Record<CompareStatus, number> => {
    const counts: Record<CompareStatus, number> = { match: 0, different: 0, skipped: 0, error: 0 };
    for (const item of routes) counts[item.status] += 1;
    return counts;
  };
  /** Same rule as the CLI: missing, extra and type changes; children only when the parent exists in both. */
  const diffShapes = (contract: Shape, actual: Shape): PropDifference[] => {
    const differences: PropDifference[] = [];
    const parent = (key: string) => (key.endsWith("[]") ? key.slice(0, -2) : key.includes(".") ? key.slice(0, key.lastIndexOf(".")) : null);
    const checked = (key: string) => { const up = parent(key); return up === null || (up in contract && up in actual); };
    for (const [key, types] of Object.entries(contract)) {
      if (!checked(key)) continue;
      const got = actual[key];
      if (!got) differences.push({ key, kind: "missing", expected: types, actual: [] });
      else if (!got.every((type) => types.includes(type))) differences.push({ key, kind: "type", expected: types, actual: got });
    }
    for (const [key, types] of Object.entries(actual)) if (!(key in contract) && checked(key)) differences.push({ key, kind: "extra", expected: [], actual: types });
    return differences.sort((a, b) => a.key.localeCompare(b.key));
  };
  route("GET", "/backend/contract", (_, query) => {
    const spec = query.spec ? query.spec.padStart(4, "0") : null;
    const routes = spec ? state.contracts.filter((item) => item.spec === spec) : state.contracts;
    return { spec, seed: state.routes.seed, shared: { auth: ["object"], "auth.user": ["null", "object"] }, routes, errors: spec && !routes.length ? [`No route of mockup/routes.json declares spec ${spec}.`] : [] };
  });
  route("GET", "/compare", (): CompareLastView => {
    const routes = Object.values(state.compare).sort((a, b) => a.path.localeCompare(b.path));
    return { routes, counts: countOf(routes), updatedAt: routes.map((item) => item.at).sort().at(-1) ?? null };
  });
  route("POST", "/compare", (_, __, body?: CompareRequest): CompareResultView => {
    const app = state.servers.find((server) => server.name === "app");
    const base = (body?.url ?? app?.urls[0] ?? "").replace(/\/+$/, "");
    if (!base) fail(503, "server_unavailable", "No application address: set servers.app.url or servers.app.command in .specsfy/servers.json, or pass --url.");
    let contracts = state.contracts;
    if (body?.route) {
      contracts = contracts.filter((item) => item.path === body.route);
      if (!contracts.length) fail(404, "not_found", `Route ${body.route} not found in mockup/routes.json.`);
    }
    if (body?.spec) contracts = contracts.filter((item) => item.spec === body.spec!.padStart(4, "0"));
    const now = iso();
    const routes = contracts.map((item): RouteComparison => {
      const actual = state.appProps[item.path];
      const page = { expected: item.page, actual: actual === null ? null : item.page };
      if (actual === null || actual === undefined) return { path: item.path, url: base + item.path, spec: item.spec, status: "skipped", page, differences: [], reason: "Redirected to /login: set servers.app.login or .specsfy/run/app-cookie.", at: now };
      const differences = diffShapes(item.props, actual);
      return { path: item.path, url: base + item.path, spec: item.spec, status: differences.length ? "different" : "match", page, differences, reason: null, at: now };
    });
    for (const item of routes) state.compare[item.path] = item;
    if (routes.length) emit("files.changed", { paths: [".specsfy/compare.json"] });
    const counts = countOf(routes);
    return { base, ok: counts.different === 0 && counts.error === 0, routes, counts };
  });
  route("GET", "/storybook", () => ({
    components: state.storybook,
    totals: { approved: 0, pending: 0, stale: 0, revoked: 0, "missing-story": 0, ...Object.fromEntries(["approved", "pending", "stale", "revoked", "missing-story"].map((key) => [key, state.storybook.filter((item) => item.state === key).length])) },
  }));
  route("POST", "/storybook/approve", (_, __, body) => {
    const component = state.storybook.find((item) => item.file === body?.file) ?? fail(404, "not_found", `Componente ${body?.file} não encontrado.`);
    if (!component.story) fail(412, "precondition_failed", `${component.name} ainda não tem story: rode specsfy storybook scaffold ${component.name}.`);
    if (body.revoke) Object.assign(component, { state: "revoked", approvedAt: null, approvedBy: null, revokedAt: iso(), revokedBy: body.by ?? "luiz" });
    else Object.assign(component, { state: "approved", approvedAt: iso(), approvedBy: body.by ?? "luiz", revokedAt: null, revokedBy: null });
    state.files[".specsfy/storybook.json"] = { content: JSON.stringify({ schema: "specsfy.storybook/1", components: Object.fromEntries(state.storybook.filter((item) => item.approvedAt).map((item) => [item.file, { story: item.story, stories: item.stories, hash: item.hash, approvedAt: item.approvedAt, approvedBy: item.approvedBy, spec: item.spec }])) }, null, 2) + "\n", modifiedAt: iso() };
    emit("files.changed", { paths: [".specsfy/storybook.json"] });
    return component;
  });
  /* ------------------------------ hermes (0042) ---------------------------- */

  const HERMES_CATALOG: Record<string, { title: string; description: string; checklist: string; schedule: string }> = {
    coder: { title: "Coder", description: "Desenvolve: pega a próxima tarefa, aciona o agente de código pelo Herdr, revisa e registra tempo e status.", checklist: "daily", schedule: "0 9 * * *" },
    specs: { title: "Specs", description: "Gere as specs: comentários, sugestões do mockup, backlog, milestones e changelog.", checklist: "daily", schedule: "0 9 * * *" },
    produto: { title: "Produto", description: "Conversa sobre MVP, público, prioridade e próxima versão.", checklist: "weekly", schedule: "0 9 * * 1" },
    dados: { title: "Dados", description: "Conversa sobre banco e modelagem olhando schema e migrations.", checklist: "weekly", schedule: "0 9 * * 1" },
    interface: { title: "Interface", description: "Conversa sobre front-end, Storybook, acessibilidade e responsividade.", checklist: "weekly", schedule: "0 9 * * 1" },
    arquitetura: { title: "Arquitetura", description: "Conversa sobre módulos, rotas, filas, desempenho e dependências.", checklist: "weekly", schedule: "0 9 * * 1" },
    seguranca: { title: "Segurança", description: "Rotinas de segurança: dependências, segredos, rotas sem autorização e produção.", checklist: "daily", schedule: "0 9 * * *" },
  };

  const findingsView = (query: Record<string, string | undefined>): FindingsView => ({
    items: state.findings.items
      .filter((item) => (!query.status || item.status === query.status) && (!query.agent || item.agent === query.agent) && (!query.severity || item.severity === query.severity))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)),
    runs: state.findings.runs.filter((run) => !query.agent || run.agent === query.agent).sort((a, b) => b.at.localeCompare(a.at)),
    open: state.findings.items.filter((item) => item.status === "open").length,
  });

  const hermesView = (): HermesView => ({
    project: state.hermes.project,
    frameworkVersion: state.hermes.frameworkVersion,
    hermes: { available: state.hermes.hermesVersion !== null, version: state.hermes.hermesVersion },
    file: ".specsfy/hermes.json",
    agents: HERMES_AGENTS.map((name) => {
      const entry = HERMES_CATALOG[name]!;
      const version = state.hermes.installed[name] ?? null;
      const lastRun = state.findings.runs.filter((run) => run.agent === name && run.checklist === entry.checklist).sort((a, b) => b.at.localeCompare(a.at))[0] ?? null;
      return {
        name,
        title: entry.title,
        description: entry.description,
        profile: `${state.hermes.project}-${name}`,
        installed: version !== null,
        version,
        outdated: version !== null && version !== state.hermes.frameworkVersion,
        checklists: [{ id: entry.checklist, name: `Checklist ${entry.checklist === "daily" ? "diária" : "semanal"} (${name})`, schedule: entry.schedule, lastRun }],
        openFindings: state.findings.items.filter((item) => item.agent === name && item.status === "open").length,
      };
    }),
  });

  const patchFinding = (id: string, body: FindingPatchRequest): Finding => {
    const item = state.findings.items.find((entry) => entry.id === id) ?? fail(404, "not_found", `Achado ${id} não encontrado.`);
    if (!(FINDING_STATUSES as readonly string[]).includes(body?.status)) fail(400, "invalid_input", `Estado inválido. Aceitos: ${FINDING_STATUSES.join(", ")}.`);
    if (body.status === "dismissed" && !(body.resolution ?? item.resolution)) fail(400, "invalid_input", "Descartar pede o motivo.");
    if (body.spec !== undefined) item.spec = body.spec;
    if (body.status === "approved" && !item.outcome) {
      const text = `Achado ${item.id} do agente Hermes ${item.agent} (${item.area}, ${item.severity}): ${item.title}\n\n${item.detail}`;
      if (item.spec) {
        const comment = createComment({ spec: item.spec, text, author: `hermes:${item.agent}`, anchor: { type: "document", heading: null, task: null, quote: null, prefix: null, suffix: null } });
        item.outcome = { kind: "comment", ref: comment.id, spec: item.spec };
      } else {
        const slug = item.title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const name = `${iso().slice(0, 10)}-${slug}.md`;
        const capture = { name, path: `specs/inbox/${name}`, status: "Capturada", processed: false, capturedAt: iso(), content: text };
        state.inbox.unshift(capture);
        state.files[capture.path] = { content: `# ${item.title}\n\n${text}\n`, modifiedAt: iso() };
        emit("files.changed", { paths: [capture.path] });
        item.outcome = { kind: "inbox", ref: capture.path, spec: null };
      }
    }
    item.status = body.status;
    if (body.status === "open") item.resolution = null;
    else if (body.resolution) item.resolution = body.resolution;
    item.updatedAt = iso();
    return item;
  };

  route("GET", "/findings", (_, query) => findingsView(query));
  route("PATCH", "/findings/:id", ({ id }, _, body) => patchFinding(id!, body ?? {}));
  route("GET", "/hermes", () => hermesView());

  /* ------------------------------ migration (0043) ------------------------- */

  /** Plan of `migrate v2 --check`: every file current, unless `state.v1` simulates a v1 project. */
  const migrationView = (): MigrationView => {
    const action = state.v1 ? "create" : "current";
    const files: MigrationEntry[] = [
      { path: ".specsfy/project.json", action, reason: state.v1 ? "classic flow, origin existing, backend laravel-php" : "already present (mockup-first flow); the flow is kept" },
      { path: ".specsfy/agents.json", action, reason: state.v1 ? "every role with claude-code, as agents init" : "already present" },
      { path: ".specsfy/changelog.json", action: "current", reason: "already present" },
      { path: ".mcp.json", action: state.migrationPending ? "update" : "current", reason: state.migrationPending ? "specsfy MCP entry" : "specsfy MCP entry present" },
    ];
    const specs: MigrationSpecEntry[] = state.specs.map((spec) => ({
      path: `specs/${spec.state}/${spec.slug}/spec.json`,
      action,
      reason: state.v1 ? `${spec.tasks.length} tasks` : "spec.json complete",
      spec: spec.id,
      state: spec.state,
      tasks: { total: spec.tasks.length, done: spec.tasks.filter((task) => task.status === "done").length },
      release: spec.release,
    }));
    const totals = { create: 0, update: 0, current: 0, skip: 0 };
    for (const entry of [...files, ...specs]) totals[entry.action] += 1;
    return { needed: state.v1 || Boolean(state.migrationPending), v1: state.v1, flow: state.project.flow, command: "specsfy migrate v2 --check", totals, files, specs, skills: [], warnings: [] };
  };
  route("GET", "/migration", () => migrationView());

  route("GET", "/servers", () => ({ host: "0.0.0.0", servers: state.servers }));
  route("POST", "/servers/:name/start", ({ name }) => serverAction(name!, "start"));
  route("POST", "/servers/:name/stop", ({ name }) => serverAction(name!, "stop"));

  /** Handles one request. `path` may include the `/api/v1` prefix and a query string. */
  function handle(method: string, url: string, body?: unknown): MockResponse {
    const parsed = new URL(url, "http://mock.local");
    const path = parsed.pathname.startsWith(API_BASE) ? parsed.pathname.slice(API_BASE.length) || "/" : parsed.pathname;
    const query = Object.fromEntries(parsed.searchParams.entries());
    try {
      for (const [verb, regex, names, handler] of table) {
        if (verb !== method.toUpperCase()) continue;
        const match = regex.exec(path);
        if (!match) continue;
        const params = Object.fromEntries(names.map((name, index) => [name, decodeURIComponent(match[index + 1]!)]));
        const data = handler(params, query, body);
        return { status: 200, body: { ok: true, data: structuredClone(data) } };
      }
      return { status: 404, body: { ok: false, error: { code: "not_found", message: `Rota desconhecida: ${method} ${path}` } } };
    } catch (error) {
      if (error instanceof HttpError) return { status: error.status, body: { ok: false, error: error.error } };
      return { status: 500, body: { ok: false, error: { code: "internal", message: error instanceof Error ? error.message : String(error) } } };
    }
  }

  /**
   * Simulates agents working. Cycle: clock heartbeat, task moves, a reply to
   * a comment, a new suggestion, an agent editing INTERFACE.md.
   */
  function tick(): void {
    tickCount += 1;
    const step = tickCount % 6;
    const spec4 = state.specs.find((spec) => spec.id === "0004")!;
    if (step === 1) {
      const running = active()[0];
      if (running) emit("time.changed", { spec: running.spec, task: running.task, entry: running.entry.id, open: true });
    } else if (step === 2) {
      const task = spec4.tasks.find((item) => item.id === "T003")!;
      const next: TaskStatus = task.status === "open" ? "in_progress" : "open";
      if (next === "in_progress") task.flag = "Montando a lista de motivos do cancelamento";
      else task.flag = null;
      applyTaskStatus(spec4, task, next, "antigravity-cli");
    } else if (step === 3) {
      const comment = state.comments.find((item) => item.status === "open" && item.spec === "0004");
      if (comment && comment.replies.length < 3) replyComment(comment.id, { author: "claude-code", text: comment.replies.length ? "Atualizei o cenário AC-006 com a lista de motivos." : "Entendi: vou acrescentar a lista de motivos (Imprevisto, Remarcar, Outro) na tarefa T003." });
    } else if (step === 4 && state.feedback.length < 12) {
      createFeedback({
        source: "mockup",
        route: "/booking/clinica-sorriso",
        variant: "default",
        viewport: { name: "phone", width: 390, height: 844 },
        kind: (["spacing", "color", "text", "component"] as const)[tickCount % 4]!,
        text: ["O resumo do agendamento poderia ficar fixo no rodapé do celular.", "O dia selecionado precisa de mais contraste.", "Trocar \"Prosseguir\" por \"Confirmar horário\".", "Usar o Calendar da ReUI no lugar do seletor nativo."][tickCount % 4]!,
        target: { component: "BookingSummary", file: "resources/js/components/booking-summary.tsx", selector: "aside.summary", rect: { x: 0, y: 700, width: 390, height: 120 } },
        spec: "0004",
      });
    } else if (step === 5) {
      const file = state.files["INTERFACE.md"]!;
      const time = new Date(now() + TZ_OFFSET_MS).toISOString().slice(11, 16);
      file.content = file.content.replace(/\n_Conferido pelo agente às \d\d:\d\d\._\n?$/, "\n") + `\n_Conferido pelo agente às ${time}._\n`;
      file.modifiedAt = iso();
      emit("files.changed", { paths: ["INTERFACE.md"] });
    } else {
      emit("servers.changed", { name: "mockup", state: "running", port: 4313 });
    }
  }

  return {
    handle,
    tick,
    subscribe(listener: MockListener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    reset() {
      state = createState(clock());
      markdownOverrides.clear();
      tickCount = 0;
    },
    /** Direct access for tests. */
    get state() {
      return state;
    },
  };
}

export type MockServer = ReturnType<typeof createMockServer>;

/** Orders SemVer strings (pre-release ignored for ordering). */
export function compareSemver(a: string, b: string): number {
  const pa = a.split("-")[0]!.split(".").map(Number);
  const pb = b.split("-")[0]!.split(".").map(Number);
  for (let index = 0; index < 3; index += 1) if ((pa[index] ?? 0) !== (pb[index] ?? 0)) return (pa[index] ?? 0) - (pb[index] ?? 0);
  return 0;
}
