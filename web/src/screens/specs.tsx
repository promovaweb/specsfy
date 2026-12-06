/**
 * Specs: board by state and list, filtered by state, milestone and task
 * status. Filters live in the URL so a link reproduces the view.
 */
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Columns3, Flag, List, MessageSquare, Timer } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { api, keys } from "@/api/client";
import { SPEC_STATES, TASK_STATUSES, type SpecState, type SpecSummary, type TaskStatus } from "@/api/contract";
import { Page, PageHeader } from "@/components/page";
import { EmptyState, QueryView } from "@/components/states";
import { GateTrack, SpecStateBadge, StatusSymbol } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { Progress, StackedBar } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { SPEC_STATE, TASK_STATUS } from "@/lib/labels";
import { cn, formatDuration, formatRelative, plural } from "@/lib/utils";

function TaskCounts({ spec }: { spec: SpecSummary }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-muted">
      {TASK_STATUSES.filter((status) => spec.tasks[status]).map((status) => (
        <span key={status} className="inline-flex items-center gap-1" title={TASK_STATUS[status].label}>
          <StatusSymbol status={status} className="size-3.5 text-[9px]" />
          <span className="tabular">{spec.tasks[status]}</span>
          <span className="sr-only">{TASK_STATUS[status].label}</span>
        </span>
      ))}
      {!spec.tasks.total ? <span className="text-subtle">sem tarefas</span> : null}
    </div>
  );
}

function SpecCard({ spec, index }: { spec: SpecSummary; index: number }) {
  const reduced = useReducedMotion();
  return (
    <motion.li layout={!reduced} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, delay: index * 0.03 }}>
      <Link to={`/specs/${spec.id}`} className="group block rounded-xl border border-border bg-surface p-3.5 shadow-card transition-[border-color,transform] hover:-translate-y-0.5 hover:border-border-strong">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11.5px] font-semibold text-subtle">{spec.id}</span>
          <div className="flex items-center gap-1.5">
            {spec.openComments ? <Badge tone="warning" title="Comentários abertos"><MessageSquare className="size-3" />{spec.openComments}</Badge> : null}
            {spec.flagged ? <Badge tone="neutral" title="Tarefas com flag"><Flag className="size-3" />{spec.flagged}</Badge> : null}
          </div>
        </div>
        <h3 className="mt-1 text-[14px] font-bold leading-snug group-hover:text-primary">{spec.title}</h3>
        <div className="mt-2.5 flex items-center gap-2">
          <Progress value={spec.percent} className="flex-1" label={`Progresso de ${spec.title}`} />
          <span className="text-[12px] font-semibold tabular">{spec.percent}%</span>
        </div>
        <div className="mt-2.5"><TaskCounts spec={spec} /></div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
          <GateTrack gates={spec.gates} compact />
          <span className="inline-flex items-center gap-1 text-[11.5px] text-subtle"><Timer className="size-3" />{formatDuration(spec.seconds, { short: true })}</span>
        </div>
        {spec.activeTask ? <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-accent-soft px-2 py-0.5 text-[11.5px] font-semibold text-accent"><span className="live-dot size-1.5 rounded-full bg-accent" />{spec.activeTask} em desenvolvimento</div> : null}
      </Link>
    </motion.li>
  );
}

function Board({ specs }: { specs: SpecSummary[] }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 scrollbar-thin sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="grid min-w-[1100px] grid-cols-6 gap-3">
        {SPEC_STATES.map((state) => {
          const column = specs.filter((spec) => spec.state === state);
          return (
            <section key={state} aria-label={SPEC_STATE[state].label} className="flex min-h-48 flex-col rounded-2xl bg-surface-2/70 p-2.5">
              <header className="mb-2.5 flex items-center gap-2 px-1">
                <span className="size-2.5 rounded-full" style={{ background: SPEC_STATE[state].chart }} />
                <h2 className="text-[13px] font-bold">{SPEC_STATE[state].label}</h2>
                <span className="ml-auto rounded-full bg-surface px-2 text-[11.5px] font-semibold tabular text-muted">{column.length}</span>
              </header>
              <ul className="flex flex-col gap-2.5">
                <AnimatePresence initial={false}>
                  {column.map((spec, index) => <SpecCard key={spec.id} spec={spec} index={index} />)}
                </AnimatePresence>
              </ul>
              {!column.length ? <p className="px-1 py-6 text-center text-[12px] text-subtle">Nenhuma spec</p> : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function ListView({ specs }: { specs: SpecSummary[] }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-[13px]">
          <thead className="bg-surface-2/70 text-left text-[11.5px] font-semibold uppercase tracking-wide text-subtle">
            <tr>
              <th className="px-4 py-2.5">Spec</th>
              <th className="px-3 py-2.5">Estado</th>
              <th className="px-3 py-2.5">Gates</th>
              <th className="px-3 py-2.5">Tarefas</th>
              <th className="px-3 py-2.5 w-40">Progresso</th>
              <th className="px-3 py-2.5 text-right">Tempo</th>
              <th className="px-4 py-2.5 text-right">Atualizada</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {specs.map((spec) => (
              <tr key={spec.id} className="hover:bg-surface-2/50">
                <td className="px-4 py-3">
                  <Link to={`/specs/${spec.id}`} className="font-semibold hover:text-primary"><span className="mr-2 font-mono text-[12px] text-subtle">{spec.id}</span>{spec.title}</Link>
                  <div className="mt-0.5 text-[11.5px] text-subtle">{spec.milestones.join(", ") || "sem milestone"}</div>
                </td>
                <td className="px-3 py-3"><SpecStateBadge state={spec.state} /></td>
                <td className="px-3 py-3"><GateTrack gates={spec.gates} compact /></td>
                <td className="px-3 py-3">
                  <StackedBar className="h-1.5 w-28" label={`Tarefas de ${spec.title}`} segments={[{ value: spec.tasks.done, color: "var(--success)", label: "Fechadas" }, { value: spec.tasks.in_progress, color: "var(--accent)", label: "Em desenvolvimento" }, { value: spec.tasks.error, color: "var(--danger)", label: "Com erro" }, { value: spec.tasks.open, color: "var(--border-strong)", label: "Abertas" }]} />
                  <div className="mt-1"><TaskCounts spec={spec} /></div>
                </td>
                <td className="px-3 py-3"><div className="flex items-center gap-2"><Progress value={spec.percent} className="flex-1" label={`Progresso de ${spec.title}`} /><span className="w-9 text-right font-semibold tabular">{spec.percent}%</span></div></td>
                <td className="px-3 py-3 text-right font-mono text-[12px] tabular text-muted">{formatDuration(spec.seconds, { short: true })}</td>
                <td className="px-4 py-3 text-right text-[12px] text-muted">{formatRelative(spec.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export default function SpecsScreen() {
  const [params, setParams] = useSearchParams();
  const query = useQuery({ queryKey: keys.specs, queryFn: api.specs });
  const view = params.get("view") === "list" ? "list" : "board";
  const state = (params.get("state") ?? "") as SpecState | "";
  const milestone = params.get("milestone") ?? "";
  const status = (params.get("status") ?? "") as TaskStatus | "";
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <Page>
      <PageHeader
        title="Specs"
        description="Cada spec com estado, gates, tarefas e tempo. O quadro muda sozinho quando um agente troca um status."
        actions={<Segmented label="Visualização" value={view} onChange={(value) => set("view", value === "board" ? "" : value)} options={[{ value: "board", label: <><Columns3 /> Quadro</> }, { value: "list", label: <><List /> Lista</> }]} />}
      />
      <QueryView query={query} isEmpty={(data) => !data.specs.length} empty={<EmptyState title="Nenhuma spec ainda" body="Transforme um item do backlog na primeira spec." command="specsfy-03-specify" />}>
        {(data) => {
          const milestones = [...new Set(data.specs.flatMap((spec) => spec.milestones))].sort();
          const filtered = data.specs.filter((spec) => (!state || spec.state === state) && (!milestone || spec.milestones.includes(milestone)) && (!status || spec.tasks[status] > 0));
          return (
            <>
              <div className="mb-4 flex flex-wrap items-end gap-3">
                <label className="w-44">
                  <span className="mb-1 block text-[12px] font-medium text-muted">Estado</span>
                  <Select value={state} onChange={(event) => set("state", event.target.value)} aria-label="Filtrar por estado">
                    <option value="">Todos os estados</option>
                    {SPEC_STATES.map((item) => <option key={item} value={item}>{SPEC_STATE[item].label}</option>)}
                  </Select>
                </label>
                <label className="w-44">
                  <span className="mb-1 block text-[12px] font-medium text-muted">Milestone</span>
                  <Select value={milestone} onChange={(event) => set("milestone", event.target.value)} aria-label="Filtrar por milestone">
                    <option value="">Todas</option>
                    {milestones.map((item) => <option key={item} value={item}>{item}</option>)}
                  </Select>
                </label>
                <label className="w-52">
                  <span className="mb-1 block text-[12px] font-medium text-muted">Com tarefa</span>
                  <Select value={status} onChange={(event) => set("status", event.target.value)} aria-label="Filtrar por status de tarefa">
                    <option value="">Qualquer status</option>
                    {TASK_STATUSES.map((item) => <option key={item} value={item}>{TASK_STATUS[item].label}</option>)}
                  </Select>
                </label>
                <div className="ml-auto text-[13px] text-muted">
                  {plural(filtered.length, "spec", "specs")} · {formatDuration(data.totals.seconds, { short: true })} registradas
                </div>
              </div>
              {!filtered.length ? (
                <EmptyState title="Nada com esses filtros" body="Nenhuma spec combina com o estado, a milestone e o status escolhidos." action={<button type="button" className="text-sm font-semibold text-primary" onClick={() => setParams({}, { replace: true })}>Limpar filtros</button>} />
              ) : view === "board" && !state ? (
                <Board specs={filtered} />
              ) : (
                <ListView specs={filtered} />
              )}
              <p className={cn("mt-3 text-[12px] text-subtle", view === "board" && state && "block")}>{view === "board" && state ? "Com um estado escolhido, o quadro vira lista." : null}</p>
            </>
          );
        }}
      </QueryView>
    </Page>
  );
}
