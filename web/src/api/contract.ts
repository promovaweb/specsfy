/**
 * Specsfy local server contract: `/api/v1` routes and Server-Sent Events.
 *
 * This module is the single typed source of the HTTP API that `specsfy serve`
 * exposes (spec 0030) and that the web panel consumes (spec 0031). It is pure
 * TypeScript: no React, no DOM, no Node or Bun imports, so the server can
 * copy or import it as is (`cli/src/server/contract.ts`).
 *
 * File formats come from the v2 program specs:
 * - 0026 `.specsfy/project.json` (flow, phase, stack, history);
 * - 0027 `spec.json` (task status, flag, role, reviews);
 * - 0028 time entries and the timesheet;
 * - 0029 `.specsfy/agents.json` (roles and overrides);
 * - 0030 `.specsfy/servers.json` and the runtime server state;
 * - 0033 `feedback.json` (spec folder or `.specsfy/`) and `mockup/routes.json`;
 * - 0034 `.specsfy/storybook.json`;
 * - 0035 the server contract deduced from the mockup and `.specsfy/compare.json`;
 * - 0039 comments (`spec.json` `comments` or `.specsfy/comments/`) and the
 *   review tasks `R<n>` of section "Comentários e revisão";
 * - 0040 `.specsfy/changelog.json` and releases;
 * - 0041 timeline and trace map (computed on every read, no file);
 * - 0042 `.specsfy/findings.json`, `.specsfy/hermes.json` and the Hermes agents;
 * - 0043 the plan of the v1 to v2 migrator (computed on every read, no file).
 *
 * Conventions: keys in English, dates as ISO 8601 strings in UTC, durations
 * in seconds, spec ids as four-digit strings ("0007"), task ids as "T003".
 */

/* -------------------------------------------------------------------------- */
/* Envelope                                                                   */
/* -------------------------------------------------------------------------- */

/** Base path of every route. */
export const API_BASE = "/api/v1" as const;

/** Version of this contract, bumped on any breaking change to a route or event. */
export const CONTRACT_VERSION = "1.0.0" as const;

/** Error codes returned in the failure envelope. */
export const ERROR_CODES = [
  "not_found",
  "invalid_input",
  "conflict",
  "forbidden_path",
  "precondition_failed",
  "server_unavailable",
  "internal",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

/** Error body, same shape as the CLI `--json` failure output. */
export interface ApiError {
  code: ErrorCode;
  message: string;
  /** Optional structured context (accepted values, conflicting etag...). */
  details?: Record<string, unknown>;
}

/** Success envelope. */
export interface ApiOk<T> {
  ok: true;
  data: T;
}

/** Failure envelope. */
export interface ApiFail {
  ok: false;
  error: ApiError;
}

/** Every response body is one of these two shapes. */
export type Envelope<T> = ApiOk<T> | ApiFail;

/** ISO 8601 timestamp in UTC. */
export type IsoDate = string;

/* -------------------------------------------------------------------------- */
/* Project (spec 0026)                                                        */
/* -------------------------------------------------------------------------- */

export const FLOWS = ["classic", "mockup-first"] as const;
export type Flow = (typeof FLOWS)[number];

/** Phases of the `mockup-first` flow, in order. */
export const PHASES = ["mvp", "specification", "mockup", "backend", "delivered"] as const;
export type Phase = (typeof PHASES)[number];

export type Origin = "new" | "existing";
export type BackendStack = "laravel-php" | "laravel-go" | "laravel-rust";
export type MvpMode = "interview" | "code" | "skipped";

/** One phase change recorded in `project.json` `history`. */
export interface PhaseChange {
  at: IsoDate;
  from: Phase | null;
  to: Phase;
  by: string;
  forced: boolean;
  reason: string | null;
}

/** `.specsfy/project.json` as stored on disk. */
export interface ProjectFile {
  schema: "specsfy.project/1";
  /** Display name set by `project init --name`; the folder name is used when absent. */
  name?: string | null;
  flow: Flow;
  phase: Phase;
  origin: Origin;
  stack: {
    backend: BackendStack | null;
    frontend: "inertia-react" | null;
    styling: "tailwind" | null;
    kits: string[];
  };
  mvp: { mode: MvpMode; file: string | null; completedAt: IsoDate | null };
  mockup: { approvedAt: IsoDate | null; approvedBy: string | null; note: string | null };
  history: PhaseChange[];
}

/**
 * Stable codes of the phase conditions. The panel translates them; the
 * binary keeps its messages in English.
 */
export const PHASE_REQUIREMENT_IDS = ["mvp-done", "specs-defined", "mockup-approved", "no-open-suggestions", "interface-tasks-done", "stories-approved", "specs-complete"] as const;
export type PhaseRequirementId = (typeof PHASE_REQUIREMENT_IDS)[number];

/** One condition to move to the next phase. */
export interface PhaseRequirement {
  /** Stable code (`PHASE_REQUIREMENT_IDS`); the panel shows its translation. */
  id: string;
  /** Message of the binary, in English: fallback for an unknown `id`. */
  label: string;
  met: boolean;
  /** Count behind the condition (open suggestions, defined specs), when there is one. */
  count: number | null;
}

/** `GET /project`. */
export interface ProjectSummary {
  /** `name` of `project.json`, else the folder name. */
  name: string;
  root: string;
  /** Specsfy version serving the project. */
  version: string;
  /** `null` for projects without `project.json` (classic flow). */
  file: ProjectFile | null;
  flow: Flow;
  phase: Phase | null;
  nextPhase: Phase | null;
  requirements: PhaseRequirement[];
  progress: {
    specs: Record<SpecState, number>;
    tasks: TaskTotals;
    percent: number;
  };
  /** Tasks in progress right now, with their open time entry. */
  active: ActiveTask[];
  time: { todaySeconds: number; weekSeconds: number };
  feedback: { open: number; planned: number };
  /** Spec and document comments (spec 0039). */
  comments: { open: number; planned: number; detached: number };
  /** Review task totals across all specs. */
  review: TaskTotals;
}

/** `POST /project/phase` body. */
export interface PhaseChangeRequest {
  phase: Phase;
  force?: boolean;
  reason?: string;
}

/* -------------------------------------------------------------------------- */
/* Specs and tasks (spec 0027)                                                */
/* -------------------------------------------------------------------------- */

/** State folders under `specs/`, in lifecycle order. */
export const SPEC_STATES = ["draft", "defined", "planned", "in-progress", "review", "completed"] as const;
export type SpecState = (typeof SPEC_STATES)[number];

/** Task status, mirrored by the Markdown marker `[ ]`, `[~]`, `[x]`, `[!]`. */
export const TASK_STATUSES = ["open", "in_progress", "done", "error"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** Markdown marker for each status. */
export const TASK_MARKERS: Record<TaskStatus, string> = {
  open: "[ ]",
  in_progress: "[~]",
  done: "[x]",
  error: "[!]",
};

/** Maximum length of a task flag. */
export const FLAG_MAX_LENGTH = 160;

/** Work roles (spec 0029). */
export const ROLES = ["orchestrator", "specification", "code", "interface", "documentation", "tests", "review"] as const;
export type Role = (typeof ROLES)[number];

export type GateResult = "Passed" | "Failed" | "Pending";

/** Gates of a spec, in lifecycle order. */
export interface SpecGates {
  definition: GateResult;
  plan: GateResult;
  delivery: GateResult;
}

/** Totals for the four task statuses. */
export interface TaskTotals {
  open: number;
  in_progress: number;
  done: number;
  error: number;
  total: number;
}

/** Item of the checklist inside a task (only `[ ]` and `[x]`). */
export interface TaskChecklistItem {
  text: string;
  checked: boolean;
}

/** Time entry (spec 0028). `end: null` is an open entry. */
export interface TimeEntry {
  id: string;
  start: IsoDate;
  end: IsoDate | null;
  agent: string;
  model: string | null;
  role: Role | null;
  source: "recorded" | "suggested" | "manual";
  note: string | null;
}

/** Scope of work outside a spec, kept in `.specsfy/time.json`. */
export type TimeScope = "mvp" | "setup" | "mockup" | "project";

/** A task as returned in a spec detail. */
export interface Task {
  id: string;
  text: string;
  status: TaskStatus;
  flag: string | null;
  role: Role | null;
  /** Agent that resolves for this task (override, role or current agent). */
  agent: string | null;
  updatedAt: IsoDate | null;
  items: TaskChecklistItem[];
  time: TimeEntry[];
  /** Sum of closed entries plus the running one up to `now`, in seconds. */
  seconds: number;
}

/** Review recorded in `spec.json` `reviews`. */
export interface Review {
  at: IsoDate;
  by: string;
  kind: "spec" | "code" | "interface" | "mockup" | "storybook";
  result: "approved" | "changes" | "rejected";
  summary: string;
  task: string | null;
}

/** Stages of the spec that also record time. */
export const STAGES = ["specify", "validate", "tasks"] as const;
export type Stage = (typeof STAGES)[number];

/** Spec in the list (`GET /specs`). */
export interface SpecSummary {
  id: string;
  slug: string;
  title: string;
  state: SpecState;
  path: string;
  milestones: string[];
  gates: SpecGates;
  tasks: TaskTotals;
  items: { done: number; total: number };
  percent: number;
  seconds: number;
  /** Review tasks `R<n>` (spec 0039), counted apart from the `T` tasks. */
  review: TaskTotals;
  /** Comments still waiting for the agent (`open` + `planned`). */
  openComments: number;
  /** Task currently in progress, if any. */
  activeTask: string | null;
  /** Tasks with a flag (any status). */
  flagged: number;
  updatedAt: IsoDate;
}

/** `GET /specs`. */
export interface SpecList {
  specs: SpecSummary[];
  totals: { byState: Record<SpecState, number>; tasks: TaskTotals; seconds: number };
}

/** `GET /specs/:id`. */
export interface SpecDetail extends SpecSummary {
  markdown: string;
  etag: string;
  taskList: Task[];
  /** Review tasks of section "Comentários e revisão" (spec 0039). */
  reviewTasks: ReviewTask[];
  stages: Record<Stage, { time: TimeEntry[]; seconds: number }>;
  reviews: Review[];
  /** States this spec may move to (`POST /specs/:id/transition`). */
  nextStates: SpecState[];
}

/**
 * Review task `R<n>` (spec 0039): born from a spec comment or an interface
 * suggestion and kept in sync with its state:
 * `open` ↔ `[ ]`, `planned` ↔ `[~]`, `applied` ↔ `[x]`,
 * `dismissed` ↔ `[x]` with "(descartado: motivo)". Status, flag, agent and
 * time work like any task; the status route accepts `R` ids.
 */
export interface ReviewTask extends Task {
  source: { type: "comment"; id: string } | { type: "feedback"; id: string; route: string };
  /** State of the comment or suggestion behind the task. */
  sourceStatus: CommentStatus;
  /** Reason when dismissed. */
  dismissedReason: string | null;
}

/** Map from comment or suggestion state to the review task status. */
export const REVIEW_STATUS_BY_SOURCE: Record<CommentStatus, TaskStatus> = {
  open: "open",
  planned: "in_progress",
  applied: "done",
  dismissed: "done",
};

/** `POST /specs/:id/tasks/:task/status` body. */
export interface TaskStatusRequest {
  status: TaskStatus;
  /** Required when `status` is `error` and the task has no flag. */
  flag?: string;
  agent?: string;
  /** Skip the automatic time entry (spec 0028 `--no-time`). */
  noTime?: boolean;
}

/** `POST /specs/:id/tasks/:task/flag` body; `text: null` clears. */
export interface TaskFlagRequest {
  text: string | null;
}

/** `POST /specs/:id/transition` body. */
export interface SpecTransitionRequest {
  to: SpecState;
}

/** A task in progress, for the overview. */
export interface ActiveTask {
  spec: string;
  specTitle: string;
  task: string;
  text: string;
  flag: string | null;
  entry: TimeEntry;
}

/* -------------------------------------------------------------------------- */
/* Backlog, inbox, milestones (v1 lists)                                      */
/* -------------------------------------------------------------------------- */

export interface BacklogItem {
  identifier: string;
  slug: string;
  title: string;
  status: string;
  path: string;
  /** Markdown body, for the preview. */
  content: string;
  milestone: string | null;
}

export interface InboxCapture {
  name: string;
  path: string;
  status: string;
  processed: boolean;
  capturedAt: IsoDate;
  content: string;
}

/** `POST /inbox` body: quick capture (writes `specs/inbox/<slug>.md`). */
export interface InboxCaptureRequest {
  title: string;
  text: string;
}

export interface Milestone {
  id: string;
  title: string;
  path: string;
  due: IsoDate | null;
  total_specs: number;
  completed_specs: number;
  backlog_items: number;
  percent: number;
  specs: Array<{ id: string; title: string; state: SpecState }>;
}

/* -------------------------------------------------------------------------- */
/* Files (spec 0030 path rule and etag)                                       */
/* -------------------------------------------------------------------------- */

export type FileKind = "markdown" | "json";

/** Node of `GET /tree`. Directories carry `children`. */
export interface TreeNode {
  name: string;
  path: string;
  type: "dir" | "file";
  kind?: FileKind;
  children?: TreeNode[];
}

/** `GET /files?path=`. */
export interface FileContent {
  path: string;
  kind: FileKind;
  content: string;
  etag: string;
  modifiedAt: IsoDate;
}

/** `PUT /files?path=` body. */
export interface FileWriteRequest {
  content: string;
  /** Etag read before editing. A different etag on disk returns `conflict`. */
  etag: string;
}

/** `details` of a `conflict` error on `PUT /files`. */
export interface FileConflictDetails {
  path: string;
  etag: string;
  content: string;
  modifiedAt: IsoDate;
}

/** Folders and root files the API may write (spec 0030). */
export const WRITABLE_ROOTS = ["specs/", ".specsfy/", "docs/"] as const;
export const WRITABLE_ROOT_FILES = ["PROJECT.md", "MVP.md", "INTERFACE.md", "VIEWSPEC.md", "specs.md"] as const;

/**
 * Path rule shared by server and client: relative, no `..`, inside the
 * writable roots. Symbolic links are checked by the server only.
 */
export function isWritablePath(path: string): boolean {
  if (!path || path.startsWith("/") || path.includes("\\")) return false;
  if (path.split("/").some((part) => part === ".." || part === "")) return false;
  if ((WRITABLE_ROOT_FILES as readonly string[]).includes(path)) return true;
  return WRITABLE_ROOTS.some((root) => path.startsWith(root));
}

/* -------------------------------------------------------------------------- */
/* Time (spec 0028)                                                           */
/* -------------------------------------------------------------------------- */

export const TIMESHEET_GROUPS = ["day", "week", "spec", "task", "agent", "role"] as const;
export type TimesheetGroupBy = (typeof TIMESHEET_GROUPS)[number];

/** A time entry with its target, as listed by the timesheet. */
export interface TimesheetEntry extends TimeEntry {
  spec: string | null;
  task: string | null;
  stage: Stage | null;
  scope: TimeScope | null;
  /** Counted seconds inside the range (split at midnight, overlap removed). */
  seconds: number;
  /** True when the same agent has another entry overlapping this one. */
  overlap: boolean;
}

/** One group of the timesheet. */
export interface TimesheetGroup {
  /** Day `YYYY-MM-DD`, week `YYYY-Www`, spec id, `spec/task`, agent or role: a code the panel formats. */
  key: string;
  seconds: number;
  entries: number;
  /** Seconds per agent inside this group. */
  byAgent: Record<string, number>;
}

/** `GET /timesheet?from=&to=&group=`. */
export interface Timesheet {
  range: { from: string; to: string };
  timezone: string;
  group: TimesheetGroupBy;
  totals: { seconds: number; entries: number; byAgent: Record<string, number>; byRole: Record<string, number> };
  groups: TimesheetGroup[];
  entries: TimesheetEntry[];
  open: TimesheetEntry[];
}

/** One open entry without end, with the suggested end (`GET /time/gaps`). */
export interface TimeGap {
  spec: string | null;
  task: string | null;
  stage: Stage | null;
  scope: TimeScope | null;
  entry: TimeEntry;
  suggestion: {
    end: IsoDate;
    /** Code of the source; the panel explains it in words. */
    source: "git-commit" | "file-mtime" | "next-entry" | "max-hours";
    /** True when the source pointed past `time.maxEntryHours` and the end was cut to the limit. */
    capped: boolean;
  };
}

/** `POST /time/fix` body. */
export interface TimeFixRequest {
  spec: string | null;
  task: string | null;
  entry: string;
  end: IsoDate;
  source: "suggested" | "manual";
}

/** `POST /time/add` body: retroactive entry. */
export interface TimeAddRequest {
  spec: string | null;
  task: string | null;
  stage?: Stage;
  scope?: TimeScope;
  start: IsoDate;
  end: IsoDate;
  agent: string;
  model?: string | null;
  role?: Role | null;
  note?: string | null;
}

/* -------------------------------------------------------------------------- */
/* Agents (spec 0029)                                                         */
/* -------------------------------------------------------------------------- */

export const KNOWN_AGENTS = ["claude-code", "codex", "antigravity-cli", "opencode"] as const;
export type KnownAgent = (typeof KNOWN_AGENTS)[number];
export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export interface RoleAssignment {
  agent: string;
  model: string | null;
  effort: Effort | null;
  /** Required for agents outside `KNOWN_AGENTS`. */
  command?: string | null;
}

export interface AgentOverride {
  spec: string;
  task: string | null;
  role: Role;
  agent: string;
  model: string | null;
}

/** `.specsfy/agents.json`. */
export interface AgentsFile {
  schema: "specsfy.agents/1";
  roles: Record<Role, RoleAssignment>;
  overrides: AgentOverride[];
}

/** `GET /agents`: the file plus the launch command of each role. */
export interface AgentsView {
  file: AgentsFile;
  /** `false` when `agents.json` does not exist (every role resolves to the current agent). */
  exists: boolean;
  commands: Record<Role, string>;
}

/** `PUT /agents` body. */
export type AgentsWriteRequest = Pick<AgentsFile, "roles" | "overrides">;

/* -------------------------------------------------------------------------- */
/* Mockup feedback (spec 0033)                                                */
/* -------------------------------------------------------------------------- */

export const FEEDBACK_KINDS = ["color", "layout", "component", "style", "typography", "spacing", "text", "other"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export const FEEDBACK_STATUSES = ["open", "planned", "applied", "dismissed"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

/** Viewports offered by the mockup frame. */
export const VIEWPORTS = [
  { name: "full-hd", label: "Full HD", width: 1920, height: 1080 },
  { name: "notebook", label: "Notebook", width: 1366, height: 768 },
  { name: "tablet", label: "Tablet", width: 820, height: 1180 },
  { name: "foldable-open", label: "Dobrável aberto", width: 717, height: 512 },
  { name: "foldable-closed", label: "Dobrável fechado", width: 344, height: 882 },
  { name: "phone", label: "Celular", width: 390, height: 844 },
] as const;
export type ViewportName = (typeof VIEWPORTS)[number]["name"];

export interface Viewport {
  name: ViewportName;
  width: number;
  height: number;
}

/**
 * One suggestion, an item of `feedback.json`. The file lives in the folder of
 * the spec that owns the route (`specs/<state>/<NNNN>-<slug>/feedback.json`)
 * or in `.specsfy/feedback.json` for routes without a spec.
 */
export interface Feedback {
  id: string;
  createdAt: IsoDate;
  source: "mockup" | "app";
  route: string;
  /** Data variant shown when the suggestion was made; `null` when the CLI recorded it without one. */
  variant: string | null;
  /** Frame size; `null` when unknown (suggestion recorded by the CLI). */
  viewport: Viewport | null;
  kind: FeedbackKind;
  text: string;
  /** Element picked in the bar; `null` for a suggestion about the whole route. */
  target: {
    component: string | null;
    file: string | null;
    selector: string | null;
    rect: { x: number; y: number; width: number; height: number } | null;
  } | null;
  status: FeedbackStatus;
  spec: string | null;
  task: string | null;
  /** Reason when dismissed, or the task that applied it. */
  resolution: string | null;
}

/** `feedback.json` as stored on disk. */
export interface FeedbackFile {
  schema: "specsfy.feedback/1";
  items: Feedback[];
}

/** `POST /feedback` body. */
export type FeedbackCreateRequest = Omit<Feedback, "id" | "createdAt" | "status" | "resolution" | "task">;

/** `PATCH /feedback/:id` body. */
export interface FeedbackPatchRequest {
  status?: FeedbackStatus;
  task?: string | null;
  resolution?: string | null;
}

/** One route of `mockup/routes.json`. */
export interface MockupRoute {
  path: string;
  page: string;
  data: string;
  variants: string[];
  spec: string | null;
}

/** `GET /mockup/routes`: routes of the mockup, for the route picker. */
export interface MockupRoutes {
  seed: number;
  routes: MockupRoute[];
}

/* -------------------------------------------------------------------------- */
/* Comments (spec 0039)                                                       */
/* -------------------------------------------------------------------------- */

export const COMMENT_STATUSES = ["open", "planned", "applied", "dismissed"] as const;
export type CommentStatus = (typeof COMMENT_STATUSES)[number];

/** Filter values of the comment list: the four states plus `detached`. */
export type CommentFilter = CommentStatus | "detached";

/**
 * Where a comment points. A selection is found again by `quote` with
 * `prefix` and `suffix` inside the section of `heading`; never by line.
 */
export interface CommentAnchor {
  type: "document" | "section" | "task" | "selection";
  heading: string | null;
  task: string | null;
  quote: string | null;
  prefix: string | null;
  suffix: string | null;
}

export interface CommentReply {
  at: IsoDate;
  author: string;
  text: string;
}

/** A comment, stored in `spec.json` `comments` or `.specsfy/comments/<path>.json`. */
export interface Comment {
  id: string;
  createdAt: IsoDate;
  author: string;
  anchor: CommentAnchor;
  text: string;
  status: CommentStatus;
  /** True when the anchored text changed or disappeared; `anchor.quote` keeps the original. */
  detached: boolean;
  replies: CommentReply[];
  /** Summary of the change when applied, reason when dismissed. */
  resolution: string | null;
  /** Owner: a spec id, or a file path for backlog, inbox, `MVP.md`, `PROJECT.md`. */
  spec: string | null;
  file: string | null;
  /** Review task created for this comment (spec comments only). */
  reviewTask: string | null;
}

/** `.specsfy/comments/<path-with-dashes>.json`. */
export interface CommentsFile {
  schema: "specsfy.comments/1";
  file: string;
  comments: Comment[];
}

/** `POST /comments` body: `spec` or `file`, never both. */
export interface CommentCreateRequest {
  spec?: string;
  file?: string;
  anchor: CommentAnchor;
  text: string;
  author?: string;
}

/** `POST /comments/:id/replies` body. */
export interface CommentReplyRequest {
  text: string;
  author?: string;
}

/** `PATCH /comments/:id` body. Reopening is `status: "open"`. */
export interface CommentPatchRequest {
  status?: CommentStatus;
  text?: string;
  resolution?: string | null;
}

/* -------------------------------------------------------------------------- */
/* Storybook (spec 0034)                                                      */
/* -------------------------------------------------------------------------- */

export type ApprovalState = "approved" | "pending" | "stale" | "revoked" | "missing-story";

/** One component of the Storybook scan. */
export interface StorybookComponent {
  file: string;
  name: string;
  story: string | null;
  stories: string[];
  /** Minimum variants still missing (Default, Empty, Loading, Error). */
  missing: string[];
  hash: string | null;
  approvedAt: IsoDate | null;
  approvedBy: string | null;
  /** When and by whom the approval was revoked (`state: "revoked"`), until a new approval. */
  revokedAt: IsoDate | null;
  revokedBy: string | null;
  spec: string | null;
  state: ApprovalState;
  /** Storybook story id, for the frame (`?path=/story/<id>`). */
  storyId: string | null;
}

/** `GET /storybook`. */
export interface StorybookView {
  components: StorybookComponent[];
  totals: Record<ApprovalState, number>;
}

/** `POST /storybook/approve` body. `revoke: true` removes the approval. */
export interface StorybookApproveRequest {
  file: string;
  by?: string;
  revoke?: boolean;
}

/* -------------------------------------------------------------------------- */
/* Changelog and releases (spec 0040)                                         */
/* -------------------------------------------------------------------------- */

export const CHANGE_TYPES = ["added", "changed", "fixed", "removed", "security"] as const;
export type ChangeType = (typeof CHANGE_TYPES)[number];

export type ReleaseStatus = "unreleased" | "planned" | "released";

/** One changelog item, written from the delivered acceptance criteria. */
export interface ChangelogItem {
  id: string;
  type: ChangeType;
  text: string;
  spec: string | null;
  milestone: string | null;
  mvp: string[];
  at: IsoDate;
}

/** One release of `changelog.json`. The `unreleased` block has `version: null`. */
export interface Release {
  version: string | null;
  status: ReleaseStatus;
  /** Release day `YYYY-MM-DD`; `null` until cut. */
  date: string | null;
  /** Target day set by the person (`release target`); never invented. */
  target: string | null;
  tag?: string | null;
  summary: string | null;
  milestones: string[];
  items: ChangelogItem[];
}

/** `.specsfy/changelog.json` (`GET /changelog`). */
export interface ChangelogFile {
  schema: "specsfy.changelog/1";
  versionFile: string | null;
  releases: Release[];
}

/** Release enriched for the panel (`GET /releases`, `GET /releases/:version`). */
export interface ReleaseView extends Release {
  specs: Array<{ id: string; title: string; state: SpecState; seconds: number }>;
  seconds: number;
  /** Counts per change type. */
  byType: Record<ChangeType, number>;
}

/** `GET /releases`. */
export interface ReleasesView {
  current: string | null;
  /**
   * SemVer suggestion for the next cut, from the unreleased items. `cause`
   * and `item` are stable codes the panel translates; `reason` is the
   * message of the binary in English, a fallback only.
   */
  suggested: { version: string; bump: "major" | "minor" | "patch"; reason: string; cause: "breaking" | "removed" | "added" | "patch" | "empty"; item: string | null } | null;
  versionFile: string | null;
  /** `false` when `CHANGELOG.md` and `changelog.json` diverge (`changelog check`). */
  inSync: boolean;
  releases: ReleaseView[];
}

/** `POST /releases/cut` body. Without `version`, the suggested one is used. */
export interface ReleaseCutRequest {
  version?: string;
  summary?: string;
  /** Release day `YYYY-MM-DD`; today (UTC) when omitted. */
  date?: string;
  /** Create the local Git tag `v<version>`. Specsfy never pushes. */
  tag?: boolean;
}

/* -------------------------------------------------------------------------- */
/* Timeline and trace map (spec 0041)                                         */
/* -------------------------------------------------------------------------- */

export const TIMELINE_ZONES = ["done", "now", "next"] as const;
export type TimelineZone = (typeof TIMELINE_ZONES)[number];

export const TIMELINE_EVENT_TYPES = [
  "release",
  "milestone.done",
  "spec.delivered",
  "spec.state",
  "task.done",
  "phase",
  "mockup.approved",
  "spec.active",
  "task.active",
  "review.open",
  "spec.planned",
  "backlog",
  "milestone.planned",
  "mvp.pending",
  "release.planned",
] as const;
export type TimelineEventType = (typeof TIMELINE_EVENT_TYPES)[number];

/**
 * One timeline event. In the `next` zone `at` is `null` unless the person set
 * a target; order then comes from `order` (milestone order).
 */
export interface TimelineEvent {
  id: string;
  at: IsoDate | null;
  zone: TimelineZone;
  type: TimelineEventType;
  title: string;
  spec: string | null;
  task: string | null;
  milestone: string | null;
  release: string | null;
  mvp: string[];
  seconds: number | null;
  /** True when the date came from Git history (spec without `history`). */
  estimated: boolean;
  /** Remaining work, for the `next` zone. */
  remaining: { specs: number; tasks: number } | null;
  order: number;
}

/** A milestone or version lane of the strip view. */
export interface TimelineLane {
  kind: "milestone" | "release";
  id: string;
  title: string;
  zone: TimelineZone;
  /** Only when released, completed or with a target set by the person. */
  date: string | null;
  dateKind: "released" | "completed" | "target" | null;
  percent: number;
  specs: Array<{ id: string; title: string; state: SpecState; percent: number; release: string | null }>;
  remaining: { specs: number; tasks: number };
}

/** The "você está aqui" summary between Done and Now. */
export interface YouAreHere {
  phase: Phase | null;
  mvpPercent: number;
  mvp: { delivered: number; total: number };
  milestone: { id: string; title: string; percent: number } | null;
  nextRelease: { version: string | null; target: string | null; remaining: { specs: number; tasks: number }; items: number } | null;
}

/** `GET /timeline?zone=&milestone=&release=&spec=&type=`. */
export interface Timeline {
  here: YouAreHere;
  events: TimelineEvent[];
  lanes: TimelineLane[];
}

export type TraceLinkIssue = "mvp-without-spec" | "spec-without-milestone" | "delivered-without-release" | "release-without-spec";

/** `GET /trace`: MVP item → backlog → spec → tasks → version, and loose links. */
export interface TraceMap {
  chains: Array<{
    mvp: { id: string; title: string } | null;
    backlog: string | null;
    spec: { id: string; title: string; state: SpecState } | null;
    tasks: TaskTotals | null;
    release: string | null;
    milestone: string | null;
  }>;
  issues: Array<{ type: TraceLinkIssue; ref: string; message: string }>;
}

/* -------------------------------------------------------------------------- */
/* Servers (spec 0030)                                                        */
/* -------------------------------------------------------------------------- */

export const SERVER_NAMES = ["panel", "mockup", "storybook", "app"] as const;
export type ServerName = (typeof SERVER_NAMES)[number];

export type ServerState = "running" | "starting" | "stopped" | "error" | "external";

export interface ServerStatus {
  name: ServerName;
  /** Preferred port from `.specsfy/servers.json`. */
  preferredPort: number;
  /** Port in use, when running (may differ when the preferred one was busy). */
  port: number | null;
  pid: number | null;
  state: ServerState;
  startedAt: IsoDate | null;
  /** Addresses: localhost, LAN IP and tailnet name when available. */
  urls: string[];
  command: string | null;
  /** True when Specsfy started it and may stop it. */
  managed: boolean;
  message: string | null;
}

/** `GET /servers`. */
export interface ServersView {
  host: string;
  servers: ServerStatus[];
}

/* -------------------------------------------------------------------------- */
/* Server phase: contract and comparison (spec 0035)                          */
/* -------------------------------------------------------------------------- */

/** JSON types a prop can have. */
export type ShapeType = "string" | "number" | "boolean" | "null" | "array" | "object";
/** Flat shape: prop path (`customers[].id`) → sorted JSON types. */
export type Shape = Record<string, ShapeType[]>;

/** One write route of the contract (a form action of the mockup). */
export interface ContractAction {
  method: string;
  path: string;
  redirect: string;
  /** Fields validated by the server, from the action's `errors`. */
  validates: string[];
}

/** Contract of one route of `mockup/routes.json`. */
export interface RouteContract {
  path: string;
  page: string;
  pageFile: string | null;
  data: string;
  spec: string | null;
  variants: string[];
  /** Props the controller must return (union of the variants). */
  props: Shape;
  /** Props declared by the page types. */
  declared: Shape;
  /** `data` when the data module ran, `types` when only the page types were read. */
  source: "data" | "types" | "none";
  errors: string[];
  actions: ContractAction[];
}

/** `GET /backend/contract`: the server contract fixed by the mockup. */
export interface BackendContractView {
  spec: string | null;
  seed: number | null;
  /** Props shared by every page (`mockup/shared.ts`), ignored by the comparison. */
  shared: Shape;
  routes: RouteContract[];
  errors: string[];
}

export const COMPARE_STATUSES = ["match", "different", "skipped", "error"] as const;
export type CompareStatus = (typeof COMPARE_STATUSES)[number];

/** One difference between the contract and the application. */
export interface PropDifference {
  key: string;
  kind: "missing" | "extra" | "type" | "page";
  expected: string[];
  actual: string[];
}

/** Result of one route (also the entries of `.specsfy/compare.json`). */
export interface RouteComparison {
  path: string;
  url: string | null;
  spec: string | null;
  status: CompareStatus;
  page: { expected: string; actual: string | null };
  differences: PropDifference[];
  reason: string | null;
  at: IsoDate;
}

/** `POST /compare`: every route, or one route or one spec; `url` overrides the application address. */
export interface CompareRequest {
  route?: string | null;
  spec?: string | null;
  url?: string | null;
}

/** `POST /compare`: the comparison just made. */
export interface CompareResultView {
  base: string;
  ok: boolean;
  routes: RouteComparison[];
  counts: Record<CompareStatus, number>;
}

/** `GET /compare`: the last result of each route, from `.specsfy/compare.json`. */
export interface CompareLastView {
  routes: RouteComparison[];
  counts: Record<CompareStatus, number>;
  /** Most recent `at` of the routes, or `null` before the first comparison. */
  updatedAt: IsoDate | null;
}

/* -------------------------------------------------------------------------- */
/* Hermes agents and findings (spec 0042)                                     */
/* -------------------------------------------------------------------------- */

/** The Hermes agents the framework ships. */
export const HERMES_AGENTS = ["coder", "specs", "produto", "dados", "interface", "arquitetura", "seguranca"] as const;
export type HermesAgentName = (typeof HERMES_AGENTS)[number];

export const FINDING_STATUSES = ["open", "approved", "dismissed", "resolved"] as const;
export type FindingStatus = (typeof FINDING_STATUSES)[number];

export const FINDING_SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type FindingSeverity = (typeof FINDING_SEVERITIES)[number];

/** One checklist execution (`runs` of `.specsfy/findings.json`). */
export interface FindingRun {
  id: string;
  agent: string;
  /** `daily` or `weekly`. */
  checklist: string;
  at: IsoDate;
  checked: number;
  findings: number;
  summary?: string | null;
}

/** What an approval produced: an inbox capture or a comment on the spec. */
export interface FindingOutcome {
  kind: "inbox" | "comment";
  /** Capture path relative to the project, or the comment id. */
  ref: string;
  spec: string | null;
}

/** One finding (`items` of `.specsfy/findings.json`). */
export interface Finding {
  id: string;
  run: string | null;
  agent: string;
  area: string;
  severity: FindingSeverity;
  title: string;
  detail: string;
  evidence: string[];
  status: FindingStatus;
  spec: string | null;
  resolution: string | null;
  createdAt: IsoDate;
  updatedAt?: IsoDate;
  outcome?: FindingOutcome | null;
}

/** `GET /findings`. */
export interface FindingsView {
  items: Finding[];
  runs: FindingRun[];
  /** Open findings of the whole project, whatever the filter. */
  open: number;
}

/** `PATCH /findings/:id`. `dismissed` requires `resolution`. */
export interface FindingPatchRequest {
  status: FindingStatus;
  resolution?: string | null;
  /** Spec to comment on when approving, overriding the finding's spec. */
  spec?: string | null;
}

/** One checklist of an agent with its latest run. */
export interface HermesChecklistStatus {
  id: string;
  name: string;
  schedule: string;
  lastRun: FindingRun | null;
}

/** One Hermes agent of the project. */
export interface HermesAgentStatus {
  name: HermesAgentName;
  title: string;
  description: string;
  /** Profile name `<project>-<agent>`. */
  profile: string;
  installed: boolean;
  version: string | null;
  /** Installed version behind the framework version. */
  outdated: boolean;
  checklists: HermesChecklistStatus[];
  openFindings: number;
}

/** `GET /hermes`. */
export interface HermesView {
  project: string;
  frameworkVersion: string;
  hermes: { available: boolean; version: string | null };
  file: string;
  agents: HermesAgentStatus[];
}

/* -------------------------------------------------------------------------- */
/* Migration from v1 (spec 0043)                                              */
/* -------------------------------------------------------------------------- */

export const MIGRATION_ACTIONS = ["create", "update", "current", "skip"] as const;
export type MigrationAction = (typeof MIGRATION_ACTIONS)[number];

/** One file of the migration plan. */
export interface MigrationEntry {
  /** Path relative to the project root. */
  path: string;
  action: MigrationAction;
  reason: string;
}

/** Plan of one spec. */
export interface MigrationSpecEntry extends MigrationEntry {
  spec: string;
  state: SpecState;
  tasks: { total: number; done: number };
  release: string | null;
}

/**
 * `GET /migration`: the plan of `specsfy migrate v2 --check`. `needed` is
 * true when the migrator would create or update a file; the panel then shows
 * the notice with `command`. The panel never applies the migration.
 */
export interface MigrationView {
  needed: boolean;
  /**
   * `true` only for a v1 project (no `.specsfy/project.json` and specs
   * without `spec.json`). A native v2 project with something to complete has
   * `needed` without `v1` and the panel does not call it "version 1".
   */
  v1: boolean;
  flow: Flow;
  /** Command to review the plan, such as `specsfy migrate v2 --check`. */
  command: string;
  totals: Record<MigrationAction, number>;
  /** project.json, agents.json, changelog and the MCP files of the agents. */
  files: MigrationEntry[];
  specs: MigrationSpecEntry[];
  /** Framework skills missing in an agent folder; `specsfy update` installs them. */
  skills: Array<{ folder: string; missing: string[]; command: string }>;
  warnings: string[];
}

/* -------------------------------------------------------------------------- */
/* Events (`GET /events`, Server-Sent Events)                                 */
/* -------------------------------------------------------------------------- */

export const EVENT_TYPES = [
  "files.changed",
  "spec.changed",
  "task.status",
  "time.changed",
  "feedback.created",
  "feedback.changed",
  "servers.changed",
  "project.changed",
  "comment.created",
  "comment.changed",
  "release.changed",
  "finding.created",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

/** Payload of each event type. */
export interface EventPayloads {
  "files.changed": { paths: string[] };
  "spec.changed": { spec: string; state: SpecState };
  "task.status": { spec: string; task: string; status: TaskStatus; flag: string | null; agent: string | null };
  "time.changed": { spec: string | null; task: string | null; entry: string; open: boolean };
  "feedback.created": { id: string; route: string; kind: FeedbackKind };
  "feedback.changed": { id: string; status: FeedbackStatus };
  "servers.changed": { name: ServerName; state: ServerState; port: number | null };
  "project.changed": { phase: Phase | null };
  "comment.created": { id: string; spec: string | null; file: string | null; reviewTask: string | null };
  "comment.changed": { id: string; spec: string | null; file: string | null; status: CommentStatus; replies: number };
  "release.changed": { version: string | null; status: ReleaseStatus };
  "finding.created": { id: string; agent: string; severity: FindingSeverity; title: string; spec: string | null };
}

/** One SSE message body (`data:` line, JSON). The SSE `event:` field repeats `type`. */
export type ServerEvent = {
  [K in EventType]: { type: K; at: IsoDate; payload: EventPayloads[K] };
}[EventType];

/* -------------------------------------------------------------------------- */
/* Route table                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Every route with its request body and response data. The client and the
 * mock derive their signatures from this table; the server should too.
 */
export interface Routes {
  "GET /project": { body: never; data: ProjectSummary };
  "POST /project/phase": { body: PhaseChangeRequest; data: ProjectSummary };
  "GET /specs": { body: never; data: SpecList };
  "GET /specs/:id": { body: never; data: SpecDetail };
  "POST /specs/:id/tasks/:task/status": { body: TaskStatusRequest; data: Task };
  "POST /specs/:id/tasks/:task/flag": { body: TaskFlagRequest; data: Task };
  "POST /specs/:id/transition": { body: SpecTransitionRequest; data: SpecSummary };
  "GET /backlog": { body: never; data: BacklogItem[] };
  "GET /inbox": { body: never; data: InboxCapture[] };
  "POST /inbox": { body: InboxCaptureRequest; data: InboxCapture };
  "GET /milestones": { body: never; data: Milestone[] };
  "GET /files": { body: never; data: FileContent };
  "PUT /files": { body: FileWriteRequest; data: FileContent };
  "GET /tree": { body: never; data: TreeNode[] };
  "GET /timesheet": { body: never; data: Timesheet };
  "GET /time/gaps": { body: never; data: TimeGap[] };
  "POST /time/fix": { body: TimeFixRequest; data: TimesheetEntry };
  "POST /time/add": { body: TimeAddRequest; data: TimesheetEntry };
  "GET /agents": { body: never; data: AgentsView };
  "PUT /agents": { body: AgentsWriteRequest; data: AgentsView };
  "GET /feedback": { body: never; data: Feedback[] };
  "POST /feedback": { body: FeedbackCreateRequest; data: Feedback };
  "PATCH /feedback/:id": { body: FeedbackPatchRequest; data: Feedback };
  "GET /comments": { body: never; data: Comment[] };
  "POST /comments": { body: CommentCreateRequest; data: Comment };
  "POST /comments/:id/replies": { body: CommentReplyRequest; data: Comment };
  "PATCH /comments/:id": { body: CommentPatchRequest; data: Comment };
  "GET /changelog": { body: never; data: ChangelogFile };
  "GET /releases": { body: never; data: ReleasesView };
  "GET /releases/:version": { body: never; data: ReleaseView };
  "POST /releases/cut": { body: ReleaseCutRequest; data: ReleaseView };
  "GET /timeline": { body: never; data: Timeline };
  "GET /trace": { body: never; data: TraceMap };
  "GET /mockup/routes": { body: never; data: MockupRoutes };
  "GET /storybook": { body: never; data: StorybookView };
  "POST /storybook/approve": { body: StorybookApproveRequest; data: StorybookComponent };
  "GET /servers": { body: never; data: ServersView };
  "POST /servers/:name/start": { body: never; data: ServerStatus };
  "POST /servers/:name/stop": { body: never; data: ServerStatus };
  "GET /backend/contract": { body: never; data: BackendContractView };
  "GET /compare": { body: never; data: CompareLastView };
  "POST /compare": { body: CompareRequest; data: CompareResultView };
  "GET /findings": { body: never; data: FindingsView };
  "PATCH /findings/:id": { body: FindingPatchRequest; data: Finding };
  "GET /hermes": { body: never; data: HermesView };
  "GET /migration": { body: never; data: MigrationView };
}

export type RouteKey = keyof Routes;

/** Query string accepted by the routes that take one. */
export interface RouteQueries {
  "GET /files": { path: string };
  "PUT /files": { path: string };
  "GET /timesheet": { from?: string; to?: string; group?: TimesheetGroupBy };
  "GET /feedback": { status?: FeedbackStatus; route?: string; spec?: string };
  "GET /comments": { spec?: string; file?: string; status?: CommentFilter };
  "GET /timeline": { zone?: TimelineZone; milestone?: string; release?: string; spec?: string; type?: TimelineEventType };
  "GET /findings": { status?: FindingStatus; agent?: string; severity?: FindingSeverity };
  "GET /backend/contract": { spec?: string };
}

/**
 * Query keys invalidated by each event type. The panel's event provider
 * uses it; it is part of the contract so server tests can assert that every
 * mutation emits the event that refreshes the right view.
 */
export const EVENT_INVALIDATES: Record<EventType, readonly string[]> = {
  "files.changed": ["files", "tree", "specs", "spec", "backlog", "inbox", "milestones", "project", "compare", "backend-contract", "migration"],
  "spec.changed": ["specs", "spec", "project", "milestones", "timeline", "trace", "releases", "migration"],
  "task.status": ["specs", "spec", "project", "timesheet", "timeline"],
  "time.changed": ["timesheet", "gaps", "spec", "specs", "project"],
  "feedback.created": ["feedback", "project", "spec", "specs"],
  "feedback.changed": ["feedback", "project", "spec", "specs"],
  "servers.changed": ["servers"],
  "project.changed": ["project", "timeline", "migration"],
  "comment.created": ["comments", "spec", "specs", "project"],
  "comment.changed": ["comments", "spec", "specs", "project"],
  "release.changed": ["releases", "release", "changelog", "timeline", "trace", "project"],
  "finding.created": ["findings", "hermes"],
};
