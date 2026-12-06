/**
 * Interface words (pt-BR) and tones for the contract enums. Code values stay
 * in English; only these labels reach the screen.
 */
import type {
  ApprovalState,
  ChangeType,
  CommentStatus,
  CompareStatus,
  FeedbackKind,
  FeedbackStatus,
  GateResult,
  Phase,
  Role,
  ServerName,
  ServerState,
  SpecState,
  TaskStatus,
  TimelineEventType,
  TimelineZone,
} from "@/api/contract";

export type Tone = "neutral" | "primary" | "accent" | "success" | "warning" | "danger" | "info";

export const TASK_STATUS: Record<TaskStatus, { label: string; symbol: string; tone: Tone }> = {
  open: { label: "Aberta", symbol: "○", tone: "neutral" },
  in_progress: { label: "Em desenvolvimento", symbol: "◐", tone: "accent" },
  done: { label: "Fechada", symbol: "●", tone: "success" },
  error: { label: "Com erro", symbol: "✕", tone: "danger" },
};

export const SPEC_STATE: Record<SpecState, { label: string; tone: Tone; chart: string }> = {
  draft: { label: "Rascunho", tone: "neutral", chart: "var(--chart-6)" },
  defined: { label: "Definida", tone: "info", chart: "var(--chart-4)" },
  planned: { label: "Planejada", tone: "primary", chart: "var(--chart-1)" },
  "in-progress": { label: "Em andamento", tone: "accent", chart: "var(--chart-2)" },
  review: { label: "Em revisão", tone: "warning", chart: "var(--chart-3)" },
  completed: { label: "Concluída", tone: "success", chart: "var(--success)" },
};

export const GATE: Record<GateResult, { label: string; tone: Tone; symbol: string }> = {
  Passed: { label: "Aprovado", tone: "success", symbol: "✓" },
  Failed: { label: "Reprovado", tone: "danger", symbol: "✕" },
  Pending: { label: "Pendente", tone: "neutral", symbol: "…" },
};

export const PHASE: Record<Phase, { label: string; hint: string }> = {
  mvp: { label: "MVP", hint: "Entrevista e escopo mínimo" },
  specification: { label: "Especificação", hint: "Specs com cenários e tarefas" },
  mockup: { label: "Mockup", hint: "Interface real com dados falsos" },
  backend: { label: "Back-end", hint: "Servidor com dados reais" },
  delivered: { label: "Entregue", hint: "Sistema em uso" },
};

export const ROLE: Record<Role, { label: string; hint: string }> = {
  orchestrator: { label: "Orquestração", hint: "Divide o trabalho e chama os outros papéis" },
  specification: { label: "Especificação", hint: "Escreve e ajusta as specs" },
  code: { label: "Código", hint: "Implementa as tarefas de código" },
  interface: { label: "Interface", hint: "Páginas, componentes e stories" },
  documentation: { label: "Documentação", hint: "Docs, guias e changelog" },
  tests: { label: "Testes", hint: "Casos BDD e TDD" },
  review: { label: "Revisão", hint: "Revisa código, interface e specs" },
};

export const AGENT_LABEL: Record<string, string> = {
  "claude-code": "Claude Code",
  codex: "Codex",
  "antigravity-cli": "Antigravity",
  opencode: "OpenCode",
  human: "Pessoa",
  luiz: "Luiz",
};

export function agentLabel(agent: string | null | undefined): string {
  if (!agent) return "—";
  return AGENT_LABEL[agent] ?? agent;
}

/** Stable color for each agent in charts. */
export function agentColor(agent: string): string {
  const palette: Record<string, string> = {
    "claude-code": "var(--chart-2)",
    codex: "var(--chart-1)",
    "antigravity-cli": "var(--chart-3)",
    opencode: "var(--chart-4)",
    human: "var(--chart-6)",
  };
  return palette[agent] ?? "var(--chart-5)";
}

export const FEEDBACK_STATUS: Record<FeedbackStatus, { label: string; tone: Tone }> = {
  open: { label: "Aberta", tone: "warning" },
  planned: { label: "Planejada", tone: "accent" },
  applied: { label: "Aplicada", tone: "success" },
  dismissed: { label: "Descartada", tone: "neutral" },
};

export const COMMENT_STATUS: Record<CommentStatus | "detached", { label: string; tone: Tone }> = {
  open: { label: "Aberto", tone: "warning" },
  planned: { label: "Planejado", tone: "accent" },
  applied: { label: "Aplicado", tone: "success" },
  dismissed: { label: "Descartado", tone: "neutral" },
  detached: { label: "Desancorado", tone: "danger" },
};

export const FEEDBACK_KIND: Record<FeedbackKind, string> = {
  color: "Cor",
  layout: "Layout",
  component: "Componente",
  style: "Estilo",
  typography: "Tipografia",
  spacing: "Espaçamento",
  text: "Texto",
  other: "Outro",
};

export const APPROVAL: Record<ApprovalState, { label: string; tone: Tone }> = {
  approved: { label: "Aprovado", tone: "success" },
  pending: { label: "Aguardando aprovação", tone: "warning" },
  stale: { label: "Aprovação vencida", tone: "danger" },
  revoked: { label: "Aprovação revogada", tone: "danger" },
  "missing-story": { label: "Sem story", tone: "danger" },
};

export const SERVER: Record<ServerName, { label: string; hint: string }> = {
  panel: { label: "Painel", hint: "Este painel e a API" },
  mockup: { label: "Mockup", hint: "Páginas Inertia com dados falsos" },
  storybook: { label: "Storybook", hint: "Componentes e stories" },
  app: { label: "Aplicação", hint: "Laravel com dados reais" },
};

export const SERVER_STATE: Record<ServerState, { label: string; tone: Tone }> = {
  running: { label: "Rodando", tone: "success" },
  starting: { label: "Iniciando", tone: "warning" },
  stopped: { label: "Parado", tone: "neutral" },
  error: { label: "Com erro", tone: "danger" },
  external: { label: "Externo", tone: "info" },
};

export const CHANGE_TYPE: Record<ChangeType, { label: string; tone: Tone }> = {
  added: { label: "Adicionado", tone: "success" },
  changed: { label: "Alterado", tone: "info" },
  fixed: { label: "Corrigido", tone: "primary" },
  removed: { label: "Removido", tone: "danger" },
  security: { label: "Segurança", tone: "warning" },
};

export const ZONE: Record<TimelineZone, { label: string; hint: string }> = {
  done: { label: "Feito", hint: "Versões, specs entregues e tarefas fechadas" },
  now: { label: "Agora", hint: "Fase atual, specs e tarefas em andamento" },
  next: { label: "Pela frente", hint: "Em ordem de milestone, sem data inventada" },
};

export const TIMELINE_TYPE: Record<TimelineEventType, string> = {
  release: "Versão lançada",
  "milestone.done": "Milestone concluída",
  "spec.delivered": "Spec entregue",
  "spec.state": "Spec mudou de estado",
  "task.done": "Tarefa fechada",
  phase: "Fase",
  "mockup.approved": "Mockup aprovado",
  "spec.active": "Spec em andamento",
  "task.active": "Tarefa em desenvolvimento",
  "review.open": "Revisão aberta",
  "spec.planned": "Spec pela frente",
  backlog: "Item de backlog",
  "milestone.planned": "Milestone não iniciada",
  "mvp.pending": "Item do MVP sem spec",
  "release.planned": "Versão planejada",
};

/** Result of one route in the Comparar mode (spec 0035): symbol, color and word. */
export const COMPARE_STATUS: Record<CompareStatus, { label: string; symbol: string; tone: Tone }> = {
  match: { label: "Igual", symbol: "✓", tone: "success" },
  different: { label: "Diferente", symbol: "✗", tone: "danger" },
  skipped: { label: "Pulada", symbol: "–", tone: "neutral" },
  error: { label: "Erro", symbol: "!", tone: "warning" },
};

/** Kind of a difference between the contract and the application. */
export const DIFFERENCE_KIND: Record<"missing" | "extra" | "type" | "page", string> = {
  missing: "falta",
  extra: "sobra",
  type: "tipo",
  page: "página",
};

export const TONE_CLASS: Record<Tone, string> = {
  neutral: "bg-surface-2 text-muted border-border",
  primary: "bg-primary-soft text-primary border-primary/25",
  accent: "bg-accent-soft text-accent border-accent/25",
  success: "bg-success-soft text-success border-success/25",
  warning: "bg-warning-soft text-warning border-warning/30",
  danger: "bg-danger-soft text-danger border-danger/25",
  info: "bg-info-soft text-info border-info/25",
};

export const TONE_TEXT: Record<Tone, string> = {
  neutral: "text-muted",
  primary: "text-primary",
  accent: "text-accent",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-info",
};

export const TONE_DOT: Record<Tone, string> = {
  neutral: "bg-subtle",
  primary: "bg-primary",
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

/* -------------------------------------------------------------------------- */
/* Codes sent by the API in English, translated here (lote G, divergence 7).  */
/* -------------------------------------------------------------------------- */

/** Phase conditions by stable code; `count` fills the detail line. */
export const PHASE_REQUIREMENT: Record<string, { label: string; detail?: (count: number) => string }> = {
  "mvp-done": { label: "MVP concluído ou dispensado" },
  "specs-defined": { label: "Ao menos uma spec com o Definition Gate aprovado", detail: (n) => `${n} ${n === 1 ? "spec definida" : "specs definidas"}` },
  "mockup-approved": { label: "Aprovação do mockup registrada" },
  "no-open-suggestions": { label: "Nenhuma sugestão aberta ou planejada", detail: (n) => (n ? `${n} ${n === 1 ? "sugestão aberta ou planejada" : "sugestões abertas ou planejadas"}` : "nenhuma pendente") },
  "interface-tasks-done": { label: "Tarefas de interface fechadas", detail: (n) => `${n} ${n === 1 ? "tarefa de interface em aberto" : "tarefas de interface em aberto"}` },
  "stories-approved": { label: "Todo componente com story aprovada", detail: (n) => `${n} ${n === 1 ? "componente sem aprovação válida" : "componentes sem aprovação válida"}` },
  "specs-complete": { label: "Todas as specs completas", detail: (n) => (n ? `${n} ${n === 1 ? "spec ainda aberta" : "specs ainda abertas"}` : "todas completas") },
};

/** Pt-BR text of a phase condition, falling back to the binary message for an unknown code. */
export function requirementText(item: { id: string; label: string; count: number | null }): { label: string; detail: string | null } {
  const known = PHASE_REQUIREMENT[item.id];
  if (!known) return { label: item.label, detail: null };
  return { label: known.label, detail: item.count !== null && known.detail ? known.detail(item.count) : null };
}

/** Where the suggested end of an open time entry came from. */
export const GAP_SOURCE: Record<"git-commit" | "file-mtime" | "next-entry" | "max-hours", string> = {
  "git-commit": "Próximo commit que toca a spec ou cita a tarefa",
  "file-mtime": "Última modificação dos arquivos da spec depois do início",
  "next-entry": "Início da entrada seguinte do mesmo agente",
  "max-hours": "Teto de horas por entrada (time.maxEntryHours)",
};

/** Pt-BR explanation of a time gap suggestion. */
export function gapReason(suggestion: { source: keyof typeof GAP_SOURCE; capped: boolean }): string {
  return GAP_SOURCE[suggestion.source] + (suggestion.capped && suggestion.source !== "max-hours" ? ", limitada ao teto de horas" : "");
}

/** Pt-BR names of the stages of a spec, as recorded in `stage:<stage>` time keys. */
export const TIME_STAGE: Record<string, string> = {
  specify: "especificar",
  validate: "validar",
  tasks: "tarefas",
  implement: "implementar",
  review: "revisão",
  delivery: "entrega",
};

/** Pt-BR names of the project scopes, as recorded in `scope:<scope>` time keys. */
export const TIME_SCOPE: Record<string, string> = { mvp: "MVP", setup: "setup", mockup: "mockup", project: "geral" };

/** Spec by number and short title, or only the number when the title is unknown. */
function specLabel(spec: string, titles: Readonly<Record<string, string>>): string {
  const title = titles[spec]?.replace(/^Especifica[cç][aã]o integrada:\s*/iu, "").trim();
  return title ? `${spec} ${title}` : spec;
}

/**
 * Pt-BR label of a timesheet group key (day, week, spec, task, agent or
 * role). Raw keys such as `0001/stage:specify` or `scope:mockup` become
 * `0001 Cadastro · Etapa: especificar` and `Projeto: mockup`; `titles` maps
 * spec numbers to their short titles.
 */
export function timesheetGroupLabel(group: string, key: string, titles: Readonly<Record<string, string>> = {}): string {
  const scope = /^scope:(.+)$/u.exec(key);
  if (scope) return `Projeto: ${TIME_SCOPE[scope[1]!] ?? scope[1]}`;
  if (group === "agent") return agentLabel(key);
  if (group === "role") return key === "none" ? "Sem papel" : ROLE[key as Role]?.label ?? key;
  if (group === "day" && /^\d{4}-\d{2}-\d{2}$/u.test(key)) {
    const [y, m, d] = key.split("-");
    return `${d}/${m}/${y}`;
  }
  if (group === "week") {
    const match = key.match(/^(\d{4})-W(\d{2})$/u);
    if (match) return `Semana ${Number(match[2])} de ${match[1]}`;
  }
  if (group === "task" || group === "spec") {
    const [spec, rest] = key.split("/", 2) as [string, string | undefined];
    if (!/^\d{3,}$/u.test(spec)) return key.replace("/", " · ");
    if (!rest) return specLabel(spec, titles);
    const stage = /^stage:(.+)$/u.exec(rest);
    return `${specLabel(spec, titles)} · ${stage ? `Etapa: ${TIME_STAGE[stage[1]!] ?? stage[1]}` : rest}`;
  }
  return key;
}

/** Reason of the suggested version, from the stable code of the API. */
export function releaseReason(suggested: { cause: "breaking" | "removed" | "added" | "patch" | "empty"; item: string | null }): string {
  const item = suggested.item ? ` (${suggested.item})` : "";
  switch (suggested.cause) {
    case "breaking": return `mudança incompatível declarada${item}`;
    case "removed": return `item removido${item}; major só com --breaking`;
    case "added": return `funcionalidade nova${item}`;
    case "patch": return "só mudanças, correções ou segurança";
    default: return "nada em Não lançado";
  }
}

/** Line about the MVP items delivered; MVP.md without MVP-NNN items gets its own text. */
export function mvpItemsText(mvp: { delivered: number; total: number }): string {
  if (!mvp.total) return "nenhum item MVP-NNN no MVP.md";
  return `${mvp.delivered} de ${mvp.total} ${mvp.total === 1 ? "item" : "itens"}`;
}
