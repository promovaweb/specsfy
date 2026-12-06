/**
 * Specs tab: specs grouped by state on the left, detail of the selected one
 * on the right.
 *
 * The detail shows title, state, the three gates (named in text and color),
 * tasks, checklist, specialists and progress, followed by the spec Markdown in a
 * scrollable view. Up/Down (or j/k) change the selection, PgUp/PgDn scroll
 * the Markdown, `g` opens the Gates tab on the selected spec and `r`
 * reloads. The selection survives automatic reloads because it is kept by
 * spec path.
 */
import { BoxRenderable, type CliRenderer, type Renderable } from "@opentui/core";
import type { SpecSummary } from "../../core/overview.ts";
import { actionBar, selectList, markdownView, markdownStyle, panel, keyValueTable, progressBar, fit, dim, type SelectItem, listWidth } from "../components.ts";
import { nextFolders } from "../../domain/lifecycle.ts";
import { readSpecSpecialists, SPECIALIST_PREFIX } from "../../domain/spec-specialists.ts";
import type { Theme } from "../theme.ts";
import type { Screen, ScreenContext } from "../screen.ts";
import type { ProjectStore, StoreState } from "../store.ts";
import { errorMessage } from "../store.ts";
import { folderLabel, gateTone, replaceChildren, specsByFolder, stateText } from "./shared.ts";

/** Selection shared between the Specs and Gates tabs. */
export interface SpecFocus {
  /** Absolute path of the spec selected last. */
  spec?: string;
}

/** List rows of the specs, grouped by state folder. */
export function specItems(theme: Theme, specs: SpecSummary[]): SelectItem[] {
  const items: SelectItem[] = [];
  for (const group of specsByFolder(specs)) {
    items.push({ id: `header:${group.folder}`, label: `${folderLabel(group.folder)} · ${group.specs.length}`, header: true });
    for (const spec of group.specs) {
      const complete = spec.passed_gates === spec.total_gates && spec.total_gates > 0;
      items.push({
        id: spec.path,
        label: `${fit(spec.slug, 30)} ${spec.passed_gates}/${spec.total_gates} ${String(spec.percent).padStart(3)}%`,
        color: complete ? theme.ok : theme.text,
      });
    }
  }
  return items;
}

function detailRows(renderer: CliRenderer, theme: Theme, spec: SpecSummary, specialists = "…"): Renderable[] {
  const gate = (value: string) => gateTone(theme, value);
  const definition = gate(spec.definition_gate);
  const plan = gate(spec.plan_gate);
  const delivery = gate(spec.delivery_gate);
  return [
    keyValueTable(renderer, theme, [
      ["Title", spec.title, theme.textStrong],
      ["State", `${folderLabel(spec.folder)} · status ${spec.status}`],
      ["Especialistas", specialists, specialists.includes("(!)") ? theme.warn : theme.text],
      ["Definition gate", definition.text, definition.color],
      ["Plan gate", plan.text, plan.color],
      ["Delivery gate", delivery.text, delivery.color],
      ["Tasks", `${spec.completed_tasks}/${spec.total_tasks} done · ${spec.pending_tasks} pending`],
      ["Checklist", `${spec.completed_task_items}/${spec.total_task_items} task items · ${spec.total_other_items} other`],
      ["Orphan items", spec.orphan_checklist_lines.length ? `lines ${spec.orphan_checklist_lines.join(", ")}` : "none", spec.orphan_checklist_lines.length ? theme.warn : theme.text],
      ["Progress", progressBar(spec.percent, 20), theme.accent],
      ["File", spec.relativePath, theme.textDim],
    ]),
  ];
}

/** Creates the Specs screen. */
export function createSpecsScreen(store: ProjectStore, focus: SpecFocus): Screen {
  let list: ReturnType<typeof selectList> | undefined;
  let reader: ReturnType<typeof markdownView> | undefined;
  let actions: ReturnType<typeof actionBar> | undefined;
  let current: () => SpecSummary | undefined = () => undefined;

  /** Runs a write, shows its outcome and reloads the project. */
  const run = (label: string, work: () => Promise<string>) => {
    actions?.message(`${label}…`);
    work().then(
      (done) => { actions?.message(done, "ok"); void store.reload(); },
      (error) => actions?.message(errorMessage(error).split("\n")[0] ?? "Failed.", "error"),
    );
  };
  const transition = () => {
    const spec = current();
    if (!spec) return;
    if (spec.folder === "legacy") {
      actions?.message("Specs in specs/specs/ have no state folder. Run: specsfy specs migrate", "error");
      return;
    }
    const options = nextFolders(spec.folder);
    actions?.choose(`Move ${spec.slug} to`, options.map((folder) => folderLabel(folder)), (index) => {
      const to = options[index]!;
      actions?.ask(`Move ${spec.slug} to ${folderLabel(to)}`, () =>
        run("Moving", async () => {
          const result = await store.services.transitionSpec(store.project, spec.path, to);
          return `${spec.slug}: ${result.from} → ${result.to}`;
        }));
    });
  };
  // Last item marked in this session, so `u` can undo it.
  let lastChecked: { spec: SpecSummary; task: string; item?: string } | undefined;
  const checkNext = () => {
    const spec = current();
    if (!spec) return;
    actions?.ask(`Mark the next checklist item of ${spec.slug}`, () =>
      run("Marking", async () => {
        const result = await store.services.checkNextItem(store.project, spec.path);
        lastChecked = { spec, ...result };
        return `${spec.slug}: ${result.task}${result.item ? ` ${result.item}` : ""} marked (u undoes)`;
      }));
  };
  const undo = () => {
    const last = lastChecked;
    if (!last) {
      actions?.message("Nothing to undo: no item was marked in this session.");
      return;
    }
    const label = `${last.task}${last.item ? ` ${last.item}` : ""}`;
    actions?.ask(`Unmark ${label} of ${last.spec.slug}`, () =>
      run("Unmarking", async () => {
        await store.services.uncheckItem(store.project, last.spec.path, last.task, last.item);
        lastChecked = undefined;
        return `${last.spec.slug}: ${label} unmarked`;
      }));
  };
  const effort = (ctx: ScreenContext) => {
    const spec = current();
    if (!spec) return;
    ctx.prompt(`Effort of ${spec.slug} (1 to 10)`, (value) => {
      const number = /^\d+$/.test(value) ? Number(value) : Number.NaN;
      if (!(number >= 1 && number <= 10)) {
        actions?.message("Effort must be an integer from 1 to 10.", "error");
        return;
      }
      ctx.prompt("Why this effort", (reason) =>
        run("Recording", async () => {
          await store.services.setEffort(store.project, spec.path, number, reason);
          return `${spec.slug}: effort ${number}/10`;
        }));
    });
  };
  const create = (ctx: ScreenContext) => {
    ctx.prompt("Title of the new spec", (title) =>
      run("Creating", async () => {
        await store.services.createSpec(store.project, title);
        return `Spec "${title}" created in specs/draft/`;
      }));
  };
  return {
    id: "specs",
    title: "Specs",
    description: "Specs by state with gates, tasks and the Markdown",
    keys: [
      { key: "↑/↓", action: "spec" },
      { key: "PgUp/PgDn", action: "scroll" },
      { key: "t", action: "move" },
      { key: "Space", action: "check" },
      { key: "u", action: "undo" },
      { key: "e", action: "effort" },
      { key: "n", action: "new" },
      { key: "r", action: "reload" },
    ],
    mount: ({ renderer, theme }) => {
      const screenBox = new BoxRenderable(renderer, { flexDirection: "column", flexGrow: 1 });
      const rootBox = new BoxRenderable(renderer, { flexDirection: "row", flexGrow: 1 });
      actions = actionBar(renderer, theme);
      screenBox.add(rootBox);
      screenBox.add(actions.box);
      const right = new BoxRenderable(renderer, { flexDirection: "column", flexGrow: 1, minWidth: 0 });
      const detail = panel(renderer, theme, { title: "Detail" });
      detail.flexShrink = 0;
      const style = markdownStyle(renderer, theme);
      reader = markdownView(renderer, theme, { title: "spec.md", style });
      let specs: SpecSummary[] = [];
      let generation = 0;
      current = () => specs.find((candidate) => candidate.path === list?.selected()?.id);

      const showSpec = (item: SelectItem | undefined) => {
        const spec = specs.find((candidate) => candidate.path === item?.id);
        const mine = ++generation;
        if (!spec) {
          const state = store.state();
          replaceChildren(detail, state.status === "ready" ? [dim(renderer, theme, "No spec selected.")] : [stateText(renderer, theme, state)]);
          reader?.setTitle("spec.md");
          reader?.setMarkdown(specs.length ? "" : "No specs yet. Create one with the `specsfy-03-specify` skill.");
          return;
        }
        focus.spec = spec.path;
        replaceChildren(detail, detailRows(renderer, theme, spec));
        reader?.setTitle(spec.relativePath);
        Promise.all([store.services.readText(spec.path), store.services.installedSpecialists(store.project)]).then(
          ([content, installed]) => {
            if (mine !== generation) return;
            const names = readSpecSpecialists(content).map((name) =>
              name.slice(SPECIALIST_PREFIX.length) + (installed.has(name) ? "" : " (!)"));
            replaceChildren(detail, detailRows(renderer, theme, spec, names.join(", ") || "none"));
            reader?.setMarkdown(content);
          },
          (error) => {
            if (mine !== generation) return;
            replaceChildren(detail, detailRows(renderer, theme, spec, "unavailable"));
            reader?.setMarkdown(`Unable to read the spec: ${errorMessage(error)}`);
          },
        );
      };

      list = selectList(renderer, theme, { title: "Specs", emptyText: "No specs found", active: true, width: listWidth(renderer, 46), onChange: showSpec });
      rootBox.add(list.box);
      right.add(detail);
      right.add(reader.box);
      rootBox.add(right);

      const draw = (state: StoreState) => {
        if (state.status === "loading" || !state.snapshot) {
          list?.setItems([]);
          replaceChildren(detail, [stateText(renderer, theme, state)]);
          return;
        }
        specs = state.snapshot.overview.specs;
        const wanted = focus.spec;
        list?.setItems(specItems(theme, specs));
        if (wanted) list?.selectId(wanted);
        showSpec(list?.selected());
      };
      draw(store.state());
      const unsubscribe = store.subscribe(draw);
      renderer.once("destroy", () => { unsubscribe(); generation += 1; style.destroy(); list = undefined; reader = undefined; actions = undefined; });
      return screenBox;
    },
    onEnter: () => {
      if (focus.spec) list?.selectId(focus.spec);
    },
    filter: (query) => list?.setFilter(query),
    onKey: (name, ctx) => {
      if (actions?.handleKey(name)) return true;
      switch (name) {
        case "t": transition(); return true;
        case "space": checkNext(); return true;
        case "u": undo(); return true;
        case "e": effort(ctx); return true;
        case "n": create(ctx); return true;
        case "up": case "k": list?.move(-1); return true;
        case "down": case "j": list?.move(1); return true;
        case "pageup": reader?.scroll(-10); return true;
        case "pagedown": reader?.scroll(10); return true;
        case "g": ctx.goTo("gates"); return true;
        case "r": void store.reload(); return true;
        default: return false;
      }
    },
  };
}
