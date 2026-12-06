/** Milestones with progress, the specs inside each one and the backlog waiting. */
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Flag } from "lucide-react";
import { Link } from "react-router";
import { api, keys } from "@/api/client";
import { Page, PageHeader, Reveal } from "@/components/page";
import { EmptyState, QueryView } from "@/components/states";
import { SpecStateBadge } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { formatDate, plural } from "@/lib/utils";

export default function MilestonesScreen() {
  const query = useQuery({ queryKey: keys.milestones, queryFn: api.milestones });
  return (
    <Page>
      <PageHeader title="Milestones" description="Grupos de specs que entregam um resultado. Data aparece só quando você definiu um alvo." />
      <QueryView query={query} isEmpty={(data) => !data.length} empty={<EmptyState title="Nenhuma milestone" body="Monte as milestones a partir do MVP." command="specsfy-milestones" />}>
        {(items) => (
          <div className="grid gap-4 lg:grid-cols-3">
            {items.map((milestone, index) => (
              <Reveal key={milestone.id} index={index}>
                <Card className="flex h-full flex-col p-5">
                  <div className="flex items-center gap-2">
                    <span className="grid size-9 place-items-center rounded-xl bg-primary-soft text-primary"><Flag className="size-4" /></span>
                    <div>
                      <div className="font-mono text-[12px] font-semibold text-subtle">{milestone.id}</div>
                      <h2 className="text-[16px] font-bold leading-tight">{milestone.title}</h2>
                    </div>
                    <span className="ml-auto font-heading text-2xl font-extrabold tabular">{milestone.percent}%</span>
                  </div>
                  <Progress value={milestone.percent} className="mt-4 h-2" tone={milestone.percent === 100 ? "success" : "primary"} label={`Progresso de ${milestone.title}`} />
                  <div className="mt-2 flex flex-wrap gap-x-3 text-[12.5px] text-muted">
                    <span>{milestone.completed_specs} de {plural(milestone.total_specs, "spec concluída", "specs concluídas")}</span>
                    <span>{plural(milestone.backlog_items, "item no backlog", "itens no backlog")}</span>
                  </div>
                  <div className="mt-2">{milestone.due ? <Badge tone="info"><CalendarDays className="size-3" />Alvo {formatDate(milestone.due)}</Badge> : <Badge tone="neutral">Sem data definida</Badge>}</div>
                  <ul className="mt-4 flex-1 divide-y divide-border rounded-xl border border-border">
                    {milestone.specs.map((spec) => (
                      <li key={spec.id}>
                        <Link to={`/specs/${spec.id}`} className="flex items-center gap-2 px-3 py-2 text-[13px] hover:bg-surface-2/70">
                          <span className="font-mono text-[11.5px] text-subtle">{spec.id}</span>
                          <span className="min-w-0 flex-1 truncate font-medium">{spec.title}</span>
                          <SpecStateBadge state={spec.state} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 font-mono text-[11.5px] text-subtle">{milestone.path}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        )}
      </QueryView>
    </Page>
  );
}
