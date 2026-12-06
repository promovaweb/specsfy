/**
 * Folha de ponto (spec 0028): totals, bars per day stacked by agent, heat
 * map of the week (weekday × hour), table per task, and the gaps (open
 * entries without end) with the suggested end and the accept and adjust
 * buttons.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Check, Clock3, GitCommitHorizontal, Pencil, TriangleAlert, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from "recharts";
import { Link } from "react-router";
import { api, keys } from "@/api/client";
import type { TimeGap, Timesheet, TimesheetEntry } from "@/api/contract";
import { Page, PageHeader, Reveal, Stat } from "@/components/page";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { AgentChip } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { ROLE, agentColor, agentLabel, gapReason, timesheetGroupLabel } from "@/lib/labels";
import { cn, formatDateTime, formatDayMonth, formatDuration, formatHours, formatWeekday, plural } from "@/lib/utils";

const RANGES = { "7": 7, "14": 14, "30": 30 } as const;
const TZ_OFFSET_HOURS = -3;

function localDay(ms: number) {
  return new Date(ms + TZ_OFFSET_HOURS * 3600_000).toISOString().slice(0, 10);
}

function DayChart({ sheet }: { sheet: Timesheet }) {
  const agents = Object.keys(sheet.totals.byAgent);
  const data = sheet.groups.map((group) => ({ day: group.key, ...Object.fromEntries(agents.map((agent) => [agent, +((group.byAgent[agent] ?? 0) / 3600).toFixed(2)])) }));
  return (
    <div className="h-72 w-full" role="img" aria-label="Horas por dia empilhadas por agente">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="day" tickFormatter={(value: string) => formatDayMonth(value)} tick={{ fill: "var(--subtle)", fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
          <YAxis tick={{ fill: "var(--subtle)", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => `${value}h`} />
          <ChartTooltip
            cursor={{ fill: "color-mix(in oklab, var(--accent) 8%, transparent)" }}
            contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12, color: "var(--foreground)" }}
            labelFormatter={(value) => `${formatWeekday(String(value))}, ${formatDayMonth(String(value))}`}
            formatter={(value, name) => [`${Number(value).toLocaleString("pt-BR")} h`, agentLabel(String(name))]}
          />
          {agents.map((agent, index) => (
            <Bar key={agent} dataKey={agent} stackId="agents" fill={agentColor(agent)} radius={index === agents.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} animationDuration={700} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function HeatMap({ entries }: { entries: TimesheetEntry[] }) {
  const { cells, max, days } = useMemo(() => {
    const today = Date.now();
    const days = Array.from({ length: 7 }, (_, index) => localDay(today - (6 - index) * 86_400_000));
    const cells = new Map<string, number>();
    for (const entry of entries) {
      let cursor = Date.parse(entry.start);
      const end = entry.end ? Date.parse(entry.end) : today;
      while (cursor < end) {
        const local = new Date(cursor + TZ_OFFSET_HOURS * 3600_000);
        const hourEnd = cursor + (3600_000 - (local.getTime() % 3600_000));
        const slice = Math.min(hourEnd, end) - cursor;
        const key = `${local.toISOString().slice(0, 10)}|${local.getUTCHours()}`;
        cells.set(key, (cells.get(key) ?? 0) + slice / 1000);
        cursor = Math.min(hourEnd, end);
      }
    }
    return { cells, max: Math.max(1, ...cells.values()), days };
  }, [entries]);
  const hours = Array.from({ length: 16 }, (_, index) => index + 7);
  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="w-full min-w-[560px] border-separate border-spacing-[3px] text-[11px]" aria-label="Mapa de calor da semana por hora">
        <thead>
          <tr>
            <th className="w-14" />
            {hours.map((hour) => <th key={hour} scope="col" className="font-normal text-subtle">{hour}h</th>)}
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day}>
              <th scope="row" className="pr-2 text-left font-medium text-muted">{formatWeekday(day)} <span className="text-subtle">{day.slice(8)}</span></th>
              {hours.map((hour) => {
                const seconds = cells.get(`${day}|${hour}`) ?? 0;
                const intensity = seconds / max;
                return (
                  <td key={hour} title={`${formatWeekday(day)} ${hour}h: ${formatDuration(seconds)}`} className="h-6 rounded-[5px]" style={{ background: seconds ? `color-mix(in oklab, var(--chart-1) ${Math.round(18 + intensity * 82)}%, var(--surface-2))` : "var(--surface-2)" }}>
                    <span className="sr-only">{formatDuration(seconds)}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex items-center justify-end gap-1.5 text-[11px] text-subtle">
        menos
        {[0.1, 0.35, 0.6, 0.85, 1].map((step) => <span key={step} className="size-3 rounded-[3px]" style={{ background: `color-mix(in oklab, var(--chart-1) ${Math.round(18 + step * 82)}%, var(--surface-2))` }} />)}
        mais
      </div>
    </div>
  );
}

function GapRow({ gap }: { gap: TimeGap }) {
  const [adjusting, setAdjusting] = useState(false);
  const [value, setValue] = useState(() => new Date(Date.parse(gap.suggestion.end) + TZ_OFFSET_HOURS * 3600_000).toISOString().slice(0, 16));
  const client = useQueryClient();
  const fix = useMutation({
    mutationFn: (body: { end: string; source: "suggested" | "manual" }) => api.fixTime({ spec: gap.spec, task: gap.task, entry: gap.entry.id, ...body }),
    onSuccess: () => {
      for (const key of ["gaps", "timesheet", "spec", "project"]) void client.invalidateQueries({ queryKey: [key] });
    },
  });
  const SourceIcon = gap.suggestion.source === "git-commit" ? GitCommitHorizontal : Clock3;
  return (
    <li className="rounded-xl border border-warning/30 bg-surface p-3.5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
            <Badge tone="warning"><TriangleAlert className="size-3" />Sem término</Badge>
            {gap.spec ? <Link to={`/specs/${gap.spec}`} className="font-mono font-semibold hover:text-primary">{gap.spec} {gap.task ?? gap.stage}</Link> : <span className="font-semibold">Projeto · {gap.scope}</span>}
            <AgentChip agent={gap.entry.agent} model={gap.entry.model} />
          </div>
          <div className="mt-1.5 text-[13px] text-muted">Início {formatDateTime(gap.entry.start)} · sugestão de fim <strong className="text-foreground">{formatDateTime(gap.suggestion.end)}</strong></div>
          <div className="mt-1 flex items-center gap-1.5 text-[12px] text-subtle"><SourceIcon className="size-3.5" />{gapReason(gap.suggestion)}</div>
        </div>
        {adjusting ? (
          <form className="flex flex-wrap items-center gap-2" onSubmit={(event) => { event.preventDefault(); fix.mutate({ end: new Date(Date.parse(`${value}:00Z`) - TZ_OFFSET_HOURS * 3600_000).toISOString(), source: "manual" }); }}>
            <Input type="datetime-local" value={value} onChange={(event) => setValue(event.target.value)} className="w-52" aria-label="Fim ajustado" />
            <Button type="submit" size="sm" disabled={fix.isPending}>Gravar</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setAdjusting(false)}>Cancelar</Button>
          </form>
        ) : (
          <div className="flex gap-2">
            <Button size="sm" onClick={() => fix.mutate({ end: gap.suggestion.end, source: "suggested" })} disabled={fix.isPending}><Check /> Aceitar</Button>
            <Button size="sm" variant="outline" onClick={() => setAdjusting(true)}><Pencil /> Ajustar</Button>
          </div>
        )}
      </div>
      {fix.isError ? <p className="mt-2 text-[12.5px] text-danger">{(fix.error as Error).message}</p> : null}
    </li>
  );
}

export default function TimesheetScreen() {
  const [range, setRange] = useState<keyof typeof RANGES>("14");
  const [group, setGroup] = useState<"task" | "spec" | "agent" | "role">("task");
  const from = localDay(Date.now() - (RANGES[range] - 1) * 86_400_000);
  const days = useQuery({ queryKey: keys.timesheet({ from, group: "day" }), queryFn: () => api.timesheet({ from, group: "day" }) });
  const grouped = useQuery({ queryKey: keys.timesheet({ from, group }), queryFn: () => api.timesheet({ from, group }) });
  const gaps = useQuery({ queryKey: keys.gaps, queryFn: api.gaps });
  const specList = useQuery({ queryKey: keys.specs, queryFn: api.specs });
  const titles = Object.fromEntries((specList.data?.specs ?? []).map((spec) => [spec.id, spec.title]));

  return (
    <Page>
      <PageHeader
        title="Folha de ponto"
        description="Cada sessão de agente em tarefas e etapas, repartida por dia no fuso do projeto. Sobreposição do mesmo agente conta uma vez."
        actions={<Segmented label="Período" value={range} onChange={setRange} options={[{ value: "7", label: "7 dias" }, { value: "14", label: "14 dias" }, { value: "30", label: "30 dias" }]} />}
      />
      {days.isPending ? (
        <LoadingState rows={4} />
      ) : days.isError ? (
        <ErrorState error={days.error} onRetry={() => void days.refetch()} />
      ) : !days.data.entries.length ? (
        <EmptyState title="Nenhuma entrada no período" body="O relógio começa sozinho quando uma tarefa entra em desenvolvimento. Lance uma entrada retroativa se precisar." command="specsfy time add <spec> <tarefa> --start … --end …" icon={<CalendarClock />} />
      ) : (
        <div className="grid gap-4 xl:grid-cols-12">
          <Reveal index={0} className="xl:col-span-12">
            <Card className="grid grid-cols-2 gap-5 p-5 md:grid-cols-4 xl:grid-cols-6">
              <Stat label="Total no período" value={formatHours(days.data.totals.seconds)} hint={`${days.data.range.from.slice(8)}/${days.data.range.from.slice(5, 7)} a ${days.data.range.to.slice(8)}/${days.data.range.to.slice(5, 7)} · ${days.data.timezone}`} />
              <Stat label="Entradas" value={days.data.totals.entries} hint={`${days.data.open.length} abertas agora`} />
              {Object.entries(days.data.totals.byAgent).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([agent, seconds]) => (
                <Stat key={agent} icon={<span className="size-2 rounded-full" style={{ background: agentColor(agent) }} />} label={agentLabel(agent)} value={formatHours(seconds)} hint={`${Math.round((seconds / days.data.totals.seconds) * 100)}% do total`} />
              ))}
            </Card>
          </Reveal>
          <Reveal index={1} className="xl:col-span-8">
            <Card className="h-full">
              <CardHeader title="Horas por dia" description="Empilhadas por agente" icon={<CalendarClock />} />
              <CardBody><DayChart sheet={days.data} /></CardBody>
            </Card>
          </Reveal>
          <Reveal index={2} className="xl:col-span-4">
            <Card className="h-full">
              <CardHeader title="Por papel" icon={<Users />} />
              <CardBody className="space-y-2.5">
                {Object.entries(days.data.totals.byRole).sort((a, b) => b[1] - a[1]).map(([role, seconds]) => (
                  <div key={role}>
                    <div className="flex justify-between text-[13px]"><span>{ROLE[role as keyof typeof ROLE]?.label ?? role}</span><span className="font-mono text-[12px] tabular text-muted">{formatDuration(seconds, { short: true })}</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-surface-3"><div className="h-full rounded-full bg-primary" style={{ width: `${(seconds / Math.max(...Object.values(days.data.totals.byRole))) * 100}%` }} /></div>
                  </div>
                ))}
              </CardBody>
            </Card>
          </Reveal>
          <Reveal index={3} className="xl:col-span-7">
            <Card className="h-full">
              <CardHeader title="Mapa de calor da semana" description="Últimos 7 dias, das 7h às 22h" />
              <CardBody><HeatMap entries={days.data.entries} /></CardBody>
            </Card>
          </Reveal>
          <Reveal index={4} className="xl:col-span-5">
            <Card className="h-full">
              <CardHeader title="Lacunas" description="Entradas sem término, com o fim sugerido" icon={<TriangleAlert />} action={gaps.data?.length ? <Badge tone="warning">{gaps.data.length}</Badge> : null} />
              <CardBody>
                {gaps.isPending ? <LoadingState rows={1} /> : gaps.data?.length ? <ul className="space-y-2.5">{gaps.data.map((gap) => <GapRow key={gap.entry.id} gap={gap} />)}</ul> : <p className="flex items-center gap-2 text-sm text-muted"><Check className="size-4 text-success" />Nenhuma lacuna: toda entrada fechada tem término.</p>}
              </CardBody>
            </Card>
          </Reveal>
          <Reveal index={5} className="xl:col-span-12">
            <Card>
              <CardHeader title="Tabela" description={grouped.data ? plural(grouped.data.groups.length, "grupo", "grupos") : undefined} action={<Segmented size="sm" label="Agrupar por" value={group} onChange={setGroup} options={[{ value: "task", label: "Tarefa" }, { value: "spec", label: "Spec" }, { value: "agent", label: "Agente" }, { value: "role", label: "Papel" }]} />} />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-[13px]">
                  <thead className="bg-surface-2/70 text-left text-[11.5px] font-semibold uppercase tracking-wide text-subtle">
                    <tr><th className="px-5 py-2.5">Grupo</th><th className="px-3 py-2.5">Agentes</th><th className="px-3 py-2.5 text-right">Entradas</th><th className="px-5 py-2.5 text-right">Tempo</th></tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(grouped.data?.groups ?? []).map((row) => (
                      <tr key={row.key} className="hover:bg-surface-2/50">
                        <td className="px-5 py-2.5 font-medium">{timesheetGroupLabel(group, row.key, titles)}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex h-2 w-40 overflow-hidden rounded-full bg-surface-3">
                            {Object.entries(row.byAgent).map(([agent, seconds]) => <span key={agent} title={`${agentLabel(agent)}: ${formatDuration(seconds)}`} style={{ width: `${(seconds / row.seconds) * 100}%`, background: agentColor(agent) }} />)}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right tabular text-muted">{row.entries}</td>
                        <td className={cn("px-5 py-2.5 text-right font-mono tabular")}>{formatDuration(row.seconds)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </Reveal>
        </div>
      )}
    </Page>
  );
}
