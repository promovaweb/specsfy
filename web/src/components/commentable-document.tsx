/**
 * Markdown document with comments: margin beside the text on wide screens,
 * list below on narrow ones, composer for selections, sections and tasks,
 * and two-way focus between a highlighted passage and its thread.
 */
import { useEffect, useRef, useState } from "react";
import { MessageSquarePlus } from "lucide-react";
import type { Comment, CommentAnchor } from "@/api/contract";
import { Markdown } from "./markdown";
import { CommentComposer, CommentList, CommentMargin, type CommentOwner } from "./comments";
import { Button } from "./ui/button";
import { Segmented } from "./ui/segmented";
import { cn } from "@/lib/utils";

export function CommentableDocument({ owner, content, comments, initialActive = null, className }: { owner: CommentOwner; content: string; comments: Comment[]; initialActive?: string | null; className?: string }) {
  const documentRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string | null>(initialActive);
  const [anchor, setAnchor] = useState<CommentAnchor | null>(null);
  const [mode, setMode] = useState<"margin" | "list">("margin");

  useEffect(() => {
    if (!initialActive) return;
    const timer = setTimeout(() => document.querySelector(`mark[data-comment-id="${initialActive}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 250);
    return () => clearTimeout(timer);
  }, [initialActive]);

  const select = (id: string) => {
    setActive(id);
    document.querySelector(`mark[data-comment-id="${id}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  const composer = anchor ? <CommentComposer owner={owner} anchor={anchor} onDone={(comment) => { setAnchor(null); if (comment) setActive(comment.id); }} /> : null;
  const open = comments.filter((comment) => comment.status === "open" || comment.status === "planned").length;

  return (
    <div className={cn("grid gap-6", mode === "margin" ? "xl:grid-cols-[minmax(0,1fr)_340px]" : "", className)}>
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setAnchor({ type: "document", heading: null, task: null, quote: null, prefix: null, suffix: null })}>
            <MessageSquarePlus /> Comentar o documento
          </Button>
          <span className="text-[12px] text-subtle">Selecione um trecho ou use o ícone de uma seção ou tarefa.</span>
          <Segmented size="sm" className="ml-auto hidden xl:inline-flex" label="Onde mostrar os comentários" value={mode} onChange={setMode} options={[{ value: "margin", label: "Margem" }, { value: "list", label: `Lista · ${open}` }]} />
        </div>
        <div ref={documentRef}>
          <Markdown content={content} comments={comments} activeComment={active} commentable onComment={setAnchor} onMarkClick={select} />
        </div>
      </div>
      <aside aria-label="Comentários" className={cn("min-w-0", mode === "margin" && "xl:pt-11")}>
        {mode === "margin" ? (
          <>
            <div className="hidden xl:block">
              <CommentMargin comments={comments} documentRef={documentRef} activeId={active} onSelect={select} composer={composer} />
            </div>
            <div className="space-y-3 xl:hidden">
              {composer}
              <h3 className="font-heading text-[15px] font-bold">Comentários</h3>
              <CommentList comments={comments} activeId={active} onSelect={select} emptyHint="Nenhum comentário ainda. Selecione um trecho para comentar." />
            </div>
          </>
        ) : (
          <div className="space-y-3">
            {composer}
            <CommentList comments={comments} activeId={active} onSelect={select} emptyHint="Nenhum comentário ainda. Selecione um trecho para comentar." />
          </div>
        )}
      </aside>
    </div>
  );
}
