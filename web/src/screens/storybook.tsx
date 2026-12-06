/**
 * Storybook (spec 0034): the Storybook in a frame and the list of components
 * with their stories, missing variants and approval, approved one by one.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Boxes, ExternalLink, RotateCcw, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { api, keys } from "@/api/client";
import type { ApprovalState, StorybookComponent } from "@/api/contract";
import { Page, PageHeader, Reveal } from "@/components/page";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { APPROVAL } from "@/lib/labels";
import { cn, formatRelative, serverUrl } from "@/lib/utils";

function ComponentRow({ component, selected, onSelect }: { component: StorybookComponent; selected: boolean; onSelect: () => void }) {
  const client = useQueryClient();
  const approve = useMutation({
    mutationFn: (revoke: boolean) => api.approveStory({ file: component.file, revoke }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["storybook"] });
      void client.invalidateQueries({ queryKey: ["project"] });
    },
  });
  const info = APPROVAL[component.state];
  return (
    <li className={cn("rounded-xl border bg-surface p-3 transition-colors", selected ? "border-primary ring-2 ring-primary/15" : "border-border")}>
      <button type="button" onClick={onSelect} className="block w-full text-left" disabled={!component.storyId}>
        <div className="flex items-center gap-2">
          <span className="text-[14px] font-bold">{component.name}</span>
          <Badge tone={info.tone} className="ml-auto">{component.state === "approved" ? <BadgeCheck className="size-3" /> : <ShieldAlert className="size-3" />}{info.label}</Badge>
        </div>
        <div className="mt-0.5 truncate font-mono text-[11px] text-subtle">{component.file}</div>
      </button>
      <div className="mt-2 flex flex-wrap gap-1">
        {component.stories.map((story) => <span key={story} className="rounded bg-surface-2 px-1.5 py-px text-[11px] font-medium">{story}</span>)}
        {component.missing.map((story) => <span key={story} className="rounded border border-dashed border-danger/40 px-1.5 py-px text-[11px] text-danger">falta {story}</span>)}
      </div>
      <div className="mt-2.5 flex items-center gap-2 text-[12px] text-subtle">
        {component.spec ? <Link to={`/specs/${component.spec}`} className="font-semibold text-primary">Spec {component.spec}</Link> : <span>sem spec</span>}
        {component.approvedAt ? <span>aprovado {formatRelative(component.approvedAt)} por {component.approvedBy}</span> : null}
        {component.state === "revoked" && component.revokedAt ? <span>revogado {formatRelative(component.revokedAt)} por {component.revokedBy}</span> : null}
        <span className="ml-auto">
          {component.state === "approved" ? (
            <Button size="sm" variant="ghost" onClick={() => approve.mutate(true)} disabled={approve.isPending}><RotateCcw /> Revogar</Button>
          ) : (
            <Button size="sm" onClick={() => approve.mutate(false)} disabled={approve.isPending || !component.story}><BadgeCheck /> Aprovar</Button>
          )}
        </span>
      </div>
      {component.state === "missing-story" ? <code className="mt-2 block rounded bg-surface-2 px-2 py-1 font-mono text-[11.5px]">specsfy storybook scaffold {component.name}</code> : null}
      {approve.isError ? <p className="mt-1.5 text-[12px] text-danger">{(approve.error as Error).message}</p> : null}
    </li>
  );
}

export default function StorybookScreen() {
  const storybook = useQuery({ queryKey: keys.storybook, queryFn: api.storybook });
  const servers = useQuery({ queryKey: keys.servers, queryFn: api.servers });
  const [filter, setFilter] = useState<ApprovalState | "all">("all");
  const [selected, setSelected] = useState<string | null>(null);
  if (storybook.isPending || servers.isPending) return <Page><LoadingState /></Page>;
  if (storybook.isError) return <Page><ErrorState error={storybook.error} onRetry={() => void storybook.refetch()} /></Page>;
  const server = servers.data?.servers.find((item) => item.name === "storybook");
  const components = storybook.data.components;
  const current = components.find((item) => item.file === selected) ?? components.find((item) => item.storyId);
  const visible = filter === "all" ? components : components.filter((item) => item.state === filter);
  const src = server && current?.storyId ? `${serverUrl(server.urls)}?path=/story/${current.storyId}` : null;
  return (
    <Page className="max-w-none">
      <PageHeader
        title="Storybook"
        description="Todo componente com story e aprovação. Mudança no componente ou na story reabre a aprovação, e o gate do Storybook não deixa a spec avançar sem ela."
        meta={(["approved", "pending", "stale", "revoked", "missing-story"] as const).map((state) => <Badge key={state} tone={APPROVAL[state].tone}>{APPROVAL[state].label}: {storybook.data.totals[state]}</Badge>)}
        actions={src ? <Button asChild variant="outline"><a href={src} target="_blank" rel="noreferrer"><ExternalLink /> Abrir o Storybook</a></Button> : null}
      />
      {!components.length ? (
        <EmptyState title="Nenhum componente encontrado" body="Instale o Storybook e escaneie os componentes de resources/js/components." command="specsfy storybook init" icon={<Boxes />} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
          <Reveal>
            <Card className="overflow-hidden">
              {server?.state === "running" && src ? (
                <iframe key={src} title={`Storybook: ${current?.name}`} src={src} className="h-[min(78dvh,820px)] w-full border-0 bg-white" />
              ) : (
                <EmptyState className="m-4" title="Storybook parado" body="Suba o Storybook pelo serve; ele roda como processo filho." command="specsfy serve" />
              )}
            </Card>
          </Reveal>
          <div>
            <div className="mb-3 overflow-x-auto scrollbar-thin">
              <Segmented size="sm" label="Filtrar componentes" value={filter} onChange={setFilter} options={[{ value: "all", label: `Todos ${components.length}` }, { value: "pending", label: "Aguardando" }, { value: "stale", label: "Vencidos" }, { value: "revoked", label: "Revogados" }, { value: "missing-story", label: "Sem story" }, { value: "approved", label: "Aprovados" }]} />
            </div>
            <ul className="space-y-2.5 lg:max-h-[74dvh] lg:overflow-y-auto lg:pr-1 scrollbar-thin">
              {visible.map((component) => <ComponentRow key={component.file} component={component} selected={component.file === current?.file} onSelect={() => setSelected(component.file)} />)}
            </ul>
          </div>
        </div>
      )}
    </Page>
  );
}
