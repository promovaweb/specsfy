/**
 * Linha do tempo (spec 0041): lanes by milestone and version with the specs
 * inside, and the chronological list of events, in three stretches (Feito,
 * Agora, Pela frente) with the "você está aqui" marker between Feito and
 * Agora. The Pela frente stretch never shows a date the person did not set.
 */
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { Fragment } from "react";
import { CalendarDays, CheckCircle2, Flag, GalleryVerticalEnd, ListOrdered, MapPin, Package, Rows3 } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { api, keys } from "@/api/client";
import { TIMELINE_EVENT_TYPES, TIMELINE_ZONES, type Timeline, type TimelineEvent, type TimelineLane, type TimelineZone, type YouAreHere } from "@/api/contract";
import { Page, PageHeader, Reveal } from "@/components/page";
import { EmptyState, QueryView } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { PHASE, SPEC_STATE, TIMELINE_TYPE, ZONE, mvpItemsText } from "@/lib/labels";
import { cn, formatDate, formatDuration, plural } from "@/lib/utils";

const ZONE_STYLE: Record<TimelineZone, { dot: string; text: string; bg: string }> = {
  done: { dot: "bg-success", text: "text-success", bg: "bg-success-soft/40" },
  now: { dot: "bg-accent", text: "text-accent", bg: "bg-accent-soft/40" },
  next: { dot: "bg-border-strong", text: "text-muted", bg: "bg-surface-2/50" },
};

function eventLink(event: TimelineEvent): string | null {
  if (event.spec) return `/specs/${event.spec}`;
  if (event.type === "release" || event.type === "release.planned") return `/releases#v${event.release}`;
  if (event.type === "mvp.pending") return `/files?path=MVP.md`;
  if (event.type === "backlog") return "/backlog";
  if (event.milestone) return "/milestones";
  return null;
}

function HereMarker({ here, vertical }: { here: YouAreHere; vertical?: boolean }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn("relative overflow-hidden rounded-2xl border-2 border-accent bg-surface p-4 shadow-card", vertical && "h-full")}
      role="note"
      aria-label="Você está aqui"
    >
      <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.1em] text-accent">
        <span className="live-dot grid size-6 place-items-center rounded-full bg-accent text-accent-foreground"><MapPin className="size-3.5" /></span>
        Você está aqui
      </div>
      <div className="mt-3 grid gap-3 text-[13px] sm:grid-cols-4">
        <div>
          <div className="text-subtle">MVP entregue</div>
          <div className="font-heading text-2xl font-extrabold tabular">{here.mvpPercent}%</div>
          <div className="text-[12px] text-muted">{mvpItemsText(here.mvp)}</div>
        </div>
        <div>
          <div className="text-subtle">Fase</div>
          <div className="font-semibold">{here.phase ? PHASE[here.phase].label : "Clássico"}</div>
        </div>
        <div>
          <div className="text-subtle">Milestone atual</div>
          <div className="font-semibold">{here.milestone ? `${here.milestone.id} ${here.milestone.title}` : "—"}</div>
          {here.milestone ? <Progress value={here.milestone.percent} tone="accent" className="mt-1.5" label="Milestone atual" /> : null}
        </div>
        <div>
          <div className="text-subtle">Próxima versão</div>
          <div className="font-semibold">{here.nextRelease?.version ? `v${here.nextRelease.version}` : "—"}</div>
          {here.nextRelease ? <div className="text-[12px] text-muted">{here.nextRelease.target ? `alvo ${formatDate(here.nextRelease.target)}` : "sem data"} · faltam {plural(here.nextRelease.remaining.tasks, "tarefa", "tarefas")} · {plural(here.nextRelease.items, "item", "itens")} em Não lançado</div> : null}
        </div>
      </div>
    </motion.div>
  );
}

function LaneCard({ lane, index }: { lane: TimelineLane; index: number }) {
  return (
    <Reveal index={index}>
      <div className={cn("rounded-xl border bg-surface p-3", lane.zone === "now" ? "border-accent/40" : "border-border")}>
        <div className="flex items-center gap-2">
          {lane.kind === "milestone" ? <Flag className="size-3.5 text-primary" /> : <Package className="size-3.5 text-accent" />}
          <span className="font-mono text-[12px] font-bold">{lane.kind === "release" ? `v${lane.id}` : lane.id}</span>
          <span className="ml-auto text-[12px] font-semibold tabular">{lane.percent}%</span>
        </div>
        <div className="mt-0.5 text-[13.5px] font-semibold leading-snug">{lane.title}</div>
        <Progress value={lane.percent} className="mt-2" tone={lane.zone === "done" ? "success" : lane.zone === "now" ? "accent" : "primary"} label={lane.title} />
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11.5px]">
          {lane.date ? (
            <Badge tone={lane.dateKind === "target" ? "info" : "success"}><CalendarDays className="size-3" />{lane.dateKind === "target" ? "Alvo " : lane.dateKind === "released" ? "Lançada " : "Concluída "}{formatDate(lane.date)}</Badge>
          ) : lane.zone !== "done" ? (
            <Badge tone="neutral">Sem data definida</Badge>
          ) : null}
          {lane.zone !== "done" && lane.remaining.specs ? <span className="text-subtle">faltam {plural(lane.remaining.specs, "spec", "specs")}, {plural(lane.remaining.tasks, "tarefa", "tarefas")}</span> : null}
        </div>
        {lane.specs.length ? (
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            {lane.specs.map((spec) => (
              <li key={spec.id}>
                <Link to={`/specs/${spec.id}`} title={`${spec.title} · ${SPEC_STATE[spec.state].label} · ${spec.percent}%`} className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-2/60 px-1.5 py-0.5 text-[11.5px] hover:border-border-strong">
                  <span className="size-1.5 rounded-full" style={{ background: SPEC_STATE[spec.state].chart }} />
                  <span className="font-mono font-semibold">{spec.id}</span>
                  <span className="max-w-[120px] truncate text-muted">{spec.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Reveal>
  );
}

function LanesView({ data }: { data: Timeline }) {
  const rows: Array<{ kind: TimelineLane["kind"]; label: string }> = [
    { kind: "milestone", label: "Milestones" },
    { kind: "release", label: "Versões" },
  ];
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 scrollbar-thin sm:mx-0 sm:px-0">
      <div className="grid min-w-[980px] grid-cols-[110px_1fr_14px_1fr_1fr] gap-x-3 gap-y-4">
        <div />
        {TIMELINE_ZONES.map((zone, index) => (
          <Fragment key={zone}>
            {index === 1 ? <div key="marker-head" className="relative"><span className="absolute inset-x-0 top-0 mx-auto block w-max -translate-x-1/2 text-[10px] font-bold uppercase tracking-wider text-accent">aqui</span></div> : null}
            <div key={zone} className={cn("rounded-xl px-3 py-2", ZONE_STYLE[zone].bg)}>
              <div className={cn("flex items-center gap-2 font-heading text-[14px] font-bold", ZONE_STYLE[zone].text)}><span className={cn("size-2 rounded-full", ZONE_STYLE[zone].dot)} />{ZONE[zone].label}</div>
              <div className="text-[11.5px] text-subtle">{ZONE[zone].hint}</div>
            </div>
          </Fragment>
        ))}
        {rows.map((row, rowIndex) => (
          <Fragment key={row.kind}>
            <div key={`label-${row.kind}`} className="pt-3 text-[12px] font-bold uppercase tracking-wider text-subtle">{row.label}</div>
            {TIMELINE_ZONES.map((zone, index) => (
              <Fragment key={zone}>
                {index === 1 ? (
                  <div key={`marker-${row.kind}`} className="relative flex justify-center">
                    <span className="absolute inset-y-[-8px] w-[3px] rounded-full bg-gradient-to-b from-accent to-accent/30" />
                    {rowIndex === 0 ? <span className="live-dot relative z-10 mt-3 grid size-3.5 place-items-center rounded-full bg-accent text-accent" /> : null}
                  </div>
                ) : null}
                <div key={`${row.kind}-${zone}`} className="space-y-2.5">
                  {data.lanes.filter((lane) => lane.kind === row.kind && lane.zone === zone).map((lane, laneIndex) => (
                    <div key={lane.id} className="relative">
                      {zone === "next" ? <span className="absolute -left-2 -top-2 z-10 grid size-5 place-items-center rounded-full bg-surface-3 text-[10.5px] font-bold text-muted ring-2 ring-background">{laneIndex + 1}</span> : null}
                      <LaneCard lane={lane} index={laneIndex} />
                    </div>
                  ))}
                  {!data.lanes.some((lane) => lane.kind === row.kind && lane.zone === zone) ? <div className="rounded-xl border border-dashed border-border p-4 text-center text-[12px] text-subtle">—</div> : null}
                </div>
              </Fragment>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function EventItem({ event, position }: { event: TimelineEvent; position?: number }) {
  const link = eventLink(event);
  const body = (
    <div className={cn("flex items-start gap-3 rounded-xl border border-transparent px-3 py-2.5 transition-colors", link && "hover:border-border hover:bg-surface")}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px]">
          <span className={cn("font-semibold", ZONE_STYLE[event.zone].text)}>{TIMELINE_TYPE[event.type]}</span>
          {event.spec ? <span className="font-mono text-subtle">{event.spec}</span> : null}
          {event.milestone ? <Badge tone="primary" className="py-0">{event.milestone}</Badge> : null}
          {event.release ? <Badge tone="accent" className="py-0">v{event.release}</Badge> : null}
          {event.mvp.map((item) => <span key={item} className="font-mono text-subtle">{item}</span>)}
          {event.estimated ? <Badge tone="warning" className="py-0" title="Data aproximada pelo histórico do Git">estimada</Badge> : null}
        </div>
        <div className="mt-0.5 text-[13.5px] font-medium">{event.title}</div>
        {event.remaining ? <div className="mt-0.5 text-[12px] text-muted">faltam {plural(event.remaining.specs, "spec", "specs")} e {plural(event.remaining.tasks, "tarefa", "tarefas")}</div> : null}
      </div>
      <div className="shrink-0 text-right text-[12px] text-muted">
        {event.zone === "next" ? (event.at ? <Badge tone="info"><CalendarDays className="size-3" />Alvo {formatDate(event.at)}</Badge> : <span className="font-semibold text-subtle">{position}º</span>) : <div>{event.at ? formatDate(event.at) : "—"}</div>}
        {event.seconds ? <div className="font-mono text-[11.5px] text-subtle">{formatDuration(event.seconds, { short: true })}</div> : null}
      </div>
    </div>
  );
  return link ? <Link to={link}>{body}</Link> : body;
}

function ListView({ data, showHere, filtered }: { data: Timeline; showHere: boolean; filtered: boolean }) {
  const zones = TIMELINE_ZONES.map((zone) => ({ zone, events: data.events.filter((event) => event.zone === zone) }));
  return (
    <div className="mx-auto max-w-4xl">
      {zones.map(({ zone, events }) => (
        <section key={zone} aria-labelledby={`zona-${zone}`} className="relative">
          {zone === "now" && showHere ? <div className="my-6"><HereMarker here={data.here} /></div> : null}
          <h2 id={`zona-${zone}`} className={cn("sticky top-14 z-10 -mx-1 mb-2 flex items-center gap-2 bg-background/90 px-1 py-2 font-heading text-[16px] font-bold backdrop-blur", ZONE_STYLE[zone].text)}>
            {zone === "done" ? <CheckCircle2 className="size-4" /> : zone === "now" ? <span className="live-dot size-2.5 rounded-full bg-accent text-accent" /> : <ListOrdered className="size-4" />}
            {ZONE[zone].label}
            <span className="text-[12px] font-medium text-subtle">{plural(events.length, "evento", "eventos")} · {ZONE[zone].hint}</span>
          </h2>
          <ol className="relative ml-2 border-l-2 border-dashed border-border pl-4">
            {events.map((event, index) => (
              <li key={event.id} className="relative">
                <span className={cn("absolute -left-[23px] top-4 size-3 rounded-full ring-4 ring-background", ZONE_STYLE[zone].dot)} />
                <EventItem event={event} position={index + 1} />
              </li>
            ))}
            {!events.length ? <li className="py-3 text-[13px] text-subtle">{filtered ? "Nada com esses filtros." : zone === "now" ? "Nenhuma spec ou tarefa em andamento." : zone === "next" ? "Nada planejado pela frente." : "Nada entregue ainda."}</li> : null}
          </ol>
        </section>
      ))}
    </div>
  );
}

export default function TimelineScreen() {
  const [params, setParams] = useSearchParams();
  const filters = { milestone: params.get("milestone") ?? undefined, release: params.get("release") ?? undefined, spec: params.get("spec") ?? undefined, type: (params.get("type") ?? undefined) as TimelineEvent["type"] | undefined };
  const view = params.get("view") === "list" ? "list" : "lanes";
  const query = useQuery({ queryKey: keys.timeline(filters), queryFn: () => api.timeline(filters) });
  const all = useQuery({ queryKey: keys.timeline({}), queryFn: () => api.timeline() });
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const milestones = all.data?.lanes.filter((lane) => lane.kind === "milestone") ?? [];
  const releases = all.data?.lanes.filter((lane) => lane.kind === "release") ?? [];
  const specs = [...new Map((all.data?.events ?? []).filter((event) => event.spec).map((event) => [event.spec!, event])).keys()].sort();

  return (
    <Page>
      <PageHeader
        title="Linha do tempo"
        description="Do MVP às versões, com tudo casado: o que foi feito, o que está sendo feito e o que vem pela frente."
        actions={<Segmented label="Visão" value={view} onChange={(value) => set("view", value === "lanes" ? "" : value)} options={[{ value: "lanes", label: <><Rows3 /> Faixas</> }, { value: "list", label: <><GalleryVerticalEnd /> Lista</> }]} />}
      />
      <Card className="mb-5 flex flex-wrap items-end gap-3 p-3.5">
        <label className="w-40"><span className="mb-1 block text-[12px] font-medium text-muted">Milestone</span><Select value={filters.milestone ?? ""} onChange={(event) => set("milestone", event.target.value)} aria-label="Filtrar por milestone"><option value="">Todas</option>{milestones.map((lane) => <option key={lane.id} value={lane.id}>{lane.id} {lane.title}</option>)}</Select></label>
        <label className="w-36"><span className="mb-1 block text-[12px] font-medium text-muted">Versão</span><Select value={filters.release ?? ""} onChange={(event) => set("release", event.target.value)} aria-label="Filtrar por versão"><option value="">Todas</option>{releases.map((lane) => <option key={lane.id} value={lane.id}>v{lane.id}</option>)}</Select></label>
        <label className="w-32"><span className="mb-1 block text-[12px] font-medium text-muted">Spec</span><Select value={filters.spec ?? ""} onChange={(event) => set("spec", event.target.value)} aria-label="Filtrar por spec"><option value="">Todas</option>{specs.map((id) => <option key={id} value={id}>{id}</option>)}</Select></label>
        <label className="w-52"><span className="mb-1 block text-[12px] font-medium text-muted">Tipo de evento</span><Select value={filters.type ?? ""} onChange={(event) => set("type", event.target.value)} aria-label="Filtrar por tipo de evento"><option value="">Todos</option>{TIMELINE_EVENT_TYPES.map((type) => <option key={type} value={type}>{TIMELINE_TYPE[type]}</option>)}</Select></label>
        {[...params.keys()].some((key) => key !== "view") ? <button type="button" className="h-9 text-[13px] font-semibold text-primary" onClick={() => setParams(view === "list" ? { view: "list" } : {}, { replace: true })}>Limpar filtros</button> : null}
      </Card>
      <QueryView query={query} isEmpty={(data) => !data.events.length && !data.lanes.length} empty={<EmptyState title="Linha do tempo vazia" body="Ela nasce das specs, do MVP e do changelog. Comece pelo MVP." command="specsfy-interviewer" />}>
        {(data) =>
          view === "lanes" ? (
            <div className="space-y-6">
              <HereMarker here={data.here} />
              <LanesView data={data} />
            </div>
          ) : (
            <ListView data={data} showHere filtered={Object.values(filters).some(Boolean)} />
          )
        }
      </QueryView>
    </Page>
  );
}
