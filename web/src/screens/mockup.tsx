/**
 * Mockup (specs 0033 and 0035): the mockup in a frame with the viewport
 * picker (1920, 1366, 820, 717, 344, 390), route, variant and theme; the
 * list of suggestions with their state; and the Comparar mode, with mockup
 * and app side by side in the same route and synced scrolling, next to the
 * real comparison of `specsfy compare` (`GET /compare`, `POST /compare`):
 * each route equal or different, with the keys that diverge.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckCheck, Columns2, ExternalLink, GitCompareArrows, Laptop, Monitor, MousePointerClick, RotateCw, Smartphone, Tablet, X } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Link } from "react-router";
import { api, keys } from "@/api/client";
import { FEEDBACK_STATUSES, VIEWPORTS, type Feedback, type FeedbackStatus, type RouteComparison, type ViewportName } from "@/api/contract";
import { Page, PageHeader } from "@/components/page";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { COMPARE_STATUS, DIFFERENCE_KIND, FEEDBACK_KIND, FEEDBACK_STATUS } from "@/lib/labels";
import { cn, formatRelative, plural, serverUrl } from "@/lib/utils";

const VIEWPORT_ICON: Record<ViewportName, typeof Monitor> = { "full-hd": Monitor, notebook: Laptop, tablet: Tablet, "foldable-open": Tablet, "foldable-closed": Smartphone, phone: Smartphone };

/** Width of the element, observed. */
function useWidth(ref: RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.clientWidth);
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

/** A device frame scaled down to fit its column. */
function DeviceFrame({ src, viewport, title, frameRef, label }: { src: string; viewport: (typeof VIEWPORTS)[number]; title: string; frameRef?: RefObject<HTMLIFrameElement | null>; label?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const width = useWidth(box);
  const reduced = useReducedMotion();
  const scale = width ? Math.min(1, (width - 2) / viewport.width) : 1;
  const height = Math.min(viewport.height, 900);
  return (
    <div ref={box} className="min-w-0">
      {label ? <div className="mb-1.5 flex items-center gap-2 text-[12px] font-semibold text-muted">{label}</div> : null}
      <motion.div layout={!reduced} className="mx-auto overflow-hidden rounded-xl border border-border-strong bg-surface shadow-card" style={{ width: viewport.width * scale + 2, height: height * scale + 30 }}>
        <div className="flex h-[28px] items-center gap-1.5 border-b border-border bg-surface-2 px-2.5">
          <span className="size-2 rounded-full bg-danger/60" /><span className="size-2 rounded-full bg-warning/60" /><span className="size-2 rounded-full bg-success/60" />
          <span className="ml-2 truncate font-mono text-[10.5px] text-subtle">{viewport.width}×{viewport.height} · {Math.round(scale * 100)}%</span>
        </div>
        <iframe ref={frameRef} title={title} src={src} className="origin-top-left border-0 bg-white" style={{ width: viewport.width, height, transform: `scale(${scale})` }} />
      </motion.div>
    </div>
  );
}

function SuggestionList({ items }: { items: Feedback[] }) {
  const [filter, setFilter] = useState<FeedbackStatus | "all">("open");
  const client = useQueryClient();
  const patch = useMutation({
    mutationFn: ({ id, ...body }: { id: string; status: FeedbackStatus; resolution?: string }) => api.patchFeedback(id, body),
    onSuccess: () => {
      for (const key of ["feedback", "project", "spec"]) void client.invalidateQueries({ queryKey: [key] });
    },
  });
  const reduced = useReducedMotion();
  const visible = filter === "all" ? items : items.filter((item) => item.status === filter);
  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="Sugestões" description="Recolhidas pela barra flutuante; cada uma vira uma tarefa R na spec" icon={<MousePointerClick />} />
      <div className="overflow-x-auto px-5 pb-3 scrollbar-thin">
        <Segmented size="sm" label="Filtrar sugestões" value={filter} onChange={setFilter} options={[{ value: "all", label: <>Todas <span className="text-subtle">{items.length}</span></> }, ...FEEDBACK_STATUSES.map((status) => ({ value: status, label: <>{FEEDBACK_STATUS[status].label} <span className="text-subtle">{items.filter((item) => item.status === status).length}</span></> }))]} />
      </div>
      <CardBody className="flex-1 overflow-y-auto scrollbar-thin lg:max-h-[640px]">
        {visible.length ? (
          <ul className="space-y-2.5">
            <AnimatePresence initial={false}>
              {visible.map((item) => (
                <motion.li key={item.id} layout={!reduced} initial={reduced ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="rounded-xl border border-border p-3">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                    <Badge tone={FEEDBACK_STATUS[item.status].tone}>{FEEDBACK_STATUS[item.status].label}</Badge>
                    <Badge tone="neutral">{FEEDBACK_KIND[item.kind]}</Badge>
                    {item.source === "app" ? <Badge tone="info">aplicação</Badge> : null}
                    <span className="ml-auto text-subtle">{formatRelative(item.createdAt)}</span>
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-snug">{item.text}</p>
                  <div className="mt-1.5 flex flex-wrap gap-x-2 font-mono text-[11px] text-subtle">
                    <span>{item.route}</span>{item.viewport ? <span>{item.viewport.width}px</span> : null}{item.variant ? <span>{item.variant}</span> : null}{item.target?.component ? <span>{item.target.component}</span> : null}
                  </div>
                  {item.resolution ? <p className="mt-1.5 text-[12px] text-muted">{item.resolution}</p> : null}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {item.spec ? <Link to={`/specs/${item.spec}`} className="text-[12px] font-semibold text-primary">Spec {item.spec}{item.task ? ` · ${item.task}` : ""}</Link> : null}
                    <span className="ml-auto flex gap-1">
                      {item.status === "open" ? <Button size="sm" variant="ghost" onClick={() => patch.mutate({ id: item.id, status: "planned" })}>Planejar</Button> : null}
                      {item.status === "planned" ? <Button size="sm" variant="ghost" onClick={() => patch.mutate({ id: item.id, status: "applied", resolution: "Aplicada pelo painel" })}><CheckCheck /> Aplicada</Button> : null}
                      {item.status === "open" || item.status === "planned" ? <Button size="sm" variant="ghost" onClick={() => { const reason = window.prompt("Motivo do descarte"); if (reason) patch.mutate({ id: item.id, status: "dismissed", resolution: reason }); }}><X /> Descartar</Button> : null}
                      {item.status === "applied" || item.status === "dismissed" ? <Button size="sm" variant="ghost" onClick={() => patch.mutate({ id: item.id, status: "open" })}><RotateCw /> Reabrir</Button> : null}
                    </span>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <p className="py-6 text-center text-[13px] text-muted">{items.length ? "Nada nesse estado." : "Nenhuma sugestão ainda. Ligue o modo de sugestão na barra do mockup e clique num elemento."}</p>
        )}
      </CardBody>
    </Card>
  );
}

/** Real comparison of the routes (spec 0035): last result of each route, a button to compare again and the diverging keys. */
function ComparePanel({ paths, current, onSelect }: { paths: string[]; current: string | undefined; onSelect: (path: string) => void }) {
  const client = useQueryClient();
  const last = useQuery({ queryKey: keys.compare, queryFn: api.lastCompare });
  const run = useMutation({
    mutationFn: () => api.compare({}),
    onSuccess: () => void client.invalidateQueries({ queryKey: keys.compare }),
  });
  const reduced = useReducedMotion();
  const byPath = new Map<string, RouteComparison>((last.data?.routes ?? []).map((item) => [item.path, item]));
  const counts = last.data?.counts;
  return (
    <Card className="flex h-full flex-col" aria-label="Comparação com a aplicação">
      <CardHeader
        title="Comparação por dado"
        description={last.data?.updatedAt ? `specsfy compare · ${formatRelative(last.data.updatedAt)}` : "specsfy compare: rota, página e chaves dos dados"}
        icon={<GitCompareArrows />}
      />
      <div className="flex flex-wrap items-center gap-2 px-5 pb-3">
        <Button size="sm" variant="accent" onClick={() => run.mutate()} disabled={run.isPending}><RotateCw className={run.isPending && !reduced ? "animate-spin" : undefined} /> {run.isPending ? "Comparando…" : "Comparar agora"}</Button>
        {counts ? (
          <span className="flex flex-wrap gap-1.5 text-[11.5px]">
            {(["match", "different", "skipped", "error"] as const).filter((status) => counts[status]).map((status) => (
              <Badge key={status} tone={COMPARE_STATUS[status].tone}>{COMPARE_STATUS[status].symbol} {counts[status]} {COMPARE_STATUS[status].label.toLowerCase()}</Badge>
            ))}
          </span>
        ) : null}
      </div>
      {run.isError ? <p role="alert" className="mx-5 mb-3 rounded-lg border border-danger/25 bg-danger-soft px-3 py-2 text-[12.5px] text-danger">{run.error.message}</p> : null}
      <CardBody className="flex-1 overflow-y-auto scrollbar-thin lg:max-h-[640px]">
        {last.isPending ? <LoadingState /> : last.isError ? <ErrorState error={last.error} onRetry={() => void last.refetch()} /> : (
          <ul className="space-y-2">
            {paths.map((path) => {
              const item = byPath.get(path);
              const status = item ? COMPARE_STATUS[item.status] : null;
              return (
                <motion.li key={path} layout={!reduced} className={cn("rounded-xl border p-2.5", path === current ? "border-primary/40 bg-primary-soft/40" : "border-border")}>
                  <button type="button" className="flex w-full items-center gap-2 text-left" onClick={() => onSelect(path)} aria-current={path === current}>
                    <span className="truncate font-mono text-[12.5px] font-semibold">{path}</span>
                    <span className="ml-auto">{status ? <Badge tone={status.tone}>{status.symbol} {status.label}</Badge> : <Badge tone="neutral">○ Não comparada</Badge>}</span>
                  </button>
                  {item?.differences.length ? (
                    <ul className="mt-2 space-y-1 font-mono text-[11.5px]" aria-label={`Chaves que divergem em ${path}`}>
                      {item.differences.map((difference) => (
                        <li key={`${difference.kind}-${difference.key}`} className="flex flex-wrap gap-x-2">
                          <span className="text-danger">{DIFFERENCE_KIND[difference.kind]}</span>
                          <span className="font-semibold">{difference.key}</span>
                          <span className="text-subtle">esperado {difference.expected.join(" | ") || "-"} · veio {difference.actual.join(" | ") || "-"}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {item?.reason ? <p className="mt-1.5 text-[12px] text-muted">{item.reason}</p> : null}
                  {item && item.page.actual && item.page.actual !== item.page.expected ? <p className="mt-1.5 text-[12px] text-muted">Página {item.page.actual}, esperada {item.page.expected}</p> : null}
                </motion.li>
              );
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

/** Keeps the scroll of two same-origin frames in step. */
function useSyncedScroll(a: RefObject<HTMLIFrameElement | null>, b: RefObject<HTMLIFrameElement | null>, enabled: boolean, deps: unknown[]) {
  useEffect(() => {
    if (!enabled) return;
    let lock = false;
    const cleanups: Array<() => void> = [];
    const attach = () => {
      cleanups.splice(0).forEach((fn) => fn());
      const wa = a.current?.contentWindow;
      const wb = b.current?.contentWindow;
      if (!wa || !wb) return;
      const link = (from: Window, to: Window) => {
        const handler = () => {
          if (lock) return;
          lock = true;
          const max = from.document.documentElement.scrollHeight - from.innerHeight || 1;
          const ratio = from.scrollY / max;
          to.scrollTo(0, ratio * (to.document.documentElement.scrollHeight - to.innerHeight));
          requestAnimationFrame(() => (lock = false));
        };
        try {
          from.addEventListener("scroll", handler);
          cleanups.push(() => from.removeEventListener("scroll", handler));
        } catch {
          /* cross-origin frame: no sync */
        }
      };
      link(wa, wb);
      link(wb, wa);
    };
    const frames = [a.current, b.current].filter(Boolean) as HTMLIFrameElement[];
    frames.forEach((frame) => frame.addEventListener("load", attach));
    attach();
    return () => {
      frames.forEach((frame) => frame.removeEventListener("load", attach));
      cleanups.forEach((fn) => fn());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);
}

export default function MockupScreen() {
  const servers = useQuery({ queryKey: keys.servers, queryFn: api.servers });
  const routes = useQuery({ queryKey: keys.mockupRoutes, queryFn: api.mockupRoutes });
  const feedback = useQuery({ queryKey: keys.feedback({}), queryFn: () => api.feedback() });
  const [viewportName, setViewportName] = useState<ViewportName>("notebook");
  const [route, setRoute] = useState<string | null>(null);
  const [variant, setVariant] = useState("default");
  const [dark, setDark] = useState(false);
  const [compare, setCompare] = useState(false);
  const [reload, setReload] = useState(0);
  const left = useRef<HTMLIFrameElement>(null);
  const right = useRef<HTMLIFrameElement>(null);
  useSyncedScroll(left, right, compare, [route, variant, viewportName, dark, reload]);

  useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (event.data?.type === "specsfy:viewport" && VIEWPORTS.some((item) => item.name === event.data.name)) setViewportName(event.data.name);
    };
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, []);

  if (servers.isPending || routes.isPending) return <Page><LoadingState /></Page>;
  if (servers.isError) return <Page><ErrorState error={servers.error} onRetry={() => void servers.refetch()} /></Page>;
  if (routes.isError) return <Page><ErrorState error={routes.error} onRetry={() => void routes.refetch()} /></Page>;
  const mockup = servers.data.servers.find((server) => server.name === "mockup");
  const app = servers.data.servers.find((server) => server.name === "app");
  const current = routes.data.routes.find((item) => item.path === route) ?? routes.data.routes[0];
  const viewport = VIEWPORTS.find((item) => item.name === viewportName)!;
  const base = (url: string | undefined) => (url ?? "").replace(/\/$/, "");
  const query = `?variant=${variant}${dark ? "&theme=dark" : ""}&r=${reload}`;
  const mockupSrc = mockup ? `${base(serverUrl(mockup.urls))}${current?.path ?? "/"}${query}` : "";
  const appSrc = app ? `${base(serverUrl(app.urls))}${current?.path ?? "/"}${query}` : "";
  const items = feedback.data ?? [];

  return (
    <Page className="max-w-none">
      <PageHeader
        title="Mockup"
        description={`Páginas Inertia reais com dados falsos (semente ${routes.data.seed}). Cada resolução é conferida no frame; as sugestões voltam para a spec.`}
        actions={
          <>
            <Button variant={compare ? "accent" : "outline"} onClick={() => setCompare(!compare)} aria-pressed={compare}><Columns2 /> {compare ? "Sair do Comparar" : "Comparar com a aplicação"}</Button>
            {mockup?.state === "running" ? <Button asChild variant="ghost"><a href={mockupSrc} target="_blank" rel="noreferrer"><ExternalLink /> Abrir</a></Button> : null}
          </>
        }
      />
      {!mockup || mockup.state !== "running" ? (
        <EmptyState title="O mockup não está rodando" body="Crie o mockup e suba os servidores do projeto." command={mockup ? "specsfy serve" : "specsfy mockup init"} />
      ) : !routes.data.routes.length ? (
        <EmptyState title="Mockup sem rotas" body="Declare as rotas, páginas e dados falsos em mockup/routes.json." command="specsfy mockup check" />
      ) : (
        <div className={cn("grid gap-5", compare ? "2xl:grid-cols-[minmax(0,1fr)_400px]" : "2xl:grid-cols-[minmax(0,1fr)_380px] lg:grid-cols-[minmax(0,1fr)_340px]")}>
          <div className="min-w-0 space-y-3">
            <Card className="flex flex-wrap items-center gap-3 p-3">
              <div className="overflow-x-auto scrollbar-thin">
                <Segmented
                  size="sm"
                  label="Resolução do frame"
                  value={viewportName}
                  onChange={setViewportName}
                  options={VIEWPORTS.map((item) => {
                    const Icon = VIEWPORT_ICON[item.name];
                    return { value: item.name, title: `${item.label} (${item.width} px)`, label: <><Icon />{item.width}</> };
                  })}
                />
              </div>
              <Select value={current?.path} onChange={(event) => { setRoute(event.target.value); setVariant("default"); }} className="h-8 w-auto min-w-48 text-[13px]" aria-label="Rota">
                {routes.data.routes.map((item) => <option key={item.path} value={item.path}>{item.path} · {item.page}</option>)}
              </Select>
              <Select value={variant} onChange={(event) => setVariant(event.target.value)} className="h-8 w-auto text-[13px]" aria-label="Variação dos dados">
                {(current?.variants ?? ["default"]).map((item) => <option key={item} value={item}>{{ default: "Padrão", empty: "Vazio", many: "Muitos itens", error: "Erro", loading: "Carregando" }[item] ?? item}</option>)}
              </Select>
              <Segmented size="sm" label="Tema do mockup" value={dark ? "dark" : "light"} onChange={(value) => setDark(value === "dark")} options={[{ value: "light", label: "Claro" }, { value: "dark", label: "Escuro" }]} />
              <Button size="icon-sm" variant="ghost" aria-label="Recarregar o frame" onClick={() => setReload((value) => value + 1)}><RotateCw /></Button>
              <span className="ml-auto text-[12px] text-subtle">{viewport.label} · {plural(items.filter((item) => item.route === current?.path && item.status === "open").length, "sugestão aberta", "sugestões abertas")} nesta rota</span>
            </Card>
            {compare ? (
              <div className="grid gap-4 xl:grid-cols-2">
                <DeviceFrame src={mockupSrc} viewport={viewport} title="Mockup" frameRef={left} label="Mockup · dados falsos" />
                {app && (app.state === "running" || app.urls.length) ? (
                  <DeviceFrame src={appSrc} viewport={viewport} title="Aplicação" frameRef={right} label={`Aplicação · ${app.state === "running" ? "rodando" : "fase back-end ainda não começou: frame de referência"}`} />
                ) : (
                  <EmptyState title="Aplicação fora do ar" body="O modo Comparar usa a aplicação Laravel. Configure a URL ou o comando em servers.json." command="specsfy serve" />
                )}
                <p className="text-[12px] text-subtle xl:col-span-2">Rolagem sincronizada entre os dois frames. A barra de sugestão funciona nos dois; a sugestão feita na aplicação grava source: app.</p>
              </div>
            ) : (
              <DeviceFrame key={viewportName} src={mockupSrc} viewport={viewport} title={`Mockup em ${viewport.width} px`} frameRef={left} />
            )}
          </div>
          {!compare ? <SuggestionList items={items} /> : (
            <div className="grid content-start gap-4 lg:grid-cols-2 2xl:grid-cols-1">
              <ComparePanel paths={routes.data.routes.map((item) => item.path)} current={current?.path} onSelect={(path) => { setRoute(path); setVariant("default"); }} />
              <SuggestionList items={items.filter((item) => item.route === current?.path)} />
            </div>
          )}
        </div>
      )}
    </Page>
  );
}
