/**
 * Comments on specs and project documents (spec 0039):
 * `comments list|show|add|reply|set`. Native definitions shared with the
 * MCP tools `comments_list`, `comments_add`, `comments_reply` and
 * `comments_set`. A spec comment creates its review task `R<n>` in
 * `15. Comentários e revisão`, and `comments set` keeps that task in step.
 */
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { error } from "../../app/errors.ts";
import { resolveSpecPath } from "../../core/project.ts";
import { addComment, COMMENT_STATUSES, fileTarget, listComments, replyComment, setComment, showComment, specTarget, type LocatedComment } from "../../domain/v2/comments.ts";
import { toCommand, type NativeProjectCommandDef } from "../../engine/script-command.ts";

const bin = manifest.bin;

function line(comment: LocatedComment): string {
  const where = comment.target.kind === "spec" ? comment.target.spec : comment.target.file;
  const anchor = comment.anchor.type === "document" ? "document" : comment.anchor.type === "task" ? comment.anchor.task : comment.anchor.type === "section" ? comment.anchor.heading : `"${comment.anchor.quote}"`;
  return `${comment.id}\t${where}\t${comment.status}${comment.detached ? " (detached)" : ""}\t${anchor}\t${comment.text}`;
}

function detail(comment: LocatedComment): string {
  return [
    line(comment),
    ...(comment.reviewTask ? [`Review task\t${comment.reviewTask}`] : []),
    ...(comment.resolution ? [`Resolution\t${comment.resolution}`] : []),
    ...comment.replies.map((reply) => `  ${reply.at} ${reply.author}: ${reply.text}`),
  ].join("\n");
}

async function target(project: string, values: Record<string, unknown>) {
  if (values.spec && values.file) throw error.usage("Use either <spec> or --file, not both.");
  if (values.spec) return specTarget(await resolveSpecPath(project, String(values.spec)));
  if (values.file) return fileTarget(project, String(values.file));
  return undefined;
}

export const commentsListDef: NativeProjectCommandDef = {
  name: "list",
  tool: "comments_list",
  description: "List the comments of the project, of a spec or of a document, with an optional status filter.",
  longDescription: "detached marks a comment whose anchored text changed or disappeared; the original quote is kept.",
  effect: "read",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "spec", kind: "spec", description: "Only the comments of this spec." },
    { name: "file", kind: "option", placeholder: "path", description: "Only the comments of this document (MVP.md, PROJECT.md, backlog, inbox)." },
    { name: "status", kind: "option", values: COMMENT_STATUSES, placeholder: "status", description: "Only comments in this state." },
  ],
  examples: [`${bin} comments list`, `${bin} comments list 0007 --status open --json`],
  async execute(project, values) {
    const comments = await listComments(project, { target: await target(project, values), status: values.status as string | undefined });
    return { data: { count: comments.length, comments }, text: () => (comments.length ? comments.map(line).join("\n") : "No comments.") };
  },
};

export const commentsShowDef: NativeProjectCommandDef = {
  name: "show",
  tool: "comments_show",
  description: "Show one comment with its anchor, review task, resolution and conversation.",
  effect: "read",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ name: "id", kind: "positional", required: true, description: "Comment ID, such as c-20261206-150200-p9." }],
  examples: [`${bin} comments show c-20261206-150200-p9`],
  async execute(project, values) {
    const data = await showComment(project, String(values.id));
    return { data: { ...data }, text: () => detail(data) };
  },
};

export const commentsAddDef: NativeProjectCommandDef = {
  name: "add",
  tool: "comments_add",
  description: "Comment a spec or a document: whole, a section, a task or a quoted passage.",
  longDescription:
    "Anchor: --quote (with optional --prefix, --suffix and --heading) for a passage, --task for a task, --heading for a section, nothing for the whole document. " +
    "A spec comment also creates the review task R<n> in 15. Comentários e revisão. The author is --author, the running agent, or comments.author for a person.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "spec", kind: "spec", description: "Spec number, folder name, slug or path. Omit with --file." },
    { name: "file", kind: "option", placeholder: "path", description: "Document outside the specs, relative to the project." },
    { name: "text", kind: "option", required: true, placeholder: "text", description: "Comment text." },
    { name: "heading", kind: "option", placeholder: "heading", description: "Section heading, such as \"5. Regras de negócio\"." },
    { name: "task", kind: "option", placeholder: "id", description: "Task ID, such as T003." },
    { name: "quote", kind: "option", placeholder: "text", description: "Exact passage being commented." },
    { name: "prefix", kind: "option", placeholder: "text", description: "Text right before the quote, to tell repeated quotes apart." },
    { name: "suffix", kind: "option", placeholder: "text", description: "Text right after the quote." },
    { name: "author", kind: "option", placeholder: "name", description: "Author name. Defaults to the running agent or comments.author." },
  ],
  examples: [
    `${bin} comments add 0007 --quote "até 24 horas antes" --text "No plano básico o prazo é de 48 horas."`,
    `${bin} comments add --file MVP.md --heading "Público" --text "Falta o público B2B."`,
  ],
  async execute(project, values) {
    const found = await target(project, values);
    if (!found) throw error.usage("Missing <spec> or --file.");
    const data = await addComment(project, found, values as never);
    return { data: { ...data }, text: () => `${line(data)}${data.review_task ? `\nReview task\t${data.review_task}` : ""}` };
  },
};

export const commentsReplyDef: NativeProjectCommandDef = {
  name: "reply",
  tool: "comments_reply",
  description: "Reply to a comment; the reply joins its conversation.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "id", kind: "positional", required: true, description: "Comment ID." },
    { name: "text", kind: "option", required: true, placeholder: "text", description: "Reply text." },
    { name: "author", kind: "option", placeholder: "name", description: "Author name. Defaults to the running agent or comments.author." },
  ],
  examples: [`${bin} comments reply c-20261206-150200-p9 --text "Ajustei a regra RN-04."`],
  async execute(project, values) {
    const data = await replyComment(project, String(values.id), values as never);
    return { data: { ...data }, text: () => detail(data) };
  },
};

export const commentsSetDef: NativeProjectCommandDef = {
  name: "set",
  tool: "comments_set",
  description: "Change the state, text or resolution of a comment; its review task follows.",
  longDescription: "open ↔ [ ], planned ↔ [~], applied ↔ [x], dismissed ↔ [x] with (descartado: motivo). applied and dismissed require --resolution. open reopens.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "id", kind: "positional", required: true, description: "Comment ID." },
    { name: "status", kind: "option", values: COMMENT_STATUSES, placeholder: "status", description: "New state." },
    { name: "text", kind: "option", placeholder: "text", description: "New comment text." },
    { name: "resolution", kind: "option", placeholder: "text", description: "Summary of the change (applied) or the reason (dismissed)." },
  ],
  examples: [`${bin} comments set c-20261206-150200-p9 --status applied --resolution "RN-04 e AC-07 ajustados"`],
  async execute(project, values) {
    const data = await setComment(project, String(values.id), values as never);
    return { data: { ...data }, text: () => detail(data) };
  },
};

/** `comments` subcommands, in display order. */
export const commentsDefs: readonly NativeProjectCommandDef[] = [commentsListDef, commentsShowDef, commentsAddDef, commentsReplyDef, commentsSetDef];
/** Definitions exposed as MCP tools (spec 0039 surface). */
export const commentsToolDefs: readonly NativeProjectCommandDef[] = [commentsListDef, commentsAddDef, commentsReplyDef, commentsSetDef];
export const commentsCommands = commentsDefs.map(toCommand);
