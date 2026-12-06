/**
 * Arquivos: tree of the editable Markdown and JSON, rendered view (with
 * comments, spec 0039), and a CodeMirror editor with live preview. Saving
 * sends the etag read; a file changed on disk meanwhile returns a conflict
 * and the screen shows both versions. A change on disk during editing is
 * announced before saving.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { markdown as markdownLang } from "@codemirror/lang-markdown";
import { json as jsonLang } from "@codemirror/lang-json";
import { EditorView } from "@codemirror/view";
import CodeMirror from "@uiw/react-codemirror";
import { ChevronRight, Columns2, Eye, File, FileJson, FileText, Folder, FolderOpen, Pencil, Save, TriangleAlert, Undo2 } from "lucide-react";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { api, ApiRequestError, keys } from "@/api/client";
import type { FileConflictDetails, FileContent, TreeNode } from "@/api/contract";
import { useServerEvent } from "@/api/events";
import { CommentableDocument } from "@/components/commentable-document";
import { useComments, type CommentOwner } from "@/components/comments";
import { Markdown } from "@/components/markdown";
import { Page, PageHeader } from "@/components/page";
import { EmptyState, ErrorState, LoadingState, QueryView } from "@/components/states";
import { useTheme } from "@/components/theme";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { cn, formatRelative } from "@/lib/utils";


function TreeItem({ node, depth, selected, onSelect, open, toggle }: { node: TreeNode; depth: number; selected: string | null; onSelect: (path: string) => void; open: Set<string>; toggle: (path: string) => void }) {
  const isOpen = open.has(node.path);
  if (node.type === "dir") {
    return (
      <li>
        <button type="button" onClick={() => toggle(node.path)} aria-expanded={isOpen} className="flex w-full items-center gap-1.5 rounded-md py-1 pr-2 text-left text-[13px] text-muted hover:bg-surface-2 hover:text-foreground" style={{ paddingLeft: 6 + depth * 14 }}>
          <ChevronRight className={cn("size-3.5 shrink-0 transition-transform", isOpen && "rotate-90")} />
          {isOpen ? <FolderOpen className="size-4 shrink-0 text-primary" /> : <Folder className="size-4 shrink-0 text-primary" />}
          <span className="truncate">{node.name}</span>
        </button>
        {isOpen ? (
          <ul>
            {node.children?.map((child) => <TreeItem key={child.path} node={child} depth={depth + 1} selected={selected} onSelect={onSelect} open={open} toggle={toggle} />)}
          </ul>
        ) : null}
      </li>
    );
  }
  const Icon = node.kind === "json" ? FileJson : node.name.endsWith(".md") ? FileText : File;
  return (
    <li>
      <button type="button" onClick={() => onSelect(node.path)} aria-current={selected === node.path ? "page" : undefined} className={cn("flex w-full items-center gap-1.5 rounded-md py-1 pr-2 text-left text-[13px] hover:bg-surface-2", selected === node.path ? "bg-primary-soft font-semibold text-primary hover:bg-primary-soft" : "text-foreground")} style={{ paddingLeft: 26 + depth * 14 }}>
        <Icon className={cn("size-4 shrink-0", node.kind === "json" ? "text-warning" : "text-subtle")} />
        <span className="truncate">{node.name}</span>
      </button>
    </li>
  );
}

function ownerFor(path: string): CommentOwner | null {
  const spec = /^specs\/[^/]+\/(\d{4})-[^/]+\/spec\.md$/.exec(path);
  if (spec) return { spec: spec[1]! };
  if (path.endsWith(".md")) return { file: path };
  return null;
}

function RenderedView({ file }: { file: FileContent }) {
  const owner = ownerFor(file.path);
  const comments = useComments(owner ?? { file: "__none__" });
  if (file.kind === "json") {
    let pretty = file.content;
    try {
      pretty = JSON.stringify(JSON.parse(file.content), null, 2);
    } catch {
      /* show as is */
    }
    return <pre className="overflow-x-auto rounded-xl bg-ink p-4 font-mono text-[12.5px] leading-relaxed text-ink-foreground">{pretty}</pre>;
  }
  if (!owner) return <Markdown content={file.content} />;
  if (comments.isPending) return <LoadingState rows={2} />;
  return <CommentableDocument owner={owner} content={file.content} comments={comments.data ?? []} />;
}

function useEditorTheme() {
  const { resolved } = useTheme();
  return useMemo(
    () => [
      EditorView.theme(
        {
          "&": { backgroundColor: "var(--surface)", color: "var(--foreground)", fontSize: "13px", height: "100%" },
          ".cm-content": { fontFamily: "var(--font-mono)", caretColor: "var(--primary)", padding: "12px 0" },
          ".cm-gutters": { backgroundColor: "var(--surface-2)", color: "var(--subtle)", border: "none" },
          ".cm-activeLine": { backgroundColor: "color-mix(in oklab, var(--accent) 7%, transparent)" },
          ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--foreground)" },
          "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "color-mix(in oklab, var(--accent) 25%, transparent) !important" },
          ".cm-cursor": { borderLeftColor: "var(--primary)" },
          "&.cm-focused": { outline: "none" },
        },
        { dark: resolved === "dark" },
      ),
      EditorView.lineWrapping,
    ],
    [resolved],
  );
}

function ConflictPanel({ mine, disk, onKeepMine, onUseDisk }: { mine: string; disk: FileConflictDetails; onKeepMine: () => void; onUseDisk: () => void }) {
  return (
    <div role="alert" className="mb-4 rounded-2xl border border-warning/40 bg-warning-soft/40 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <TriangleAlert className="size-5 text-warning" />
        <h3 className="font-heading text-[15px] font-bold">O arquivo mudou no disco durante a edição</h3>
        <span className="text-[12.5px] text-muted">alterado {formatRelative(disk.modifiedAt)}; nada foi sobrescrito</span>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div>
          <div className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-subtle">Sua versão</div>
          <pre className="max-h-72 overflow-auto rounded-xl border border-border bg-surface p-3 font-mono text-[12px] leading-relaxed">{mine}</pre>
        </div>
        <div>
          <div className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-subtle">Versão no disco</div>
          <pre className="max-h-72 overflow-auto rounded-xl border border-border bg-surface p-3 font-mono text-[12px] leading-relaxed">{disk.content}</pre>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="outline" onClick={onUseDisk}><Undo2 /> Usar a versão do disco</Button>
        <Button onClick={onKeepMine}><Save /> Gravar a minha por cima</Button>
      </div>
    </div>
  );
}

function Editor({ file, onSaved }: { file: FileContent; onSaved: (file: FileContent) => void }) {
  const [draft, setDraft] = useState(file.content);
  const [base, setBase] = useState(file);
  const [conflict, setConflict] = useState<FileConflictDetails | null>(null);
  const [changedOnDisk, setChangedOnDisk] = useState(false);
  const [layout, setLayout] = useState<"split" | "editor">("split");
  const theme = useEditorTheme();
  const client = useQueryClient();
  const dirty = draft !== base.content;

  useServerEvent((event) => {
    if (event.type === "files.changed" && event.payload.paths.includes(file.path) && dirty) setChangedOnDisk(true);
  });

  const save = useMutation({
    mutationFn: (etag: string) => api.writeFile(file.path, { content: draft, etag }),
    onSuccess: (saved) => {
      setBase(saved);
      setConflict(null);
      setChangedOnDisk(false);
      client.setQueryData(keys.file(file.path), saved);
      onSaved(saved);
    },
    onError: (error) => {
      if (error instanceof ApiRequestError && error.code === "conflict") setConflict(error.error.details as unknown as FileConflictDetails);
    },
  });

  return (
    <div>
      {conflict ? (
        <ConflictPanel
          mine={draft}
          disk={conflict}
          onUseDisk={() => {
            setDraft(conflict.content);
            setBase({ ...base, content: conflict.content, etag: conflict.etag, modifiedAt: conflict.modifiedAt });
            setConflict(null);
            setChangedOnDisk(false);
          }}
          onKeepMine={() => save.mutate(conflict.etag)}
        />
      ) : changedOnDisk ? (
        <div role="status" className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-warning/40 bg-warning-soft/40 px-3 py-2 text-[13px]">
          <TriangleAlert className="size-4 text-warning" /> Um agente alterou este arquivo enquanto você editava. Ao gravar, o painel mostra as duas versões.
        </div>
      ) : null}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Segmented size="sm" label="Disposição do editor" value={layout} onChange={setLayout} options={[{ value: "split", label: <><Columns2 /> Editor e prévia</> }, { value: "editor", label: <><Pencil /> Só editor</> }]} />
        <span className="text-[12px] text-subtle">etag {base.etag}</span>
        <div className="ml-auto flex items-center gap-2">
          {dirty ? <Badge tone="warning">Alterações não gravadas</Badge> : <Badge tone="success">Gravado</Badge>}
          <Button size="sm" variant="ghost" disabled={!dirty} onClick={() => setDraft(base.content)}><Undo2 /> Descartar</Button>
          <Button size="sm" disabled={!dirty || save.isPending} onClick={() => save.mutate(base.etag)}><Save /> Gravar</Button>
        </div>
      </div>
      {save.isError && !conflict ? <p className="mb-2 text-[12.5px] text-danger">{(save.error as Error).message}</p> : null}
      <div className={cn("grid gap-3", layout === "split" && file.kind === "markdown" ? "lg:grid-cols-2" : "")}>
        <div className="overflow-hidden rounded-xl border border-border" aria-label="Editor">
          <CodeMirror value={draft} onChange={setDraft} extensions={[file.kind === "json" ? jsonLang() : markdownLang(), ...theme]} theme="none" height="calc(100dvh - 300px)" minHeight="360px" basicSetup={{ foldGutter: false, highlightActiveLine: true }} />
        </div>
        {layout === "split" && file.kind === "markdown" ? (
          <div className="overflow-y-auto rounded-xl border border-border bg-surface p-5 scrollbar-thin" style={{ maxHeight: "calc(100dvh - 300px)", minHeight: 360 }} aria-label="Prévia">
            <Markdown content={draft} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function collectDirs(nodes: TreeNode[], acc: string[] = []): string[] {
  for (const node of nodes) if (node.type === "dir") {
    acc.push(node.path);
    collectDirs(node.children ?? [], acc);
  }
  return acc;
}

export default function FilesScreen() {
  const [params, setParams] = useSearchParams();
  const selected = params.get("path");
  const mode = params.get("mode") === "edit" ? "edit" : "view";
  const tree = useQuery({ queryKey: keys.tree, queryFn: api.tree });
  const file = useQuery({ queryKey: keys.file(selected ?? ""), queryFn: () => api.file(selected!), enabled: Boolean(selected) });
  const [open, setOpen] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!tree.data) return;
    const dirs = collectDirs(tree.data);
    setOpen((current) => (current.size ? current : new Set(dirs.filter((dir) => dir.split("/").length <= 2 || (selected ?? "").startsWith(dir + "/")))));
  }, [tree.data, selected]);

  const set = (next: Record<string, string | null>) => {
    const search = new URLSearchParams(params);
    for (const [key, value] of Object.entries(next)) value ? search.set(key, value) : search.delete(key);
    setParams(search, { replace: true });
  };

  return (
    <Page>
      <PageHeader title="Arquivos" description="Markdown e JSON que o painel pode editar: specs/, .specsfy/, docs/ e os Markdown da raiz." />
      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Card className="p-2 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-110px)] lg:self-start lg:overflow-y-auto scrollbar-thin">
          <QueryView query={tree} loading={<LoadingState rows={2} />} isEmpty={(data) => !data.length} empty={<p className="p-4 text-sm text-muted">Nenhum arquivo editável.</p>}>
            {(nodes) => (
              <ul aria-label="Árvore de arquivos">
                {nodes.map((node) => (
                  <TreeItem key={node.path} node={node} depth={0} selected={selected} onSelect={(path) => set({ path })} open={open} toggle={(path) => setOpen((current) => { const next = new Set(current); next.has(path) ? next.delete(path) : next.add(path); return next; })} />
                ))}
              </ul>
            )}
          </QueryView>
        </Card>
        <div className="min-w-0">
          {!selected ? (
            <EmptyState title="Escolha um arquivo" body="Abra um Markdown para ler renderizado, comentar ou editar com a prévia ao lado." icon={<FileText />} />
          ) : file.isPending ? (
            <LoadingState rows={2} />
          ) : file.isError ? (
            <ErrorState error={file.error} onRetry={() => void file.refetch()} />
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <h2 className="min-w-0 truncate font-mono text-[14px] font-semibold">{file.data.path}</h2>
                <span className="text-[12px] text-subtle">alterado {formatRelative(file.data.modifiedAt)}</span>
                <Segmented className="ml-auto" label="Modo" value={mode} onChange={(value) => set({ mode: value === "edit" ? "edit" : null })} options={[{ value: "view", label: <><Eye /> Renderizado</> }, { value: "edit", label: <><Pencil /> Editar</> }]} />
              </div>
              <Card className="p-4 sm:p-6">
                <Suspense fallback={<LoadingState rows={1} />}>
                  {mode === "edit" ? <Editor key={file.data.path} file={file.data} onSaved={() => undefined} /> : <RenderedView file={file.data} />}
                </Suspense>
              </Card>
            </>
          )}
        </div>
      </div>
    </Page>
  );
}
