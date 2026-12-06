/**
 * Task row used by the Spec screen for `T` tasks and `R` review tasks:
 * status menu (symbol, color, word), flag beside the task, agent, running
 * clock, and an expandable body with the checklist, the time entries and,
 * for review tasks, the conversation of the comment or the suggestion.
 */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronRight, Flag, MousePointerClick, Pencil } from "lucide-react";
import { useState } from "react";
import { api } from "@/api/client";
import { FLAG_MAX_LENGTH, type Comment, type Feedback, type ReviewTask, type Task, type TaskStatus } from "@/api/contract";
import { COMMENT_STATUS, FEEDBACK_KIND, FEEDBACK_STATUS, ROLE } from "@/lib/labels";
import { cn, formatDateTime, formatDuration, taskTags, taskTitle } from "@/lib/utils";
import { CommentThread } from "./comments";
import { AgentChip, FlagText, LiveClock, TaskStatusMenu } from "./status";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Dialog, DialogContent } from "./ui/dialog";
import { Input } from "./ui/input";

function FlagDialog({ open, onOpenChange, task, specId, required, pendingStatus }: { open: boolean; onOpenChange: (open: boolean) => void; task: Task; specId: string; required?: boolean; pendingStatus?: TaskStatus | null }) {
  const [text, setText] = useState(task.flag ?? "");
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: async () => {
      if (pendingStatus) return api.taskStatus(specId, task.id, { status: pendingStatus, flag: text });
      return api.taskFlag(specId, task.id, text.trim() ? text.trim() : null);
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["spec", specId] });
      void client.invalidateQueries({ queryKey: ["specs"] });
      onOpenChange(false);
    },
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={required ? `Explique o erro em ${task.id}` : `Flag de ${task.id}`} description="Texto curto que aparece ao lado da tarefa no painel e na TUI.">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate();
          }}
          className="space-y-3"
        >
          <Input autoFocus maxLength={FLAG_MAX_LENGTH} value={text} onChange={(event) => setText(event.target.value)} placeholder="Ex.: aguardando a story do componente" aria-label="Texto da flag" />
          <div className="flex items-center justify-between text-[12px] text-subtle">
            <span>{required ? "Status com erro exige flag." : "Deixe vazio para limpar."}</span>
            <span className="tabular">{text.length}/{FLAG_MAX_LENGTH}</span>
          </div>
          {save.isError ? <p className="text-[12.5px] text-danger">{(save.error as Error).message}</p> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={save.isPending || (required && !text.trim())}>{required ? "Marcar com erro" : "Salvar flag"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TaskRow({ task, specId, comment, feedback, defaultOpen }: { task: Task | ReviewTask; specId: string; comment?: Comment | null; feedback?: Feedback | null; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(Boolean(defaultOpen));
  const [flagOpen, setFlagOpen] = useState(false);
  const [pending, setPending] = useState<TaskStatus | null>(null);
  const reduced = useReducedMotion();
  const client = useQueryClient();
  const review = "source" in task;
  const status = useMutation({
    mutationFn: (next: TaskStatus) => api.taskStatus(specId, task.id, { status: next }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["spec", specId] });
      void client.invalidateQueries({ queryKey: ["specs"] });
      void client.invalidateQueries({ queryKey: ["comments"] });
      void client.invalidateQueries({ queryKey: ["feedback"] });
      void client.invalidateQueries({ queryKey: ["project"] });
    },
  });
  const changeStatus = (next: TaskStatus) => {
    if (next === task.status) return;
    if (next === "error" && !task.flag) {
      setPending("error");
      setFlagOpen(true);
      return;
    }
    status.mutate(next);
  };
  const tags = review ? [] : taskTags(task.text);
  const title = review ? task.text.replace(/^\[(comentário|sugestão) [^\]]+\]\s*/, "") : taskTitle(task.text);
  const doneItems = task.items.filter((item) => item.checked).length;
  const dismissed = review && (task as ReviewTask).sourceStatus === "dismissed";

  return (
    <li className={cn("group rounded-xl border bg-surface transition-colors", task.status === "error" ? "border-danger/40" : task.status === "in_progress" ? "border-accent/40" : "border-border")}>
      <div className="flex flex-col gap-2 px-3.5 py-3 md:flex-row md:items-center md:gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`${open ? "Recolher" : "Expandir"} ${task.id}`} className="mt-0.5 rounded p-0.5 text-subtle hover:bg-surface-2 hover:text-foreground">
            <ChevronRight className={cn("size-4 transition-transform", open && "rotate-90")} />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-mono text-[12px] font-bold text-subtle">{task.id}</span>
              {review ? (
                <Badge tone={(task as ReviewTask).source.type === "comment" ? "warning" : "info"}>
                  {(task as ReviewTask).source.type === "comment" ? "comentário" : <><MousePointerClick className="size-3" />sugestão</>}
                </Badge>
              ) : null}
              {tags.map((tag) => (
                <span key={tag} className="rounded bg-surface-2 px-1.5 py-px font-mono text-[10.5px] font-semibold text-muted">{tag}</span>
              ))}
              <span className={cn("min-w-0 text-[13.5px] font-medium", task.status === "done" && "text-muted line-through decoration-border-strong")}>{title}</span>
              {dismissed ? <span className="text-[12px] text-subtle">(descartado: {(task as ReviewTask).dismissedReason})</span> : null}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <FlagText flag={task.flag} tone={task.status === "error" ? "danger" : "warning"} />
              <button type="button" onClick={() => { setPending(null); setFlagOpen(true); }} className="inline-flex items-center gap-1 text-[12px] text-subtle opacity-70 hover:text-foreground hover:opacity-100 group-hover:opacity-100">
                {task.flag ? <Pencil className="size-3" /> : <Flag className="size-3" />}
                {task.flag ? "Editar flag" : "Adicionar flag"}
              </button>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 pl-8 md:pl-0">
          <AgentChip agent={task.agent} />
          <LiveClock entries={task.time} />
          <TaskStatusMenu status={task.status} onChange={changeStatus} disabled={status.isPending} label={task.id} />
        </div>
      </div>
      {status.isError ? <p className="px-4 pb-2 text-[12.5px] text-danger">{(status.error as Error).message}</p> : null}
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div initial={reduced ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={reduced ? undefined : { height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="grid gap-4 border-t border-border px-4 py-3.5 lg:grid-cols-2">
              {task.items.length ? (
                <div>
                  <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-subtle">Checklist · {doneItems}/{task.items.length}</h4>
                  <ul className="space-y-1.5">
                    {task.items.map((item) => {
                      const [label, ...rest] = item.text.split(":");
                      return (
                        <li key={item.text} className="flex items-start gap-2 text-[13px]">
                          <span aria-hidden className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded border text-[10px]", item.checked ? "border-success bg-success text-white dark:text-black" : "border-border-strong")}>{item.checked ? "✓" : ""}</span>
                          <span className={cn(item.checked && "text-muted")}><strong className="font-semibold">{label}</strong>{rest.length ? `:${rest.join(":")}` : ""}</span>
                          <span className="sr-only">{item.checked ? "feito" : "pendente"}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
              {review && comment ? (
                <div className="lg:col-span-1">
                  <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-subtle">Conversa · {COMMENT_STATUS[comment.status].label}</h4>
                  <CommentThread comment={comment} />
                </div>
              ) : null}
              {review && feedback ? (
                <div>
                  <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-subtle">Sugestão do mockup · {FEEDBACK_STATUS[feedback.status].label}</h4>
                  <div className="rounded-xl border border-border p-3 text-[13px]">
                    <div className="flex flex-wrap gap-2 text-[12px] text-muted">
                      <Badge tone="info">{FEEDBACK_KIND[feedback.kind]}</Badge>
                      <span className="font-mono">{feedback.route}</span>
                      <span>{[feedback.viewport ? `${feedback.viewport.width}px` : null, feedback.variant].filter(Boolean).join(" · ")}</span>
                    </div>
                    <p className="mt-1.5">{feedback.text}</p>
                    {feedback.target ? <p className="mt-1 font-mono text-[11.5px] text-subtle">{[feedback.target.component, feedback.target.file].filter(Boolean).join(" · ")}</p> : null}
                  </div>
                </div>
              ) : null}
              <div>
                <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-subtle">Entradas de tempo · {formatDuration(task.seconds)}</h4>
                {task.time.length ? (
                  <ul className="space-y-1.5 text-[12.5px]">
                    {task.time.map((entry) => (
                      <li key={entry.id} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-lg bg-surface-2/70 px-2.5 py-1.5">
                        <AgentChip agent={entry.agent} model={entry.model} />
                        <span className="text-muted">{formatDateTime(entry.start)} → {entry.end ? formatDateTime(entry.end).split(", ").pop() : <span className="font-semibold text-accent">correndo</span>}</span>
                        <span className="ml-auto"><LiveClock entries={[entry]} /></span>
                        {entry.source !== "recorded" ? <Badge tone="info">{entry.source === "manual" ? "manual" : "sugerida"}</Badge> : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[12.5px] text-muted">Nenhuma entrada. O relógio começa quando a tarefa entra em desenvolvimento.</p>
                )}
                {task.role ? <p className="mt-2 text-[12px] text-subtle">Papel: {ROLE[task.role].label}</p> : null}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <FlagDialog key={`${flagOpen}-${pending}`} open={flagOpen} onOpenChange={setFlagOpen} task={task} specId={specId} required={pending === "error"} pendingStatus={pending} />
    </li>
  );
}
