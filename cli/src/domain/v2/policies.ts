/**
 * Native v2 policies added to the script gates (specs 0026 and 0039).
 *
 * - `mockupPhasePolicy` (`gate tasks`): in the `mockup` phase of the
 *   `mockup-first` flow, open tasks that create server code fail.
 * - `definitionCommentsPolicy` (`gate spec`): `open` or `planned` comments
 *   fail in the `mockup-first` flow and become a warning in `classic`.
 * - `deliveryReviewPolicy` (`tasks delivery`, `gate evidence --delivery`):
 *   an open review task (`R`) fails.
 *
 * A project without `.specsfy/project.json`, comments or review tasks gets
 * `null`: the gate behaves exactly as in v1.
 */
import { readFile } from "node:fs/promises";
import { resolveSpecPath } from "../spec-paths.ts";
import type { PolicyResult } from "../../engine/script-command.ts";
import { blockingComments } from "./comments.ts";
import { readProjectFile, serverTaskViolations } from "./project-file.ts";
import { readSpecFile, taskViews } from "./spec-file.ts";

async function specPathOf(project: string, values: Record<string, unknown>): Promise<string | null> {
  if (!values.spec) return null;
  try {
    return await resolveSpecPath(project, String(values.spec));
  } catch {
    return null;
  }
}

/** `gate tasks`: tasks of the backend phase refused in the `mockup` phase. */
export async function mockupPhasePolicy(project: string, values: Record<string, unknown>): Promise<PolicyResult | null> {
  const loaded = await readProjectFile(project);
  if (!loaded.exists || loaded.data.flow !== "mockup-first" || loaded.data.phase !== "mockup") return null;
  const path = await specPathOf(project, values);
  if (!path) return null;
  const violations = serverTaskViolations(await readFile(path, "utf8"));
  if (!violations.length) return { rule: "mockup-phase", fail: false, messages: [], details: { violations } };
  return {
    rule: "mockup-phase",
    fail: true,
    messages: violations.map((item) => `${item.task} (line ${item.line_number}) creates server code; it belongs to the backend phase: ${item.text}`),
    details: { violations },
  };
}

/** `gate spec`: open or planned comments block the Definition Gate in `mockup-first`. */
export async function definitionCommentsPolicy(project: string, values: Record<string, unknown>): Promise<PolicyResult | null> {
  const path = await specPathOf(project, values);
  if (!path) return null;
  const comments = await blockingComments(path);
  if (!comments.length) return null;
  const flow = (await readProjectFile(project)).data.flow;
  return {
    rule: "open-comments",
    fail: flow === "mockup-first",
    messages: [`${comments.length} comment(s) open or planned: ${comments.map((comment) => `${comment.id} (${comment.status})`).join(", ")}.${flow === "mockup-first" ? "" : " Warning only in the classic flow."}`],
    details: { flow, comments: comments.map((comment) => ({ id: comment.id, status: comment.status, task: comment.reviewTask ?? null })) },
  };
}

/** Delivery: an open review task fails. `active` tells whether the command runs in delivery mode. */
export async function deliveryReviewPolicy(project: string, values: Record<string, unknown>, active: boolean): Promise<PolicyResult | null> {
  if (!active) return null;
  const path = await specPathOf(project, values);
  if (!path) return null;
  const open = taskViews(await readFile(path, "utf8"), (await readSpecFile(path)).data).filter((task) => task.kind === "review" && task.status !== "done");
  if (!open.length) return null;
  return {
    rule: "open-review-tasks",
    fail: true,
    messages: [`Review task(s) not closed: ${open.map((task) => `${task.id} (${task.status})`).join(", ")}.`],
    details: { tasks: open.map((task) => ({ id: task.id, status: task.status, text: task.text })) },
  };
}
