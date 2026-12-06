/**
 * Achados (spec 0042): what the Hermes agents found, with approve (becomes
 * an inbox capture or a comment on the spec) and dismiss (with the reason),
 * filters by state and agent, and the latest checklist runs.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CircleDot, ListChecks, ShieldAlert, X } from "lucide-react";
import { useState } from "react";
import { api, keys } from "@/api/client";
import { FINDING_STATUSES, type Finding, type FindingSeverity, type FindingStatus, type FindingsView } from "@/api/contract";
import { Page, PageHeader, Reveal, Stat } from "@/components/page";
import { EmptyState, QueryView } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { TONE_DOT, type Tone } from "@/lib/labels";
import { cn, formatRelative } from "@/lib/utils";

export const FINDING_STATUS_LABEL: Record<FindingStatus, { label: string; symbol: string; tone: Tone }> = {
  open: { label: "Aberto", symbol: "○", tone: "warning" },
  approved: { label: "Aprovado", symbol: "✓", tone: "success" },
  dismissed: { label: "Descartado", symbol: "×", tone: "neutral" },
  resolved: { label: "Resolvido", symbol: "●", tone: "info" },
};

export const SEVERITY_LABEL: Record<FindingSeverity, { label: string; tone: Tone }> = {
  low: { label: "Baixa", tone: "neutral" },
  medium: { label: "Média", tone: "warning" },
  high: { label: "Alta", tone: "danger" },
  critical: { label: "Crítica", tone: "danger" },
};

function FindingCard({ item, index }: { item: Finding; index: number }) {
  const client = useQueryClient();
  const [reason, setReason] = useState("");
  const [dismissing, setDismissing] = useState(false);
  const patch = useMutation({
    mutationFn: (body: { status: FindingStatus; resolution?: string }) => api.patchFinding(item.id, body),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["findings"] });
      void client.invalidateQueries({ queryKey: ["hermes"] });
      void client.invalidateQueries({ queryKey: ["inbox"] });
      void client.invalidateQueries({ queryKey: ["comments"] });
    },
  });
  const status = FINDING_STATUS_LABEL[item.status];
  const severity = SEVERITY_LABEL[item.severity];
  return (
    <Reveal index={index}>
      <Card className="p-4" data-testid={`finding-${item.id}`}>
        <div className="flex flex-wrap items-start gap-2">
          <Badge tone={status.tone}><span aria-hidden>{status.symbol}</span>{status.label}</Badge>
          <Badge tone={severity.tone}><span className={cn("size-1.5 rounded-full", TONE_DOT[severity.tone])} />{severity.label}</Badge>
          <Badge tone="primary">{item.agent}</Badge>
          {item.spec ? <Badge tone="neutral">spec {item.spec}</Badge> : null}
          <span className="ml-auto font-mono text-[11.5px] text-subtle">{item.id} · {formatRelative(item.createdAt)}</span>
        </div>
        <h2 className="mt-2 text-[15px] font-bold">{item.title}</h2>
        {item.detail ? <p className="mt-1 text-[13px] text-muted">{item.detail}</p> : null}
        {item.evidence.length ? (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {item.evidence.map((place) => <li key={place} className="rounded-md bg-surface-2 px-2 py-0.5 font-mono text-[11.5px] text-muted">{place}</li>)}
          </ul>
        ) : null}
        {item.outcome ? (
          <p className="mt-2 text-[12.5px] text-success">
            {item.outcome.kind === "inbox" ? `Virou captura no inbox: ${item.outcome.ref}` : `Virou comentário na spec ${item.outcome.spec}: ${item.outcome.ref}`}
          </p>
        ) : null}
        {item.resolution ? <p className="mt-1 text-[12.5px] text-subtle">Motivo: {item.resolution}</p> : null}
        {patch.isError ? <p className="mt-2 text-[12.5px] text-danger">{(patch.error as Error).message}</p> : null}
        {item.status === "open" ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <Button size="sm" disabled={patch.isPending} onClick={() => patch.mutate({ status: "approved" })}><Check /> Aprovar</Button>
            {dismissing ? (
              <>
                <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Motivo do descarte" aria-label={`Motivo do descarte de ${item.id}`} className="h-8 max-w-xs flex-1" />
                <Button size="sm" variant="outline" disabled={!reason.trim() || patch.isPending} onClick={() => patch.mutate({ status: "dismissed", resolution: reason.trim() })}>Confirmar descarte</Button>
                <Button size="sm" variant="ghost" onClick={() => setDismissing(false)}>Cancelar</Button>
              </>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setDismissing(true)}><X /> Descartar</Button>
            )}
            <span className="text-[12px] text-subtle">{item.spec ? "Aprovado, vira comentário na spec." : "Aprovado, vira captura no inbox."}</span>
          </div>
        ) : null}
      </Card>
    </Reveal>
  );
}

function Runs({ data }: { data: FindingsView }) {
  if (!data.runs.length) return null;
  return (
    <Card className="mt-5">
      <CardHeader title="Últimas execuções" description="Toda checklist relata, inclusive quando não acha nada." icon={<ListChecks />} />
      <CardBody>
        <ul className="divide-y divide-border text-[13px]">
          {data.runs.slice(0, 8).map((run) => (
            <li key={run.id} className="flex flex-wrap items-center gap-2 py-2">
              <CircleDot className={cn("size-3.5", run.findings ? "text-warning" : "text-success")} />
              <span className="font-medium">{run.agent}</span>
              <span className="text-subtle">{run.checklist === "daily" ? "diária" : run.checklist === "weekly" ? "semanal" : run.checklist}</span>
              <span className="text-subtle">{formatRelative(run.at)}</span>
              <span className="ml-auto">{run.findings ? `${run.findings} ${run.findings === 1 ? "achado" : "achados"}` : "tudo em ordem"} · {run.checked} itens</span>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}

export default function FindingsScreen() {
  const [status, setStatus] = useState<FindingStatus | "">("open");
  const [agent, setAgent] = useState("");
  const query = useQuery({ queryKey: keys.findings({ status, agent }), queryFn: () => api.findings({ status: status || undefined, agent: agent || undefined }) });
  return (
    <Page>
      <PageHeader title="Achados" description="O que os agentes Hermes encontraram. Nada é aplicado sozinho: aprovado, vira captura no inbox ou comentário na spec." />
      <div className="mb-4 flex flex-wrap gap-2">
        <Select value={status} onChange={(event) => setStatus(event.target.value as FindingStatus | "")} aria-label="Filtrar por estado" className="w-44">
          <option value="">Todos os estados</option>
          {FINDING_STATUSES.map((value) => <option key={value} value={value}>{FINDING_STATUS_LABEL[value].label}</option>)}
        </Select>
        <Input value={agent} onChange={(event) => setAgent(event.target.value.trim().toLowerCase())} placeholder="Agente (ex.: seguranca)" aria-label="Filtrar por agente" className="w-56" />
      </div>
      <QueryView
        query={query}
        isEmpty={(data) => !data.items.length && !data.runs.length}
        empty={<EmptyState icon={<ShieldAlert />} title="Nenhum achado" body="Os agentes Hermes ainda não registraram execução. Instale-os e ligue o cron das checklists." command="specsfy hermes install" />}
      >
        {(data) => (
          <>
            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              <Stat label="Abertos" value={data.open} icon={<ShieldAlert />} />
              <Stat label="Nesta lista" value={data.items.length} />
              <Stat label="Execuções" value={data.runs.length} />
            </div>
            {data.items.length ? (
              <div className="grid gap-3">{data.items.map((item, index) => <FindingCard key={item.id} item={item} index={index} />)}</div>
            ) : (
              <EmptyState icon={<Check />} title="Nada por aqui" body="Nenhum achado com esse filtro. As execuções abaixo mostram o que foi conferido." />
            )}
            <Runs data={data} />
          </>
        )}
      </QueryView>
    </Page>
  );
}
