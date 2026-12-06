/**
 * Agentes (spec 0029): who does each kind of work, editable, with the launch
 * command, and the exceptions per spec and task. Spec 0042 adds the Hermes
 * agents of the project with the latest run of each checklist.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, Plus, Save, Terminal, Trash2, Undo2, Users } from "lucide-react";
import { Link } from "react-router";
import { useEffect, useState } from "react";
import { api, keys } from "@/api/client";
import { KNOWN_AGENTS, ROLES, type AgentOverride, type AgentsFile, type Effort, type HermesView, type Role } from "@/api/contract";
import { Page, PageHeader, Reveal } from "@/components/page";
import { QueryView } from "@/components/states";
import { AgentChip } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { ROLE, agentColor, agentLabel } from "@/lib/labels";
import { formatRelative } from "@/lib/utils";

const EFFORTS: Effort[] = ["low", "medium", "high", "xhigh", "max"];
const EFFORT_LABEL: Record<Effort, string> = { low: "Baixo", medium: "Médio", high: "Alto", xhigh: "Muito alto", max: "Máximo" };

function commandFor(agent: string, model: string | null, effort: Effort | null, custom?: string | null): string {
  if (custom) return custom;
  switch (agent) {
    case "claude-code": return `claude --model ${model || "<modelo>"}${effort ? ` --effort ${effort}` : ""}`;
    case "codex": return `codex -m ${model || "<modelo>"}${effort ? ` -c model_reasoning_effort=${effort}` : ""}`;
    case "antigravity-cli": return `agy --model ${model || "<modelo>"}`;
    case "opencode": return "opencode";
    default: return "(defina o comando)";
  }
}

function Editor({ initial, exists }: { initial: AgentsFile; exists: boolean }) {
  const [draft, setDraft] = useState(initial);
  const client = useQueryClient();
  useEffect(() => setDraft(initial), [initial]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const save = useMutation({ mutationFn: () => api.saveAgents({ roles: draft.roles, overrides: draft.overrides }), onSuccess: (data) => client.setQueryData(keys.agents, data) });
  const setRole = (role: Role, patch: Partial<AgentsFile["roles"][Role]>) => setDraft((current) => ({ ...current, roles: { ...current.roles, [role]: { ...current.roles[role], ...patch } } }));
  const setOverride = (index: number, patch: Partial<AgentOverride>) => setDraft((current) => ({ ...current, overrides: current.overrides.map((item, position) => (position === index ? { ...item, ...patch } : item)) }));

  return (
    <>
      <div className="sticky top-14 z-20 -mx-4 mb-4 flex flex-wrap items-center gap-2 border-b border-border bg-background/90 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        {exists ? <Badge tone="neutral">.specsfy/agents.json</Badge> : <Badge tone="warning">Sem agents.json: todo papel usa o agente que está rodando</Badge>}
        {dirty ? <Badge tone="warning">Alterações não gravadas</Badge> : null}
        <div className="ml-auto flex gap-2">
          <Button variant="ghost" size="sm" disabled={!dirty} onClick={() => setDraft(initial)}><Undo2 /> Descartar</Button>
          <Button size="sm" disabled={!dirty || save.isPending} onClick={() => save.mutate()}><Save /> Gravar</Button>
        </div>
      </div>
      {save.isError ? <p className="mb-3 text-[13px] text-danger">{(save.error as Error).message}</p> : null}
      <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {ROLES.map((role, index) => {
          const item = draft.roles[role];
          const known = (KNOWN_AGENTS as readonly string[]).includes(item.agent);
          return (
            <Reveal key={role} index={index}>
              <Card className="h-full p-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl text-[13px] font-bold text-white" style={{ background: agentColor(item.agent) }}>{agentLabel(item.agent).slice(0, 1)}</span>
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-bold">{ROLE[role].label}</h2>
                    <p className="text-[12.5px] text-muted">{ROLE[role].hint}</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <label className="col-span-2 sm:col-span-1">
                    <span className="mb-1 block text-[11.5px] font-medium text-subtle">Agente</span>
                    <Select value={known ? item.agent : "__custom"} onChange={(event) => setRole(role, { agent: event.target.value === "__custom" ? "meu-agente" : event.target.value, command: event.target.value === "__custom" ? "meu-agente --task" : null })} aria-label={`Agente de ${ROLE[role].label}`}>
                      {KNOWN_AGENTS.map((agent) => <option key={agent} value={agent}>{agentLabel(agent)}</option>)}
                      <option value="__custom">Outro…</option>
                    </Select>
                  </label>
                  <label className="col-span-2 sm:col-span-1">
                    <span className="mb-1 block text-[11.5px] font-medium text-subtle">Esforço</span>
                    <Select value={item.effort ?? ""} onChange={(event) => setRole(role, { effort: (event.target.value || null) as Effort | null })} aria-label={`Esforço de ${ROLE[role].label}`}>
                      <option value="">Padrão</option>
                      {EFFORTS.map((effort) => <option key={effort} value={effort}>{EFFORT_LABEL[effort]}</option>)}
                    </Select>
                  </label>
                  <label className="col-span-2">
                    <span className="mb-1 block text-[11.5px] font-medium text-subtle">Modelo (texto livre)</span>
                    <Input value={item.model ?? ""} onChange={(event) => setRole(role, { model: event.target.value || null })} className="font-mono text-[12.5px]" aria-label={`Modelo de ${ROLE[role].label}`} />
                  </label>
                  {!known ? (
                    <>
                      <label className="col-span-2 sm:col-span-1">
                        <span className="mb-1 block text-[11.5px] font-medium text-subtle">Nome do agente</span>
                        <Input value={item.agent} onChange={(event) => setRole(role, { agent: event.target.value })} aria-label="Nome do agente" />
                      </label>
                      <label className="col-span-2 sm:col-span-1">
                        <span className="mb-1 block text-[11.5px] font-medium text-subtle">Comando</span>
                        <Input value={item.command ?? ""} onChange={(event) => setRole(role, { command: event.target.value })} className="font-mono text-[12.5px]" aria-label="Comando do agente" />
                      </label>
                    </>
                  ) : null}
                </div>
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-ink px-2.5 py-1.5 font-mono text-[11.5px] text-ink-foreground">
                  <Terminal className="size-3.5 shrink-0 text-[#37e1d0]" />
                  <span className="truncate">{commandFor(item.agent, item.model, item.effort, item.command)}</span>
                </div>
              </Card>
            </Reveal>
          );
        })}
      </div>
      <Card className="mt-5">
        <CardHeader title="Exceções" description="A exceção da tarefa vence a da spec, que vence o papel." icon={<Users />} action={<Button size="sm" variant="outline" onClick={() => setDraft((current) => ({ ...current, overrides: [...current.overrides, { spec: "0001", task: null, role: "code", agent: "claude-code", model: null }] }))}><Plus /> Exceção</Button>} />
        <CardBody>
          {draft.overrides.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-[13px]">
                <thead className="text-left text-[11.5px] font-semibold uppercase tracking-wide text-subtle">
                  <tr><th className="pb-2">Spec</th><th className="pb-2">Tarefa</th><th className="pb-2">Papel</th><th className="pb-2">Agente</th><th className="pb-2">Modelo</th><th /></tr>
                </thead>
                <tbody>
                  {draft.overrides.map((item, index) => (
                    <tr key={index} className="border-t border-border">
                      <td className="py-2 pr-2"><Input value={item.spec} onChange={(event) => setOverride(index, { spec: event.target.value })} className="w-20 font-mono" aria-label="Spec da exceção" /></td>
                      <td className="py-2 pr-2"><Input value={item.task ?? ""} placeholder="spec inteira" onChange={(event) => setOverride(index, { task: event.target.value || null })} className="w-28 font-mono" aria-label="Tarefa da exceção" /></td>
                      <td className="py-2 pr-2"><Select value={item.role} onChange={(event) => setOverride(index, { role: event.target.value as Role })} aria-label="Papel da exceção">{ROLES.map((role) => <option key={role} value={role}>{ROLE[role].label}</option>)}</Select></td>
                      <td className="py-2 pr-2"><Select value={item.agent} onChange={(event) => setOverride(index, { agent: event.target.value })} aria-label="Agente da exceção">{KNOWN_AGENTS.map((agent) => <option key={agent} value={agent}>{agentLabel(agent)}</option>)}</Select></td>
                      <td className="py-2 pr-2"><Input value={item.model ?? ""} onChange={(event) => setOverride(index, { model: event.target.value || null })} className="font-mono text-[12.5px]" aria-label="Modelo da exceção" /></td>
                      <td className="py-2 text-right"><Button size="icon-sm" variant="ghost" aria-label="Remover exceção" onClick={() => setDraft((current) => ({ ...current, overrides: current.overrides.filter((_, position) => position !== index) }))}><Trash2 /></Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted">Nenhuma exceção: cada tarefa usa o agente do seu papel.</p>
          )}
          <div className="mt-3 flex flex-wrap gap-3">{draft.overrides.map((item, index) => <span key={index} className="text-[12px] text-subtle">{item.spec}{item.task ? `/${item.task}` : ""} → <AgentChip agent={item.agent} model={item.model} /></span>)}</div>
        </CardBody>
      </Card>
    </>
  );
}

function HermesAgents({ data }: { data: HermesView }) {
  const installed = data.agents.filter((agent) => agent.installed).length;
  return (
    <Card className="mt-5" data-testid="hermes-agents">
      <CardHeader
        title="Agentes Hermes"
        description={data.hermes.available ? `Hermes ${data.hermes.version ?? ""} · ${installed} de ${data.agents.length} perfis instalados · framework ${data.frameworkVersion}` : "Hermes não encontrado nesta máquina. Instale o Hermes e rode specsfy hermes install."}
        icon={<Bot />}
        action={<Button size="sm" variant="outline" asChild><Link to="/findings">Ver achados</Link></Button>}
      />
      <CardBody>
        <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {data.agents.map((agent, index) => (
            <Reveal key={agent.name} index={index}>
              <div className="h-full rounded-xl border border-border p-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[14px] font-bold">{agent.title}</h3>
                  {agent.installed ? <Badge tone={agent.outdated ? "warning" : "success"}>{agent.outdated ? `${agent.version} · desatualizado` : agent.version}</Badge> : <Badge tone="neutral">não instalado</Badge>}
                  {agent.openFindings ? <Badge tone="warning">{agent.openFindings} {agent.openFindings === 1 ? "achado" : "achados"}</Badge> : null}
                </div>
                <p className="mt-1 text-[12.5px] text-muted">{agent.description}</p>
                <p className="mt-1 font-mono text-[11.5px] text-subtle">{agent.profile}</p>
                <ul className="mt-2 space-y-1 text-[12.5px]">
                  {agent.checklists.map((checklist) => (
                    <li key={checklist.id} className="flex flex-wrap gap-x-2">
                      <span className="font-medium">{checklist.id === "daily" ? "Diária" : checklist.id === "weekly" ? "Semanal" : checklist.id}</span>
                      <span className="font-mono text-subtle">{checklist.schedule}</span>
                      <span className="text-subtle">
                        {checklist.lastRun ? `última ${formatRelative(checklist.lastRun.at)} · ${checklist.lastRun.findings ? `${checklist.lastRun.findings} achados` : "tudo em ordem"}` : "nunca rodou"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}

export default function AgentsScreen() {
  const query = useQuery({ queryKey: keys.agents, queryFn: api.agents });
  const hermes = useQuery({ queryKey: keys.hermes, queryFn: api.hermes });
  return (
    <Page>
      <PageHeader title="Agentes" description="Qual agente e qual modelo fazem cada tipo de trabalho. O Specsfy informa o comando; quem lança é a skill ou você." />
      <QueryView query={query}>{(data) => <Editor initial={data.file} exists={data.exists} />}</QueryView>
      <QueryView query={hermes}>{(data) => <HermesAgents data={data} />}</QueryView>
    </Page>
  );
}
