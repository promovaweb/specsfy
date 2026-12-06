/**
 * Rendered Markdown with comment support (spec 0039).
 *
 * - A rehype plugin wraps each anchored quote in `<mark data-comment-id>`,
 *   searching inside the section of `anchor.heading` first.
 * - Headings get a comment button and the count of their comments; task
 *   lines (`T001`, `R002`) get the same button.
 * - Selecting text shows a floating "Comentar trecho" button that returns the
 *   quote with prefix, suffix and the heading of its section.
 */
import { MessageSquarePlus } from "lucide-react";
import { Children, isValidElement, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Comment, CommentAnchor } from "@/api/contract";
import { cn } from "@/lib/utils";

/* ----------------------------- rehype plugin ----------------------------- */

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

/** Text of a hast subtree. */
function hastText(node: HastNode): string {
  if (node.type === "text") return node.value ?? "";
  return (node.children ?? []).map(hastText).join("");
}

/** Wraps the first occurrence of `quote` inside `nodes` with a mark; returns true when found. */
function wrapQuote(nodes: HastNode[], quote: string, id: string, active: boolean): boolean {
  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index]!;
    if (node.type === "element" && node.tagName === "mark") continue;
    if (node.type === "text" && node.value) {
      const at = node.value.indexOf(quote);
      if (at >= 0) {
        const before = node.value.slice(0, at);
        const after = node.value.slice(at + quote.length);
        const mark: HastNode = { type: "element", tagName: "mark", properties: { className: ["comment-mark"], dataCommentId: id, dataActive: active ? "true" : "false" }, children: [{ type: "text", value: quote }] };
        nodes.splice(index, 1, ...(before ? [{ type: "text", value: before }] : []), mark, ...(after ? [{ type: "text", value: after }] : []));
        return true;
      }
    }
    if (node.children && wrapQuote(node.children, quote, id, active)) return true;
  }
  return false;
}

/** rehype plugin factory: highlights the selection anchors of `comments`. */
export function rehypeCommentMarks(comments: Comment[], activeId: string | null) {
  return () => (tree: HastNode) => {
    const root = tree.children ?? [];
    for (const comment of comments) {
      const quote = comment.anchor.type === "selection" ? comment.anchor.quote : null;
      if (!quote || comment.detached) continue;
      // Search inside the section of the heading first.
      let start = 0;
      let end = root.length;
      if (comment.anchor.heading) {
        const headingIndex = root.findIndex((node) => node.type === "element" && /^h[1-6]$/.test(node.tagName ?? "") && hastText(node).trim() === comment.anchor.heading);
        if (headingIndex >= 0) {
          const level = Number(root[headingIndex]!.tagName!.slice(1));
          start = headingIndex + 1;
          const next = root.findIndex((node, index) => index > headingIndex && node.type === "element" && /^h[1-6]$/.test(node.tagName ?? "") && Number(node.tagName!.slice(1)) <= level);
          end = next >= 0 ? next : root.length;
        }
      }
      const section = root.slice(start, end);
      if (!wrapQuote(section, quote, comment.id, comment.id === activeId)) wrapQuote(root, quote, comment.id, comment.id === activeId);
    }
  };
}

/* ------------------------------- component ------------------------------- */

function textOf(children: ReactNode): string {
  return Children.toArray(children)
    .map((child) => (typeof child === "string" || typeof child === "number" ? String(child) : isValidElement<{ children?: ReactNode }>(child) ? textOf(child.props.children) : ""))
    .join("");
}

export interface SelectionDraft {
  anchor: CommentAnchor;
  rect: { top: number; left: number };
}

export interface MarkdownProps {
  content: string;
  comments?: Comment[];
  activeComment?: string | null;
  /** Enables comment buttons and text selection. */
  commentable?: boolean;
  onComment?: (anchor: CommentAnchor) => void;
  onMarkClick?: (id: string) => void;
  className?: string;
}

const HEADINGS = ["h1", "h2", "h3", "h4"] as const;

export function Markdown({ content, comments = [], activeComment = null, commentable = false, onComment, onMarkClick, className }: MarkdownProps) {
  const container = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<SelectionDraft | null>(null);
  const plugins = useMemo(() => [rehypeCommentMarks(comments, activeComment)], [comments, activeComment]);

  const countFor = useCallback(
    (heading: string) => comments.filter((comment) => comment.anchor.heading === heading && (comment.status === "open" || comment.status === "planned")).length,
    [comments],
  );

  const components = useMemo<Components>(() => {
    const result: Components = {};
    for (const tag of HEADINGS) {
      result[tag] = ({ children, node: _node, ...props }) => {
        const Tag = tag;
        const heading = textOf(children).trim();
        const count = countFor(heading);
        return (
          <Tag {...props} data-heading={heading} className="group/heading relative scroll-mt-24">
            {children}
            {commentable && tag !== "h1" ? (
              <button
                type="button"
                onClick={() => onComment?.({ type: "section", heading, task: null, quote: null, prefix: null, suffix: null })}
                className={cn(
                  "ml-2 inline-flex translate-y-[-1px] items-center gap-1 rounded-md px-1.5 py-0.5 align-middle font-sans text-[11.5px] font-semibold transition-opacity",
                  count ? "bg-warning-soft text-warning opacity-100" : "text-subtle opacity-0 hover:bg-surface-2 hover:text-foreground focus-visible:opacity-100 group-hover/heading:opacity-100",
                )}
                aria-label={`Comentar a seção ${heading}${count ? ` (${count} comentários abertos)` : ""}`}
              >
                <MessageSquarePlus className="size-3.5" />
                {count ? count : null}
              </button>
            ) : null}
          </Tag>
        );
      };
    }
    result.li = ({ children, node: _node, ...props }) => {
      const text = textOf(children);
      const match = /^\s*([TR]\d{3})\b/.exec(text);
      return (
        <li {...props} data-task={match?.[1]} className={cn(props.className, "group/task relative")}>
          {children}
          {commentable && match && (props.className ?? "").includes("task-list-item") ? (
            <button
              type="button"
              onClick={() => onComment?.({ type: "task", heading: "14. Tarefas", task: match[1]!, quote: null, prefix: null, suffix: null })}
              className="ml-1.5 inline-flex items-center rounded-md p-0.5 align-middle text-subtle opacity-0 hover:bg-surface-2 hover:text-foreground focus-visible:opacity-100 group-hover/task:opacity-100"
              aria-label={`Comentar a tarefa ${match[1]}`}
            >
              <MessageSquarePlus className="size-3.5" />
            </button>
          ) : null}
        </li>
      );
    };
    return result;
  }, [commentable, countFor, onComment]);

  // Selection → floating button.
  useEffect(() => {
    if (!commentable) return;
    const element = container.current;
    if (!element) return;
    const onUp = () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || !selection.rangeCount) return setDraft(null);
      const range = selection.getRangeAt(0);
      if (!element.contains(range.commonAncestorContainer)) return setDraft(null);
      const quote = selection.toString().replace(/\s+/g, " ").trim();
      if (quote.length < 3) return setDraft(null);
      const startText = range.startContainer.textContent ?? "";
      const endText = range.endContainer.textContent ?? "";
      const prefix = startText.slice(Math.max(0, range.startOffset - 40), range.startOffset);
      const suffix = endText.slice(range.endOffset, range.endOffset + 40);
      // Nearest heading before the selection.
      let heading: string | null = null;
      const headings = element.querySelectorAll<HTMLElement>("[data-heading]");
      for (const item of headings) {
        if (item.compareDocumentPosition(range.startContainer) & Node.DOCUMENT_POSITION_FOLLOWING) heading = item.dataset.heading ?? null;
      }
      const rect = range.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      setDraft({ anchor: { type: "selection", heading, task: null, quote, prefix: prefix || null, suffix: suffix || null }, rect: { top: rect.top - box.top - 40, left: Math.min(Math.max(rect.left - box.left + rect.width / 2 - 70, 0), box.width - 150) } });
    };
    element.addEventListener("mouseup", onUp);
    element.addEventListener("keyup", onUp);
    return () => {
      element.removeEventListener("mouseup", onUp);
      element.removeEventListener("keyup", onUp);
    };
  }, [commentable]);

  return (
    <div
      ref={container}
      className={cn("prose-spec relative", className)}
      onClick={(event) => {
        const mark = (event.target as HTMLElement).closest<HTMLElement>("mark[data-comment-id]");
        if (mark?.dataset.commentId) onMarkClick?.(mark.dataset.commentId);
      }}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={plugins as never} components={components}>
        {content}
      </ReactMarkdown>
      {draft ? (
        <button
          type="button"
          style={{ top: draft.rect.top, left: draft.rect.left }}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            onComment?.(draft.anchor);
            setDraft(null);
            window.getSelection()?.removeAllRanges();
          }}
          className="absolute z-20 inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 font-sans text-[12.5px] font-semibold text-ink-foreground shadow-xl"
        >
          <MessageSquarePlus className="size-4" /> Comentar trecho
        </button>
      ) : null}
    </div>
  );
}
