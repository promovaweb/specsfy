/**
 * Interface words (pt-BR) and tones for the contract enums. Code values stay
 * in English; only these labels reach the screen.
 */
import type {
  ApprovalState,
  ChangeType,
  CommentStatus,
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
