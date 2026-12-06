/**
 * Versões (spec 0040): the Não lançado block with the suggested SemVer and
 * the version cut, planned versions with their target (or none), and each
 * released version with its changelog items, specs, milestones and time.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, CheckCircle2, GitBranch, Package, RefreshCcw, Scissors, Tag, Timer, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { api, keys } from "@/api/client";
import { CHANGE_TYPES, type ReleaseView, type ReleasesView } from "@/api/contract";
import { Page, PageHeader, Reveal } from "@/components/page";
import { EmptyState, QueryView } from "@/components/states";
import { SpecStateBadge } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { CHANGE_TYPE, releaseReason } from "@/lib/labels";
import { cn, formatDate, formatDuration, plural } from "@/lib/utils";

function Items({ release }: { release: ReleaseView }) {
  if (!release.items.length) return <p className="text-[13px] text-subtle">Nenhum item ainda.</p>;
  return (
    <div className="space-y-3">
      {CHANGE_TYPES.filter((type) => release.byType[type]).map((type) => (
        <div key={type}>
          <Badge tone={CHANGE_TYPE[type].tone} className="mb-1.5">{CHANGE_TYPE[type].label} · {release.byType[type]}</Badge>
          <ul className="space-y-1">
            {release.items.filter((item) => item.type === type).map((item) => (
              <li key={item.id} className="flex items-start gap-2 text-[13.5px]">
                <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-subtle" />
                <span className="min-w-0 flex-1">{item.text}</span>
                {item.spec ? <Link to={`/specs/${item.spec}`} className="shrink-0 font-mono text-[11.5px] text-subtle hover:text-primary">{item.spec}</Link> : null}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function SpecsOf({ release }: { release: ReleaseView }) {
  if (!release.specs.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {release.specs.map((spec) => (
        <li key={spec.id}>
          <Link to={`/specs/${spec.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2 py-1 text-[12px] hover:border-border-strong">
            <span className="font-mono font-semibold">{spec.id}</span>
            <span className="max-w-[160px] truncate">{spec.title}</span>
            <SpecStateBadge state={spec.state} className="py-0" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function CutDialog({ view }: { view: ReleasesView }) {
  const [open, setOpen] = useState(false);
  const [version, setVersion] = useState(view.suggested?.version ?? "");
  const [summary, setSummary] = useState("");
  const [tag, setTag] = useState(true);
  const client = useQueryClient();
  const cut = useMutation({
    mutationFn: () => api.cutRelease({ version: version || undefined, summary: summary || undefined, tag }),
    onSuccess: () => {
      for (const key of ["releases", "changelog", "timeline", "project"]) void client.invalidateQueries({ queryKey: [key] });
      setOpen(false);
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={!view.suggested}><Scissors /> Cortar versão</Button>
      </DialogTrigger>
      <DialogContent title="Cortar versão" description={`Move os itens de Não lançado para a versão, grava a data e atualiza ${view.versionFile ?? "o arquivo de versão"}. O Specsfy não faz push nem publica.`}>
        <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); cut.mutate(); }}>
          <div>
            <Label htmlFor="cut-version">Versão</Label>
            <Input id="cut-version" value={version} onChange={(event) => setVersion(event.target.value)} className="font-mono" />
            {view.suggested ? <p className="mt-1 text-[12px] text-muted">Sugestão: <strong>{view.suggested.version}</strong> ({view.suggested.bump}) · {releaseReason(view.suggested)}</p> : null}
          </div>
          <div>
            <Label htmlFor="cut-summary">Resumo (opcional)</Label>
            <Input id="cut-summary" value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="Ex.: cadastro de clientes completo" />
          </div>
          <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={tag} onChange={(event) => setTag(event.target.checked)} className="accent-[var(--primary)]" /> Criar a tag Git local v{version || "…"}</label>
          {cut.isError ? <p className="text-[12.5px] text-danger">{(cut.error as Error).message}</p> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={cut.isPending}><Scissors /> Cortar {version}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReleaseCard({ release, index }: { release: ReleaseView; index: number }) {
  const released = release.status === "released";
  return (
    <Reveal index={index}>
      <Card id={release.version ? `v${release.version}` : undefined} className={cn("scroll-mt-24 overflow-hidden", !released && "border-dashed")}>
        <div className="grid gap-0 md:grid-cols-[220px_minmax(0,1fr)]">
          <div className={cn("border-b border-border p-5 md:border-b-0 md:border-r", released ? "bg-surface-2/50" : "bg-surface")}>
            <div className="flex items-center gap-2">
              <Package className={cn("size-5", released ? "text-primary" : "text-subtle")} />
              <span className="font-heading text-[22px] font-extrabold">v{release.version}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {released ? <Badge tone="success"><CheckCircle2 className="size-3" />Lançada</Badge> : <Badge tone="neutral">Planejada</Badge>}
              {release.tag ? <Badge tone="neutral"><Tag className="size-3" />{release.tag}</Badge> : null}
            </div>
            <dl className="mt-3 space-y-1 text-[12.5px] text-muted">
              <div className="flex items-center gap-1.5"><CalendarDays className="size-3.5" />{released ? formatDate(release.date) : release.target ? `Alvo ${formatDate(release.target)}` : "Sem data definida"}</div>
              <div className="flex items-center gap-1.5"><Timer className="size-3.5" />{formatDuration(release.seconds, { short: true })} nas specs</div>
              {release.milestones.length ? <div className="flex items-center gap-1.5"><GitBranch className="size-3.5" />{release.milestones.join(", ")}</div> : null}
            </dl>
          </div>
          <div className="space-y-4 p-5">
            {release.summary ? <p className="text-[14.5px] font-semibold">{release.summary}</p> : null}
            {released || release.items.length ? <Items release={release} /> : <p className="text-[13px] text-muted">Os itens entram aqui no corte, a partir de Não lançado.</p>}
            <SpecsOf release={release} />
          </div>
        </div>
      </Card>
    </Reveal>
  );
}

export default function ReleasesScreen() {
  const query = useQuery({ queryKey: keys.releases, queryFn: api.releases });
  return (
    <Page>
      <QueryView query={query} isEmpty={(data) => !data.releases.length} empty={<><PageHeader title="Versões" /><EmptyState title="Sem changelog ainda" body="O changelog nasce quando a primeira spec é entregue. Para um CHANGELOG.md que já existe, importe." command="specsfy changelog import" /></>}>
        {(data) => {
          const unreleased = data.releases.find((release) => release.status === "unreleased");
          const planned = data.releases.filter((release) => release.status === "planned");
          const released = data.releases.filter((release) => release.status === "released");
          return (
            <>
              <PageHeader
                title="Versões"
                description="CHANGELOG.md e changelog.json andam juntos. Cada versão mostra o que entrou, as specs e o tempo."
                meta={
                  <>
                    <Badge tone="primary">Atual: {data.current ? `v${data.current}` : "nenhuma"}</Badge>
                    <Badge tone="neutral">Arquivo de versão: {data.versionFile ?? "—"}</Badge>
                    {data.inSync ? <Badge tone="success"><RefreshCcw className="size-3" />CHANGELOG.md sincronizado</Badge> : <Badge tone="danger"><TriangleAlert className="size-3" />Divergente: rode specsfy changelog check</Badge>}
                  </>
                }
                actions={<CutDialog key={data.suggested?.version ?? "none"} view={data} />}
              />
              {unreleased ? (
                <Card className="relative mb-6 overflow-hidden border-accent/30">
                  <div aria-hidden className="bg-grid absolute inset-0 opacity-50 [mask-image:linear-gradient(90deg,black,transparent_60%)]" />
                  <div className="relative p-5">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-heading text-lg font-extrabold">Não lançado</h2>
                      <Badge tone="accent">{plural(unreleased.items.length, "item", "itens")}</Badge>
                      {data.suggested ? <span className="text-[13px] text-muted">Próxima sugerida: <strong className="font-mono text-foreground">v{data.suggested.version}</strong> ({data.suggested.bump}) · {releaseReason(data.suggested)}</span> : null}
                    </div>
                    <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
                      <Items release={unreleased} />
                      <div className="space-y-2">
                        <div className="text-[12px] font-semibold uppercase tracking-wide text-subtle">Specs envolvidas</div>
                        <SpecsOf release={unreleased} />
                        {!unreleased.specs.length ? <p className="text-[13px] text-subtle">Nenhuma ainda. A skill specsfy-changelog escreve aqui quando uma spec é entregue.</p> : null}
                      </div>
                    </div>
                  </div>
                </Card>
              ) : null}
              {planned.length ? (
                <section className="mb-6 space-y-3" aria-labelledby="planejadas">
                  <h2 id="planejadas" className="font-heading text-[16px] font-bold">Planejadas</h2>
                  {planned.map((release, index) => <ReleaseCard key={release.version} release={release} index={index} />)}
                </section>
              ) : null}
              <section className="space-y-3" aria-labelledby="lancadas">
                <h2 id="lancadas" className="font-heading text-[16px] font-bold">Lançadas</h2>
                {released.length ? released.map((release, index) => <ReleaseCard key={release.version} release={release} index={index} />) : <p className="text-sm text-muted">Nenhuma versão lançada ainda.</p>}
              </section>
            </>
          );
        }}
      </QueryView>
    </Page>
  );
}
