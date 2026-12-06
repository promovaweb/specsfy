/**
 * Status vocabulary of the panel: task status with symbol, color and word;
 * the flag as text beside the task; gate track; spec state; agent chip; and
 * the running clock of an open time entry.
 */
import { DropdownMenu } from "radix-ui";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, Flag as FlagIcon, Timer } from "lucide-react";
import type { GateResult, SpecGates, SpecState, TaskStatus, TimeEntry } from "@/api/contract";
import { TASK_STATUSES } from "@/api/contract";
import { useNow } from "@/hooks/use-now";
import { GATE, SPEC_STATE, TASK_STATUS, TONE_CLASS, TONE_TEXT, agentColor, agentLabel } from "@/lib/labels";
import { cn, formatClock } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Tooltip } from "./ui/tooltip";

export function StatusSymbol({ status, className }: { status: TaskStatus; className?: string }) {
  const info = TASK_STATUS[status];
  return (
    <span aria-hidden className={cn("inline-grid size-[18px] shrink-0 place-items-center rounded-full text-[11px] font-bold leading-none", TONE_TEXT[info.tone], status === "in_progress" && "live-dot", className)}>
      {status === "done" ? (
        <span className="grid size-[16px] place-items-center rounded-full bg-success text-[10px] text-white dark:text-black">✓</span>
      ) : status === "error" ? (
        <span className="grid size-[16px] place-items-center rounded-full bg-danger text-[10px] text-white dark:text-black">✕</span>
      ) : status === "in_progress" ? (
        <span className="size-[14px] rounded-full border-2 border-accent bg-[conic-gradient(var(--accent)_0_50%,transparent_50%)]" />
      ) : (
        <span className="size-[14px] rounded-full border-2 border-subtle" />
      )}
    </span>
  );
}

/** Status with symbol, color and word. */
export function TaskStatusBadge({ status, className }: { status: TaskStatus; className?: string }) {
  const info = TASK_STATUS[status];
  const reduced = useReducedMotion();
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={status}
        initial={reduced ? false : { opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={reduced ? undefined : { opacity: 0, scale: 0.85 }}
        transition={{ duration: 0.2 }}
        className={cn("inline-flex items-center gap-1.5 rounded-full border py-0.5 pl-1 pr-2 text-[11.5px] font-semibold whitespace-nowrap", TONE_CLASS[info.tone], className)}
      >
        <StatusSymbol status={status} className="size-4" />
        {info.label}
      </motion.span>
    </AnimatePresence>
  );
}

/** Status badge that opens a menu to change it. */
export function TaskStatusMenu({ status, onChange, disabled, label }: { status: TaskStatus; onChange: (status: TaskStatus) => void; disabled?: boolean; label: string }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild disabled={disabled}>
        <button type="button" aria-label={`${label}: ${TASK_STATUS[status].label}. Trocar status`} className="group inline-flex items-center gap-0.5 rounded-full focus-visible:outline-2">
          <TaskStatusBadge status={status} />
          <ChevronDown className="size-3.5 text-subtle transition-transform group-data-[state=open]:rotate-180" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={6} className="z-50 min-w-52 rounded-xl border border-border bg-surface p-1 shadow-xl">
          <DropdownMenu.Label className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-subtle">Trocar status</DropdownMenu.Label>
          {TASK_STATUSES.map((value) => (
            <DropdownMenu.Item key={value} onSelect={() => onChange(value)} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-surface-2">
              <StatusSymbol status={value} />
              <span className="flex-1">{TASK_STATUS[value].label}</span>
              <code className="font-mono text-[11px] text-subtle">{{ open: "[ ]", in_progress: "[~]", done: "[x]", error: "[!]" }[value]}</code>
              {value === status ? <Check className="size-3.5 text-primary" /> : null}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** The flag, as text beside the task. */
export function FlagText({ flag, tone = "warning", className }: { flag: string | null; tone?: "warning" | "danger"; className?: string }) {
  if (!flag) return null;
  return (
    <span className={cn("inline-flex min-w-0 items-start gap-1 text-[12.5px] leading-snug", tone === "danger" ? "text-danger" : "text-warning", className)}>
      <FlagIcon className="mt-[3px] size-3 shrink-0" aria-hidden />
      <span className="sr-only">Flag: </span>
      <span className="min-w-0">{flag}</span>
    </span>
  );
}

export function SpecStateBadge({ state, className }: { state: SpecState; className?: string }) {
  const info = SPEC_STATE[state];
  return (
    <Badge tone={info.tone} className={className}>
      <span aria-hidden className="size-1.5 rounded-full" style={{ background: info.chart }} />
      {info.label}
    </Badge>
  );
}

const GATE_NAMES: Array<[keyof SpecGates, string]> = [
  ["definition", "Definição"],
  ["plan", "Plano"],
  ["delivery", "Entrega"],
];

/** Three gates as a connected track. */
export function GateTrack({ gates, compact }: { gates: SpecGates; compact?: boolean }) {
  return (
    <div className="flex items-center gap-1" aria-label="Gates">
      {GATE_NAMES.map(([key, name], index) => {
        const result: GateResult = gates[key];
        const info = GATE[result];
        return (
          <Tooltip key={key} content={`Gate de ${name.toLowerCase()}: ${info.label}`}>
            <span className="flex items-center gap-1">
              {index > 0 ? <span aria-hidden className={cn("h-px w-2.5", result === "Passed" ? "bg-success" : "bg-border-strong")} /> : null}
              <span className={cn("inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold", TONE_CLASS[info.tone])}>
                <span aria-hidden>{info.symbol}</span>
                {compact ? <span className="sr-only">{name}: {info.label}</span> : name}
              </span>
            </span>
          </Tooltip>
        );
      })}
    </div>
  );
}

export function AgentChip({ agent, model, className }: { agent: string | null; model?: string | null; className?: string }) {
  if (!agent) return <span className="text-xs text-subtle">—</span>;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[12px] text-muted", className)}>
      <span aria-hidden className="size-2 rounded-full" style={{ background: agentColor(agent) }} />
      <span className="font-medium text-foreground">{agentLabel(agent)}</span>
      {model ? <span className="font-mono text-[11px] text-subtle">{model}</span> : null}
    </span>
  );
}

/** Clock of a list of entries: closed time plus the open entry running live. */
export function LiveClock({ entries, className, compact }: { entries: TimeEntry[]; className?: string; compact?: boolean }) {
  const now = useNow();
  const open = entries.find((entry) => entry.end === null);
  const seconds = entries.reduce((total, entry) => total + Math.max(0, ((entry.end ? Date.parse(entry.end) : now) - Date.parse(entry.start)) / 1000), 0);
  if (!entries.length && compact) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 font-mono text-[12px] tabular", open ? "text-accent" : "text-muted", className)} aria-label={open ? `Relógio correndo: ${formatClock(seconds)}` : `Tempo registrado: ${formatClock(seconds)}`}>
      <Timer className={cn("size-3.5", open && "animate-pulse")} aria-hidden />
      {formatClock(seconds)}
    </span>
  );
}
