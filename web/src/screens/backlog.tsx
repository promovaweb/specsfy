/** Backlog and inbox: list with Markdown preview, and a quick capture form. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Inbox, Layers, Plus, Send } from "lucide-react";
import { useState } from "react";
import { api, keys } from "@/api/client";
import type { BacklogItem, InboxCapture } from "@/api/contract";
import { Markdown } from "@/components/markdown";
import { Page, PageHeader } from "@/components/page";
import { EmptyState, QueryView } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn, formatRelative } from "@/lib/utils";

type Selected = { kind: "backlog"; item: BacklogItem } | { kind: "inbox"; item: InboxCapture } | null;

function CaptureDialog() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const client = useQueryClient();
  const capture = useMutation({
    mutationFn: api.capture,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["inbox"] });
      setOpen(false);
      setTitle("");
      setText("");
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus /> Capturar ideia</Button>
      </DialogTrigger>
      <DialogContent title="Capturar no inbox" description="Grava specs/inbox/<data>-<slug>.md, sem perguntas. A skill de backlog trata depois.">
        <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); capture.mutate({ title, text }); }}>
          <div>
            <Label htmlFor="capture-title">Título</Label>
            <Input id="capture-title" autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ex.: confirmar presença por áudio" />
          </div>
          <div>
            <Label htmlFor="capture-text">O que foi pedido</Label>
            <Textarea id="capture-text" value={text} onChange={(event) => setText(event.target.value)} rows={5} placeholder="Cole o pedido como veio." />
          </div>
          {capture.isError ? <p className="text-[12.5px] text-danger">{(capture.error as Error).message}</p> : null}
          <div className="flex justify-end"><Button type="submit" disabled={!title.trim() || capture.isPending}><Send /> Capturar</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Preview({ selected }: { selected: Selected }) {
  if (!selected) return <EmptyState className="h-full" title="Escolha um item" body="A prévia do Markdown aparece aqui." icon={<Layers />} />;
  const content = selected.kind === "backlog" ? selected.item.content : `# ${selected.item.name.replace(/\.md$/, "")}\n\n${selected.item.content}`;
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-[12px] text-subtle">
        <span className="font-mono">{selected.item.path}</span>
        <Badge tone={selected.kind === "backlog" ? "primary" : selected.item.processed ? "success" : "warning"}>{selected.item.status}</Badge>
      </div>
      <Markdown content={content} />
    </Card>
  );
}

export default function BacklogScreen() {
  const backlog = useQuery({ queryKey: keys.backlog, queryFn: api.backlog });
  const inbox = useQuery({ queryKey: keys.inbox, queryFn: api.inbox });
  const [selected, setSelected] = useState<Selected>(null);
  const pending = inbox.data?.filter((item) => !item.processed).length ?? 0;
  return (
    <Page>
      <PageHeader title="Backlog e inbox" description="Ideias capturadas, itens escolhidos para refinamento e o que já virou spec." actions={<CaptureDialog />} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <Tabs defaultValue="backlog">
          <TabsList className="mb-3">
            <TabsTrigger value="backlog"><Layers /> Backlog <span className="rounded-full bg-surface-2 px-1.5 text-[11px] tabular">{backlog.data?.length ?? 0}</span></TabsTrigger>
            <TabsTrigger value="inbox"><Inbox /> Inbox {pending ? <span className="rounded-full bg-warning-soft px-1.5 text-[11px] font-semibold tabular text-warning">{pending}</span> : null}</TabsTrigger>
          </TabsList>
          <TabsContent value="backlog">
            <QueryView query={backlog} isEmpty={(data) => !data.length} empty={<EmptyState title="Backlog vazio" body="Processe as capturas do inbox para montar o backlog." command="specsfy-02-backlog" />}>
              {(items) => (
                <ul className="space-y-2">
                  {items.map((item) => (
                    <li key={item.identifier}>
                      <button type="button" onClick={() => setSelected({ kind: "backlog", item })} className={cn("w-full rounded-xl border bg-surface p-3.5 text-left transition-colors hover:border-border-strong", selected?.kind === "backlog" && selected.item.identifier === item.identifier ? "border-primary ring-2 ring-primary/15" : "border-border")}>
                        <div className="flex items-center gap-2 text-[12px]">
                          <span className="font-mono font-semibold text-subtle">{item.identifier}</span>
                          <Badge tone={item.status === "Refining" ? "accent" : "neutral"}>{item.status}</Badge>
                          {item.milestone ? <Badge tone="primary">{item.milestone}</Badge> : null}
                        </div>
                        <div className="mt-1 text-[14px] font-semibold">{item.title}</div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </QueryView>
          </TabsContent>
          <TabsContent value="inbox">
            <QueryView query={inbox} isEmpty={(data) => !data.length} empty={<EmptyState title="Inbox vazio" body="Capture uma ideia pelo botão ou pela skill de inbox." command="specsfy-01-inbox" />}>
              {(items) => (
                <ul className="space-y-2">
                  {items.map((item) => (
                    <li key={item.path}>
                      <button type="button" onClick={() => setSelected({ kind: "inbox", item })} className={cn("w-full rounded-xl border bg-surface p-3.5 text-left transition-colors hover:border-border-strong", item.processed && "opacity-70", selected?.kind === "inbox" && selected.item.path === item.path ? "border-primary ring-2 ring-primary/15" : "border-border")}>
                        <div className="flex items-center gap-2 text-[12px]">
                          <Badge tone={item.processed ? "success" : "warning"}>{item.status}</Badge>
                          <span className="ml-auto text-subtle">{formatRelative(item.capturedAt)}</span>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-[13.5px]">{item.content}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </QueryView>
          </TabsContent>
        </Tabs>
        <div className="lg:sticky lg:top-20 lg:self-start"><Preview selected={selected} /></div>
      </div>
    </Page>
  );
}
