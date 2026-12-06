/**
 * Visão geral: phase with what is missing for the next one, "você está aqui"
 * (spec 0041), progress by state, the task in development now with its
 * running clock, time today and this week, open suggestions and comments,
 * review tasks and servers. A v1 project gets the migration notice on top
 * (spec 0043), with the command that shows the plan; the panel never migrates.
 */
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpCircle, CheckCircle2, Circle, Clock3, MapPin, MessageSquare, MousePointerClick, Package, Server, Sparkles, Target } from "lucide-react";
import { Link } from "react-router";
import { api, keys } from "@/api/client";
import { PHASES, SPEC_STATES, type ProjectSummary } from "@/api/contract";
import { Page, PageHeader, Reveal, Stat } from "@/components/page";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { AgentChip, FlagText, LiveClock, SpecStateBadge, TaskStatusBadge } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Progress, StackedBar } from "@/components/ui/progress";
import { COMMENT_STATUS, FEEDBACK_KIND, FEEDBACK_STATUS, PHASE, SERVER, SERVER_STATE, SPEC_STATE, TONE_DOT, mvpItemsText, requirementText } from "@/lib/labels";
import { cn, formatDate, formatDuration, formatHours, formatRelative, plural, taskTitle } from "@/lib/utils";

function PhaseStepper({ project }: { project: ProjectSummary }) {
  const reduced = useReducedMotion();
  const current = project.phase ? PHASES.indexOf(project.phase) : -1;
  return (
    <ol className="grid grid-cols-5 gap-1.5" aria-label="Fases do projeto">
      {PHASES.map((phase, index) => {
        const state = index < current ? "done" : index === current ? "current" : "next";
        return (
          <li key={phase} className="min-w-0" aria-current={state === "current" ? "step" : undefined}>
            <div className="relative h-1.5 overflow-hidden rounded-full bg-surface-3">
              <motion.div
                className={cn("absolute inset-y-0 left-0 rounded-full", state === "done" ? "bg-primary" : "bg-accent")}
                initial={reduced ? false : { width: 0 }}
                animate={{ width: state === "next" ? "0%" : state === "current" ? "55%" : "100%" }}
                transition={{ duration: 0.8, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <div className={cn("mt-2 truncate text-[12.5px] font-semibold", state === "current" ? "text-accent" : state === "done" ? "text-foreground" : "text-subtle")}>{PHASE[phase].label}</div>
            <div className="hidden truncate text-[11.5px] text-subtle md:block">{PHASE[phase].hint}</div>
          </li>
        );
      })}
    </ol>
  );
}

function YouAreHereCard() {
  const timeline = useQuery({ queryKey: keys.timeline({}), queryFn: () => api.timeline() });
  if (timeline.isPending) return <div className="shimmer h-full min-h-48 rounded-[var(--radius-card)]" />;
  if (timeline.isError) return <ErrorState error={timeline.error} onRetry={() => void timeline.refetch()} />;
  const here = timeline.data.here;
  return (
    <Card className="relative h-full overflow-hidden border-accent/30 bg-gradient-to-br from-accent-soft/70 via-surface to-surface">
      <div aria-hidden className="bg-grid absolute inset-0 opacity-60 [mask-image:radial-gradient(circle_at_80%_10%,black,transparent_70%)]" />
      <div className="relative p-5">
        <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-accent">
          <MapPin className="size-4" /> Você está aqui
        </div>
        <div className="mt-3 flex items-end gap-3">
          <span className="font-heading text-[44px] font-extrabold leading-none tabular">{here.mvpPercent}%</span>
          <span className="pb-1.5 text-[13px] text-muted">do MVP entregue · {mvpItemsText(here.mvp)}</span>
        </div>
        <Progress value={here.mvpPercent} tone="accent" className="mt-3 h-2" label="MVP entregue" />
        <dl className="mt-4 grid gap-3 text-[13px] sm:grid-cols-2">
          <div>
            <dt className="flex items-center gap-1.5 text-subtle"><Target className="size-3.5" /> Milestone atual</dt>
            <dd className="mt-0.5 font-semibold">{here.milestone ? `${here.milestone.id} ${here.milestone.title}` : "Nenhuma"}</dd>
            {here.milestone ? <dd className="text-[12px] text-muted">{here.milestone.percent}% concluída</dd> : null}
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-subtle"><Package className="size-3.5" /> Próxima versão</dt>
            <dd className="mt-0.5 font-semibold">{here.nextRelease?.version ? `v${here.nextRelease.version}` : "Sem versão planejada"}</dd>
            {here.nextRelease ? (
              <dd className="text-[12px] text-muted">
                {here.nextRelease.target ? `Alvo ${formatDate(here.nextRelease.target)} · ` : "Sem data definida · "}
                faltam {plural(here.nextRelease.remaining.specs, "spec", "specs")} e {plural(here.nextRelease.remaining.tasks, "tarefa", "tarefas")}
              </dd>
            ) : null}
          </div>
        </dl>
        <Button asChild variant="link" size="sm" className="mt-3 h-auto">
          <Link to="/timeline">
            Abrir a linha do tempo <ArrowRight />
          </Link>
        </Button>
      </div>
    </Card>
  );
}

/** Notice of a v1 project (spec 0043): shown only when `GET /migration` says the project is on v1 and something would change. */
function MigrationNotice() {
  const migration = useQuery({ queryKey: keys.migration, queryFn: api.migration });
  if (!migration.data?.needed || !migration.data.v1) return null;
  const plan = migration.data;
  const pending = plan.specs.filter((spec) => spec.action === "create" || spec.action === "update").length;
  return (
    <Reveal className="xl:col-span-12">
      <Card role="status" aria-label="Migração para a versão 2" className="border-warning/40 bg-warning-soft/50">
        <div className="flex flex-col gap-3 p-5 md:flex-row md:items-center">
          <ArrowUpCircle className="size-6 shrink-0 text-warning" aria-hidden />
          <div className="min-w-0 flex-1">
            <div className="font-heading text-[15px] font-bold">Este projeto ainda está na versão 1 do Specsfy</div>
            <p className="mt-1 text-[13px] text-muted">
              {pending ? `${plural(pending, "spec ainda não tem", "specs ainda não têm")} o spec.json da v2. ` : ""}
              O migrador cria os arquivos que faltam sem apagar nada e sem reescrever o spec.md. Rode no terminal para ver o plano:
            </p>
            <code className="mt-2 inline-block max-w-full overflow-x-auto rounded-lg border border-border bg-surface px-2.5 py-1 font-mono text-[12.5px]">{plan.command}</code>
          </div>
          <div className="flex shrink-0 gap-3 text-[12px] text-muted">
            <span><strong className="tabular text-foreground">{plan.totals.create}</strong> a criar</span>
            <span><strong className="tabular text-foreground">{plan.totals.update}</strong> a atualizar</span>
          </div>
        </div>
      </Card>
    </Reveal>
  );
}

export function OverviewScreen() {
  const project = useQuery({ queryKey: keys.project, queryFn: api.project });
  const specs = useQuery({ queryKey: keys.specs, queryFn: api.specs });
  const feedback = useQuery({ queryKey: keys.feedback({ status: "open" }), queryFn: () => api.feedback({ status: "open" }) });
  const comments = useQuery({ queryKey: keys.comments({}), queryFn: () => api.comments() });
  const servers = useQuery({ queryKey: keys.servers, queryFn: api.servers });

  if (project.isPending) return <Page><LoadingState rows={4} label="Carregando o projeto" /></Page>;
  if (project.isError) return <Page><ErrorState error={project.error} onRetry={() => void project.refetch()} /></Page>;
  const data = project.data;
  const tasks = data.progress.tasks;
  const totalSpecs = SPEC_STATES.reduce((sum, state) => sum + data.progress.specs[state], 0);
  const openComments = (comments.data ?? []).filter((item) => item.status === "open" || item.status === "planned");

  if (!totalSpecs && !data.file) {
    return (
      <Page>
        <PageHeader title={data.name} description="Projeto sem specs ainda." />
        <EmptyState title="Comece pela primeira ideia" body="Capture uma ideia no inbox; a skill transforma em backlog e depois em spec." command="specsfy-01-inbox" />
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        eyebrow={<><span>{data.flow === "mockup-first" ? "Fluxo mockup primeiro" : "Fluxo clássico"}</span><span aria-hidden>·</span><span>{data.file?.stack.backend ?? "stack livre"} · inertia-react</span></>}
        title={data.name}
        description={data.root}
        actions={
          <>
            <Button asChild variant="outline"><Link to="/specs">Ver specs</Link></Button>
            <Button asChild><Link to="/mockup"><MousePointerClick /> Abrir o mockup</Link></Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-12">
        <MigrationNotice />
        <Reveal index={0} className="xl:col-span-8">
          <Card className="h-full">
            <CardHeader title={data.phase ? `Fase ${PHASE[data.phase].label}` : "Fluxo clássico"} description={data.nextPhase ? `O que falta para ${PHASE[data.nextPhase].label.toLowerCase()}` : "Sem fase seguinte"} icon={<Sparkles />} />
            <CardBody className="space-y-5">
              <PhaseStepper project={data} />
              {data.requirements.length ? (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {data.requirements.map((item) => (
                    <li key={item.id} className={cn("flex items-start gap-2.5 rounded-xl border px-3 py-2.5", item.met ? "border-success/25 bg-success-soft/40" : "border-border bg-surface-2/60")}>
                      {item.met ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <Circle className="mt-0.5 size-4 shrink-0 text-subtle" />}
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium">{requirementText(item).label}</div>
                        {requirementText(item).detail ? <div className="text-[12px] text-muted">{requirementText(item).detail}</div> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </CardBody>
          </Card>
        </Reveal>
        <Reveal index={1} className="xl:col-span-4">
          <YouAreHereCard />
        </Reveal>

        <Reveal index={2} className="xl:col-span-12">
          <Card className="grid grid-cols-2 gap-x-6 gap-y-5 p-5 md:grid-cols-3 xl:grid-cols-6">
            <Stat label="Progresso das tarefas" value={`${data.progress.percent}%`} hint={`${tasks.done} de ${tasks.total} fechadas`} />
            <div className="col-span-2 md:col-span-1 xl:col-span-1">
              <Stat label="Tarefas por status" value={tasks.total} hint={<span className="flex flex-wrap gap-x-2"><span>{tasks.in_progress} em dev.</span><span className="text-danger">{tasks.error} com erro</span></span>} />
              <StackedBar className="mt-2" label="Tarefas por status" segments={[{ value: tasks.done, color: "var(--success)", label: "Fechadas" }, { value: tasks.in_progress, color: "var(--accent)", label: "Em desenvolvimento" }, { value: tasks.error, color: "var(--danger)", label: "Com erro" }, { value: tasks.open, color: "var(--border-strong)", label: "Abertas" }]} />
            </div>
            <Stat icon={<Clock3 />} label="Hoje" value={formatHours(data.time.todaySeconds)} hint={`${formatHours(data.time.weekSeconds)} na semana`} />
            <Stat icon={<MousePointerClick />} label="Sugestões do mockup" value={data.feedback.open} hint={`${data.feedback.planned} planejadas`} />
            <Stat icon={<MessageSquare />} label="Comentários abertos" value={data.comments.open + data.comments.planned} hint={`${data.comments.planned} planejados · ${data.comments.detached} desancorados`} />
            <Stat label="Revisões (R)" value={`${data.review.done}/${data.review.total}`} hint={`${data.review.open + data.review.in_progress} pendentes`} />
          </Card>
        </Reveal>

        <div className="space-y-4 xl:col-span-8">
          <Reveal index={3}>
            <Card>
              <CardHeader title="Em desenvolvimento agora" description="Relógio da entrada aberta, ao vivo" icon={<Clock3 />} action={<Badge tone="accent">{data.active.length} ativas</Badge>} />
              <CardBody>
                {data.active.length ? (
                  <ul className="divide-y divide-border">
                    {data.active.map((item) => (
                      <li key={`${item.spec}-${item.task}`} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <TaskStatusBadge status="in_progress" />
                            <Link to={`/specs/${item.spec}`} className="text-[12px] font-semibold text-subtle hover:text-primary">{item.spec} · {item.specTitle}</Link>
                          </div>
                          <div className="mt-1.5 text-[14px] font-medium">
                            <span className="mr-1.5 font-mono text-[12px] text-subtle">{item.task}</span>
                            {taskTitle(item.text)}
                          </div>
                          <FlagText flag={item.flag} className="mt-1" />
                        </div>
                        <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-1">
                          <LiveClock entries={[item.entry]} className="text-[15px] font-semibold" />
                          <AgentChip agent={item.entry.agent} />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState className="py-8" title="Nenhuma tarefa em desenvolvimento" body="Escolha a próxima tarefa aberta e marque como em desenvolvimento para o relógio começar." command="specsfy tasks status <spec> <tarefa> in_progress" />
                )}
              </CardBody>
            </Card>
          </Reveal>

          <Reveal index={4}>
            <Card>
              <CardHeader title="Specs por estado" description={plural(totalSpecs, "spec no projeto", "specs no projeto")} action={<Button asChild variant="ghost" size="sm"><Link to="/specs">Quadro <ArrowRight /></Link></Button>} />
              <CardBody className="space-y-4">
                <StackedBar className="h-3" label="Specs por estado" segments={SPEC_STATES.map((state) => ({ value: data.progress.specs[state], color: SPEC_STATE[state].chart, label: SPEC_STATE[state].label }))} />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                  {SPEC_STATES.map((state) => (
                    <Link key={state} to={`/specs?state=${state}`} className="rounded-xl border border-border px-3 py-2 transition-colors hover:border-border-strong hover:bg-surface-2">
                      <div className="flex items-center gap-1.5 text-[12px] text-muted"><span className="size-2 rounded-full" style={{ background: SPEC_STATE[state].chart }} />{SPEC_STATE[state].label}</div>
                      <div className="mt-0.5 font-heading text-xl font-extrabold tabular">{data.progress.specs[state]}</div>
                    </Link>
                  ))}
                </div>
                {specs.data ? (
                  <ul className="divide-y divide-border rounded-xl border border-border">
                    {specs.data.specs
                      .filter((spec) => spec.state !== "completed")
                      .map((spec) => (
                        <li key={spec.id}>
                          <Link to={`/specs/${spec.id}`} className="flex items-center gap-3 px-3 py-2.5 hover:bg-surface-2/70">
                            <span className="w-10 font-mono text-[12px] text-subtle">{spec.id}</span>
                            <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{spec.title}</span>
                            <SpecStateBadge state={spec.state} className="hidden sm:inline-flex" />
                            <span className="hidden w-28 md:block"><Progress value={spec.percent} label={`Progresso de ${spec.title}`} /></span>
                            <span className="w-10 text-right text-[12px] font-semibold tabular">{spec.percent}%</span>
                          </Link>
                        </li>
                      ))}
                  </ul>
                ) : null}
              </CardBody>
            </Card>
          </Reveal>
        </div>

        <div className="space-y-4 xl:col-span-4">
          <Reveal index={5}>
            <Card>
              <CardHeader title="Sugestões abertas" description="Recolhidas pela barra do mockup" icon={<MousePointerClick />} action={<Button asChild variant="ghost" size="sm"><Link to="/mockup">Mockup</Link></Button>} />
              <CardBody>
                {feedback.data?.length ? (
                  <ul className="space-y-2">
                    {feedback.data.slice(0, 4).map((item) => (
                      <li key={item.id} className="rounded-xl border border-border px-3 py-2.5">
                        <div className="flex items-center gap-2 text-[11.5px]">
                          <Badge tone={FEEDBACK_STATUS[item.status].tone}>{FEEDBACK_STATUS[item.status].label}</Badge>
                          <span className="font-medium text-muted">{FEEDBACK_KIND[item.kind]}</span>
                          <span className="ml-auto text-subtle">{formatRelative(item.createdAt)}</span>
                        </div>
                        <p className="mt-1.5 text-[13px] leading-snug">{item.text}</p>
                        <div className="mt-1 truncate font-mono text-[11px] text-subtle">{[item.route, item.viewport ? `${item.viewport.width}px` : null, item.target?.component].filter(Boolean).join(" · ")}</div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted">Nenhuma sugestão aberta. Abra o mockup e use a barra flutuante para sugerir mudanças.</p>
                )}
              </CardBody>
            </Card>
          </Reveal>
          <Reveal index={6}>
            <Card>
              <CardHeader title="Comentários nas specs" description="Conversa com os agentes" icon={<MessageSquare />} action={<Badge tone="warning">{openComments.length}</Badge>} />
              <CardBody>
                {openComments.length ? (
                  <ul className="space-y-2.5">
                    {openComments.slice(0, 4).map((comment) => (
                      <li key={comment.id}>
                        <Link to={comment.spec ? `/specs/${comment.spec}?comment=${comment.id}` : `/files?path=${encodeURIComponent(comment.file ?? "")}`} className="block rounded-xl border border-border px-3 py-2.5 hover:border-border-strong">
                          <div className="flex items-center gap-2 text-[11.5px]">
                            <span className={cn("size-2 rounded-full", TONE_DOT[COMMENT_STATUS[comment.detached ? "detached" : comment.status].tone])} />
                            <span className="font-semibold">{comment.spec ? `Spec ${comment.spec}` : comment.file}</span>
                            <span className="text-subtle">{COMMENT_STATUS[comment.status].label}</span>
                            <span className="ml-auto text-subtle">{plural(comment.replies.length, "resposta", "respostas")}</span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[13px] leading-snug">{comment.text}</p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted">Nenhum comentário aberto. Selecione um trecho de uma spec para comentar.</p>
                )}
              </CardBody>
            </Card>
          </Reveal>
          <Reveal index={7}>
            <Card>
              <CardHeader title="Servidores" icon={<Server />} action={<Button asChild variant="ghost" size="sm"><Link to="/servers">Gerenciar</Link></Button>} />
              <CardBody>
                <ul className="space-y-2">
                  {(servers.data?.servers ?? []).map((server) => (
                    <li key={server.name} className="flex items-center gap-2.5 text-[13px]">
                      <span className={cn("size-2 rounded-full", TONE_DOT[SERVER_STATE[server.state].tone], server.state === "running" && "live-dot text-success")} />
                      <span className="font-medium">{SERVER[server.name].label}</span>
                      <span className="text-subtle">{SERVER_STATE[server.state].label}</span>
                      <span className="ml-auto font-mono text-[12px] text-muted">{server.port ? `:${server.port}` : "—"}</span>
                    </li>
                  ))}
                </ul>
                {servers.data ? null : <p className="text-sm text-muted">Carregando…</p>}
                <p className="mt-3 text-[12px] text-subtle">Tempo registrado nas specs: {specs.data ? formatDuration(specs.data.totals.seconds) : "—"}</p>
              </CardBody>
            </Card>
          </Reveal>
        </div>
      </div>
    </Page>
  );
}
