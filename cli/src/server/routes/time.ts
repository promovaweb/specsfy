/**
 * Time routes (spec 0028 through spec 0030): `GET /timesheet`,
 * `GET /time/gaps`, `POST /time/fix` and `POST /time/add`. They call the
 * functions of `domain/v2/time.ts` behind `specsfy timesheet` and
 * `specsfy time gaps|fix|add`, and reshape the result for the panel.
 */
import { resolveSpecPath } from "../../core/project.ts";
import { addEntry, buildTarget, collectEntries, fixEntry, STAGES, timeGaps, timesheet, type TimeTarget } from "../../domain/v2/time.ts";
import type { TimeGap, Timesheet, TimesheetEntry } from "../contract.ts";
import { ApiFailure, optionalString, readBody, requiredString } from "../http.ts";
import type { Route } from "../router.ts";

type Described = { id: string; target: { kind: string; spec?: string; task?: string; stage?: string; scope?: string } } & Record<string, unknown>;

function located(item: Described): Pick<TimesheetEntry, "spec" | "task" | "stage" | "scope"> {
  return {
    spec: item.target.spec ?? null,
    task: item.target.task ?? null,
    stage: (item.target.stage ?? null) as TimesheetEntry["stage"],
    scope: (item.target.scope ?? null) as TimesheetEntry["scope"],
  };
}

function entryOf(item: Described, seconds = 0, overlap = false): TimesheetEntry {
  return {
    id: String(item.id), start: String(item.start), end: (item.end as string | null) ?? null, agent: String(item.agent),
    model: (item.model as string | null) ?? null, role: (item.role ?? null) as TimesheetEntry["role"],
    source: item.source as TimesheetEntry["source"], note: (item.note as string | null) ?? null,
    ...located(item), seconds, overlap,
  };
}

async function targetOf(root: string, body: Record<string, unknown>): Promise<TimeTarget> {
  const spec = optionalString(body, "spec");
  const specPath = spec ? await resolveSpecPath(root, spec) : undefined;
  return buildTarget(root, { specPath, task: optionalString(body, "task") ?? null, stage: body.stage, scope: body.scope });
}

export const timeRoutes: Route[] = [
  {
    method: "GET",
    path: "/timesheet",
    handler: async ({ root, query }): Promise<Timesheet> => {
      const data = await timesheet(root, { from: query.get("from") ?? undefined, to: query.get("to") ?? undefined, group: query.get("group") ?? undefined, timezone: query.get("timezone") ?? undefined });
      const byRole: Record<string, number> = {};
      for (const entry of data.entries) byRole[String(entry.role ?? "none")] = (byRole[String(entry.role ?? "none")] ?? 0) + entry.seconds;
      return {
        range: { from: data.range.from ?? "", to: data.range.to ?? "" },
        timezone: data.timezone,
        group: data.group as Timesheet["group"],
        totals: { seconds: data.totals.seconds, entries: data.totals.entries, byAgent: data.totals.agents, byRole },
        groups: data.groups.map((group) => ({ key: group.key, label: group.key, seconds: group.seconds, entries: group.entries, byAgent: group.agents })),
        entries: data.entries.map((entry) => entryOf(entry as unknown as Described, entry.seconds, entry.overlap)),
        open: data.open.map((entry) => entryOf(entry as unknown as Described)),
      };
    },
  },
  {
    method: "GET",
    path: "/time/gaps",
    handler: async ({ root }): Promise<TimeGap[]> => (await timeGaps(root)).map((gap) => {
      const entry = gap.entry as unknown as Described;
      const { spec, task, stage, scope } = located(entry);
      const { seconds: _s, overlap: _o, spec: _a, task: _b, stage: _c, scope: _d, ...time } = entryOf(entry);
      const reasons: Record<string, string> = {
        "git-commit": "next commit that touches the spec or cites the task",
        "file-mtime": "last change of the touched files",
        "next-entry": "start of the next entry of the same agent",
        "max-hours": "limit of time.maxEntryHours",
      };
      return { spec, task, stage, scope, entry: time, suggestion: { end: gap.suggestion.end, source: gap.suggestion.basis, reason: reasons[gap.suggestion.basis] + (gap.suggestion.capped ? " (capped)" : "") } };
    }),
  },
  {
    method: "POST",
    path: "/time/fix",
    handler: async ({ root, request }) => {
      const body = await readBody(request);
      const entryId = requiredString(body, "entry");
      const end = requiredString(body, "end");
      let target: TimeTarget;
      const spec = optionalString(body, "spec");
      if (!spec || spec === "-") {
        const found = (await collectEntries(root)).find((item) => item.entry.id === entryId);
        if (!found) throw new ApiFailure(404, "not_found", `Time entry not found: ${entryId}`);
        target = found.target;
      } else {
        const specPath = await resolveSpecPath(root, spec);
        const task = optionalString(body, "task");
        if (!task) throw new ApiFailure(400, "invalid_input", "Missing field: task (task ID or stage).", { field: "task" });
        target = await buildTarget(root, (STAGES as readonly string[]).includes(task) ? { specPath, stage: task } : { specPath, task });
      }
      const data = await fixEntry(root, target, entryId, end, body.source ?? "manual");
      return entryOf({ ...data.entry, target: data.target } as unknown as Described);
    },
  },
  {
    method: "POST",
    path: "/time/add",
    handler: async ({ root, request }) => {
      const body = await readBody(request);
      const data = await addEntry(root, await targetOf(root, body), requiredString(body, "start"), requiredString(body, "end"), { agent: body.agent, model: body.model, note: body.note, role: body.role });
      return entryOf({ ...data.entry, target: data.target } as unknown as Described);
    },
  },
];
