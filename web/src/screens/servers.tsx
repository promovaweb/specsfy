/** Servidores (spec 0030): each server with port, state, addresses, start and stop. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { ExternalLink, Info, Play, Server, Square, Terminal } from "lucide-react";
import { api, keys } from "@/api/client";
import type { ServerStatus } from "@/api/contract";
import { Page, PageHeader, Reveal } from "@/components/page";
import { EmptyState, QueryView } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SERVER, SERVER_STATE, TONE_DOT } from "@/lib/labels";
import { cn, formatRelative, orderedServerUrls } from "@/lib/utils";

function ServerCard({ server, index }: { server: ServerStatus; index: number }) {
  const client = useQueryClient();
  const reduced = useReducedMotion();
  const action = useMutation({
    mutationFn: (kind: "start" | "stop") => (kind === "start" ? api.startServer(server.name) : api.stopServer(server.name)),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["servers"] }),
  });
  const running = server.state === "running";
  return (
    <Reveal index={index}>
      <Card className="flex h-full flex-col overflow-hidden">
        <div className="flex items-start gap-3 p-5">
          <motion.span
            className={cn("grid size-11 place-items-center rounded-2xl", running ? "bg-success-soft text-success" : "bg-surface-2 text-subtle")}
            animate={running && !reduced ? { scale: [1, 1.04, 1] } : undefined}
            transition={{ duration: 2.4, repeat: Infinity }}
          >
            <Server className="size-5" />
          </motion.span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[16px] font-bold">{SERVER[server.name].label}</h2>
              <Badge tone={SERVER_STATE[server.state].tone}><span className={cn("size-1.5 rounded-full", TONE_DOT[SERVER_STATE[server.state].tone])} />{SERVER_STATE[server.state].label}</Badge>
            </div>
            <p className="text-[13px] text-muted">{SERVER[server.name].hint}</p>
          </div>
          <div className="text-right">
            <div className="font-mono text-[22px] font-bold tabular">{server.port ? `:${server.port}` : "—"}</div>
            <div className="text-[11.5px] text-subtle">preferida :{server.preferredPort}</div>
          </div>
        </div>
        <div className="flex-1 space-y-2 border-t border-border px-5 py-4 text-[13px]">
          {orderedServerUrls(server.urls).map((url) => (
            <a key={url} href={url} target="_blank" rel="noreferrer" className={cn("flex items-center gap-2 font-mono text-[12.5px] hover:text-primary", !running && "pointer-events-none text-subtle")}>
              <ExternalLink className="size-3.5 shrink-0" />{url}
            </a>
          ))}
          {server.command ? <div className="flex items-center gap-2 rounded-lg bg-surface-2 px-2.5 py-1.5 font-mono text-[12px] text-muted"><Terminal className="size-3.5" />{server.command}</div> : null}
          {server.message ? <div className="flex items-start gap-2 text-[12.5px] text-warning"><Info className="mt-0.5 size-3.5 shrink-0" />{server.message}</div> : null}
          <div className="flex flex-wrap gap-x-4 text-[12px] text-subtle">
            {server.pid ? <span>PID {server.pid}</span> : null}
            {server.startedAt ? <span>desde {formatRelative(server.startedAt)}</span> : null}
            <span>{server.managed ? "aberto pelo Specsfy" : server.state === "external" ? "processo externo" : "não iniciado"}</span>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-border bg-surface-2/40 px-5 py-3">
          {running ? (
            <Button size="sm" variant="outline" disabled={action.isPending || server.name === "panel" || !server.managed} onClick={() => action.mutate("stop")}><Square /> Parar</Button>
          ) : (
            <Button size="sm" disabled={action.isPending} onClick={() => action.mutate("start")}><Play /> Iniciar</Button>
          )}
        </div>
        {action.isError ? <p className="px-5 pb-3 text-[12.5px] text-danger">{(action.error as Error).message}</p> : null}
      </Card>
    </Reveal>
  );
}

export default function ServersScreen() {
  const query = useQuery({ queryKey: keys.servers, queryFn: api.servers });
  return (
    <Page>
      <PageHeader title="Servidores" description="O Specsfy controla as portas: porta ocupada leva à próxima livre, e ele nunca encerra processo que não abriu. Sem autenticação: uso local e na tailnet." />
      <QueryView query={query} isEmpty={(data) => !data.servers.length} empty={<EmptyState title="Nenhum servidor" body="Suba o painel e os servidores do projeto." command="specsfy serve" />}>
        {(data) => (
          <>
            <div className="grid gap-4 md:grid-cols-2">{data.servers.map((server, index) => <ServerCard key={server.name} server={server} index={index} />)}</div>
            <p className="mt-4 text-[12.5px] text-subtle">Host {data.host} · preferências em .specsfy/servers.json · estado em .specsfy/run/servers.json</p>
          </>
        )}
      </QueryView>
    </Page>
  );
}
