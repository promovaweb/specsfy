/**
 * Native v2 policies added to the script gates (specs 0026 and 0039).
 *
 * - `mockupPhasePolicy` (`gate tasks`): in the `mockup` phase of the
 *   `mockup-first` flow, open tasks that create server code fail.
 * - `definitionCommentsPolicy` (`gate spec`): `open` or `planned` comments
 *   fail in the `mockup-first` flow and become a warning in `classic`.
 * - `deliveryReviewPolicy` (`tasks delivery`, `gate evidence --delivery`):
 *   an open review task (`R`) fails; in the `mockup-first` flow the
 *   Storybook rule of spec 0034 (`storybookDeliveryPolicy`) is added, and
 *   in the `backend` or `delivered` phase the comparison of spec 0035
 *   (`compareDeliveryPolicy`): every route of the spec without difference.
 *
 * A project without `.specsfy/project.json`, comments or review tasks gets
 * `null`: the gate behaves exactly as in v1.
 */
import { readFile } from "node:fs/promises";
import { resolveSpecPath } from "../spec-paths.ts";
import { scanSpecs } from "../progress.ts";
import type { PolicyResult } from "../../engine/script-command.ts";
import { blockingComments } from "./comments.ts";
import { readProjectFile, serverTaskViolations } from "./project-file.ts";
import { readSpecFile, taskViews } from "./spec-file.ts";
import { storybookGate } from "./storybook.ts";
import { compareDeliveryPolicy } from "./compare.ts";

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

/**
 * Delivery: an open review task fails, and in the `mockup-first` flow the
 * components of the spec need approved stories. `active` tells whether the
 * command runs in delivery mode.
 */
export async function deliveryReviewPolicy(project: string, values: Record<string, unknown>, active: boolean): Promise<PolicyResult | null> {
  const found = [
    await reviewTasksPolicy(project, values, active),
    await storybookDeliveryPolicy(project, values, active),
    // Spec 0035: routes of the spec compared with the application, in the backend phase.
    await compareDeliveryPolicy(project, values, active),
  ].filter((item): item is PolicyResult => Boolean(item) && (item!.fail || item!.rule !== "compare"));
  if (found.length < 2) return found[0] ?? null;
  return {
    rule: found.map((item) => item.rule).join("+"),
    fail: found.some((item) => item.fail),
    messages: found.flatMap((item) => item.messages),
    details: Object.fromEntries(found.map((item) => [item.rule, item.details])),
  };
}

/** `mockup-first` delivery: the Storybook gate of the spec (spec 0034); `null` in `classic` or when it passes. */
export async function storybookDeliveryPolicy(project: string, values: Record<string, unknown>, active: boolean): Promise<PolicyResult | null> {
  if (!active) return null;
  const loaded = await readProjectFile(project);
  if (!loaded.exists || loaded.data.flow !== "mockup-first") return null;
  const path = await specPathOf(project, values);
  if (!path) return null;
  const gate = await storybookGate(project, path);
  if (gate.ok) return null;
  return { rule: "storybook", fail: true, messages: gate.problems.map((item) => item.message), details: { problems: gate.problems } };
}

async function reviewTasksPolicy(project: string, values: Record<string, unknown>, active: boolean): Promise<PolicyResult | null> {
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

/**
 * `verify` in the `mockup-first` flow: the Storybook gate of the given spec,
 * or of every spec in Reviewing or Complete. `null` in `classic`, without
 * those specs or when every component passes.
 */
export async function storybookVerifyPolicy(project: string, spec?: string): Promise<PolicyResult | null> {
  const loaded = await readProjectFile(project);
  if (!loaded.exists || loaded.data.flow !== "mockup-first") return null;
  const paths = spec
    ? [await resolveSpecPath(project, spec)]
    : (await scanSpecs(project)).filter((item) => ["reviewing", "complete"].includes(item.status.toLowerCase())).map((item) => item.path);
  const problems: Array<{ spec: string; component: string; reason: string; message: string }> = [];
  for (const path of paths) {
    const gate = await storybookGate(project, path);
    for (const problem of gate.problems) problems.push({ spec: gate.spec, ...problem });
  }
  if (!problems.length) return null;
  return { rule: "storybook", fail: true, messages: problems.map((item) => `${item.spec}: ${item.message}`), details: { problems } };
}
