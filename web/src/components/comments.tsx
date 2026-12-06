/**
 * Comments on specs and documents (spec 0039): composer, conversation
 * thread with live replies, state actions, list with filter by state, and the
 * margin that places each comment beside its anchor. The same component
 * serves the Spec screen and the Files viewer.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Anchor, CornerDownRight, Link2Off, MessageSquare, Quote, RotateCcw, Send, X } from "lucide-react";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { api, keys } from "@/api/client";
import type { Comment, CommentAnchor, CommentFilter, CommentStatus } from "@/api/contract";
import { COMMENT_STATUS, TONE_DOT, agentColor, agentLabel } from "@/lib/labels";
import { cn, formatRelative, plural } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Textarea } from "./ui/input";
import { Segmented } from "./ui/segmented";

export type CommentOwner = { spec: string } | { file: string };

export function useComments(owner: CommentOwner) {
  const query = "spec" in owner ? { spec: owner.spec } : { file: owner.file };
  return useQuery({ queryKey: keys.comments(query), queryFn: () => api.comments(query) });
}

function useCommentMutations() {
  const client = useQueryClient();
  const invalidate = () => {
    void client.invalidateQueries({ queryKey: ["comments"] });
    void client.invalidateQueries({ queryKey: ["spec"] });
    void client.invalidateQueries({ queryKey: ["project"] });
  };
  return {
    create: useMutation({ mutationFn: api.createComment, onSuccess: invalidate }),
    reply: useMutation({ mutationFn: ({ id, text }: { id: string; text: string }) => api.replyComment(id, { text }), onSuccess: invalidate }),
    patch: useMutation({ mutationFn: ({ id, ...body }: { id: string; status?: CommentStatus; resolution?: string | null }) => api.patchComment(id, body), onSuccess: invalidate }),
  };
}

export function anchorLabel(anchor: CommentAnchor): string {
  switch (anchor.type) {
    case "document":
      return "Documento inteiro";
    case "section":
      return `Seção ${anchor.heading}`;
    case "task":
      return `Tarefa ${anchor.task}`;
    default:
      return anchor.heading ? `Trecho em ${anchor.heading}` : "Trecho";
  }
}

function Avatar({ author }: { author: string }) {
  const human = !["claude-code", "codex", "antigravity-cli", "opencode"].includes(author);
  return (
    <span aria-hidden className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[10.5px] font-bold text-white", human && "bg-primary")} style={human ? undefined : { background: agentColor(author) }}>
      {agentLabel(author).slice(0, 1).toUpperCase()}
    </span>
  );
}

export function CommentStatusBadge({ comment }: { comment: Comment }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Badge tone={COMMENT_STATUS[comment.status].tone}>{COMMENT_STATUS[comment.status].label}</Badge>
      {comment.detached ? <Badge tone="danger"><Link2Off className="size-3" />Desancorado</Badge> : null}
    </span>
  );
}

export function CommentComposer({ owner, anchor, onDone }: { owner: CommentOwner; anchor: CommentAnchor; onDone: (comment: Comment | null) => void }) {
  const [text, setText] = useState("");
  const { create } = useCommentMutations();
  return (
    <form
      className="rounded-xl border border-accent/40 bg-surface p-3 shadow-card"
      onSubmit={(event) => {
        event.preventDefault();
        if (!text.trim()) return;
        create.mutate({ ...owner, anchor, text }, { onSuccess: (comment) => onDone(comment) });
      }}
    >
      <div className="mb-2 flex items-center gap-2 text-[12px] font-semibold text-accent">
        <Anchor className="size-3.5" /> {anchorLabel(anchor)}
        <button type="button" onClick={() => onDone(null)} className="ml-auto rounded p-0.5 text-subtle hover:text-foreground" aria-label="Cancelar comentário">
          <X className="size-3.5" />
        </button>
      </div>
      {anchor.quote ? <blockquote className="mb-2 border-l-2 border-warning pl-2 text-[12.5px] italic text-muted">“{anchor.quote}”</blockquote> : null}
      <Textarea autoFocus value={text} onChange={(event) => setText(event.target.value)} placeholder="O que precisa mudar?" aria-label="Texto do comentário" className="min-h-16 text-[13px]" />
      {create.isError ? <p className="mt-1 text-[12px] text-danger">{(create.error as Error).message}</p> : null}
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-[11.5px] text-subtle">Vira a tarefa de revisão R na spec</span>
        <Button type="submit" size="sm" variant="accent" disabled={!text.trim() || create.isPending}>
          <Send /> Comentar
        </Button>
      </div>
    </form>
  );
}

export function CommentThread({ comment, active, onSelect, compact }: { comment: Comment; active?: boolean; onSelect?: () => void; compact?: boolean }) {
  const [reply, setReply] = useState("");
  const [dismissing, setDismissing] = useState(false);
  const [reason, setReason] = useState("");
  const { reply: replyMutation, patch } = useCommentMutations();
  const expanded = active || !compact;
  return (
    <article
      id={`comment-${comment.id}`}
      aria-label={`Comentário de ${agentLabel(comment.author)}`}
      onClick={onSelect}
      className={cn("rounded-xl border bg-surface p-3 text-[13px] transition-[border-color,box-shadow]", active ? "border-accent shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent)_18%,transparent)]" : "border-border hover:border-border-strong", onSelect && "cursor-pointer")}
    >
      <header className="flex items-center gap-2">
        <Avatar author={comment.author} />
        <span className="font-semibold">{agentLabel(comment.author)}</span>
        <span className="text-[11.5px] text-subtle">{formatRelative(comment.createdAt)}</span>
        <span className="ml-auto"><CommentStatusBadge comment={comment} /></span>
      </header>
      <div className="mt-2 flex items-center gap-1.5 text-[11.5px] text-subtle">
        <Anchor className="size-3" /> {anchorLabel(comment.anchor)}
        {comment.reviewTask ? <span className="ml-auto font-mono font-semibold text-muted">{comment.reviewTask}</span> : null}
      </div>
      {comment.anchor.quote ? (
        <blockquote className={cn("mt-1.5 flex gap-1.5 border-l-2 pl-2 text-[12.5px] italic", comment.detached ? "border-danger text-danger" : "border-warning text-muted")}>
          <Quote className="mt-0.5 size-3 shrink-0" />
          <span className={cn(!expanded && "line-clamp-1")}>{comment.anchor.quote}</span>
        </blockquote>
      ) : null}
      <p className={cn("mt-2 leading-relaxed", !expanded && "line-clamp-2")}>{comment.text}</p>
      {comment.resolution ? <p className="mt-1.5 rounded-lg bg-surface-2 px-2 py-1 text-[12px] text-muted"><strong className="font-semibold">{comment.status === "dismissed" ? "Motivo" : "Resolução"}:</strong> {comment.resolution}</p> : null}
      {!expanded && comment.replies.length ? <p className="mt-1.5 text-[12px] font-medium text-accent">{plural(comment.replies.length, "resposta", "respostas")}</p> : null}
      {expanded ? (
        <div onClick={(event) => event.stopPropagation()}>
          <AnimatePresence initial={false}>
            {comment.replies.map((item) => (
              <motion.div key={item.at + item.author} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-2.5 flex gap-2 border-t border-border pt-2.5">
                <CornerDownRight className="mt-1 size-3.5 shrink-0 text-subtle" />
                <Avatar author={item.author} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[12px]">
                    <span className="font-semibold">{agentLabel(item.author)}</span>
                    <span className="text-subtle">{formatRelative(item.at)}</span>
                  </div>
                  <p className="mt-0.5 leading-relaxed">{item.text}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <form
            className="mt-2.5 flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (reply.trim()) replyMutation.mutate({ id: comment.id, text: reply }, { onSuccess: () => setReply("") });
            }}
          >
            <Textarea value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Responder…" aria-label="Responder ao comentário" className="min-h-9 py-1.5 text-[13px]" rows={1} />
            <Button type="submit" size="icon-sm" variant="subtle" disabled={!reply.trim() || replyMutation.isPending} aria-label="Enviar resposta">
              <Send />
            </Button>
          </form>
          {dismissing ? (
            <form
              className="mt-2 flex items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (reason.trim()) patch.mutate({ id: comment.id, status: "dismissed", resolution: reason }, { onSuccess: () => setDismissing(false) });
              }}
            >
              <input value={reason} onChange={(event) => setReason(event.target.value)} autoFocus placeholder="Motivo do descarte" aria-label="Motivo do descarte" className="h-8 flex-1 rounded-lg border border-border bg-surface px-2 text-[12.5px]" />
              <Button type="submit" size="sm" variant="outline" disabled={!reason.trim()}>Descartar</Button>
            </form>
          ) : (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {comment.status !== "open" ? (
                <Button size="sm" variant="ghost" onClick={() => patch.mutate({ id: comment.id, status: "open" })}><RotateCcw /> Reabrir</Button>
              ) : null}
              {comment.status === "open" ? <Button size="sm" variant="ghost" onClick={() => setDismissing(true)}><X /> Descartar</Button> : null}
            </div>
          )}
        </div>
      ) : null}
    </article>
  );
}

const FILTERS: Array<{ value: CommentFilter | "all"; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "open", label: "Abertos" },
  { value: "planned", label: "Planejados" },
  { value: "applied", label: "Aplicados" },
  { value: "dismissed", label: "Descartados" },
  { value: "detached", label: "Desancorados" },
];

export function filterComments(comments: Comment[], filter: CommentFilter | "all"): Comment[] {
  if (filter === "all") return comments;
  if (filter === "detached") return comments.filter((comment) => comment.detached);
  return comments.filter((comment) => comment.status === filter);
}

/** List of comments with the state filter. */
export function CommentList({ comments, activeId, onSelect, emptyHint }: { comments: Comment[]; activeId: string | null; onSelect: (id: string) => void; emptyHint: string }) {
  const [filter, setFilter] = useState<CommentFilter | "all">("all");
  const visible = filterComments(comments, filter);
  return (
    <div>
      <div className="mb-3 overflow-x-auto scrollbar-thin">
        <Segmented
          size="sm"
          label="Filtrar comentários por estado"
          value={filter}
          onChange={setFilter}
          options={FILTERS.map((item) => {
            const count = filterComments(comments, item.value).length;
            return { value: item.value, label: <>{item.value !== "all" ? <span className={cn("size-1.5 rounded-full", TONE_DOT[COMMENT_STATUS[item.value].tone])} /> : null}{item.label}<span className="tabular text-subtle">{count}</span></> };
          })}
        />
      </div>
      {visible.length ? (
        <div className="space-y-2.5">
          {visible.map((comment) => (
            <CommentThread key={comment.id} comment={comment} active={comment.id === activeId} onSelect={() => onSelect(comment.id)} compact />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border-strong px-4 py-8 text-center text-[13px] text-muted">
          <MessageSquare className="mx-auto mb-2 size-5 text-subtle" />
          {filter === "all" ? emptyHint : "Nenhum comentário nesse estado."}
        </div>
      )}
    </div>
  );
}

/**
 * Margin: each comment placed at the height of its anchor in the document,
 * pushed down when it would overlap the previous one. Detached comments and
 * the composer sit at the top.
 */
export function CommentMargin({ comments, documentRef, activeId, onSelect, composer }: { comments: Comment[]; documentRef: RefObject<HTMLElement | null>; activeId: string | null; onSelect: (id: string) => void; composer?: React.ReactNode }) {
  const reduced = useReducedMotion();
  const cards = useRef(new Map<string, HTMLDivElement>());
  const [tops, setTops] = useState<Record<string, number>>({});
  const [height, setHeight] = useState(0);
  const visible = comments.filter((comment) => (comment.status !== "dismissed" && comment.status !== "applied") || comment.id === activeId);

  useLayoutEffect(() => {
    const doc = documentRef.current;
    if (!doc) return;
    const base = doc.getBoundingClientRect().top;
    const anchorTop = (comment: Comment): number => {
      if (comment.detached) return 0;
      const mark = doc.querySelector<HTMLElement>(`mark[data-comment-id="${comment.id}"]`);
      if (mark) return mark.getBoundingClientRect().top - base;
      if (comment.anchor.type === "task" && comment.anchor.task) {
        const task = doc.querySelector<HTMLElement>(`[data-task="${comment.anchor.task}"]`);
        if (task) return task.getBoundingClientRect().top - base;
      }
      if (comment.anchor.heading) {
        const heading = [...doc.querySelectorAll<HTMLElement>("[data-heading]")].find((item) => item.dataset.heading === comment.anchor.heading);
        if (heading) return heading.getBoundingClientRect().top - base;
      }
      return 0;
    };
    const ordered = [...visible].sort((a, b) => anchorTop(a) - anchorTop(b));
    const next: Record<string, number> = {};
    let cursor = composer ? (cards.current.get("__composer")?.offsetHeight ?? 0) + 12 : 0;
    for (const comment of ordered) {
      const top = Math.max(anchorTop(comment), cursor);
      next[comment.id] = top;
      cursor = top + (cards.current.get(comment.id)?.offsetHeight ?? 120) + 10;
    }
    setTops(next);
    setHeight(Math.max(cursor, doc.offsetHeight));
  }, [visible.map((comment) => `${comment.id}:${comment.replies.length}:${comment.status}`).join(","), activeId, documentRef, composer]);

  return (
    <div className="relative" style={{ minHeight: height }} aria-label="Margem de comentários">
      {composer ? (
        <div ref={(element) => { if (element) cards.current.set("__composer", element); }} className="absolute inset-x-0 top-0 z-10">
          {composer}
        </div>
      ) : null}
      {visible.map((comment) => (
        <motion.div
          key={comment.id}
          ref={(element) => {
            if (element) cards.current.set(comment.id, element);
          }}
          className={cn("absolute inset-x-0", comment.id === activeId && "z-10")}
          initial={false}
          animate={{ top: tops[comment.id] ?? 0, opacity: tops[comment.id] === undefined ? 0 : 1 }}
          transition={reduced ? { duration: 0 } : { type: "spring", damping: 30, stiffness: 260 }}
        >
          <CommentThread comment={comment} active={comment.id === activeId} onSelect={() => onSelect(comment.id)} compact />
        </motion.div>
      ))}
    </div>
  );
}
