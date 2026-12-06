/**
 * Spec: header with state, gates and transition; tabs for the tasks (with
 * the "Comentários e revisão" area below them), the rendered document with
 * comments, and the history (reviews, stages and time entries).
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DropdownMenu } from "radix-ui";
import { ArrowLeft, ArrowRightLeft, CheckCircle2, CircleDashed, ClipboardList, FileText, History, MessageSquare, Timer, XCircle } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router";
import { api, keys } from "@/api/client";
import { STAGES, TASK_STATUSES, type Review, type SpecDetail } from "@/api/contract";
import { CommentableDocument } from "@/components/commentable-document";
import { useComments } from "@/components/comments";
import { Page, PageHeader, Reveal } from "@/components/page";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { AgentChip, GateTrack, LiveClock, SpecStateBadge, StatusSymbol } from "@/components/status";
import { TaskRow } from "@/components/task-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { StackedBar } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SPEC_STATE, TASK_STATUS, agentLabel } from "@/lib/labels";
import { cn, formatDateTime, formatDuration, plural } from "@/lib/utils";

const REVIEW_KIND: Record<Review["kind"], string> = { spec: "Spec", code: "Código", interface: "Interface", mockup: "Mockup", storybook: "Storybook" };
const REVIEW_RESULT: Record<Review["result"], { label: string; tone: "success" | "warning" | "danger"; icon: typeof CheckCircle2 }> = {
  approved: { label: "Aprovada", tone: "success", icon: CheckCircle2 },
  changes: { label: "Pediu mudanças", tone: "warning", icon: CircleDashed },
  rejected: { label: "Rejeitada", tone: "danger", icon: XCircle },
};
const STAGE_LABEL = { specify: "Especificar", validate: "Validar", tasks: "Planejar tarefas" } as const;

function Transition({ spec }: { spec: SpecDetail }) {
  const client = useQueryClient();
  const move = useMutation({
    mutationFn: (to: SpecDetail["state"]) => api.transition(spec.id, to),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["spec", spec.id] });
      void client.invalidateQueries({ queryKey: ["specs"] });
    },
  });
  if (!spec.nextStates.length) return null;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="outline" disabled={move.isPending}><ArrowRightLeft /> Mover spec</Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="z-50 min-w-48 rounded-xl border border-border bg-surface p-1 shadow-xl">
          {spec.nextStates.map((state) => (
            <DropdownMenu.Item key={state} onSelect={() => move.mutate(state)} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-surface-2">
              <span className="size-2 rounded-full" style={{ background: SPEC_STATE[state].chart }} />
              Para {SPEC_STATE[state].label.toLowerCase()}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function TasksTab({ spec }: { spec: SpecDetail }) {
  const comments = useComments({ spec: spec.id });
  const feedback = useQuery({ queryKey: keys.feedback({ spec: spec.id }), queryFn: () => api.feedback({ spec: spec.id }) });
  const review = spec.review;
  return (
    <div className="space-y-8">
      <section aria-labelledby="tarefas">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 id="tarefas" className="font-heading text-lg font-bold">Tarefas</h2>
          <div className="flex flex-wrap gap-3 text-[12.5px] text-muted">
            {TASK_STATUSES.map((status) => (
              <span key={status} className="inline-flex items-center gap-1"><StatusSymbol status={status} className="size-3.5" />{spec.tasks[status]} {TASK_STATUS[status].label.toLowerCase()}</span>
            ))}
          </div>
        </div>
        {spec.taskList.length ? (
          <ul className="space-y-2">
            {spec.taskList.map((task, index) => (
              <Reveal key={task.id} index={index}>
                <TaskRow task={task} specId={spec.id} defaultOpen={task.status === "in_progress"} />
              </Reveal>
            ))}
          </ul>
        ) : (
          <EmptyState title="Sem tarefas" body="O plano ainda não foi feito. Gere as tarefas a partir dos cenários e do plano técnico." command="specsfy-05-tasks" />
        )}
      </section>

      <section aria-labelledby="revisao" className="rounded-2xl border border-border bg-surface-2/40 p-4 sm:p-5">
        <div className="mb-1 flex flex-wrap items-center gap-3">
          <MessageSquare className="size-5 text-warning" />
          <h2 id="revisao" className="font-heading text-lg font-bold">Comentários e revisão</h2>
          <Badge tone="neutral" className="font-mono">15.</Badge>
          <span className="ml-auto text-[12.5px] text-muted">{review.done} de {review.total} fechadas · total <code className="font-mono">review</code> separado das tarefas T</span>
        </div>
        <p className="mb-4 text-[13px] text-muted">Cada comentário da spec e cada sugestão do mockup vira uma tarefa R, sincronizada com o estado da conversa.</p>
        {spec.reviewTasks.length ? (
          <>
            <StackedBar className="mb-4 h-1.5" label="Tarefas de revisão por status" segments={[{ value: review.done, color: "var(--success)", label: "Fechadas" }, { value: review.in_progress, color: "var(--accent)", label: "Em desenvolvimento" }, { value: review.error, color: "var(--danger)", label: "Com erro" }, { value: review.open, color: "var(--border-strong)", label: "Abertas" }]} />
            <ul className="space-y-2">
              {spec.reviewTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  specId={spec.id}
                  comment={task.source.type === "comment" ? comments.data?.find((item) => item.id === task.source.id) ?? null : null}
                  feedback={task.source.type === "feedback" ? feedback.data?.find((item) => item.id === task.source.id) ?? null : null}
                />
              ))}
            </ul>
          </>
        ) : (
          <EmptyState className="bg-surface py-8" title="Nenhum comentário ou sugestão" body="Selecione um trecho na aba Documento para comentar, ou use a barra do mockup. Cada um vira uma tarefa R aqui." />
        )}
      </section>
    </div>
  );
}

function HistoryTab({ spec }: { spec: SpecDetail }) {
  const timeline = [
    ...spec.reviews.map((review) => ({ at: review.at, kind: "review" as const, review })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="lg:col-span-3">
        <CardHeader title="Revisões" description="Linha do tempo das revisões registradas no spec.json" icon={<History />} />
        <CardBody>
          {timeline.length ? (
            <ol className="relative space-y-4 border-l border-border pl-5">
              {timeline.map(({ review }) => {
                const result = REVIEW_RESULT[review.result];
                return (
                  <li key={review.at + review.by} className="relative">
                    <span className={cn("absolute -left-[27px] top-0.5 grid size-[18px] place-items-center rounded-full bg-surface ring-4 ring-surface", `text-${result.tone}`)}>
                      <result.icon className="size-[18px]" />
                    </span>
                    <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                      <Badge tone={result.tone}>{result.label}</Badge>
                      <span className="font-semibold">{REVIEW_KIND[review.kind]}</span>
                      {review.task ? <span className="font-mono text-subtle">{review.task}</span> : null}
                      <span className="text-subtle">por {agentLabel(review.by)} · {formatDateTime(review.at)}</span>
                    </div>
                    <p className="mt-1 text-[13.5px]">{review.summary}</p>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="text-sm text-muted">Nenhuma revisão registrada. A skill de validação registra a primeira.</p>
          )}
        </CardBody>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader title="Tempo por etapa" description={`Total da spec: ${formatDuration(spec.seconds)}`} icon={<Timer />} />
        <CardBody className="space-y-3">
          {STAGES.map((stage) => (
            <div key={stage} className="rounded-xl border border-border p-3">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-semibold">{STAGE_LABEL[stage]}</span>
                <LiveClock entries={spec.stages[stage].time} />
              </div>
              {spec.stages[stage].time.map((entry) => (
                <div key={entry.id} className="mt-1.5 flex items-center gap-2 text-[12px] text-muted">
                  <AgentChip agent={entry.agent} model={entry.model} />
                  <span className="ml-auto">{formatDateTime(entry.start)}</span>
                </div>
              ))}
              {!spec.stages[stage].time.length ? <p className="mt-1 text-[12px] text-subtle">Sem entradas.</p> : null}
            </div>
          ))}
          <div className="rounded-xl border border-border p-3">
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-semibold">Tarefas</span>
              <LiveClock entries={spec.taskList.flatMap((task) => task.time)} />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[13px]">
              <span className="font-semibold">Revisão (R)</span>
              <LiveClock entries={spec.reviewTasks.flatMap((task) => task.time)} />
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

export default function SpecScreen() {
  const { id = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const query = useQuery({ queryKey: keys.spec(id), queryFn: () => api.spec(id) });
  const comments = useComments({ spec: id });
  const activeComment = params.get("comment");
  const tab = params.get("tab") ?? (activeComment ? "document" : "tasks");

  if (query.isPending) return <Page><LoadingState label="Carregando a spec" /></Page>;
  if (query.isError) return <Page><ErrorState error={query.error} onRetry={() => void query.refetch()} /></Page>;
  const spec = query.data;
  const openComments = (comments.data ?? []).filter((item) => item.status === "open" || item.status === "planned").length;

  return (
    <Page>
      <Link to="/specs" className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-foreground"><ArrowLeft className="size-4" /> Specs</Link>
      <PageHeader
        eyebrow={<><span className="font-mono">SPEC-{spec.id}</span><span aria-hidden>·</span><span>{spec.path}</span></>}
        title={spec.title}
        meta={
          <>
            <SpecStateBadge state={spec.state} />
            <GateTrack gates={spec.gates} />
            {spec.milestones.map((milestone) => <Badge key={milestone} tone="primary">{milestone}</Badge>)}
            <span className="inline-flex items-center gap-1 text-[12.5px] text-muted"><Timer className="size-3.5" />{formatDuration(spec.seconds)}</span>
          </>
        }
        actions={<><Button asChild variant="ghost"><Link to={`/files?path=${encodeURIComponent(spec.path)}`}><FileText /> Editar o Markdown</Link></Button><Transition spec={spec} /></>}
      />
      <Tabs value={tab} onValueChange={(value) => { const next = new URLSearchParams(params); next.set("tab", value); setParams(next, { replace: true }); }}>
        <TabsList className="mb-5">
          <TabsTrigger value="tasks"><ClipboardList /> Tarefas <span className="rounded-full bg-surface-2 px-1.5 text-[11px] tabular">{spec.tasks.total + spec.review.total}</span></TabsTrigger>
          <TabsTrigger value="document"><FileText /> Documento {openComments ? <span className="rounded-full bg-warning-soft px-1.5 text-[11px] font-semibold tabular text-warning">{openComments}</span> : null}</TabsTrigger>
          <TabsTrigger value="history"><History /> Histórico e tempo</TabsTrigger>
        </TabsList>
        <TabsContent value="tasks"><TasksTab spec={spec} /></TabsContent>
        <TabsContent value="document">
          <Card className="p-4 sm:p-6">
            {comments.isPending ? <LoadingState rows={2} /> : <CommentableDocument owner={{ spec: spec.id }} content={spec.markdown} comments={comments.data ?? []} initialActive={activeComment} />}
          </Card>
          <p className="mt-2 text-[12px] text-subtle">{plural(comments.data?.length ?? 0, "comentário", "comentários")} gravados no spec.json · etag {spec.etag}</p>
        </TabsContent>
        <TabsContent value="history"><HistoryTab spec={spec} /></TabsContent>
      </Tabs>
    </Page>
  );
}
